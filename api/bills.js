/**
 * GET  /api/bills[?date=YYYY-MM-DD] — List settled bills/invoices stored in Firestore
 * POST /api/bills                    — Atomically save a settled bill (+ optional ledger/excise/table updates + audit log)
 */

import {
  buildAuditLogWrite,
  buildDeleteWrite,
  buildSetWrite,
  buildUpdateWrite,
  commitWrites,
  getQueryParams,
  handleApiError,
  isValidDate,
  isValidId,
  listDocuments,
  readJsonBody,
  recomputeAndPersistAnalytics,
  requireVerifiedUser,
  resolveHotelId,
  resolveUserRole,
  safeDate,
  safeId,
  safeNonNegNum,
  safeStr,
  sanitizeLineItems,
  sendJson
} from './_lib/firestore.js';

function sanitizeBill(raw, actorUid) {
  const id = safeId(raw?.id, 'INV');
  const data = {
    id,
    tableId: safeStr(raw?.tableId, 64, ''),
    items: sanitizeLineItems(raw?.items, 200),
    subtotal: safeNonNegNum(raw?.subtotal, 0),
    tax: safeNonNegNum(raw?.tax, 0),
    total: safeNonNegNum(raw?.total, 0),
    paymentMode: safeStr(raw?.paymentMode, 40, 'Cash') || 'Cash',
    date: safeDate(raw?.date),
    createdBy: actorUid
  };
  if (raw?.waiter != null) data.waiter = safeStr(raw.waiter, 80, '');
  if (raw?.timestamp != null) data.timestamp = safeStr(raw.timestamp, 40, '');
  return { id, data };
}

function sanitizeLedgerEntry(raw, actorUid) {
  const id = safeId(raw?.id, 'T');
  return {
    id,
    data: {
      id,
      date: safeDate(raw?.date),
      description: safeStr(raw?.description, 300, 'Bill Settlement') || 'Bill Settlement',
      type: raw?.type === 'debit' ? 'debit' : 'credit',
      category: safeStr(raw?.category, 100, 'Sales') || 'Sales',
      amount: safeNonNegNum(raw?.amount, 0),
      createdBy: actorUid
    }
  };
}

function sanitizeExcise(raw, actorUid) {
  const id = safeId(raw?.id, 'E');
  const qtySold = safeNonNegNum(raw?.qtySold, 0);
  const rate = safeNonNegNum(raw?.rate, 0);
  const data = {
    id,
    date: safeDate(raw?.date),
    brandName: safeStr(raw?.brandName, 160, 'Brand') || 'Brand',
    qtySold,
    rate,
    totalSale: safeNonNegNum(raw?.totalSale, qtySold * rate),
    createdBy: actorUid
  };
  if (raw?.brandId != null) data.brandId = safeStr(raw.brandId, 80, '');
  return { id, data };
}

function sanitizeTableReset(raw) {
  const id = safeId(raw?.id, 'T');
  const allowedStatuses = new Set(['available', 'occupied', 'payment_due', 'reserved']);
  return {
    id,
    data: {
      id,
      number: safeStr(raw?.number, 80, `Table ${id}`),
      capacity: safeNonNegNum(raw?.capacity, 4),
      status: allowedStatuses.has(raw?.status) ? raw.status : 'available',
      waiter: safeStr(raw?.waiter, 80, ''),
      time: safeStr(raw?.time, 40, ''),
      amount: safeNonNegNum(raw?.amount, 0)
    }
  };
}

export default async function handler(req, res) {
  try {
    const user = await requireVerifiedUser(req);
    const hotelId = resolveHotelId(req);
    const role = await resolveUserRole(user, hotelId);

    if (req.method === 'GET') {
      const query = getQueryParams(req);
      const dateParam = typeof query.date === 'string' ? query.date.trim() : '';
      if (dateParam && !isValidDate(dateParam)) {
        return sendJson(res, 400, { error: 'Invalid date parameter. Expected YYYY-MM-DD.' });
      }

      const rawLimit = Number(query.limit);
      const maxDocs = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(rawLimit, 1000) : 500;
      const bills = await listDocuments(`hotels/${hotelId}/orders`, user.idToken, { maxDocs });

      const parseTsSec = (ts) => {
        const m = String(ts || '').trim().match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(am|pm)?$/i);
        if (!m) return -1;
        let h = parseInt(m[1], 10);
        const min = parseInt(m[2], 10);
        const sec = m[3] ? parseInt(m[3], 10) : 0;
        const mer = m[4] ? m[4].toLowerCase() : '';
        if (mer === 'pm' && h < 12) h += 12;
        if (mer === 'am' && h === 12) h = 0;
        return h * 3600 + min * 60 + sec;
      };
      const filtered = dateParam ? bills.filter((b) => b.date === dateParam) : bills;
      filtered.sort((a, b) => {
        const dateCmp = String(b.date || '').localeCompare(String(a.date || ''));
        if (dateCmp !== 0) return dateCmp;
        const secDiff = parseTsSec(b.timestamp) - parseTsSec(a.timestamp);
        if (secDiff !== 0) return secDiff;
        const createdCmp = String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
        if (createdCmp !== 0) return createdCmp;
        return String(b.id || '').localeCompare(String(a.id || ''), undefined, { numeric: true });
      });

      return sendJson(res, 200, {
        ok: true,
        hotelId,
        count: filtered.length,
        bills: filtered
      });
    }

    if (req.method === 'POST') {
      const body = await readJsonBody(req);
      if (!body || typeof body !== 'object' || !body.bill || typeof body.bill !== 'object') {
        return sendJson(res, 400, { error: 'Request must include a bill object.' });
      }

      const bill = sanitizeBill(body.bill, user.uid);
      const writes = [
        buildSetWrite(`hotels/${hotelId}/orders/${bill.id}`, bill.data, ['createdAt', 'updatedAt'])
      ];

      if (body.accounting && typeof body.accounting === 'object') {
        const ledger = sanitizeLedgerEntry(body.accounting, user.uid);
        writes.push(
          buildSetWrite(`hotels/${hotelId}/accounting/${ledger.id}`, ledger.data, ['createdAt', 'updatedAt'])
        );
      }

      if (Array.isArray(body.exciseEntries)) {
        for (const rawEx of body.exciseEntries.slice(0, 50)) {
          if (!rawEx || typeof rawEx !== 'object') continue;
          const ex = sanitizeExcise(rawEx, user.uid);
          writes.push(
            buildSetWrite(`hotels/${hotelId}/excise_closing/${ex.id}`, ex.data, ['createdAt', 'updatedAt'])
          );
        }
      }

      if (body.table && typeof body.table === 'object') {
        const tbl = sanitizeTableReset(body.table);
        writes.push(
          buildSetWrite(`hotels/${hotelId}/tables/${tbl.id}`, tbl.data, ['updatedAt'])
        );
      }

      const targetTableId = String(body.clearActiveTableId || bill.data.tableId || '').trim();
      if (body.clearActiveTableId && isValidId(String(body.clearActiveTableId))) {
        writes.push(buildDeleteWrite(`hotels/${hotelId}/active_orders/${String(body.clearActiveTableId)}`));
      }

      if (body.closeOpenKots !== false && targetTableId) {
        try {
          const allKots = await listDocuments(`hotels/${hotelId}/kots`, user.idToken, { maxDocs: 1000 });
          for (const kot of allKots) {
            const kotId = String(kot?.id || kot?._docId || '').trim();
            if (!kotId || !isValidId(kotId)) continue;
            const sameTable = String(kot?.tableId || '').trim() === targetTableId;
            const isOpen = kot?.status === 'pending' || kot?.status === 'cooking' || kot?.status === 'ready';
            if (sameTable && isOpen) {
              writes.push(buildUpdateWrite(`hotels/${hotelId}/kots/${kotId}`, { status: 'dispatched' }, ['updatedAt']));
            }
          }
        } catch (kotErr) {
          console.warn('[api/bills] Could not check open KOTs to close:', kotErr?.message || kotErr);
        }
      }

      const audit = buildAuditLogWrite({
        hotelId,
        user,
        role,
        action: 'bill_settled',
        entityType: 'order',
        entityId: bill.id,
        summary: `Bill ${bill.id} settled (${bill.data.paymentMode}) for ${bill.data.total.toFixed(2)}`,
        amount: bill.data.total,
        date: bill.data.date
      });
      writes.push(audit.write);

      await commitWrites(writes, user.idToken);

      let totals = null;
      if (body.recompute !== false) {
        try {
          const rollup = await recomputeAndPersistAnalytics({
            hotelId,
            user,
            role,
            targetDate: bill.data.date
          });
          totals = rollup.totals;
        } catch (rollupErr) {
          console.warn('[api/bills] Rollup refresh skipped:', rollupErr?.message || rollupErr);
        }
      }

      return sendJson(res, 201, {
        ok: true,
        hotelId,
        billId: bill.id,
        auditLogId: audit.id,
        totals
      });
    }

    return sendJson(res, 405, { error: 'Method not allowed. Use GET or POST.' });
  } catch (err) {
    return handleApiError(res, err, 'Could not process bill request.');
  }
}
