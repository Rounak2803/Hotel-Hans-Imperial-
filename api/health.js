/**
 * GET /api/health
 * Public non-secret backend status metadata for Vercel & Express diagnostics.
 */

import { getDefaultHotelId, getFirebaseConfig, sendJson } from './_lib/firestore.js';

export default async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return sendJson(res, 405, { error: 'Method not allowed. Use GET.' });
  }

  const cfg = getFirebaseConfig();
  return sendJson(res, 200, {
    status: 'ok',
    backend: 'firebase',
    hotelId: getDefaultHotelId(),
    firebase: {
      configured: Boolean(cfg.projectId && cfg.firestoreDatabaseId),
      projectId: cfg.projectId || null,
      databaseId: cfg.firestoreDatabaseId || null
    },
    endpoints: [
      '/api/health',
      '/api/menu',
      '/api/users',
      '/api/analytics',
      '/api/bills',
      '/api/logs',
      '/api/summary'
    ]
  });
}
