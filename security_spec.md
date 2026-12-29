# Security Specification — Hotel Hans Imperial & Bar (Firebase Firestore)

## 1. Data Invariants
1. **Master Gate Isolation**: Every operational record lives under `/hotels/{hotelId}/...`. Access requires verified Firebase Auth (`email_verified == true`) plus either bootstrapped/marker admin status (`rounaksute@gmail.com` verified or `/admins/{uid}`) or active membership in `/hotels/{hotelId}/members/{uid}`.
2. **Role Hierarchy**:
   - `admin`: full control including `/hotels/{hotelId}/members/{memberUid}` and correcting immutable records.
   - `manager`: manage menu items, tables, settings, suppliers, inventory, accounting, excise, orders, active orders, and KOTs.
   - `cashier`: read menu/tables/settings/orders; manage active orders, settle bills (`orders`), update table status/amount/waiter/time, dispatch KOTs, add credit accounting entries and excise sale logs.
   - `kitchen`: read KOTs, tables, products; transition KOT status (`pending` → `cooking` → `ready` → `dispatched`).
3. **Immutable Bills & Terminal KOTs**: Once an invoice (`orders/{invoiceId}`) is created, non-admin users cannot edit or delete it. Once a KOT reaches `dispatched` or `cancelled`, non-admin users cannot mutate it.
4. **PII Isolation**: `/users/{uid}` is readable only by its owner (`uid == request.auth.uid`) or an admin. No blanket signed-in reads or list queries are allowed on `/users`.
5. **No Self-Escalation**: Creating `/users/{uid}` forbids self-assigning `admin`, `manager`, `cashier`, or `kitchen` roles (must start as `staff` unless verified admin). Updating `/users/{uid}` forbids changing `role` or `uid`.
6. **Temporal & Payload Integrity**: Every `createdAt` / `updatedAt` uses `request.time`. Every string and list enforces `.size()` bounds. Every document ID matches `^[a-zA-Z0-9_\-]+$` (<= 128 chars).

## 2. "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Bill Read**: `GET /hotels/main/orders/INV-100` with `auth: null` → `PERMISSION_DENIED`.
2. **Unverified Admin Email Spoof**: `GET /hotels/main/orders/INV-100` with `email: "rounaksute@gmail.com"`, `email_verified: false` → `PERMISSION_DENIED`.
3. **Self-Assigned Admin Profile**: `CREATE /users/user123` with `{ uid: "user123", email: "x@y.com", displayName: "Eve", role: "admin", createdAt: serverTime, updatedAt: serverTime }` → `PERMISSION_DENIED`.
4. **Profile Role Escalation Update**: `UPDATE /users/user123` changing `{ role: "admin", updatedAt: serverTime }` → `PERMISSION_DENIED`.
5. **Cross-User PII Read**: `GET /users/otherUid` by non-admin `user123` → `PERMISSION_DENIED`.
6. **ID Poisoning**: `CREATE /hotels/main/products/<1500-char-id>` → `PERMISSION_DENIED`.
7. **Shadow Field Injection on Bill**: `CREATE /hotels/main/orders/INV-999` adding `{ approvedByAdmin: true }` → `PERMISSION_DENIED`.
8. **Forged Bill Creator**: `CREATE /hotels/main/orders/INV-998` with `createdBy: "someone-else"` → `PERMISSION_DENIED`.
9. **Client Timestamp Spoofing**: `CREATE /hotels/main/orders/INV-997` with `createdAt: "2020-01-01T00:00:00Z"` → `PERMISSION_DENIED`.
10. **Settled Bill Tampering by Cashier**: `UPDATE /hotels/main/orders/INV-100` changing `total: 0` as `cashier` → `PERMISSION_DENIED`.
11. **Terminal KOT Mutation by Kitchen**: `UPDATE /hotels/main/kots/K100` (already `dispatched`) changing `status: "pending"` as `kitchen` → `PERMISSION_DENIED`.
12. **Unbounded Array Injection**: `CREATE /hotels/main/active_orders/1` with `items` containing 500 elements → `PERMISSION_DENIED`.
