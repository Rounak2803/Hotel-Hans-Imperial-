/**
 * GET  /api/users — List all registered users (/users + /hotels/{hotelId}/members), admin only
 * POST /api/users — Assign, update, deactivate, or remove a user's role across /users and /hotels/{hotelId}/members, admin only
 */

import {
  buildAuditLogWrite,
  buildDeleteWrite,
  buildSetWrite,
  buildUpdateWrite,
  commitWrites,
  getDocument,
  handleApiError,
  isValidId,
  listDocuments,
  readJsonBody,
  requireVerifiedUser,
  resolveHotelId,
  resolveUserRole,
  safeStr,
  sendJson
} from './_lib/firestore.js';

const BOOTSTRAP_ADMIN_EMAIL = 'rounaksute@gmail.com';
const MEMBER_ROLES = new Set(['admin', 'manager', 'cashier', 'kitchen']);
const PROFILE_ROLES = new Set(['admin', 'manager', 'cashier', 'kitchen', 'staff']);

export default async function handler(req, res) {
  try {
    const user = await requireVerifiedUser(req);
    const hotelId = resolveHotelId(req);
    const callerRole = await resolveUserRole(user, hotelId);

    if (callerRole !== 'admin') {
      return sendJson(res, 403, { error: 'Only administrators can view or manage platform users and roles.' });
    }

    if (req.method === 'GET') {
      const [profiles, members] = await Promise.all([
        listDocuments('users', user.idToken, { maxDocs: 300 }).catch(() => []),
        listDocuments(`hotels/${hotelId}/members`, user.idToken, { maxDocs: 300 }).catch(() => [])
      ]);

      const mergedMap = new Map();

      for (const p of profiles) {
        const uid = String(p.uid || p._docId || '').trim();
        if (!uid) continue;
        const email = safeStr(p.email, 200, '').toLowerCase();
        const isBootstrap = email === BOOTSTRAP_ADMIN_EMAIL;
        mergedMap.set(uid, {
          uid,
          email,
          name: safeStr(p.displayName, 120, email || uid),
          profileRole: PROFILE_ROLES.has(p.role) ? p.role : 'staff',
          memberRole: isBootstrap ? 'admin' : null,
          role: isBootstrap ? 'admin' : (PROFILE_ROLES.has(p.role) ? p.role : 'staff'),
          active: isBootstrap ? true : false,
          authorized: isBootstrap ? true : false,
          isBootstrapAdmin: isBootstrap,
          hasProfile: true,
          updatedAt: p.updatedAt || p.createdAt || null
        });
      }

      for (const m of members) {
        const uid = String(m.uid || m._docId || '').trim();
        if (!uid) continue;
        const existing = mergedMap.get(uid);
        const email = safeStr(m.email || existing?.email, 200, '').toLowerCase();
        const isBootstrap = email === BOOTSTRAP_ADMIN_EMAIL;
        const memberRole = MEMBER_ROLES.has(m.role) ? m.role : 'cashier';
        mergedMap.set(uid, {
          uid,
          email,
          name: safeStr(m.name || existing?.name, 120, email || uid),
          profileRole: existing?.profileRole || memberRole,
          memberRole,
          role: isBootstrap ? 'admin' : memberRole,
          active: isBootstrap ? true : Boolean(m.active),
          authorized: isBootstrap ? true : Boolean(m.active),
          isBootstrapAdmin: isBootstrap,
          hasProfile: Boolean(existing?.hasProfile),
          updatedAt: m.updatedAt || existing?.updatedAt || m.createdAt || null
        });
      }

      const users = Array.from(mergedMap.values()).sort((a, b) => {
        if (a.isBootstrapAdmin !== b.isBootstrapAdmin) return a.isBootstrapAdmin ? -1 : 1;
        if (a.authorized !== b.authorized) return a.authorized ? -1 : 1;
        return String(a.name || a.email).localeCompare(String(b.name || b.email));
      });

      return sendJson(res, 200, {
        ok: true,
        hotelId,
        count: users.length,
        users
      });
    }

    if (req.method === 'POST') {
      const body = await readJsonBody(req);
      const action = String(body?.action || 'assign').trim().toLowerCase();
      const targetUid = String(body?.uid || '').trim();

      if (!isValidId(targetUid)) {
        return sendJson(res, 400, { error: 'Please provide a valid Firebase User UID.' });
      }

      const [existingProfile, existingMember] = await Promise.all([
        getDocument(`users/${targetUid}`, user.idToken).catch(() => null),
        getDocument(`hotels/${hotelId}/members/${targetUid}`, user.idToken).catch(() => null)
      ]);

      const email = safeStr(body?.email || existingMember?.email || existingProfile?.email, 200, '').toLowerCase();
      const name = safeStr(body?.name || existingMember?.name || existingProfile?.displayName || email || targetUid, 120, 'Staff User');
      const isBootstrapTarget = email === BOOTSTRAP_ADMIN_EMAIL;

      if (action === 'remove' || action === 'deactivate') {
        if (isBootstrapTarget) {
          return sendJson(res, 400, { error: 'The primary bootstrap admin account cannot be removed or disabled.' });
        }
        if (targetUid === user.uid) {
          return sendJson(res, 400, { error: 'You cannot remove or disable your own admin account.' });
        }

        const writes = [];
        if (action === 'remove') {
          if (existingMember) {
            writes.push(buildDeleteWrite(`hotels/${hotelId}/members/${targetUid}`));
          }
          if (existingProfile) {
            writes.push(buildUpdateWrite(`users/${targetUid}`, {
              role: 'staff'
            }, ['updatedAt']));
          }
        } else {
          if (existingMember) {
            writes.push(buildUpdateWrite(`hotels/${hotelId}/members/${targetUid}`, {
              email: safeStr(existingMember.email || email, 200, 'user@unknown'),
              name: safeStr(existingMember.name || name, 120, 'Staff User'),
              role: MEMBER_ROLES.has(existingMember.role) ? existingMember.role : 'cashier',
              active: false
            }, ['updatedAt']));
          }
          if (existingProfile) {
            writes.push(buildUpdateWrite(`users/${targetUid}`, {
              role: 'staff'
            }, ['updatedAt']));
          }
        }

        const audit = buildAuditLogWrite({
          hotelId,
          user,
          role: callerRole,
          action: action === 'remove' ? 'role_removed' : 'member_deactivated',
          entityType: 'member',
          entityId: targetUid,
          summary: `${action === 'remove' ? 'Removed access' : 'Deactivated access'} for ${email || targetUid}`
        });
        writes.push(audit.write);

        await commitWrites(writes, user.idToken);
        return sendJson(res, 200, { ok: true, uid: targetUid, action });
      }

      // Assign or update role
      if (!email || email.length < 3) {
        return sendJson(res, 400, { error: 'Please provide a valid email address for the user.' });
      }
      const nextRole = String(body?.role || 'cashier').trim().toLowerCase();
      if (!PROFILE_ROLES.has(nextRole)) {
        return sendJson(res, 400, { error: 'Invalid role selected.' });
      }
      if ((isBootstrapTarget || targetUid === user.uid) && nextRole !== 'admin') {
        return sendJson(res, 400, { error: 'You cannot demote the primary admin or your own active admin account.' });
      }

      const active = nextRole === 'staff' ? false : (body?.active !== false);
      const writes = [];

      if (nextRole === 'staff') {
        if (existingMember) {
          writes.push(buildUpdateWrite(`hotels/${hotelId}/members/${targetUid}`, {
            email,
            name,
            role: MEMBER_ROLES.has(existingMember.role) ? existingMember.role : 'cashier',
            active: false
          }, ['updatedAt']));
        }
      } else if (existingMember) {
        writes.push(buildUpdateWrite(`hotels/${hotelId}/members/${targetUid}`, {
          email,
          name,
          role: nextRole,
          active
        }, ['updatedAt']));
      } else {
        writes.push(buildSetWrite(`hotels/${hotelId}/members/${targetUid}`, {
          uid: targetUid,
          email,
          name,
          role: nextRole,
          active
        }, ['createdAt', 'updatedAt']));
      }

      if (existingProfile) {
        writes.push(buildUpdateWrite(`users/${targetUid}`, {
          email,
          displayName: name,
          role: active ? nextRole : 'staff'
        }, ['updatedAt']));
      }

      const audit = buildAuditLogWrite({
        hotelId,
        user,
        role: callerRole,
        action: existingMember ? 'role_updated' : 'role_assigned',
        entityType: 'member',
        entityId: targetUid,
        summary: `Set role of ${email} to ${nextRole} (${active ? 'active' : 'pending/disabled'})`
      });
      writes.push(audit.write);

      await commitWrites(writes, user.idToken);

      return sendJson(res, 200, {
        ok: true,
        hotelId,
        user: {
          uid: targetUid,
          email,
          name,
          role: nextRole,
          active,
          authorized: active && MEMBER_ROLES.has(nextRole)
        }
      });
    }

    return sendJson(res, 405, { error: 'Method not allowed. Use GET or POST.' });
  } catch (err) {
    return handleApiError(res, err, 'Could not load or update platform users and roles.');
  }
}
