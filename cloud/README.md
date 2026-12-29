# HotelPro cloud backup storage

The billing app keeps an on-device browser copy for responsiveness and sends full application snapshots to the Supabase `backups` table through the local Python server. The Python server uses the secret key; it is never sent to the browser.

## Setup

1. Create or choose a Supabase project.
2. In its SQL Editor, run [`schema.sql`](schema.sql).
3. In the project dashboard, copy the Project URL and a Secret API key.
4. Set these values in the project-root `.env` file:

   ```dotenv
   SUPABASE_URL=https://your-project.supabase.co
   SUPABASE_SECRET_KEY=sb_secret_...
   SUPABASE_ENABLED=1
   HOTEL_ID=main
   ```

5. Check connectivity from the project root:

   ```powershell
   python cloud/check_connection.py
   ```

6. Start or restart the billing server:

   ```powershell
   python server.py
   ```

## Storage behavior

- The browser app posts a full snapshot to `/api/backup` after changes.
- The Python server keeps a local JSON mirror and upserts the snapshot into `backups`.
- On sync, the server reads the newest Supabase snapshot and falls back to the local mirror if Supabase is unavailable.
- `SUPABASE_SECRET_KEY` is server-only. Do not put it in browser code or an APK.

## Troubleshooting

- A `backups` check returning 404 means `schema.sql` has not been run in the project named by `SUPABASE_URL`.
- A 401 usually means the secret key does not belong to that project or was copied incorrectly.
- If the check passes but changes are not reaching Supabase, restart `server.py` so it reloads `.env`.
