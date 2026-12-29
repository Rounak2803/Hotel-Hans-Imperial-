import json
import os
import sys
import tempfile
import threading
from urllib.request import Request, urlopen
from urllib.error import HTTPError

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)

tmp = tempfile.mkdtemp(prefix="hotelpro-local-kot-")
os.environ.update({
    "SUPABASE_ENABLED": "0",
    "HOTELPRO_BACKUP_DIR": tmp,
})
backup = {
    "products": [
        {"id": 1, "name": "Veg Biryani", "price": 200, "category": "Main", "type": "food", "isBar": False},
        {"id": 2, "name": "Whisky", "price": 1000, "category": "Whisky", "type": "bar", "isBar": True, "bottleSizeMl": 750, "counterStock": 1},
    ],
    "tables": [
        {"id": 1, "number": "Table 1", "status": "available", "waiter": "", "time": "", "amount": 0},
    ],
    "active_orders": {},
    "kots": [],
    "hotel_settings": {"hotelName": "Local Test"},
    "business_date": "2026-12-10",
}
with open(os.path.join(tmp, "hotelpro_backup.json"), "w", encoding="utf-8") as f:
    json.dump(backup, f)

import server as hotel_server

hotel_server.SUPABASE_ENABLED = False
httpd = hotel_server.ThreadingHTTPServer(("", 0), hotel_server.MyHTTPRequestHandler)
port = httpd.server_address[1]
threading.Thread(target=httpd.serve_forever, daemon=True).start()


def post(path, payload):
    req = Request(
        f"http://127.0.0.1:{port}{path}",
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urlopen(req, timeout=10) as response:
        return response.status, json.loads(response.read().decode("utf-8"))


try:
    status, result = post("/api/kot", {
        "tableId": 1,
        "waiter": "Suresh",
        "comments": "test",
        "items": [
            {"id": 1, "baseId": 1, "name": "Veg Biryani", "price": 200, "category": "Main", "type": "food", "qty": 2, "isBar": False},
        ],
    })
    assert status == 200 and result["kotId"], result

    with urlopen(f"http://127.0.0.1:{port}/api/sync-data", timeout=10) as response:
        data = json.loads(response.read().decode("utf-8"))
    assert len(data["kots"]) == 1
    assert data["tables"][0]["status"] == "occupied"
    assert data["tables"][0]["amount"] == 420

    try:
        post("/api/kot", {
            "tableId": 999,
            "waiter": "Suresh",
            "items": [{"id": 1, "qty": 1}],
        })
        raise AssertionError("invalid table was accepted")
    except HTTPError as exc:
        body = json.loads(exc.read().decode("utf-8"))
        assert exc.code == 400
        assert "Table could not be found" in body["message"]

    print("local KOT API test passed")
finally:
    httpd.shutdown()
