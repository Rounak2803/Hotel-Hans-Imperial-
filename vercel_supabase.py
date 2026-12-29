"""Server-only Supabase helpers shared by the Vercel API functions."""

import json
import base64
import hashlib
import hmac
import os
import time
import urllib.error
import urllib.parse
import urllib.request


class SupabaseConfigError(RuntimeError):
    pass


class AuthError(RuntimeError):
    pass


def config():
    url = os.environ.get("SUPABASE_URL", "").strip().rstrip("/")
    key = os.environ.get("SUPABASE_SECRET_KEY", "").strip()
    hotel_id = os.environ.get("HOTEL_ID", "main").strip() or "main"
    if not url or not key:
        raise SupabaseConfigError("Vercel is missing SUPABASE_URL or SUPABASE_SECRET_KEY.")
    return url, key, hotel_id


def auth_secret():
    secret = os.environ.get("HOTELPRO_AUTH_SECRET", "").strip()
    if len(secret) < 32:
        raise AuthError("Vercel is missing a strong HOTELPRO_AUTH_SECRET (minimum 32 characters).")
    return secret.encode("utf-8")


def issue_token(username, role):
    _, _, hotel_id = config()
    payload = {"sub": username, "role": role, "hotel": hotel_id, "exp": int(time.time()) + 12 * 60 * 60}
    encoded = base64.urlsafe_b64encode(json.dumps(payload, separators=(",", ":")).encode()).rstrip(b"=")
    signature = hmac.new(auth_secret(), encoded, hashlib.sha256).digest()
    return (encoded + b"." + base64.urlsafe_b64encode(signature).rstrip(b"=")).decode()


def require_token(headers):
    value = headers.get("Authorization", "")
    if not value.startswith("Bearer "):
        raise AuthError("Authentication required.")
    try:
        encoded, signature = value[7:].encode().split(b".", 1)
        supplied = base64.urlsafe_b64decode(signature + b"=" * (-len(signature) % 4))
        expected = hmac.new(auth_secret(), encoded, hashlib.sha256).digest()
        if not hmac.compare_digest(supplied, expected):
            raise AuthError("Invalid authentication token.")
        payload = json.loads(base64.urlsafe_b64decode(encoded + b"=" * (-len(encoded) % 4)))
        _, _, hotel_id = config()
        if payload.get("hotel") != hotel_id or int(payload.get("exp", 0)) <= int(time.time()):
            raise AuthError("Authentication token expired or belongs to another hotel.")
        return payload
    except AuthError:
        raise
    except Exception as exc:
        raise AuthError("Invalid authentication token.") from exc


def request(method, path, payload=None):
    url, key, _ = config()
    body = None if payload is None else json.dumps(payload, ensure_ascii=False).encode("utf-8")
    req = urllib.request.Request(
        url + path,
        data=body,
        method=method,
        headers={
            "apikey": key,
            "Authorization": f"Bearer {key}",
            "Content-Type": "application/json",
            "Accept": "application/json",
        },
    )
    try:
        with urllib.request.urlopen(req, timeout=12) as response:
            body = response.read()
            return json.loads(body.decode("utf-8")) if body else None
    except urllib.error.HTTPError as exc:
        detail = exc.read().decode("utf-8", errors="replace")[:600]
        raise RuntimeError(f"Supabase HTTP {exc.code}: {detail}") from exc


def load_snapshot():
    url, _, hotel_id = config()
    result = request("GET", f"/rest/v1/backups?select=data,updated_at&id=eq.{urllib.parse.quote(hotel_id, safe='')}&limit=1")
    return result[0] if result else {"data": {}, "updated_at": None}


def save_snapshot(data):
    _, _, hotel_id = config()
    return request(
        "POST",
        "/rest/v1/rpc/sync_hotelpro_snapshot",
        {"p_hotel_id": hotel_id, "p_data": data},
    )
