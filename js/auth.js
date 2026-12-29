/**
 * HOTELPRO AUTHENTICATION MODULE
 */

const auth = {
  getToken: () => '',

  // Cloud Sign-In via Firebase Google Authentication
  loginWithGoogle: async () => {
    try {
      if (!window.firebaseSync || typeof window.firebaseSync.signInWithGoogle !== 'function') {
        throw new Error('Firebase is still loading. Please try again in a moment.');
      }
      const res = await window.firebaseSync.signInWithGoogle();
      auth.updatePendingApprovalUI();
      if (res && res.allowed === false) {
        if (window.utils && typeof window.utils.showToast === 'function') {
          window.utils.showToast(
            'Your access request is still pending admin approval.',
            'warning'
          );
        }
        return false;
      }
      if (window.utils && typeof window.utils.showToast === 'function') {
        window.utils.showToast('Signed in with Google! Syncing with Firebase...', 'success');
      }
      return true;
    } catch (err) {
      if (window.utils && typeof window.utils.showToast === 'function') {
        window.utils.showToast(err.message || 'Google sign-in failed.', 'error');
      }
      return false;
    }
  },

  checkApprovalStatus: async () => {
    try {
      if (!window.firebaseSync || typeof window.firebaseSync.checkApprovalNow !== 'function') {
        throw new Error('Firebase is still loading.');
      }
      const res = await window.firebaseSync.checkApprovalNow();
      auth.updatePendingApprovalUI();
      if (window.utils && typeof window.utils.showToast === 'function') {
        window.utils.showToast(
          res.allowed
            ? (res.message || 'Access approved!')
            : 'Your access request is still pending admin approval.',
          res.allowed ? 'success' : 'warning'
        );
      }
    } catch (err) {
      if (window.utils && typeof window.utils.showToast === 'function') {
        window.utils.showToast(err.message || 'Could not check approval status.', 'error');
      }
    }
  },

  updatePendingApprovalUI: () => {
    const panel = document.getElementById('pending-approval-panel');
    if (!panel) return;
    const status = window.firebaseSync?.getStatus ? window.firebaseSync.getStatus() : null;
    if (status && status.state === 'pending_approval' && status.user) {
      panel.classList.remove('hidden');
      const txtEl = document.getElementById('pending-approval-text');
      const emailEl = document.getElementById('pending-approval-email');
      const uidEl = document.getElementById('pending-approval-uid');
      if (txtEl) {
        txtEl.textContent = 'Your access request is still pending. Once the admin approves your account and allots a role in Rights and Roles, you will automatically get access to the portal.';
      }
      if (emailEl) emailEl.textContent = `Account: ${status.user.email || '—'}`;
      if (uidEl) uidEl.textContent = `UID: ${status.user.uid || '—'}`;
    } else {
      panel.classList.add('hidden');
    }
  },

  // Offline/local demo login fallback
  login: async (username, password) => {
    const cleanUsername = (username || '').trim();
    const cleanPassword = (password || '').trim();

    if (!cleanUsername || !cleanPassword) {
      if (window.utils && typeof window.utils.showToast === 'function') {
        window.utils.showToast('Please enter both username and password!', 'warning');
      }
      return false;
    }

    let users = window.DB.get('users', null);
    if (!users || !Array.isArray(users) || users.length === 0) {
      users = [
        { username: 'admin', password: '123', role: 'admin', name: 'System Admin' },
        { username: 'manager', password: '123', role: 'manager', name: 'Duty Manager' },
        { username: 'cashier', password: '123', role: 'cashier', name: 'Cashier Head' },
        { username: 'kitchen', password: '123', role: 'kitchen', name: 'Head Chef' }
      ];
      window.DB.set('users', users, true);
    }

    const localUser = users.find(u =>
      u && u.username && u.password &&
      u.username.trim().toLowerCase() === cleanUsername.toLowerCase() &&
      u.password.trim() === cleanPassword
    );

    if (localUser) {
      try { localStorage.removeItem('hotelpro_api_token'); } catch (e) { /* ignore */ }
      window.STATE.currentUser = {
        username: localUser.username,
        role: localUser.role,
        name: localUser.name || localUser.username,
        provider: 'local'
      };
      window.DB.set('session_user', window.STATE.currentUser, true);

      // Ensure universal 162-item menu & System Diagnostics are synced on every demo login
      if (window.DB && typeof window.DB.ensureDefaultCatalog === 'function') {
        window.DB.ensureDefaultCatalog(true);
      }
      if (window.DB && typeof window.DB.syncLocalDiagnostics === 'function') {
        window.DB.syncLocalDiagnostics('demo_login');
      }

      if (window.utils && typeof window.utils.showToast === 'function') {
        window.utils.showToast(`Signed in as ${window.STATE.currentUser.name} (demo diagnostics auto-synced). Use Google Sign-In for Firebase cloud sync.`, 'info');
      }

      if (localUser.role === 'kitchen') {
        window.STATE.activeTab = 'kitchen';
      } else if (localUser.role === 'cashier') {
        window.STATE.activeTab = 'billing';
      } else {
        window.STATE.activeTab = 'dashboard';
      }

      auth.checkSession();
      if (window.app && typeof window.app.init === 'function') {
        window.app.init();
      }
      return true;
    } else {
      if (window.utils && typeof window.utils.showToast === 'function') {
        window.utils.showToast('Invalid Username or Password!', 'error');
      }
      return false;
    }
  },

  // Log user out
  logout: async () => {
    try { localStorage.removeItem('hotelpro_api_token'); } catch (e) { /* ignore */ }
    if (window.firebaseSync && typeof window.firebaseSync.signOut === 'function') {
      try { await window.firebaseSync.signOut(); } catch (e) { /* ignore */ }
    }
    window.STATE.currentUser = null;
    window.DB.set('session_user', null, true);

    window.STATE.selectedTableId = null;
    window.STATE.activeOrderItems = [];

    if (window.utils && typeof window.utils.showToast === 'function') {
      window.utils.showToast('Logged out successfully', 'info');
    }
    auth.checkSession();
  },

  // Monitor session state and toggle UI visibility
  checkSession: () => {
    const loginScreen = document.getElementById('login-screen');
    const mainApp = document.getElementById('main-app');

    if (!window.STATE.currentUser) {
      if (loginScreen) loginScreen.classList.remove('hidden');
      if (mainApp) mainApp.classList.add('hidden');
      document.body.classList.add('auth-view');
    } else {
      if (window.DB && typeof window.DB.ensureDefaultCatalog === 'function') {
        window.DB.ensureDefaultCatalog(true);
      }
      if (loginScreen) loginScreen.classList.add('hidden');
      if (mainApp) mainApp.classList.remove('hidden');
      document.body.classList.remove('auth-view');
      
      // Set user UI details
      const avatar = document.querySelector('.user-avatar');
      const name = document.querySelector('.user-name');
      const role = document.querySelector('.user-role');
      
      const displayName = window.STATE.currentUser.name || window.STATE.currentUser.username || 'User';
      if (avatar) avatar.innerText = displayName.split(' ').map(n => n[0]).join('').toUpperCase();
      if (name) name.innerText = displayName;
      if (role) role.innerText = (window.STATE.currentUser.role || '').toUpperCase();
    }
    auth.updatePendingApprovalUI();
  },

  // Check if role is authorized to perform action or view page
  hasPermission: (allowedRoles) => {
    if (!window.STATE.currentUser) return false;
    return allowedRoles.includes(window.STATE.currentUser.role);
  }
};

window.auth = auth;
window.addEventListener('hotelpro:sync-status', () => {
  if (window.auth && typeof window.auth.updatePendingApprovalUI === 'function') {
    window.auth.updatePendingApprovalUI();
  }
});
