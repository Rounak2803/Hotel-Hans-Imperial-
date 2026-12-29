/**
 * HOTELPRO AUTHENTICATION MODULE
 */

const auth = {
  // Check if credentials are valid and log user in
  login: (username, password) => {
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

    const user = users.find(u => 
      u && u.username && u.password &&
      u.username.trim().toLowerCase() === cleanUsername.toLowerCase() && 
      u.password.trim() === cleanPassword
    );

    if (user) {
      window.STATE.currentUser = {
        username: user.username,
        role: user.role,
        name: user.name || user.username
      };
      
      // Persist session
      window.DB.set('session_user', window.STATE.currentUser);
      
      if (window.utils && typeof window.utils.showToast === 'function') {
        window.utils.showToast(`Welcome back, ${user.name || user.username}!`, 'success');
      }
      
      // Default views based on roles
      if (user.role === 'kitchen') {
        window.STATE.activeTab = 'kitchen';
      } else if (user.role === 'cashier') {
        window.STATE.activeTab = 'billing';
      } else {
        window.STATE.activeTab = 'dashboard';
      }
      
      // Rebootstrap UI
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
  logout: () => {
    window.STATE.currentUser = null;
    window.DB.set('session_user', null);
    
    // Reset state variables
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
  },

  // Check if role is authorized to perform action or view page
  hasPermission: (allowedRoles) => {
    if (!window.STATE.currentUser) return false;
    return allowedRoles.includes(window.STATE.currentUser.role);
  }
};

window.auth = auth;
