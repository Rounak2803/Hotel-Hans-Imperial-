# HotelPro Supabase SQL storage

The Python server syncs the app's local working state to Supabase. It stores each completed bill, bill line, and payment in relational SQL tables, along with active orders, menu items, tables, kitchen tickets, inventory entries, accounting entries, supplier entries, excise entries, and hotel settings. The original JSON snapshot remains as a recovery and multi-screen sync copy.

The Supabase secret key is read by `server.py` from the project-root `.env`. It is never sent to the browser. Do not commit `.env`; use `.env.example` as the safe template.

## Setup

1. Open your Supabase project and go to **SQL Editor**.
2. Run the complete [`schema.sql`](schema.sql). This creates the relational tables and the transactional `sync_hotelpro_snapshot` function.
3. Confirm the project-root `.env` contains these entries (use your own URL and secret key):

   ```dotenv
   SUPABASE_URL=https://your-project.supabase.co
   SUPABASE_SECRET_KEY=sb_secret_your_secret_key
   SUPABASE_ENABLED=1
   HOTEL_ID=main
   ```

4. Restart the Python server so it reloads `.env`:

   ```powershell
   python server.py
   ```

5. The next application save syncs the current snapshot. Existing settled bills in the snapshot are imported into `bills`, `bill_items`, and `payments` automatically.

## Vercel deployment

The production site needs the Python functions in [`api/`](../api/) as well as the static files. In Vercel, add these **server-side Environment Variables** to the project for Production (and Preview if needed):

```text
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SECRET_KEY=your-Supabase-secret-key
SUPABASE_ENABLED=1
HOTEL_ID=main
HOTELPRO_AUTH_SECRET=a-random-secret-at-least-32-characters
```

`HOTELPRO_AUTH_SECRET` signs 12-hour staff session tokens. Generate a unique random value at least 32 characters long. Never use a browser-exposed `VITE_`, `NEXT_PUBLIC_`, or `PUBLIC_` prefix for any secret. Redeploy after adding variables and after pushing API changes. Verify `/api/sync-check?last=0` and `/api/sync-data` on the deployed URL; without a token, these protected routes should return 401.

## Main query tables

- `bills`: one row per settled invoice, including table, waiter, subtotal, tax, total, payment method, and business date.
- `bill_items`: normalized line items linked to the invoice.
- `payments`: settled amount and payment method linked to the invoice.
- `active_orders` and `kitchen_tickets`: current service and KOT state.
- `menu_items`, `restaurant_tables`, `inventory_entries`, `accounting_entries`, `supplier_entries`, `excise_entries`, and `hotel_settings`: other operational records.
- `backups`: original JSON snapshot for restore and existing app synchronization.

All records are scoped by `hotel_id`. The server uses the secret key and calls the SQL function in one transaction. Bill and transaction history is merged by record ID before the shared snapshot is updated, so a device with an older cached snapshot cannot erase another device's settled bills. Each connected app checks Supabase's shared update timestamp and reloads the merged snapshot when another device saves. On its first shared sync, a device also uploads any bill or transaction rows that existed only in its local browser cache.

For multiple devices, every device must open the same hosted app URL, or the same computer's LAN address while on that network. A `localhost` URL points to each device itself and cannot share one server. If Supabase is unavailable, local browser and JSON backups remain, and the server reports that the cloud sync failed.

## Troubleshooting

- HTTP 404 from `/rest/v1/rpc/sync_hotelpro_snapshot`: run the updated `schema.sql` in the Supabase project configured in `.env`.
- HTTP 401/403: verify the project URL and server-only secret key, then restart `server.py`.
- A change appears locally but not in Supabase: check the server console for `Error saving to Supabase` and confirm the server was restarted after SQL setup.
