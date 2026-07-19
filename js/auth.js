/**
 * HOTELPRO AUTHENTICATION MODULE
 */

const auth = {
  // Check if credentials are valid and log user in
  login: (username, password) => {
    const users = window.DB.get('users', []);
    const user = users.find(u => u.username.toLowerCase() === username.toLowerCase() && u.password === password);

    if (user) {
      window.STATE.currentUser = {
        username: user.username,
        role: user.role,
        name: user.name
      };
      
      // Persist session
      window.DB.set('session_user', window.STATE.currentUser);
      
      utils.showToast(`Welcome back, ${user.name}!`, 'success');
      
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
      utils.showToast('Invalid Username or Password!', 'error');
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
    
    utils.showToast('Logged out successfully', 'info');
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
      
      if (avatar) avatar.innerText = window.STATE.currentUser.name.split(' ').map(n => n[0]).join('');
      if (name) name.innerText = window.STATE.currentUser.name;
      if (role) role.innerText = window.STATE.currentUser.role.toUpperCase();
    }
  },

  // Check if role is authorized to perform action or view page
  hasPermission: (allowedRoles) => {
    if (!window.STATE.currentUser) return false;
    return allowedRoles.includes(window.STATE.currentUser.role);
  }
};

window.auth = auth;
