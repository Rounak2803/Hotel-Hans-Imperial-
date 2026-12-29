/**
 * HOTELPRO — RIGHTS & ROLES MANAGEMENT (ADMIN ONLY)
 * Displays all registered users (Firebase Cloud or Local Demo accounts),
 * lets admins allot/reconfigure roles, and displays the permission matrix.
 */

const ROLE_OPTIONS = [
  { value: 'admin', label: 'Admin' },
  { value: 'manager', label: 'Manager' },
  { value: 'cashier', label: 'Cashier' },
  { value: 'kitchen', label: 'Kitchen' }
];

const ROLE_MATRIX = [
  { label: 'Rights and Roles', admin: true, manager: false, cashier: false, kitchen: false },
  { label: 'Dashboard', admin: true, manager: true, cashier: false, kitchen: false },
  { label: 'Billing & Order', admin: true, manager: true, cashier: true, kitchen: false },
  { label: 'Table Status', admin: true, manager: true, cashier: true, kitchen: false },
  { label: 'Kitchen Orders', admin: true, manager: true, cashier: false, kitchen: true },
  { label: 'Inventory Stock', admin: true, manager: true, cashier: false, kitchen: false },
  { label: 'Item Master', admin: true, manager: true, cashier: true, kitchen: false },
  { label: 'Supplier Ledger', admin: true, manager: true, cashier: false, kitchen: false },
  { label: 'Accounts Ledger', admin: true, manager: false, cashier: false, kitchen: false },
  { label: 'Excise FLR', admin: true, manager: true, cashier: false, kitchen: false },
  { label: 'Reports & Stats', admin: true, manager: true, cashier: true, kitchen: false },
  { label: 'Settings', admin: true, manager: true, cashier: false, kitchen: false }
];

function formatRoleBadge(role) {
  const r = String(role || 'staff').toLowerCase();
  if (r === 'admin') return 'badge-danger';
  if (r === 'manager') return 'badge-primary';
  if (r === 'cashier') return 'badge-success';
  if (r === 'kitchen') return 'badge-warning';
  return 'badge-secondary';
}

function isCloudAdminActive() {
  const status = window.firebaseSync?.getStatus ? window.firebaseSync.getStatus() : null;
  return Boolean(status && status.user && status.user.role === 'admin' && window.firebaseSync.isCloudActive?.());
}

function getLocalUsersList() {
  const raw = window.DB.get('users', []);
  return Array.isArray(raw) ? raw : [];
}

function saveLocalUsersList(users, summaryText) {
  window.DB.set('users', users, true);
  if (typeof window.DB.appendLocalAuditLog === 'function') {
    window.DB.appendLocalAuditLog('roles_updated', summaryText);
  }
}

const rolesPage = {
  _searchQuery: '',
  _cachedCloudUsers: [],

  render: (container) => {
    const isAdmin = window.STATE.currentUser && window.STATE.currentUser.role === 'admin';
    if (!isAdmin) {
      container.innerHTML = '';
      const card = document.createElement('div');
      card.className = 'card';
      const title = document.createElement('h3');
      title.className = 'card-title';
      title.textContent = 'Access Restricted';
      const p = document.createElement('p');
      p.style.cssText = 'color: var(--text-secondary); margin-top: 8px;';
      p.textContent = 'Only Admin accounts can view and configure Rights and Roles.';
      card.appendChild(title);
      card.appendChild(p);
      container.appendChild(card);
      return;
    }

    const cloudMode = isCloudAdminActive();

    container.innerHTML = `
      <div class="dashboard-grid" id="roles-kpi-grid">
        <div class="card stat-card">
          <div class="stat-info">
            <span class="stat-label">Registered Users</span>
            <span class="stat-val" id="roles-stat-total">0</span>
          </div>
        </div>
        <div class="card stat-card">
          <div class="stat-info">
            <span class="stat-label">Authorized Staff</span>
            <span class="stat-val" style="color: var(--success);" id="roles-stat-active">0</span>
          </div>
        </div>
        <div class="card stat-card">
          <div class="stat-info">
            <span class="stat-label">Pending Approval</span>
            <span class="stat-val" style="color: var(--warning);" id="roles-stat-pending">0</span>
          </div>
        </div>
        <div class="card stat-card">
          <div class="stat-info">
            <span class="stat-label">Administrators</span>
            <span class="stat-val" style="color: var(--primary);" id="roles-stat-admins">0</span>
          </div>
        </div>
      </div>

      <!-- Simple Pending Approvals / New Access Requests Block -->
      <div class="card" id="roles-pending-card" style="border-left: 4px solid var(--warning);">
        <div class="card-header" style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px;">
          <div>
            <h3 class="card-title" style="margin: 0;">Pending Approvals &amp; New Access Requests</h3>
            <p style="margin: 4px 0 0 0; font-size: 0.8rem; color: var(--text-secondary);">
              New Google sign-ups appear here until you approve them and allot a role.
            </p>
          </div>
          <span class="badge badge-warning" id="roles-pending-badge">0 Pending</span>
        </div>
        <div id="roles-pending-list" style="margin-top: 12px; display: flex; flex-direction: column; gap: 8px;">
          <div style="font-size: 0.84rem; color: var(--text-muted);">Checking for pending requests...</div>
        </div>
      </div>

      <div class="card">
        <div class="card-header" style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px;">
          <div>
            <h3 class="card-title" style="margin: 0;">Registered Users &amp; Role Allocation</h3>
            <p id="roles-mode-note" style="margin: 4px 0 0 0; font-size: 0.8rem; color: var(--text-secondary);">
              ${cloudMode
                ? 'Live Firebase directory: view all registered Google accounts and assign or update their roles.'
                : 'Local Demo directory: manage demo & local login accounts. Sign in with Google as Admin to manage Firebase cloud users.'}
            </p>
          </div>
          <div style="display: flex; gap: 8px; align-items: center; flex-wrap: wrap;">
            <input type="text" id="roles-search-input" placeholder="Search name, email, or UID..." value="" style="padding: 7px 12px; border: 1px solid var(--border); border-radius: var(--radius-sm); background: var(--bg-secondary); color: var(--text-primary); font-size: 0.85rem; flex: 1; min-width: 160px;">
            <button type="button" class="btn btn-outline btn-sm" id="btn-roles-refresh">Refresh List</button>
          </div>
        </div>

        <div class="table-container" style="margin-top: 14px; overflow-x: auto;">
          <table class="table" style="width: 100%; border-collapse: collapse;">
            <thead>
              <tr>
                <th>User</th>
                <th>Login / Email / UID</th>
                <th>Source</th>
                <th>Status</th>
                <th>Current Role</th>
                <th>Allot Role</th>
                <th style="text-align: right;">Actions</th>
              </tr>
            </thead>
            <tbody id="roles-users-tbody">
              <tr><td colspan="7" style="text-align: center; padding: 20px; color: var(--text-muted);">Loading registered users...</td></tr>
            </tbody>
          </table>
        </div>
      </div>

      <div class="responsive-two-col">
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">${cloudMode ? 'Allot Role by Firebase UID' : 'Register New User Account'}</h3>
          </div>
          <form id="roles-add-form" style="display: flex; flex-direction: column; gap: 12px; margin-top: 12px;">
            ${cloudMode ? `
              <div class="form-group">
                <label for="roles-add-uid">Firebase User UID</label>
                <input type="text" id="roles-add-uid" required placeholder="Paste Firebase Auth UID">
              </div>
              <div class="form-group">
                <label for="roles-add-email">Google Email</label>
                <input type="email" id="roles-add-email" required placeholder="staff@example.com">
              </div>
              <div class="form-group">
                <label for="roles-add-name">Full Name</label>
                <input type="text" id="roles-add-name" required placeholder="e.g. Rajesh Patil">
              </div>
            ` : `
              <div class="form-group">
                <label for="roles-add-name">Full Name</label>
                <input type="text" id="roles-add-name" required placeholder="e.g. Rajesh Patil">
              </div>
              <div class="form-row">
                <div class="form-group">
                  <label for="roles-add-username">Username</label>
                  <input type="text" id="roles-add-username" required placeholder="e.g. rajesh">
                </div>
                <div class="form-group">
                  <label for="roles-add-password">Password</label>
                  <input type="password" id="roles-add-password" required placeholder="Enter password">
                </div>
              </div>
            `}
            <div class="form-group">
              <label for="roles-add-role">Allot Role</label>
              <select id="roles-add-role">
                <option value="manager">Manager</option>
                <option value="cashier">Cashier</option>
                <option value="kitchen">Kitchen</option>
                <option value="admin">Admin</option>
              </select>
            </div>
            <button type="submit" class="btn btn-primary">${cloudMode ? 'Allot Role & Authorize' : 'Add User & Allot Role'}</button>
          </form>
        </div>

        <div class="card">
          <div class="card-header">
            <h3 class="card-title">Role Rights &amp; Module Matrix</h3>
          </div>
          <div class="table-container" style="margin-top: 12px; overflow-x: auto;">
            <table class="table" style="width: 100%; border-collapse: collapse; font-size: 0.82rem;">
              <thead>
                <tr>
                  <th>Module</th>
                  <th style="text-align: center;">Admin</th>
                  <th style="text-align: center;">Manager</th>
                  <th style="text-align: center;">Cashier</th>
                  <th style="text-align: center;">Kitchen</th>
                </tr>
              </thead>
              <tbody>
                ${ROLE_MATRIX.map((row) => `
                  <tr>
                    <td style="font-weight: 600;">${row.label}</td>
                    <td style="text-align: center; color: ${row.admin ? 'var(--success)' : 'var(--text-muted)'};">${row.admin ? 'Yes' : '—'}</td>
                    <td style="text-align: center; color: ${row.manager ? 'var(--success)' : 'var(--text-muted)'};">${row.manager ? 'Yes' : '—'}</td>
                    <td style="text-align: center; color: ${row.cashier ? 'var(--success)' : 'var(--text-muted)'};">${row.cashier ? 'Yes' : '—'}</td>
                    <td style="text-align: center; color: ${row.kitchen ? 'var(--success)' : 'var(--text-muted)'};">${row.kitchen ? 'Yes' : '—'}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    const searchInput = document.getElementById('roles-search-input');
    if (searchInput) {
      searchInput.value = rolesPage._searchQuery;
      searchInput.addEventListener('input', (e) => {
        rolesPage._searchQuery = e.target.value || '';
        rolesPage.renderRows(cloudMode ? rolesPage._cachedCloudUsers : rolesPage.mapLocalUsers(), cloudMode);
      });
    }

    const refreshBtn = document.getElementById('btn-roles-refresh');
    if (refreshBtn) {
      refreshBtn.addEventListener('click', () => rolesPage.loadUsers(container));
    }

    const addForm = document.getElementById('roles-add-form');
    if (addForm) {
      addForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const role = document.getElementById('roles-add-role').value;
        const name = (document.getElementById('roles-add-name').value || '').trim();

        if (cloudMode) {
          const uid = (document.getElementById('roles-add-uid').value || '').trim();
          const email = (document.getElementById('roles-add-email').value || '').trim().toLowerCase();
          if (!uid || !email || !name) {
            utils.showToast('Please enter UID, email, and name.', 'warning');
            return;
          }
          try {
            await window.firebaseSync.assignUserRole({
              action: 'assign',
              uid,
              email,
              name,
              role,
              active: true
            });
            utils.showToast(`Allotted ${role.toUpperCase()} role to ${email}.`, 'success');
            addForm.reset();
            rolesPage.loadUsers(container);
          } catch (err) {
            utils.showToast(err.message || 'Could not allot role.', 'error');
          }
        } else {
          const username = (document.getElementById('roles-add-username').value || '').trim();
          const password = (document.getElementById('roles-add-password').value || '').trim();
          if (!username || !password || !name) {
            utils.showToast('Please enter name, username, and password.', 'warning');
            return;
          }
          const users = getLocalUsersList();
          if (users.some((u) => String(u.username || '').toLowerCase() === username.toLowerCase())) {
            utils.showToast(`Username "${username}" already exists.`, 'warning');
            return;
          }
          users.push({ username, password, name, role });
          saveLocalUsersList(users, `Added user ${username} with role ${role}`);
          utils.showToast(`Added ${name} (${username}) as ${role.toUpperCase()}.`, 'success');
          addForm.reset();
          rolesPage.loadUsers(container);
        }
      });
    }

    rolesPage.loadUsers(container);

    // Keep Rights and Roles live-updated when Firebase finishes connecting or a new user signs up
    if (window._rolesSyncHandler) {
      window.removeEventListener('hotelpro:sync-status', window._rolesSyncHandler);
    }
    if (window._rolesUsersHandler) {
      window.removeEventListener('hotelpro:users-updated', window._rolesUsersHandler);
    }
    let lastCloudState = cloudMode;
    window._rolesSyncHandler = () => {
      if (window.STATE.activeTab !== 'roles') return;
      const nowCloud = isCloudAdminActive();
      if (nowCloud !== lastCloudState) {
        lastCloudState = nowCloud;
        const area = document.getElementById('main-content-area');
        if (area) rolesPage.render(area);
      }
    };
    window._rolesUsersHandler = (e) => {
      if (window.STATE.activeTab !== 'roles' || !isCloudAdminActive()) return;
      const liveUsers = Array.isArray(e?.detail) ? e.detail : [];
      rolesPage._cachedCloudUsers = liveUsers.map((u) => ({
        ...u,
        source: u.hasProfile ? 'Firebase User' : 'Pre-Authorized'
      }));
      rolesPage.updateKpis(rolesPage._cachedCloudUsers);
      rolesPage.renderPendingBlock(rolesPage._cachedCloudUsers, true, container);
      rolesPage.renderRows(rolesPage._cachedCloudUsers, true, container);
    };
    window.addEventListener('hotelpro:sync-status', window._rolesSyncHandler);
    window.addEventListener('hotelpro:users-updated', window._rolesUsersHandler);
  },

  mapLocalUsers: () => {
    const currentUsername = String(window.STATE.currentUser?.username || '').toLowerCase();
    return getLocalUsersList().map((u) => ({
      uid: '',
      username: u.username,
      email: u.username,
      name: u.name || u.username,
      role: u.role || 'cashier',
      active: true,
      authorized: true,
      isCurrent: String(u.username || '').toLowerCase() === currentUsername,
      isBootstrapAdmin: String(u.username || '').toLowerCase() === 'admin',
      source: 'Local Account'
    }));
  },

  loadUsers: async (container) => {
    const cloudMode = isCloudAdminActive();
    if (!cloudMode) {
      const localList = rolesPage.mapLocalUsers();
      rolesPage.updateKpis(localList);
      rolesPage.renderPendingBlock(localList, false, container);
      rolesPage.renderRows(localList, false, container);
      return;
    }

    // Paint live cached list instantly while fetching fresh /api/users snapshot
    const cached = window.firebaseSync?.getCachedRegisteredUsers ? window.firebaseSync.getCachedRegisteredUsers() : [];
    if (Array.isArray(cached) && cached.length > 0) {
      rolesPage._cachedCloudUsers = cached.map((u) => ({
        ...u,
        source: u.hasProfile ? 'Firebase User' : 'Pre-Authorized'
      }));
      rolesPage.updateKpis(rolesPage._cachedCloudUsers);
      rolesPage.renderPendingBlock(rolesPage._cachedCloudUsers, true, container);
      rolesPage.renderRows(rolesPage._cachedCloudUsers, true, container);
    }

    try {
      const users = await window.firebaseSync.listRegisteredUsers();
      rolesPage._cachedCloudUsers = users.map((u) => ({
        ...u,
        source: u.hasProfile ? 'Firebase User' : 'Pre-Authorized'
      }));
      rolesPage.updateKpis(rolesPage._cachedCloudUsers);
      rolesPage.renderPendingBlock(rolesPage._cachedCloudUsers, true, container);
      rolesPage.renderRows(rolesPage._cachedCloudUsers, true, container);
    } catch (err) {
      const pendingEl = document.getElementById('roles-pending-list');
      if (pendingEl && (!rolesPage._cachedCloudUsers || rolesPage._cachedCloudUsers.length === 0)) {
        pendingEl.textContent = err.message || 'Could not load pending access requests.';
      }
      const tbody = document.getElementById('roles-users-tbody');
      if (tbody && (!rolesPage._cachedCloudUsers || rolesPage._cachedCloudUsers.length === 0)) {
        tbody.innerHTML = '';
        const tr = document.createElement('tr');
        const td = document.createElement('td');
        td.colSpan = 7;
        td.style.cssText = 'text-align:center;padding:20px;color:var(--danger);';
        td.textContent = err.message || 'Could not load registered Firebase users.';
        tr.appendChild(td);
        tbody.appendChild(tr);
      }
    }
  },

  renderPendingBlock: (users, cloudMode, container) => {
    const listEl = document.getElementById('roles-pending-list');
    const badgeEl = document.getElementById('roles-pending-badge');
    if (!listEl) return;
    listEl.innerHTML = '';

    const pendingUsers = (Array.isArray(users) ? users : []).filter((u) => !u.authorized && !u.isBootstrapAdmin);
    if (badgeEl) {
      badgeEl.textContent = `${pendingUsers.length} Pending`;
      badgeEl.className = `badge ${pendingUsers.length > 0 ? 'badge-warning' : 'badge-success'}`;
    }

    if (!cloudMode && pendingUsers.length === 0) {
      const note = document.createElement('div');
      note.style.cssText = 'font-size:0.84rem;color:var(--text-muted);padding:4px 0;';
      note.textContent = 'Sign in with Google as Admin to view and approve live Firebase sign-up requests.';
      listEl.appendChild(note);
      return;
    }

    if (pendingUsers.length === 0) {
      const note = document.createElement('div');
      note.style.cssText = 'font-size:0.84rem;color:var(--text-muted);padding:4px 0;';
      note.textContent = 'No pending access requests right now. New Google sign-ups appear here automatically.';
      listEl.appendChild(note);
      return;
    }

    pendingUsers.forEach((u) => {
      const row = document.createElement('div');
      row.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;padding:10px 12px;background:var(--surface-hover);border:1px solid var(--border);border-radius:var(--radius-sm);';

      const info = document.createElement('div');
      info.style.cssText = 'display:flex;flex-direction:column;gap:2px;min-width:0;flex:1 1 180px;word-break:break-word;';
      const nameEl = document.createElement('div');
      nameEl.style.fontWeight = '700';
      nameEl.textContent = u.name || u.email || u.uid;
      const emailEl = document.createElement('div');
      emailEl.style.cssText = 'font-size:0.82rem;color:var(--text-secondary);';
      emailEl.textContent = u.email || '—';
      const uidEl = document.createElement('div');
      uidEl.style.cssText = 'font-size:0.7rem;color:var(--text-muted);font-family:monospace;';
      uidEl.textContent = u.uid ? `UID: ${u.uid}` : '';
      info.appendChild(nameEl);
      info.appendChild(emailEl);
      if (u.uid) info.appendChild(uidEl);

      const controls = document.createElement('div');
      controls.style.cssText = 'display:flex;align-items:center;gap:8px;flex-wrap:wrap;';

      const select = document.createElement('select');
      select.style.cssText = 'padding:6px 10px;border:1px solid var(--border);border-radius:var(--radius-sm);background:var(--bg-secondary);color:var(--text-primary);font-size:0.82rem;';
      ROLE_OPTIONS.forEach((opt) => {
        const o = document.createElement('option');
        o.value = opt.value;
        o.textContent = opt.label;
        if (opt.value === 'cashier') o.selected = true;
        select.appendChild(o);
      });

      const approveBtn = document.createElement('button');
      approveBtn.type = 'button';
      approveBtn.className = 'btn btn-primary btn-sm';
      approveBtn.textContent = 'Approve & Allot Role';
      approveBtn.addEventListener('click', async () => {
        const chosenRole = select.value;
        approveBtn.disabled = true;
        try {
          await window.firebaseSync.assignUserRole({
            action: 'assign',
            uid: u.uid,
            email: u.email,
            name: u.name,
            role: chosenRole,
            active: true
          });
          utils.showToast(`Approved ${u.email} as ${chosenRole.toUpperCase()}!`, 'success');
          rolesPage.loadUsers(container || document.getElementById('main-content-area'));
        } catch (err) {
          utils.showToast(err.message || 'Could not approve user.', 'error');
          approveBtn.disabled = false;
        }
      });

      const rejectBtn = document.createElement('button');
      rejectBtn.type = 'button';
      rejectBtn.className = 'btn btn-outline btn-sm';
      rejectBtn.textContent = 'Reject';
      rejectBtn.addEventListener('click', () => {
        utils.confirm(
          'Reject Access Request?',
          `Remove pending access request for ${u.name || u.email}?`,
          async () => {
            try {
              await window.firebaseSync.assignUserRole({
                action: 'remove',
                uid: u.uid,
                email: u.email,
                name: u.name
              });
              utils.showToast(`Removed request for ${u.email}.`, 'info');
              rolesPage.loadUsers(container || document.getElementById('main-content-area'));
            } catch (err) {
              utils.showToast(err.message || 'Could not reject request.', 'error');
            }
          }
        );
      });

      controls.appendChild(select);
      controls.appendChild(approveBtn);
      controls.appendChild(rejectBtn);

      row.appendChild(info);
      row.appendChild(controls);
      listEl.appendChild(row);
    });
  },

  updateKpis: (users) => {
    const total = users.length;
    const active = users.filter((u) => u.authorized).length;
    const pending = users.filter((u) => !u.authorized).length;
    const admins = users.filter((u) => u.authorized && u.role === 'admin').length;

    const setTxt = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = String(val);
    };
    setTxt('roles-stat-total', total);
    setTxt('roles-stat-active', active);
    setTxt('roles-stat-pending', pending);
    setTxt('roles-stat-admins', admins);
  },

  renderRows: (users, cloudMode, container) => {
    const tbody = document.getElementById('roles-users-tbody');
    if (!tbody) return;
    tbody.innerHTML = '';

    const q = (rolesPage._searchQuery || '').trim().toLowerCase();
    const filtered = users.filter((u) => {
      if (!q) return true;
      return (
        String(u.name || '').toLowerCase().includes(q) ||
        String(u.email || '').toLowerCase().includes(q) ||
        String(u.username || '').toLowerCase().includes(q) ||
        String(u.uid || '').toLowerCase().includes(q) ||
        String(u.role || '').toLowerCase().includes(q)
      );
    });

    if (!filtered.length) {
      const tr = document.createElement('tr');
      const td = document.createElement('td');
      td.colSpan = 7;
      td.style.cssText = 'text-align:center;padding:20px;color:var(--text-muted);';
      td.textContent = q ? 'No users match your search.' : 'No registered users found yet.';
      tr.appendChild(td);
      tbody.appendChild(tr);
      return;
    }

    const activeCloudUid = window.firebaseSync?.getStatus?.()?.user?.uid || '';

    filtered.forEach((u) => {
      const tr = document.createElement('tr');
      const isSelf = cloudMode ? (u.uid && u.uid === activeCloudUid) : Boolean(u.isCurrent);
      const isProtected = Boolean(u.isBootstrapAdmin || isSelf);

      // Name cell
      const tdName = document.createElement('td');
      tdName.style.fontWeight = '600';
      tdName.textContent = u.name || u.email || u.username;
      tr.appendChild(tdName);

      // Login / Email / UID cell
      const tdId = document.createElement('td');
      const emailDiv = document.createElement('div');
      emailDiv.style.fontSize = '0.84rem';
      emailDiv.textContent = u.email || u.username || '—';
      tdId.appendChild(emailDiv);
      if (cloudMode && u.uid) {
        const uidDiv = document.createElement('div');
        uidDiv.style.cssText = 'font-size:0.72rem;color:var(--text-muted);font-family:monospace;';
        uidDiv.textContent = `UID: ${u.uid}`;
        tdId.appendChild(uidDiv);
      }
      tr.appendChild(tdId);

      // Source cell
      const tdSource = document.createElement('td');
      tdSource.style.fontSize = '0.8rem';
      tdSource.style.color = 'var(--text-secondary)';
      tdSource.textContent = u.source || (cloudMode ? 'Firebase' : 'Local');
      tr.appendChild(tdSource);

      // Status cell
      const tdStatus = document.createElement('td');
      const statusBadge = document.createElement('span');
      statusBadge.className = `badge ${u.authorized ? 'badge-success' : 'badge-warning'}`;
      statusBadge.textContent = u.authorized ? 'Active' : 'Pending Approval';
      tdStatus.appendChild(statusBadge);
      tr.appendChild(tdStatus);

      // Current Role badge cell
      const tdCurRole = document.createElement('td');
      const roleBadge = document.createElement('span');
      roleBadge.className = `badge ${formatRoleBadge(u.role)}`;
      roleBadge.textContent = String(u.role || 'staff').toUpperCase();
      tdCurRole.appendChild(roleBadge);
      tr.appendChild(tdCurRole);

      // Role selector cell
      const tdSelect = document.createElement('td');
      const select = document.createElement('select');
      select.style.cssText = 'padding:5px 8px;border:1px solid var(--border);border-radius:var(--radius-sm);background:var(--bg-secondary);color:var(--text-primary);font-size:0.82rem;';
      ROLE_OPTIONS.forEach((opt) => {
        const o = document.createElement('option');
        o.value = opt.value;
        o.textContent = opt.label;
        if (u.role === opt.value || (u.role === 'staff' && opt.value === 'cashier')) {
          o.selected = true;
        }
        select.appendChild(o);
      });
      if (isProtected) {
        select.disabled = true;
        select.title = 'Primary admin and your active admin session cannot be demoted.';
      }
      tdSelect.appendChild(select);
      tr.appendChild(tdSelect);

      // Action buttons cell
      const tdActions = document.createElement('td');
      tdActions.style.cssText = 'text-align:right;white-space:nowrap;';

      const saveBtn = document.createElement('button');
      saveBtn.type = 'button';
      saveBtn.className = 'btn btn-primary btn-sm';
      saveBtn.style.marginRight = '6px';
      saveBtn.textContent = u.authorized ? 'Update Role' : 'Allot Role';
      if (isProtected) {
        saveBtn.disabled = true;
      } else {
        saveBtn.addEventListener('click', async () => {
          const nextRole = select.value;
          saveBtn.disabled = true;
          try {
            if (cloudMode) {
              await window.firebaseSync.assignUserRole({
                action: 'assign',
                uid: u.uid,
                email: u.email,
                name: u.name,
                role: nextRole,
                active: true
              });
              utils.showToast(`Allotted ${nextRole.toUpperCase()} role to ${u.email}.`, 'success');
            } else {
              const localUsers = getLocalUsersList();
              const target = localUsers.find((lu) => String(lu.username || '').toLowerCase() === String(u.username || '').toLowerCase());
              if (target) {
                target.role = nextRole;
                saveLocalUsersList(localUsers, `Changed ${target.username} role to ${nextRole}`);
                utils.showToast(`Updated ${target.name || target.username} to ${nextRole.toUpperCase()}.`, 'success');
              }
            }
            rolesPage.loadUsers(container || document.getElementById('main-content-area'));
          } catch (err) {
            utils.showToast(err.message || 'Could not update role.', 'error');
            saveBtn.disabled = false;
          }
        });
      }
      tdActions.appendChild(saveBtn);

      if (!isProtected) {
        const rmBtn = document.createElement('button');
        rmBtn.type = 'button';
        rmBtn.className = 'btn btn-outline btn-sm';
        rmBtn.textContent = cloudMode ? (u.authorized ? 'Revoke' : 'Remove') : 'Delete';
        rmBtn.addEventListener('click', () => {
          utils.confirm(
            cloudMode ? 'Revoke User Access?' : 'Delete User Account?',
            `Remove platform access for ${u.name || u.email || u.username}?`,
            async () => {
              try {
                if (cloudMode) {
                  await window.firebaseSync.assignUserRole({
                    action: 'remove',
                    uid: u.uid,
                    email: u.email,
                    name: u.name
                  });
                  utils.showToast(`Access removed for ${u.email}.`, 'info');
                } else {
                  const localUsers = getLocalUsersList().filter(
                    (lu) => String(lu.username || '').toLowerCase() !== String(u.username || '').toLowerCase()
                  );
                  saveLocalUsersList(localUsers, `Deleted local user ${u.username}`);
                  utils.showToast(`Deleted user ${u.username}.`, 'info');
                }
                rolesPage.loadUsers(container || document.getElementById('main-content-area'));
              } catch (err) {
                utils.showToast(err.message || 'Could not remove user.', 'error');
              }
            }
          );
        });
        tdActions.appendChild(rmBtn);
      }

      tr.appendChild(tdActions);
      tbody.appendChild(tr);
    });
  }
};

window.rolesPage = rolesPage;
