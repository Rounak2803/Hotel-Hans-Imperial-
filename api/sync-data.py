import json
from http.server import BaseHTTPRequestHandler

from vercel_supabase import load_snapshot, require_token


class handler(BaseHTTPRequestHandler):
    def do_GET(self):
        try:
            require_token(self.headers)
            row = load_snapshot()
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(json.dumps(row.get("data") or {}, ensure_ascii=False).encode("utf-8"))
        except Exception as exc:
            self.send_response(401 if exc.__class__.__name__ == "AuthError" else 503)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.end_headers()
            self.wfile.write(json.dumps({"status": "error", "message": str(exc)}).encode("utf-8"))
