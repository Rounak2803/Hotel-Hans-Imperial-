import http.server
import socketserver
import socket
import os
import json
import time
import random
import datetime
import threading
from urllib.parse import urlparse, parse_qs

# Global timestamp tracker for server database changes
last_updated_time = time.time()
db_lock = threading.Lock()

def get_backup_filepath(handler):
    query = urlparse(handler.path).query
    params = parse_qs(query)
    custom_path = params.get('path', [''])[0].strip()
    
    backup_dir = None
    if custom_path and os.path.exists(custom_path) and os.path.isdir(custom_path):
        backup_dir = custom_path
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
            has_changes = last_updated_time > client_last
            
            self.send_response(200)
            self.send_header('Content-type', 'application/json')
            self.end_headers()
            self.wfile.write(json.dumps({
                "hasChanges": has_changes,
                "timestamp": last_updated_time
            }).encode('utf-8'))
            
        elif self.path.startswith('/api/sync-data'):
            self.send_response(200)
            self.send_header('Content-type', 'application/json')
            self.end_headers()
            
            backup_filepath = get_backup_filepath(self)
            with db_lock:
                if os.path.exists(backup_filepath):
                    with open(backup_filepath, 'r', encoding='utf-8') as f:
                        self.wfile.write(f.read().encode('utf-8'))
                else:
                    self.wfile.write(b'{}')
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
                    with open(backup_filepath, 'w', encoding='utf-8') as f:
                        json.dump(data, f, indent=2, ensure_ascii=False)
                    last_updated_time = time.time()
                
                self.send_response(200)
                self.send_header('Content-type', 'application/json')
                self.end_headers()
                self.wfile.write(b'{"status": "success", "message": "Backup saved successfully"}')
            except Exception as e:
                self.send_response(500)
                self.send_header('Content-type', 'application/json')
                self.end_headers()
                self.wfile.write(f'{{"status": "error", "message": "{str(e)}"}}'.encode('utf-8'))
                
        elif self.path.startswith('/api/kot'):
            content_length = int(self.headers['Content-Length'])
            post_data = self.rfile.read(content_length)
            
            try:
                order_data = json.loads(post_data.decode('utf-8'))
                table_id = int(order_data.get('tableId'))
                waiter_name = order_data.get('waiter', '')
                comments = order_data.get('comments', '')
                items = order_data.get('items', [])
                
                backup_filepath = get_backup_filepath(self)
                
                with db_lock:
                    db_data = {}
                    if os.path.exists(backup_filepath):
                        with open(backup_filepath, 'r', encoding='utf-8') as f:
                            db_data = json.load(f)
                    
                    kots = db_data.setdefault('kots', [])
                    active_orders = db_data.setdefault('active_orders', {})
                    tables = db_data.setdefault('tables', [])
                    products = db_data.setdefault('products', [])
                    
                    # Find table name
                    table_obj = next((t for t in tables if int(t.get('id')) == table_id), None)
                    table_name = table_obj.get('number', f"Table {table_id}") if table_obj else f"Table {table_id}"
                    
                    # Generate KOT items (filter food & dessert)
                    kot_items = []
                    for item in items:
                        prod = next((p for p in products if str(p.get('id')) == str(item.get('id'))), None)
                        is_bar = prod.get('isBar', False) if prod else False
                        prod_type = prod.get('type', 'food') if prod else 'food'
                        
                        should_kot = not is_bar and (prod_type in ['food', 'dessert'])
                        if should_kot:
                            kot_items.append({
                                "id": item.get('id'),
                                "name": item.get('name'),
                                "qty": item.get('qty'),
                                "category": item.get('category'),
                                "emoji": item.get('emoji', ''),
                                "isBar": False
                            })
                    
                    # Save KOT if there are items
                    if kot_items:
                        kot_id = f"KOT-{random.randint(1000, 9999)}"
                        new_kot = {
                            "id": kot_id,
                            "tableId": table_id,
                            "tableName": table_name,
                            "waiter": waiter_name,
                            "items": kot_items,
                            "comments": comments,
                            "timestamp": datetime.datetime.now().strftime("%I:%M %p").lstrip('0'),
                            "date": datetime.datetime.now().strftime("%Y-%m-%d"),
                            "status": "cooking"
                        }
                        kots.append(new_kot)
                    
                    # Update active_orders
                    str_table_id = str(table_id)
                    active_order = active_orders.get(str_table_id)
                    if not active_order:
                        active_order = {
                            "items": [],
                            "waiter": waiter_name,
                            "comments": "",
                            "timestamp": datetime.datetime.now().strftime("%H:%M:%S")
                        }
                        active_orders[str_table_id] = active_order
                    
                    # Process additions
                    for item in items:
                        prod = next((p for p in products if str(p.get('id')) == str(item.get('id'))), None)
                        is_bar = prod.get('isBar', False) if prod else False
                        prod_type = prod.get('type', 'food') if prod else 'food'
                        
                        existing_item = next((i for i in active_order['items'] if str(i.get('id')) == str(item.get('id'))), None)
                        if existing_item:
                            existing_item['qty'] += item.get('qty')
                            if not is_bar and prod_type in ['food', 'dessert']:
                                existing_item['kotQty'] = existing_item['qty']
                        else:
                            active_order['items'].append({
                                "id": item.get('id'),
                                "name": item.get('name'),
                                "price": item.get('price'),
                                "category": item.get('category'),
                                "emoji": item.get('emoji', ''),
                                "isBar": is_bar,
                                "qty": item.get('qty'),
                                "kotQty": item.get('qty') if (not is_bar and prod_type in ['food', 'dessert']) else 0,
                                "type": prod_type
                            })
                            
                        # Deduct stock if it is a bar item
                        if is_bar:
                            if prod:
                                prod['counterStock'] = max(0, (prod.get('counterStock', 0) or 0) - item.get('qty'))
                    
                    # Update table amount and status in tables list
                    if table_obj:
                        food_subtotal = 0
                        bar_subtotal = 0
                        for i in active_order['items']:
                            if i.get('isBar'):
                                bar_subtotal += i.get('price') * i.get('qty')
                            else:
                                food_subtotal += i.get('price') * i.get('qty')
                        
                        subtotal = food_subtotal + bar_subtotal
                        cgst = food_subtotal * 0.025
                        sgst = food_subtotal * 0.025
                        
                        table_obj['status'] = 'occupied'
                        table_obj['waiter'] = waiter_name
                        table_obj['time'] = active_order['timestamp']
                        table_obj['amount'] = subtotal + cgst + sgst
                    
                    # Save modified database
                    with open(backup_filepath, 'w', encoding='utf-8') as f:
                        json.dump(db_data, f, indent=2, ensure_ascii=False)
                    last_updated_time = time.time()
                
                self.send_response(200)
                self.send_header('Content-type', 'application/json')
                self.end_headers()
                self.wfile.write(b'{"status": "success", "message": "KOT submitted successfully"}')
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

with ThreadingHTTPServer(("", PORT), Handler) as httpd:
    print(f"Multi-threaded Server started at http://localhost:{PORT} with caching disabled (IPv6/IPv4)")
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        pass
