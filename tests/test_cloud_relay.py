import datetime
import json
import os
import sys
import tempfile
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse, parse_qs

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)


def iso_now():
    return datetime.datetime.now(datetime.timezone.utc).isoformat()


class Store:
    def __init__(self):
        self.backup = {}
        self.state = None
        self.orders = []
        self.lock = threading.Lock()


def make_order(order_id, table_id="1"):
    return {
        "id": order_id,
        "hotel_id": "main",
        "hotel_key": "testkey",
        "client_id": order_id,
        "table_id": table_id,
        "table_name": "Table 1",
        "waiter": "Suresh",
        "items": [
            {
                "id": 1,
                "baseId": 1,
                "name": "Veg Biryani",
                "price": 1,
                "category": "Main",
                "type": "food",
                "qty": 2,
                "isBar": False,
            },
            {
                "id": "2_60",
                "baseId": 2,
                "name": "Whisky (60ml)",
                "price": 1,
                "category": "Whisky",
                "type": "bar",
                "qty": 1,
                "isBar": True,
                "portionMl": 60,
            },
        ],
        "comments": "less spicy",
        "status": "pending",
        "created_at": iso_now(),
        "claimed_at": None,
        "processed_at": None,
        "error": None,
    }


def make_handler(store):
    class Handler(BaseHTTPRequestHandler):
        def log_message(self, fmt, *args):
            pass

        def _json(self, code, payload=None):
            body = b"" if payload is None else json.dumps(payload).encode("utf-8")
            self.send_response(code)
            if payload is not None:
                self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            if body:
                self.wfile.write(body)

        def do_GET(self):
            parsed = urlparse(self.path)
            params = parse_qs(parsed.query)
            with store.lock:
                if parsed.path == "/rest/v1/backups":
                    self._json(200, [{"data": store.backup}])
                    return
                if parsed.path == "/rest/v1/hotel_state":
                    if store.state is None:
                        self._json(200, [])
                    else:
                        self._json(200, [{"data": store.state}])
                    return
                if parsed.path == "/rest/v1/waiter_orders":
                    status = params.get("status", [None])[0]
                    if status and status.startswith("eq."):
                        status = status[3:]
                    rows = [o for o in store.orders if not status or o["status"] == status]
                    rows.sort(key=lambda o: o["created_at"])
                    self._json(200, rows)
                    return
            self._json(404, {"message": "not found"})

        def _read_json(self):
            length = int(self.headers.get("Content-Length", "0"))
            if not length:
                return {}
            return json.loads(self.rfile.read(length).decode("utf-8"))

        def do_POST(self):
            parsed = urlparse(self.path)
            payload = self._read_json()
            with store.lock:
                if parsed.path == "/rest/v1/backups":
                    store.backup = payload.get("data", {})
                    self._json(201)
                    return
                if parsed.path == "/rest/v1/hotel_state":
                    store.state = payload.get("data", {})
                    self._json(201)
                    return
            self._json(404, {"message": "not found"})

        def do_PATCH(self):
            parsed = urlparse(self.path)
            params = parse_qs(parsed.query)
            payload = self._read_json()
            order_id = params.get("id", [""])[0]
            if order_id.startswith("eq."):
                order_id = order_id[3:]
            status_filter = params.get("status", [""])[0]
            if status_filter.startswith("eq."):
                status_filter = status_filter[3:]

            with store.lock:
                matches = []
                for order in store.orders:
                    if order_id and order["id"] != order_id:
                        continue
                    if status_filter and order["status"] != status_filter:
                        continue
                    order.update(payload)
                    matches.append(order)
            prefer = self.headers.get("Prefer", "")
            if "return=representation" in prefer:
                self._json(200, matches)
            else:
                self._json(204)

    return Handler


def run():
    store = Store()
    store.backup = {
        "products": [
            {
                "id": 1,
                "name": "Veg Biryani",
                "price": 200,
                "category": "Main",
                "type": "food",
                "emoji": "",
                "isBar": False,
            },
            {
                "id": 2,
                "name": "Whisky",
                "price": 1000,
                "category": "Whisky",
                "type": "bar",
                "emoji": "",
                "isBar": True,
                "bottleSizeMl": 750,
                "counterStock": 1,
            },
        ],
        "tables": [
            {"id": 1, "number": "Table 1", "status": "available", "waiter": "", "time": "", "amount": 0}
        ],
        "active_orders": {},
        "kots": [],
        "hotel_settings": {"hotelName": "Test Hotel"},
        "business_date": "2026-12-10",
        "users": [{"username": "admin", "password": "secret"}],
    }
    store.orders = [
        make_order("11111111-1111-4111-8111-111111111111"),
        make_order("22222222-2222-4222-8222-222222222222", table_id="999"),
    ]

    server = ThreadingHTTPServer(("127.0.0.1", 0), make_handler(store))
    port = server.server_address[1]
    threading.Thread(target=server.serve_forever, daemon=True).start()

    tmp = tempfile.mkdtemp(prefix="hotelpro-cloud-test-")
    os.environ.update({
        "SUPABASE_URL": f"http://127.0.0.1:{port}",
        "SUPABASE_SECRET_KEY": "sb_secret_test",
        "SUPABASE_PUBLISHABLE_KEY": "sb_publishable_test",
        "SUPABASE_ENABLED": "1",
        "HOTEL_ID": "main",
        "HOTEL_CLOUD_KEY": "testkey",
        "HOTELPRO_BACKUP_DIR": tmp,
    })

    import server as hotel_server

    hotel_server.SUPABASE_URL = f"http://127.0.0.1:{port}"
    hotel_server.SUPABASE_SECRET_KEY = "sb_secret_test"
    hotel_server.SUPABASE_PUBLISHABLE_KEY = "sb_publishable_test"
    hotel_server.SUPABASE_ENABLED = True
    hotel_server.HOTEL_ID = "main"
    hotel_server.HOTEL_CLOUD_KEY = "testkey"
    hotel_server.last_published_state_json = None

    count = hotel_server.process_pending_cloud_orders()
    assert count == 1, f"expected 1 processed order, got {count}"

    with store.lock:
        first = next(o for o in store.orders if o["id"].startswith("1111"))
        second = next(o for o in store.orders if o["id"].startswith("2222"))
        assert first["status"] == "processed", first
        assert second["status"] == "failed", second
        assert "Table could not be found" in (second.get("error") or "")
        saved = store.backup
        assert len(saved["kots"]) == 1, saved["kots"]
        assert saved["kots"][0]["items"][0]["qty"] == 2
        assert saved["kots"][0]["cloudOrderId"] == first["id"]
        assert saved["tables"][0]["status"] == "occupied"
        assert saved["tables"][0]["amount"] == 500
        active_items = saved["active_orders"]["1"]["items"]
        food_line = next(i for i in active_items if str(i["id"]) == "1")
        bar_line = next(i for i in active_items if str(i["id"]) == "2_60")
        assert food_line["price"] == 200, "server accepted a tampered food price"
        assert bar_line["price"] == 80, "server accepted a tampered bar portion price"
        whisky = next(p for p in saved["products"] if p["id"] == 2)
        assert abs(whisky["counterStock"] - 0.92) < 0.0001, whisky
        assert store.state is not None
        assert "users" not in store.state
        assert store.state["hotel_settings"]["hotelName"] == "Test Hotel"
        assert store.state["products"][0]["name"] == "Veg Biryani"

        # Re-queue the same cloud order. It must be acknowledged without double-applying.
        first["status"] = "pending"
        first["claimed_at"] = None
        first["processed_at"] = None
        first["error"] = None
    count = hotel_server.process_pending_cloud_orders()
    assert count == 1
    with store.lock:
        assert len(store.backup["kots"]) == 1, "duplicate KOT was created"
        assert next(o for o in store.orders if o["id"].startswith("1111"))["status"] == "processed"

    server.shutdown()
    print("cloud relay test passed")


if __name__ == "__main__":
    run()
