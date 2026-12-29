import datetime
import json
import time
from http.server import BaseHTTPRequestHandler
from urllib.parse import parse_qs, urlparse

from vercel_supabase import load_snapshot, require_token


class handler(BaseHTTPRequestHandler):
    def do_GET(self):
        try:
            require_token(self.headers)
            params = parse_qs(urlparse(self.path).query)
            client_last = float(params.get("last", ["0"])[0])
            updated_at = load_snapshot().get("updated_at")
            timestamp = 0.0
            if updated_at:
                timestamp = datetime.datetime.fromisoformat(updated_at.replace("Z", "+00:00")).timestamp()
            result = {"hasChanges": timestamp > client_last, "timestamp": timestamp or time.time()}
            self.send_response(200)
        except Exception as exc:
            result = {"hasChanges": False, "timestamp": 0, "message": str(exc)}
            self.send_response(401 if exc.__class__.__name__ == "AuthError" else 503)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(json.dumps(result).encode("utf-8"))
