/**
 * GET  /api/analytics[?date=YYYY-MM-DD] — Read persisted revenue/KPI totals (& optional daily summary)
 * POST /api/analytics                    — Recompute all-time totals & daily summaries from Firestore and persist them
 */

import {
  getDocument,
  getQueryParams,
  handleApiError,
  isValidDate,
  readJsonBody,
  recomputeAndPersistAnalytics,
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
      const dateParam = typeof query.date === 'string' ? query.date.trim() : '';

      const totals = await getDocument(`hotels/${hotelId}/analytics/totals`, user.idToken);
      let dailySummary = null;
      if (dateParam) {
        if (!isValidDate(dateParam)) {
          return sendJson(res, 400, { error: 'Invalid date parameter. Expected YYYY-MM-DD.' });
        }
        dailySummary = await getDocument(`hotels/${hotelId}/daily_summaries/${dateParam}`, user.idToken);
      }

      return sendJson(res, 200, {
        ok: true,
        hotelId,
        totals,
        dailySummary
      });
    }

    if (req.method === 'POST') {
      const body = await readJsonBody(req);
      const targetDate = typeof body?.date === 'string' && isValidDate(body.date.trim())
        ? body.date.trim()
        : null;

      const result = await recomputeAndPersistAnalytics({
        hotelId,
        user,
        role,
        targetDate
      });

      return sendJson(res, 200, {
        ok: true,
        hotelId,
        ...result
      });
    }

    return sendJson(res, 405, { error: 'Method not allowed. Use GET or POST.' });
  } catch (err) {
    return handleApiError(res, err, 'Could not load or recompute analytics.');
  }
}
