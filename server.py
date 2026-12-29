import http.server
import socketserver
import socket
import os
import json
import time
import datetime
import threading
import urllib.request
from urllib.parse import urlparse, parse_qs, quote

# Global timestamp tracker for server database changes
last_updated_time = time.time()
db_lock = threading.Lock()

# Load environment variables from .env manually (no dependencies)
def load_dotenv():
    env_vars = {}
    if os.path.exists('.env'):
        with open('.env', 'r', encoding='utf-8') as f:
            for line in f:
                line = line.strip()
                if not line or line.startswith('#'):
                    continue
                parts = line.split('=', 1)
                if len(parts) == 2:
                    key = parts[0].strip()
                    val = parts[1].strip()
                    if (val.startswith('"') and val.endswith('"')) or (val.startswith("'") and val.endswith("'")):
                        val = val[1:-1]
                    env_vars[key] = val
                    if key not in os.environ:
                        os.environ[key] = val
    return env_vars

load_dotenv()

SUPABASE_URL = os.environ.get('SUPABASE_URL', '').rstrip('/')
SUPABASE_SECRET_KEY = os.environ.get('SUPABASE_SECRET_KEY', '').strip()
SUPABASE_ENABLED = os.environ.get('SUPABASE_ENABLED', '1').strip().lower() not in ('0', 'false', 'no', 'off')
HOTEL_ID = os.environ.get('HOTEL_ID', 'main').strip() or 'main'

if SUPABASE_ENABLED and SUPABASE_URL and SUPABASE_SECRET_KEY:
    print(f"Supabase configured: {SUPABASE_URL}")
    if not SUPABASE_SECRET_KEY.startswith('sb_secret_') and not SUPABASE_SECRET_KEY.startswith('eyJ'):
        print("Warning: SUPABASE_SECRET_KEY is not a secret/service key. Database writes may be blocked by RLS.")
else:
    print("Supabase backup storage disabled until SUPABASE_URL and SUPABASE_SECRET_KEY are configured in .env.")


def supabase_request(method, path, payload=None, key=None, prefer=None, timeout=10):
    """Small PostgREST helper. Raises on HTTP/network errors."""
    if not SUPABASE_ENABLED or not SUPABASE_URL:
        raise RuntimeError('Cloud relay is not configured.')
    token = key or SUPABASE_SECRET_KEY
    headers = {
        "apikey": token,
        "Authorization": f"Bearer {token}",
        "Content-Type": "application/json",
        "Accept": "application/json",
    }
    if prefer:
        headers["Prefer"] = prefer
    data = None
    if payload is not None:
        data = json.dumps(payload, ensure_ascii=False).encode('utf-8')
    req = urllib.request.Request(SUPABASE_URL + path, data=data, headers=headers, method=method)
    with urllib.request.urlopen(req, timeout=timeout) as response:
        body = response.read()
        if not body:
            return None
        try:
            return json.loads(body.decode('utf-8'))
        except (ValueError, UnicodeDecodeError):
            return None


def fetch_from_supabase():
    if not SUPABASE_ENABLED or not SUPABASE_URL or not SUPABASE_SECRET_KEY:
        return None
    try:
        records = supabase_request(
            'GET',
            f'/rest/v1/backups?select=data&id=eq.{quote(HOTEL_ID, safe="")}&limit=1',
        )
        if records and isinstance(records, list) and len(records) > 0:
            return records[0].get('data')
    except Exception as e:
        print(f"Error fetching from Supabase: {e}")
    return None


def save_to_supabase(data_dict):
    if not SUPABASE_ENABLED or not SUPABASE_URL or not SUPABASE_SECRET_KEY:
        return False
    try:
        supabase_request(
            'POST',
            '/rest/v1/rpc/sync_hotelpro_snapshot',
            {"p_hotel_id": HOTEL_ID, "p_data": data_dict},
            prefer='resolution=merge-duplicates,return=minimal',
        )
        return True
    except Exception as e:
        print(f"Error saving to Supabase: {e}")
        return False


def get_cloud_updated_epoch():
    """Return the shared hotel's last cloud revision for cross-device polling."""
    if not SUPABASE_ENABLED or not SUPABASE_URL or not SUPABASE_SECRET_KEY:
        return 0.0
    try:
        records = supabase_request(
            'GET',
            f'/rest/v1/backups?select=updated_at&id=eq.{quote(HOTEL_ID, safe="")}&limit=1',
        )
        if records and isinstance(records, list):
            stamp = records[0].get('updated_at')
            if stamp:
                return datetime.datetime.fromisoformat(stamp.replace('Z', '+00:00')).timestamp()
    except Exception as e:
        print(f"Error checking Supabase revision: {e}")
    return 0.0


def get_backup_filepath(handler=None):
    custom_path = ""
    if handler:
        query = urlparse(handler.path).query
        params = parse_qs(query)
        custom_path = params.get('path', [''])[0].strip()

    env_dir = os.environ.get('HOTELPRO_BACKUP_DIR', '').strip()
    backup_dir = None
    if custom_path and os.path.exists(custom_path) and os.path.isdir(custom_path):
        backup_dir = custom_path
    elif env_dir:
        os.makedirs(env_dir, exist_ok=True)
        backup_dir = env_dir
    else:
        user_profile = os.environ.get('USERPROFILE')
        if user_profile:
            backup_dir = os.path.join(user_profile, 'Desktop')
        else:
            backup_dir = os.path.join(os.path.expanduser('~'), 'Desktop')

        if not os.path.exists(backup_dir):
            backup_dir = r'C:\Users\admin\Desktop'

    return os.path.join(backup_dir, 'hotelpro_backup.json')


class MyHTTPRequestHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0')
        self.send_header('Pragma', 'no-cache')
        self.send_header('Expires', '0')
        super().end_headers()

    def do_GET(self):
        if self.path.startswith('/api/sync-check'):
            query = urlparse(self.path).query
            params = parse_qs(query)
            try:
                client_last = float(params.get('last', ['0'])[0])
            except ValueError:
                client_last = 0.0
            
            global last_updated_time
            cloud_timestamp = get_cloud_updated_epoch()
            # The DB clock is the shared revision across server instances. A
            # process-local clock is only a fallback when cloud sync is off.
            shared_timestamp = cloud_timestamp if cloud_timestamp > 0 else last_updated_time
            has_changes = shared_timestamp > client_last
            
            self.send_response(200)
            self.send_header('Content-type', 'application/json')
            self.end_headers()
            self.wfile.write(json.dumps({
                "hasChanges": has_changes,
                "timestamp": shared_timestamp
            }).encode('utf-8'))
            
        elif self.path.startswith('/api/sync-data'):
            self.send_response(200)
            self.send_header('Content-type', 'application/json')
            self.end_headers()
            
            with db_lock:
                db_data = fetch_from_supabase()
                if db_data is None:
                    # Fallback to local file
                    backup_filepath = get_backup_filepath(self)
                    if os.path.exists(backup_filepath):
                        with open(backup_filepath, 'r', encoding='utf-8') as f:
                            try:
                                db_data = json.load(f)
                            except Exception:
                                db_data = {}
                    else:
                        db_data = {}
                self.wfile.write(json.dumps(db_data, ensure_ascii=False).encode('utf-8'))

        else:
            super().do_GET()

    def do_POST(self):
        global last_updated_time
        
        if self.path.startswith('/api/backup'):
            content_length = int(self.headers['Content-Length'])
            post_data = self.rfile.read(content_length)
            
            try:
                data = json.loads(post_data.decode('utf-8'))
                backup_filepath = get_backup_filepath(self)
                
                with db_lock:
                    # Save local mirror cache
                    try:
                        with open(backup_filepath, 'w', encoding='utf-8') as f:
                            json.dump(data, f, indent=2, ensure_ascii=False)
                    except Exception as le:
                        print(f"Local mirror write failed: {le}")
                    
                    # Persist the snapshot and relational records in one SQL transaction.
                    cloud_saved = save_to_supabase(data)
                    last_updated_time = time.time()
                
                self.send_response(200 if cloud_saved else 503)
                self.send_header('Content-type', 'application/json')
                self.end_headers()
                if not cloud_saved:
                    self.wfile.write(b'{"status": "local_only", "message": "Local backup saved, but Supabase SQL sync failed or is not configured."}')
                else:
                    self.wfile.write(b'{"status": "success", "message": "Supabase SQL records and local backup saved."}')
            except Exception as e:
                self.send_response(500)
                self.send_header('Content-type', 'application/json')
                self.end_headers()
                self.wfile.write(f'{{"status": "error", "message": "{str(e)}"}}'.encode('utf-8'))
                
        else:
            self.send_response(404)
            self.end_headers()

class ThreadingHTTPServer(socketserver.ThreadingTCPServer):
    address_family = socket.AF_INET6
    def server_bind(self):
        try:
            self.socket.setsockopt(socket.IPPROTO_IPV6, socket.IPV6_V6ONLY, 0)
        except Exception:
            pass
        super().server_bind()

PORT = 8000
Handler = MyHTTPRequestHandler

socketserver.ThreadingTCPServer.allow_reuse_address = True


if __name__ == '__main__':
    # Re-run the last snapshot through the relational SQL sync on startup. This
    # backfills existing settled bills after schema.sql has been installed, even
    # when the restaurant has not created a new bill yet.
    if SUPABASE_ENABLED and SUPABASE_URL and SUPABASE_SECRET_KEY:
        prior_snapshot = fetch_from_supabase()
        if prior_snapshot is None:
            local_backup = get_backup_filepath()
            if os.path.exists(local_backup):
                try:
                    with open(local_backup, 'r', encoding='utf-8') as f:
                        prior_snapshot = json.load(f)
                except (OSError, ValueError) as e:
                    print(f"Could not load local snapshot for SQL backfill: {e}")
        if isinstance(prior_snapshot, dict):
            if save_to_supabase(prior_snapshot):
                print("Existing snapshot synchronized to relational Supabase tables.")
            else:
                print("Existing snapshot SQL backfill did not complete; check schema.sql and server logs.")

    with ThreadingHTTPServer(("", PORT), Handler) as httpd:
        print(f"Multi-threaded Server started at http://localhost:{PORT} with caching disabled (IPv6/IPv4)")
        print(f"Main system (this PC):   http://localhost:{PORT}/")
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            pass
