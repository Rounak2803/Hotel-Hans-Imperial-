import json
from http.server import BaseHTTPRequestHandler

from vercel_supabase import require_token, save_snapshot


class handler(BaseHTTPRequestHandler):
    def do_POST(self):
        try:
            require_token(self.headers)
            length = int(self.headers.get("Content-Length", "0"))
            data = json.loads(self.rfile.read(length).decode("utf-8"))
            if not isinstance(data, dict):
                raise ValueError("Backup payload must be a JSON object.")
            save_snapshot(data)
            result = {"status": "success", "message": "Supabase SQL records saved."}
            self.send_response(200)
        except Exception as exc:
            result = {"status": "error", "message": str(exc)}
            self.send_response(401 if exc.__class__.__name__ == "AuthError" else 503)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(json.dumps(result).encode("utf-8"))
