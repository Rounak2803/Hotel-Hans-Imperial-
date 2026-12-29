/**
 * GET  /api/menu — Return the universal 162-item Hotel Hans Imperial default menu (data/default-menu.json)
 * POST /api/menu — Merge any missing universal menu items into Firestore hotels/{hotelId}/products (admin/manager)
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildAuditLogWrite,
  buildSetWrite,
  commitWrites,
  handleApiError,
  listDocuments,
  requireVerifiedUser,
  resolveHotelId,
  resolveUserRole,
  safeId,
  safeNonNegNum,
  safeStr,
  sendJson
} from './_lib/firestore.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let _cachedMenu = null;

function loadUniversalMenu() {
  if (_cachedMenu) return _cachedMenu;
  const candidates = [
    path.resolve(__dirname, '..', 'data', 'default-menu.json'),
    path.resolve(process.cwd(), 'data', 'default-menu.json'),
    path.resolve(process.cwd(), 'public', 'data', 'default-menu.json')
  ];
  for (const menuPath of candidates) {
    if (fs.existsSync(menuPath)) {
      _cachedMenu = JSON.parse(fs.readFileSync(menuPath, 'utf-8'));
      return _cachedMenu;
    }
  }
  throw Object.assign(new Error('Universal menu file (data/default-menu.json) not found.'), { statusCode: 404 });
}

function sanitizeCatalogItem(raw) {
  const id = safeId(raw?.id, 'P');
  const data = {
    id,
    name: safeStr(raw?.name, 160, 'Unnamed Item'),
    category: safeStr(raw?.category, 80, 'General'),
    price: safeNonNegNum(raw?.price, 0),
    isBar: Boolean(raw?.isBar),
    stock: safeNonNegNum(raw?.stock, 0)
  };
  if (raw?.emoji != null) data.emoji = safeStr(raw.emoji, 16);
  if (raw?.type != null) data.type = safeStr(raw.type, 40);
  if (raw?.counterStock !== undefined) data.counterStock = safeNonNegNum(raw.counterStock, 0);
  if (raw?.unit != null) data.unit = safeStr(raw.unit, 40);
  if (raw?.bottleSizeMl !== undefined) data.bottleSizeMl = safeNonNegNum(raw.bottleSizeMl, 750);
  if (raw?.pegPrice30ml !== undefined) data.pegPrice30ml = safeNonNegNum(raw.pegPrice30ml, 0);
  if (raw?.pegPrice60ml !== undefined) data.pegPrice60ml = safeNonNegNum(raw.pegPrice60ml, 0);
  if (raw?.pegPrice90ml !== undefined) data.pegPrice90ml = safeNonNegNum(raw.pegPrice90ml, 0);
  if (raw?.pegPrice180ml !== undefined) data.pegPrice180ml = safeNonNegNum(raw.pegPrice180ml, 0);
  return { id, data };
}

export default async function handler(req, res) {
  try {
    if (req.method === 'GET' || req.method === 'HEAD') {
      const menu = loadUniversalMenu();
      return sendJson(res, 200, menu);
    }

    if (req.method === 'POST') {
      const user = await requireVerifiedUser(req);
      const hotelId = resolveHotelId(req);
      const role = await resolveUserRole(user, hotelId);
      if (role !== 'admin' && role !== 'manager') {
        return sendJson(res, 403, { error: 'Only admin or manager accounts can seed the universal menu into Firestore.' });
      }

      const menu = loadUniversalMenu();
      const existing = await listDocuments(`hotels/${hotelId}/products`, user.idToken, { maxDocs: 1000 });
      const existingIds = new Set(existing.map((p) => String(p.id || p._docId)));

      const writes = [];
      let added = 0;
      for (const raw of menu.items) {
        const clean = sanitizeCatalogItem(raw);
        if (existingIds.has(clean.id)) continue;
        writes.push(buildSetWrite(`hotels/${hotelId}/products/${clean.id}`, clean.data, ['updatedAt']));
        added += 1;
      }

      if (writes.length > 0) {
        const audit = buildAuditLogWrite({
          hotelId,
          user,
          role,
          action: 'universal_menu_seeded',
          entityType: 'products',
          entityId: hotelId,
          summary: `Seeded ${added} universal menu item(s) from data/default-menu.json`
        });
        writes.push(audit.write);
        await commitWrites(writes, user.idToken);
      }

      return sendJson(res, 200, {
        ok: true,
        hotelId,
        totalCatalogItems: menu.items.length,
        existingCount: existing.length,
        added
      });
    }

    return sendJson(res, 405, { error: 'Method not allowed. Use GET or POST.' });
  } catch (err) {
    return handleApiError(res, err, 'Could not load or seed the universal menu.');
  }
}
