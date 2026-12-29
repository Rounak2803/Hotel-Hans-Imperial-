"""Check the Supabase storage used by the HotelPro billing app."""

import os
import sys
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def load_env():
    values = {}
    path = ROOT / ".env"
    if not path.exists():
        return values
    for line in path.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        values[key.strip()] = value.strip().strip('"').strip("'")
    return values


def check_backup_table(url, key):
    request = urllib.request.Request(
        url.rstrip("/") + "/rest/v1/backups?select=id&limit=1",
        headers={
            "apikey": key,
            "Authorization": f"Bearer {key}",
            "Accept": "application/json",
        },
        method="GET",
    )
    try:
        with urllib.request.urlopen(request, timeout=15) as response:
            print(f"  OK   backups table (HTTP {response.status})")
            return True
    except urllib.error.HTTPError as exc:
        body = exc.read().decode("utf-8", errors="replace")[:300]
        print(f"  FAIL backups table (HTTP {exc.code}) {body}")
    except Exception as exc:
        print(f"  FAIL backups table: {exc}")
    return False


def main():
    env = load_env()
    url = env.get("SUPABASE_URL", "").strip()
    secret = env.get("SUPABASE_SECRET_KEY", "").strip()
    enabled = env.get("SUPABASE_ENABLED", "0").strip().lower() not in ("0", "false", "no", "off")
    hotel_id = env.get("HOTEL_ID", "main").strip() or "main"

    print("HotelPro billing storage check")
    print(f"  Project URL: {url or '(not set)'}")
    print(f"  Hotel ID:    {hotel_id}")
    print(f"  Enabled:     {enabled}")
    print(f"  Secret:      {'set' if secret else 'MISSING'}")

    if not enabled:
        print("\nSUPABASE_ENABLED is off. Set it to 1 after the project is ready.")
        return 1
    if not url or not secret:
        print("\nSet SUPABASE_URL and SUPABASE_SECRET_KEY in .env.")
        return 1

    print("\nChecking the billing storage table...")
    if not check_backup_table(url, secret):
        print("\nRun cloud/schema.sql in the SQL Editor for the project in SUPABASE_URL.")
        return 1

    print("\nSupabase billing storage is reachable.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
