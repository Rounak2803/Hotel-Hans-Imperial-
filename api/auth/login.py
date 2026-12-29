import json
from http.server import BaseHTTPRequestHandler

from vercel_supabase import AuthError, config, issue_token, load_snapshot


class handler(BaseHTTPRequestHandler):
    def do_POST(self):
        try:
            length = int(self.headers.get("Content-Length", "0"))
            credentials = json.loads(self.rfile.read(length).decode("utf-8"))
            username = str(credentials.get("username", "")).strip()
            password = str(credentials.get("password", "")).strip()
            users = (load_snapshot().get("data") or {}).get("users", [])
            user = next((u for u in users if str(u.get("username", "")).strip().lower() == username.lower()), None)
            if not user or str(user.get("password", "")).strip() != password:
                raise AuthError("Invalid username or password.")
            role = str(user.get("role", ""))
            if role not in {"admin", "manager", "cashier", "kitchen"}:
                raise AuthError("This account does not have an allowed role.")
            token = issue_token(str(user["username"]), role)
            body = {"token": token, "user": {"username": user["username"], "role": role, "name": user.get("name") or user["username"]}}
            self.send_response(200)
        except AuthError as exc:
            body = {"message": str(exc)}
            self.send_response(401)
        except Exception as exc:
            body = {"message": str(exc)}
            self.send_response(503)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(json.dumps(body).encode("utf-8"))
