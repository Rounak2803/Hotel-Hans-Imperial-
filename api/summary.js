/**
 * GET  /api/summary — Fetch all-time analytics/totals and stored daily_summaries
 * POST /api/summary — Recompute and persist all daily_summaries and analytics/totals from Firestore
 */

import {
  getDocument,
  handleApiError,
  listDocuments,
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
      const [totals, dailySummaries] = await Promise.all([
        getDocument(`hotels/${hotelId}/analytics/totals`, user.idToken),
        listDocuments(`hotels/${hotelId}/daily_summaries`, user.idToken, { maxDocs: 366 })
      ]);

      dailySummaries.sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));

      return sendJson(res, 200, {
        ok: true,
        hotelId,
        totals,
        count: dailySummaries.length,
        dailySummaries
      });
    }

    if (req.method === 'POST') {
      const result = await recomputeAndPersistAnalytics({
        hotelId,
        user,
        role,
        targetDate: null
      });

      return sendJson(res, 200, {
        ok: true,
        hotelId,
        ...result
      });
    }

    return sendJson(res, 405, { error: 'Method not allowed. Use GET or POST.' });
  } catch (err) {
    return handleApiError(res, err, 'Could not fetch or rebuild daily summaries.');
  }
}
