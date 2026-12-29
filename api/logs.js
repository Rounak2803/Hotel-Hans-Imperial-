/**
 * GET  /api/logs[?limit=50] — Read immutable audit logs from Firestore (manager/admin)
 * POST /api/logs            — Append a new immutable audit log entry attributed to the verified caller
 */

import {
  buildAuditLogWrite,
  commitWrites,
  getQueryParams,
  handleApiError,
  listDocuments,
  readJsonBody,
  requireVerifiedUser,
  resolveHotelId,
  resolveUserRole,
  sendJson
} from './_lib/firestore.js';

export default async function handler(req, res) {
  try {
    const user = await requireVerifiedUser(req);
    const hotelId = resolveHotelId(req);
    const role = await resolveUserRole(user, hotelId);

    if (req.method === 'GET') {
      const query = getQueryParams(req);
      const rawLimit = Number(query.limit);
      const maxDocs = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(rawLimit, 200) : 50;

      const logs = await listDocuments(`hotels/${hotelId}/audit_logs`, user.idToken, {
        pageSize: maxDocs,
        maxDocs
      });

      logs.sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));

      return sendJson(res, 200, {
        ok: true,
        hotelId,
        count: logs.length,
        logs
      });
    }

    if (req.method === 'POST') {
      const body = await readJsonBody(req);
      const action = typeof body?.action === 'string' ? body.action.trim() : '';
      const summary = typeof body?.summary === 'string' ? body.summary.trim() : '';
      if (!action || !summary) {
        return sendJson(res, 400, { error: 'Both action and summary are required.' });
      }

      const audit = buildAuditLogWrite({
        hotelId,
        user,
        role,
        action,
        entityType: body?.entityType || 'system',
        entityId: body?.entityId || '',
        summary,
        amount: body?.amount ?? null,
        date: body?.date || null
      });

      await commitWrites([audit.write], user.idToken);

      return sendJson(res, 201, {
        ok: true,
        hotelId,
        log: audit.data
      });
    }

    return sendJson(res, 405, { error: 'Method not allowed. Use GET or POST.' });
  } catch (err) {
    return handleApiError(res, err, 'Could not access or append audit logs.');
  }
}
