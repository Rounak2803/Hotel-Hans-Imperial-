/**
 * HOTELPRO APP SHELL & ROUTER
 */

const NAV_ICONS = {
  roles: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>`,
  dashboard: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/></svg>`,
  billing: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/></svg>`,
  tables: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/></svg>`,
  kitchen: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M3 2v7c0 1.1.9 2 2 2h1v11"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3z"/></svg>`,
  inventory: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="m7.5 4.27 9 5.15"/><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/></svg>`,
  itemmaster: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M8 6h13M8 12h13M8 18h13"/><path d="M3 6h.01M3 12h.01M3 18h.01"/></svg>`,
  supplier: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
  accounting: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>`,
  excise: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M8 13h8M8 17h5"/></svg>`,
  reports: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><rect x="7" y="12" width="3" height="6"/><rect x="12" y="8" width="3" height="10"/><rect x="17" y="5" width="3" height="13"/></svg>`,
  settings: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.6 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.6a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9c.14.61.68 1.05 1.31 1.05H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`
};

const THEME_ICONS = {
  sun: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>`,
  moon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`
};

const NAV_ITEMS = [
  { tab: 'roles', label: 'Rights and Roles', icon: 'roles', roles: ['admin'] },
  { tab: 'dashboard', label: 'Dashboard', icon: 'dashboard', roles: ['admin', 'manager'] },
  { tab: 'billing', label: 'Billing & Order', icon: 'billing', roles: ['admin', 'manager', 'cashier'] },
  { tab: 'tables', label: 'Table Status', icon: 'tables', roles: ['admin', 'manager', 'cashier'] },
  { tab: 'kitchen', label: 'Kitchen Orders', icon: 'kitchen', roles: ['admin', 'manager', 'kitchen'] },
  { tab: 'inventory', label: 'Inventory Stock', icon: 'inventory', roles: ['admin', 'manager'] },
  { tab: 'itemmaster', label: 'Item Master', icon: 'itemmaster', roles: ['admin', 'manager', 'cashier'] },
  { tab: 'supplier', label: 'Supplier Ledger', icon: 'supplier', roles: ['admin', 'manager'] },
  { tab: 'accounting', label: 'Accounts Ledger', icon: 'accounting', roles: ['admin'] },
  { tab: 'excise', label: 'Excise FLR', icon: 'excise', roles: ['admin', 'manager'] },
  { tab: 'reports', label: 'Reports & Stats', icon: 'reports', roles: ['admin', 'manager', 'cashier'] },
  { tab: 'settings', label: 'Settings', icon: 'settings', roles: ['admin', 'manager'] }
];

const app = {
  init: () => {
    app.renderSidebar();
    // Bind static shell listeners only once. app.init can run again after a
    // session sync/login, and duplicate bindings would fire actions twice.
    if (!window.STATE.globalEventsBound) {
      window.STATE.globalEventsBound = true;
      app.setupGlobalEvents();
    }
    app.route(window.STATE.activeTab);
  },

  // Dynamic sidebar links depending on user's authorized role
  renderSidebar: () => {
    // Dynamically render the hotel name in the sidebar brand
    const brandNameEl = document.querySelector('.sidebar .brand-name');
    const brandSubEl = document.querySelector('.sidebar .brand-sub');
    const settings = window.DB.get('hotel_settings', {
      hotelName: 'Hotel Hans Imperial & Bar'
    });
    if (brandNameEl) {
      brandNameEl.innerText = settings.hotelName;
    }
    if (brandSubEl) {
      brandSubEl.innerText = 'PMS & BAR SUITE';
    }

    const nav = document.getElementById('sidebar-nav');
    if (!nav) return;

    nav.innerHTML = '';
    
    // Header for Menu
    const label = document.createElement('div');
    label.className = 'nav-section-label';
    label.innerText = 'MAIN NAVIGATION';
    nav.appendChild(label);

    const userRole = window.STATE.currentUser ? window.STATE.currentUser.role : '';

    const shortcutItems = NAV_ITEMS.filter(i => i.tab !== 'roles');

    NAV_ITEMS.forEach(item => {
      if (item.roles.includes(userRole)) {
        const a = document.createElement('a');
        a.href = '#';
        a.className = `nav-item ${window.STATE.activeTab === item.tab ? 'active' : ''}`;
        const shortcutIndex = shortcutItems.findIndex(i => i.tab === item.tab);
        const shortcutHtml = shortcutIndex >= 0 ? `<kbd class="nav-shortcut-key">F${shortcutIndex + 1}</kbd>` : '';
        a.innerHTML = `
          <span class="nav-icon">${NAV_ICONS[item.icon] || ''}</span>
          <span style="flex: 1;">${item.label}</span>
          ${shortcutHtml}
        `;
        
        // Add badges for specific sections
        if (item.tab === 'kitchen') {
          const kots = window.DB.get('kots', []);
          const activeCount = kots.filter(k => k.status === 'pending' || k.status === 'cooking' || k.status === 'ready').length;
          if (activeCount > 0) {
            a.innerHTML += `<span class="nav-badge alert pulse">${activeCount}</span>`;
          }
        }
        if (item.tab === 'inventory') {
          const products = window.DB.get('products', []);
          const lowStockCount = products.filter(p => p.stock <= 10).length;
          if (lowStockCount > 0) {
            a.innerHTML += `<span class="nav-badge alert">${lowStockCount}</span>`;
          }
        }

        a.addEventListener('click', (e) => {
          e.preventDefault();
          app.route(item.tab);
        });

        nav.appendChild(a);
      }
    });
  },

  // Setup UI event listeners
  setupGlobalEvents: () => {
    // Sidebar toggle click
    const toggleBtn = document.getElementById('sidebar-toggle');
    const sidebar = document.querySelector('.sidebar');
    const mainContent = document.querySelector('.main-content');
    
    if (toggleBtn && sidebar && mainContent) {
      // Clear previous listeners to avoid double binding
      const clone = toggleBtn.cloneNode(true);
      toggleBtn.parentNode.replaceChild(clone, toggleBtn);
      clone.addEventListener('click', () => {
        if (window.innerWidth <= 960) {
          app.toggleMobileSidebar();
          return;
        }
        window.STATE.sidebarCollapsed = !window.STATE.sidebarCollapsed;
        if (window.STATE.sidebarCollapsed) {
          sidebar.classList.add('collapsed');
          mainContent.classList.add('expanded');
        } else {
          sidebar.classList.remove('collapsed');
          mainContent.classList.remove('expanded');
        }
      });
    }

    // Mobile slide-over drawer controls
    const mobileMenuBtn = document.getElementById('mobile-menu-toggle');
    const backdrop = document.getElementById('sidebar-backdrop');
    if (mobileMenuBtn) {
      mobileMenuBtn.addEventListener('click', (e) => {
        e.preventDefault();
        app.toggleMobileSidebar();
      });
    }
    if (backdrop) {
      backdrop.addEventListener('click', () => {
        app.closeMobileSidebar();
      });
    }
    window.addEventListener('resize', () => {
      if (window.innerWidth > 960) {
        app.closeMobileSidebar();
      }
    });
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        app.closeMobileSidebar();
      }
    });

    // Top search bar logic: routes to Billing and filters
    const searchInput = document.getElementById('global-search-input');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        const query = e.target.value;
        window.STATE.billingSearchQuery = query;

        // Typing a new search means the operator is still adding items.
        if (window.billingPage && typeof window.billingPage.cancelKOTSend === 'function') {
          window.billingPage.cancelKOTSend();
        }

        // Redirect to Billing tab if search contains text and user is not on Billing/Kitchen
        if (query.trim() && window.STATE.activeTab !== 'billing' && window.STATE.activeTab !== 'kitchen') {
          app.route('billing');
        }

        // Trigger billing page filter if it is actively rendered
        if (window.STATE.activeTab === 'billing' && window.billingPage && typeof window.billingPage.filterMenu === 'function') {
          window.billingPage.filterMenu(query);
        }
      });

      // Enter on a selected menu item asks for its total quantity.
      // On the empty search bar, the first Enter arms the KOT and the second prints it.
      // Admin is view-only in billing - block order placement via search.
      searchInput.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter') return;

        // Keep Enter inside the search field from triggering page-level shortcuts.
        e.stopPropagation();

        const query = e.target.value.trim().toLowerCase();

        // Admin cannot place or send orders via the search bar
        if (window.STATE.currentUser && window.STATE.currentUser.role === 'admin') {
          e.preventDefault();
          return;
        }

        // Route to billing tab if not already active
        if (window.STATE.activeTab !== 'billing') {
          app.route('billing');
        }

        // Empty search + Enter = send everything added so far.
        // The first press arms the send and the second press generates/prints the KOT.
        if (!query) {
          e.preventDefault();
          if (window.billingPage && typeof window.billingPage.requestKOTSend === 'function') {
            window.billingPage.requestKOTSend({ keepTab: true });
          } else if (window.billingPage && typeof window.billingPage.saveKOT === 'function') {
            window.billingPage.saveKOT({ keepTab: true });
          }
          return;
        }

        const products = window.DB.get('products', []);

        // Match exact item code first, then item name
        let match = products.find(p => p.id.toLowerCase() === query);
        if (!match) {
          match = products.find(p => p.name.toLowerCase().includes(query));
        }

        if (!match) {
          utils.showToast(`No item found matching "${query}"`, 'error');
          return;
        }

        e.preventDefault();

        // Pre-populate waiter so KOT sending is not blocked
        const waiterSelect = document.getElementById('bill-waiter-select');
        if (waiterSelect && !waiterSelect.value && window.PHYSICAL_WAITERS && window.PHYSICAL_WAITERS.length > 0) {
          waiterSelect.value = window.PHYSICAL_WAITERS[0];
        }

        // Bar items still need portion selection
        const isBar = window.isBarItem ? window.isBarItem(match) : (match.isBar || match.unit === 'Bottle' || match.unit === 'Peg');
        if (isBar && window.billingPage && typeof window.billingPage.handleBarItemClick === 'function') {
          searchInput.value = '';
          window.STATE.billingSearchQuery = '';
          if (typeof window.billingPage.filterMenu === 'function') {
            window.billingPage.filterMenu('');
          }
          window.billingPage.handleBarItemClick(match.id);
          return;
        }

        // Food/dessert: ask for the total quantity before adding.
        if (window.billingPage && typeof window.billingPage.openFoodQuantityModal === 'function') {
          searchInput.value = '';
          window.STATE.billingSearchQuery = '';
          if (typeof window.billingPage.filterMenu === 'function') {
            window.billingPage.filterMenu('');
          }
          window.billingPage.openFoodQuantityModal(match.id, {
            onDone: () => {
              searchInput.focus();
              searchInput.select();
            }
          });
        }
      });
    }

    // Theme Mode Toggle (light is the default; body.dark enables dark mode)
    const themeBtn = document.getElementById('theme-toggle');
    if (themeBtn) {
      const cloneTheme = themeBtn.cloneNode(true);
      themeBtn.parentNode.replaceChild(cloneTheme, themeBtn);

      const paintThemeIcon = () => {
        const isDark = document.body.classList.contains('dark');
        cloneTheme.innerHTML = isDark ? THEME_ICONS.sun : THEME_ICONS.moon;
      };

      paintThemeIcon();

      cloneTheme.addEventListener('click', () => {
        const isDark = !document.body.classList.contains('dark');
        document.body.classList.toggle('dark', isDark);
        window.STATE.lightMode = !isDark;
        try { localStorage.setItem('hotelpro_theme', isDark ? 'dark' : 'light'); } catch (err) { /* ignore */ }
        paintThemeIcon();
        utils.showToast(isDark ? 'Dark theme enabled' : 'Light theme enabled', 'info');
      });
    }

    // Sync storage updates across tabs for real-time live updates
    window.addEventListener('storage', (e) => {
      if (e.key && e.key.startsWith('hotelpro_')) {
        // Refresh sidebar badges in case inventory/kitchen counts changed
        app.renderSidebar();

        // Refresh currently active page if it supports automatic updates
        const mainContainer = document.getElementById('main-content-area');
        if (mainContainer) {
          if (window.STATE.activeTab === 'kitchen' && window.kitchenPage) {
            window.kitchenPage.render(mainContainer);
          } else if (window.STATE.activeTab === 'tables' && window.tablesPage) {
            window.tablesPage.render(mainContainer);
          } else if (window.STATE.activeTab === 'dashboard' && window.dashboardPage) {
            window.dashboardPage.render(mainContainer);
          } else if (window.STATE.activeTab === 'billing' && window.billingPage) {
            // Only update active orders list if the user is on the active orders sub-tab
            // to avoid clearing search query or current draft order sheet inputs in Quick Order Pad
            if (window.STATE.managerBillingSubTab === 'active') {
              window.billingPage.renderActiveOrders();
            }
          }
        }
      }
    });

    // Global keyboard shortcuts for main navigation (F1 - F9) and actions (F10 - F12)
    if (!window.STATE.keydownHandlerRegistered) {
      window.addEventListener('keydown', (e) => {
      const key = e.key;

      // Type-to-search: letters and digits focus the global search and insert
      // the pressed character when focus is outside editable controls.
      // Let table shortcut keys (1-9, 0, Q, W, E, ...) work directly on the Table Status screen.
      if (/^[a-z0-9]$/i.test(key) && !e.ctrlKey && !e.altKey && !e.metaKey && !e.isComposing) {
        if (window.STATE.activeTab === 'tables') {
          const shortcutKeys = Array.isArray(window.TABLE_SHORTCUT_KEYS)
            ? window.TABLE_SHORTCUT_KEYS
            : ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', 'Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'];
          const tablesCount = window.DB.get('tables', []).length;
          const idx = shortcutKeys.indexOf(key.toUpperCase());
          if (idx >= 0 && idx < tablesCount) {
            // Fall through to Table Status shortcut handler below
          } else {
            const searchInput = document.getElementById('global-search-input');
            const activeEl = document.activeElement;
            const isEditable = activeEl && (
              activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA' ||
              activeEl.tagName === 'SELECT' || activeEl.isContentEditable
            );
            const modal = document.getElementById('global-modal');
            const isModalOpen = modal && !modal.classList.contains('hidden');
            if (searchInput && activeEl !== searchInput && !isEditable && !isModalOpen) {
              const start = Number.isInteger(searchInput.selectionStart)
                ? searchInput.selectionStart
                : searchInput.value.length;
              const end = Number.isInteger(searchInput.selectionEnd)
                ? searchInput.selectionEnd
                : searchInput.value.length;
              e.preventDefault();
              searchInput.focus();
              searchInput.setRangeText(key, start, end, 'end');
              searchInput.dispatchEvent(new Event('input', { bubbles: true }));
              return;
            }
          }
        } else {
          const searchInput = document.getElementById('global-search-input');
          const activeEl = document.activeElement;
          const isEditable = activeEl && (
            activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA' ||
            activeEl.tagName === 'SELECT' || activeEl.isContentEditable
          );
          const modal = document.getElementById('global-modal');
          const isModalOpen = modal && !modal.classList.contains('hidden');

          if (searchInput && activeEl !== searchInput && !isEditable && !isModalOpen) {
            const start = Number.isInteger(searchInput.selectionStart)
              ? searchInput.selectionStart
              : searchInput.value.length;
            const end = Number.isInteger(searchInput.selectionEnd)
              ? searchInput.selectionEnd
              : searchInput.value.length;
            e.preventDefault();
            searchInput.focus();
            searchInput.setRangeText(key, start, end, 'end');
            searchInput.dispatchEvent(new Event('input', { bubbles: true }));
            return;
          }
        }
      }
      
      // F1 - F9: Switch pages (Dashboard = F1, Billing = F2, etc.; Rights and Roles has no shortcut)
      const match = key.match(/^F([1-9])$/);
      if (match && !e.ctrlKey && !e.altKey && !e.shiftKey) {
        const num = parseInt(match[1]);
        const shortcutItems = NAV_ITEMS.filter(i => i.tab !== 'roles');
        const targetItem = shortcutItems[num - 1];
        if (targetItem) {
          const userRole = window.STATE.currentUser ? window.STATE.currentUser.role : '';
          if (targetItem.roles.includes(userRole)) {
            e.preventDefault();
            app.route(targetItem.tab);
          }
        }
        return;
      }

      // F10: Focus Search Bar
      if (key === 'F10' && !e.ctrlKey && !e.altKey && !e.shiftKey) {
        const searchInput = document.getElementById('global-search-input');
        if (searchInput) {
          e.preventDefault();
          searchInput.focus();
          searchInput.select();
        }
        return;
      }

      // F11: Save/Send KOT (Confirm Order) — blocked for admin
      if (key === 'F11' && !e.ctrlKey && !e.altKey && !e.shiftKey) {
        const isAdmin = window.STATE.currentUser && window.STATE.currentUser.role === 'admin';
        const saveKotBtn = document.getElementById('btn-save-kot');
        if (!isAdmin && saveKotBtn && !saveKotBtn.classList.contains('hidden')) {
          e.preventDefault();
          saveKotBtn.click();
        }
        return;
      }

      // F12: Bulk Transfer Confirm OR Checkout Bill (Confirm Bill)
      if (key === 'F12' && !e.ctrlKey && !e.altKey && !e.shiftKey) {
        const modal = document.getElementById('global-modal');
        const isModalOpen = modal && !modal.classList.contains('hidden');
        
        const bulkConfirmBtn = document.getElementById('bulk-transfer-confirm-btn');
        if (isModalOpen && bulkConfirmBtn) {
          e.preventDefault();
          bulkConfirmBtn.click();
          return;
        }

        const checkoutBtn = document.getElementById('btn-checkout-bill');
        if (checkoutBtn && !checkoutBtn.classList.contains('hidden')) {
          e.preventDefault();
          checkoutBtn.click();
        }
        return;
      }

      // Arrow keys navigation for payment options when Payment Tab is active
      if (window.STATE.activeTab === 'billing' && window.STATE.managerBillingSubTab === 'payment') {
        const paymentState = window.STATE.paymentTabState || {};
        if (!paymentState.settled) {
          if (key === 'ArrowDown') {
            e.preventDefault();
            let idx = (typeof window.STATE.selectedPaymentIndex !== 'undefined' ? window.STATE.selectedPaymentIndex : 0) + 1;
            if (idx > 2) idx = 0;
            if (window.billingPage && typeof window.billingPage.selectPaymentOption === 'function') {
              window.billingPage.selectPaymentOption(idx);
            }
            return;
          }
          if (key === 'ArrowUp') {
            e.preventDefault();
            let idx = (typeof window.STATE.selectedPaymentIndex !== 'undefined' ? window.STATE.selectedPaymentIndex : 0) - 1;
            if (idx < 0) idx = 2;
            if (window.billingPage && typeof window.billingPage.selectPaymentOption === 'function') {
              window.billingPage.selectPaymentOption(idx);
            }
            return;
          }
        }
      }

      // Arrow keys select the previous/next live table for the manager.
      // Use the rendered card order so navigation matches the visible list.
      if (
        window.STATE.activeTab === 'billing' &&
        window.STATE.managerBillingSubTab === 'active' &&
        window.STATE.currentUser && window.STATE.currentUser.role === 'manager' &&
        (key === 'ArrowUp' || key === 'ArrowDown') &&
        !e.ctrlKey && !e.altKey && !e.shiftKey
      ) {
        const activeEl = document.activeElement;
        const isTyping = activeEl && (
          activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA' ||
          activeEl.tagName === 'SELECT' || activeEl.isContentEditable
        );
        const modal = document.getElementById('global-modal');
        const isModalOpen = modal && !modal.classList.contains('hidden');
        const cards = Array.from(document.querySelectorAll('#live-tables-orders-grid .mop-table-card'));

        if (!isTyping && !isModalOpen && cards.length > 1) {
          const tableIds = cards
            .map(card => parseInt(card.id.replace('mop-card-', ''), 10))
            .filter(Number.isFinite);
          const selectedId = parseInt(window.STATE.selectedTableId, 10);
          const currentIndex = tableIds.indexOf(selectedId);
          const step = key === 'ArrowDown' ? 1 : -1;
          const nextIndex = currentIndex < 0
            ? (step > 0 ? 0 : tableIds.length - 1)
            : (currentIndex + step + tableIds.length) % tableIds.length;

          e.preventDefault();
          if (window.billingPage && typeof window.billingPage.selectAndModifyTable === 'function') {
            window.billingPage.selectAndModifyTable(tableIds[nextIndex]);
          }
          return;
        }
      }

      // ArrowLeft / ArrowRight: cycle billing sub-tabs (Active Tables ↔ Quick Order Pad ↔ Settle Payment)
      // Only fires on billing tab, not for admin, and not when an input/select/textarea is focused
      if (window.STATE.activeTab === 'billing' && (key === 'ArrowLeft' || key === 'ArrowRight') && !e.ctrlKey && !e.altKey && !e.shiftKey) {
        const isAdmin = window.STATE.currentUser && window.STATE.currentUser.role === 'admin';
        if (isAdmin) return; // admin only has one tab

        const activeEl = document.activeElement;
        // Allow left/right arrow to switch tabs even if focused on the global search input
        const isSearchInput = activeEl && activeEl.id === 'global-search-input';
        const isTyping = activeEl && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA' || activeEl.tagName === 'SELECT') && !isSearchInput;
        if (isTyping) return; // don't hijack typing

        // Build list of available tab IDs in order
        const tabSequence = ['active', 'new'];
        const tables = window.DB.get('tables', []);
        const activeOrders = window.DB.get('active_orders', {});
        const selectedTableId = parseInt(window.STATE.selectedTableId);
        const selectedTable = tables.find(t => t.id === selectedTableId);
        const hasPaymentTab = selectedTable && selectedTable.status === 'payment_due';
        if (hasPaymentTab) tabSequence.push('payment');

        const currentIdx = tabSequence.indexOf(window.STATE.managerBillingSubTab);
        let nextIdx;
        if (key === 'ArrowRight') {
          nextIdx = (currentIdx + 1) % tabSequence.length;
        } else {
          nextIdx = (currentIdx - 1 + tabSequence.length) % tabSequence.length;
        }

        const nextTab = tabSequence[nextIdx];
        const btn = document.getElementById(`btn-subtab-${nextTab}`);
        if (btn) {
          e.preventDefault();
          btn.click();
          utils.showToast(
            nextTab === 'active' ? 'Active Tables & Orders' :
            nextTab === 'new'    ? 'Quick Order Pad' :
                                   'Settle Payment',
            'info'
          );
        }
        return;
      }

      // Escape key handler
      if (key === 'Escape') {
        const modal = document.getElementById('global-modal');
        const isModalOpen = modal && !modal.classList.contains('hidden');
        if (isModalOpen) {
          e.preventDefault();
          window.utils.hideModal();
          return;
        } else {
          if (window.STATE.activeTab === 'billing') {
            e.preventDefault();
            app.route('tables');
            return;
          }
        }
      }

      // Enter key handler for modals and quick settlement actions
      if (key === 'Enter') {
        const modal = document.getElementById('global-modal');
        const isModalOpen = modal && !modal.classList.contains('hidden');

        if (isModalOpen) {
          // 0. Close warning modal if displayed
          const understandCloseBtn = document.getElementById('btn-understand-close');
          if (understandCloseBtn) {
            e.preventDefault();
            understandCloseBtn.click();
            return;
          }



          // 1. First step: Print slip only
          const printSlipBtn = document.getElementById('btn-print-slip-only');
          if (printSlipBtn && !printSlipBtn.classList.contains('hidden')) {
            e.preventDefault();
            printSlipBtn.click();
            return;
          }
          // 2. Second step: Settle payment (modal-based fallback)
          const settleBtn = document.getElementById('btn-confirm-settle-payment');
          if (settleBtn && !settleBtn.classList.contains('hidden')) {
            e.preventDefault();
            settleBtn.click();
            return;
          }
          // 3. Final step: Free table (modal-based fallback)
          const freeTableBtn = document.getElementById('btn-free-table-final');
          if (freeTableBtn && !freeTableBtn.classList.contains('hidden')) {
            e.preventDefault();
            freeTableBtn.click();
            return;
          }
        } else {
          // If modal is not open, check if we are on billing tab
          const activeTab = window.STATE.activeTab;

          // Open bulk transfer modal on Ctrl + Enter if on inventory tab
          if (e.ctrlKey && activeTab === 'inventory') {
            const userRole = window.STATE.currentUser ? window.STATE.currentUser.role : '';
            if (userRole === 'admin' && window.inventoryPage && typeof window.inventoryPage.openBulkTransferModal === 'function') {
              e.preventDefault();
              window.inventoryPage.openBulkTransferModal();
              return;
            }
          }

          if (activeTab === 'billing' && window.STATE.managerBillingSubTab === 'payment') {
            const confirmSettleBtn = document.getElementById('btn-tab-confirm-settle');
            if (confirmSettleBtn) {
              e.preventDefault();
              confirmSettleBtn.click();
              return;
            }
          }

          const activeEl = document.activeElement;
          const searchInput = document.getElementById('global-search-input');

          const isSearchActive = activeEl === searchInput;
          const isInputActive = activeEl && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA' || activeEl.tagName === 'SELECT');
          const isButtonActive = activeEl && activeEl.tagName === 'BUTTON';

          if (activeTab === 'billing' && !isSearchActive && !isInputActive && !isButtonActive) {
            // Quick Order Pad: Enter arms/sends pending food items before checkout.
            if (window.STATE.managerBillingSubTab === 'new' && Array.isArray(window.STATE.activeOrderItems)) {
              const hasPendingKotItems = window.STATE.activeOrderItems.some(item => {
                const isFood = typeof window.shouldGenerateKOT === 'function' ? window.shouldGenerateKOT(item) : !item.isBar;
                return isFood && (item.qty || 0) > (item.kotQty || 0);
              });
              if (hasPendingKotItems) {
                e.preventDefault();
                if (window.billingPage && typeof window.billingPage.requestKOTSend === 'function') {
                  window.billingPage.requestKOTSend({ keepTab: true });
                } else if (window.billingPage && typeof window.billingPage.saveKOT === 'function') {
                  window.billingPage.saveKOT({ keepTab: true });
                }
                return;
              }
            }

            const checkoutBtn = document.getElementById('btn-checkout-bill');
            if (checkoutBtn && !checkoutBtn.classList.contains('hidden')) {
              e.preventDefault();
              checkoutBtn.click();
              return;
            }
          }
        }
      }

      // Shift + Delete: Cancel Order (Billing tab) OR Cancel first active KOT (Kitchen tab) — blocked for admin in billing
      if (key === 'Delete' && e.shiftKey && !e.ctrlKey && !e.altKey) {
        const isAdmin = window.STATE.currentUser && window.STATE.currentUser.role === 'admin';
        if (window.STATE.activeTab === 'billing' && !isAdmin) {
          const cancelBtn = document.getElementById('btn-cancel-order');
          if (cancelBtn && !cancelBtn.classList.contains('hidden')) {
            e.preventDefault();
            cancelBtn.click();
          }
        } else if (window.STATE.activeTab === 'kitchen') {
          const kots = window.DB.get('kots', []);
          const activeKots = kots.filter(k => k.status === 'pending' || k.status === 'cooking' || k.status === 'ready');
          if (activeKots.length > 0) {
            e.preventDefault();
            if (window.kitchenPage && typeof window.kitchenPage.cancelKOT === 'function') {
              window.kitchenPage.cancelKOT(activeKots[0].id);
            }
          }
        }
        return;
      }

      // Table Status Tab specific shortcuts (1-9, 0, then QWERTY keys matching sorted display order)
      if (window.STATE.activeTab === 'tables' && !e.ctrlKey && !e.altKey && !e.shiftKey && !e.metaKey) {
        const activeEl = document.activeElement;
        const isEditable = activeEl && (
          activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA' ||
          activeEl.tagName === 'SELECT' || activeEl.isContentEditable
        );
        const modal = document.getElementById('global-modal');
        const isModalOpen = modal && !modal.classList.contains('hidden');
        if (isEditable || isModalOpen) return;

        const pressedKey = String(e.key || '').toUpperCase();
        const shortcutKeys = Array.isArray(window.TABLE_SHORTCUT_KEYS)
          ? window.TABLE_SHORTCUT_KEYS
          : ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', 'Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'];
        const tableIndex = shortcutKeys.indexOf(pressedKey);

        if (tableIndex >= 0) {
          const rawTables = window.DB.get('tables', []);
          const tables = typeof window.sortTables === 'function' ? window.sortTables(rawTables) : rawTables;
          const table = tables[tableIndex];
          if (table) {
            e.preventDefault();
            if (window.tablesPage && typeof window.tablesPage.redirectToBilling === 'function') {
              window.tablesPage.redirectToBilling(table.id, 'new');
            }
          }
        }
        return;
      }
    });
      window.STATE.keydownHandlerRegistered = true;
    }
  },

  // Route to different dashboard sections
  route: (tab) => {
    window.STATE.activeTab = tab;
    
    // Check access permissions
    const userRole = window.STATE.currentUser ? window.STATE.currentUser.role : '';
    const item = NAV_ITEMS.find(i => i.tab === tab);
    if (!item || !item.roles.includes(userRole)) {
      // Fallback redirection
      if (userRole === 'kitchen') {
        window.STATE.activeTab = 'kitchen';
      } else if (userRole === 'cashier') {
        window.STATE.activeTab = 'billing';
      } else {
        window.STATE.activeTab = 'dashboard';
      }
    }

    window.DB.set('state_activeTab', window.STATE.activeTab);

    // Update active state in sidebar
    app.closeMobileSidebar();
    app.renderSidebar();

    // Render corresponding page view
    const mainContainer = document.getElementById('main-content-area');
    const titleHeader = document.getElementById('page-title-text');
    const subtitleHeader = document.getElementById('page-subtitle-text');
    
    if (!mainContainer) return;
    
    // Clear container
    mainContainer.innerHTML = '';

    // Switch case for different sub-pages
    switch (window.STATE.activeTab) {
      case 'roles':
        titleHeader.innerText = 'Rights and Roles';
        subtitleHeader.innerText = 'Manage registered platform users, allot roles, and configure access rights';
        if (window.rolesPage) window.rolesPage.render(mainContainer);
        break;
      case 'dashboard':
        titleHeader.innerText = 'Dashboard Overview';
        subtitleHeader.innerText = 'Performance summary and key operations status';
        if (window.dashboardPage) window.dashboardPage.render(mainContainer);
        break;
      case 'billing':
        titleHeader.innerText = 'Billing & Order Terminal';
        subtitleHeader.innerText = 'Modify ongoing table orders and generate receipts';
        if (window.billingPage) window.billingPage.render(mainContainer);
        break;
      case 'tables':
        titleHeader.innerText = 'Floor Table Matrix';
        subtitleHeader.innerText = 'Real-time seating layouts and active covers';
        if (window.tablesPage) window.tablesPage.render(mainContainer);
        break;
      case 'kitchen':
        titleHeader.innerText = 'Kitchen Orders Queue';
        subtitleHeader.innerText = 'KOT orders prep timeline and dispatch checks';
        if (window.kitchenPage) window.kitchenPage.render(mainContainer);
        break;
      case 'inventory':
        titleHeader.innerText = 'Inventory & Supply Stock';
        subtitleHeader.innerText = 'Material count records and reorder thresholds';
        if (window.inventoryPage) window.inventoryPage.render(mainContainer);
        break;
      case 'itemmaster':
        titleHeader.innerText = 'Unified Item Master Directory';
        subtitleHeader.innerText = 'Complete items catalog with price editing and search';
        if (window.itemmasterPage) window.itemmasterPage.render(mainContainer);
        break;
      case 'supplier':
        titleHeader.innerText = 'Supplier Ledger';
        subtitleHeader.innerText = 'Manage registered suppliers and purchase transactions';
        if (window.supplierPage) window.supplierPage.render(mainContainer);
        break;
      case 'accounting':
        titleHeader.innerText = 'Finance & Accounts Ledger';
        subtitleHeader.innerText = 'Profit-Loss statements and transaction journal logs';
        if (window.accountingPage) window.accountingPage.render(mainContainer);
        break;
      case 'excise':
        titleHeader.innerText = 'FLR Excise Records';
        subtitleHeader.innerText = 'Daily Closing Register and Brand Sales logs';
        if (window.excisePage) window.excisePage.render(mainContainer);
        break;
      case 'reports':
        titleHeader.innerText = 'Reports & Sales Analytics';
        subtitleHeader.innerText = 'Revenue statistics and category breakup charts';
        if (window.reportsPage) window.reportsPage.render(mainContainer);
        break;
      case 'settings':
        titleHeader.innerText = 'System Configuration';
        subtitleHeader.innerText = 'Profile configurations and defaults settings';
        if (window.settingsPage) window.settingsPage.render(mainContainer);
        break;
    }
  },

  toggleMobileSidebar: (forceOpen) => {
    const sidebar = document.querySelector('.sidebar');
    const backdrop = document.getElementById('sidebar-backdrop');
    const menuBtn = document.getElementById('mobile-menu-toggle');
    if (!sidebar) return;

    const shouldOpen = typeof forceOpen === 'boolean'
      ? forceOpen
      : !sidebar.classList.contains('mobile-open');

    sidebar.classList.toggle('mobile-open', shouldOpen);
    if (backdrop) backdrop.classList.toggle('hidden', !shouldOpen);
    if (menuBtn) menuBtn.setAttribute('aria-expanded', String(shouldOpen));
    document.body.style.overflow = shouldOpen ? 'hidden' : '';
  },

  closeMobileSidebar: () => {
    const sidebar = document.querySelector('.sidebar');
    const backdrop = document.getElementById('sidebar-backdrop');
    const menuBtn = document.getElementById('mobile-menu-toggle');
    if (sidebar) sidebar.classList.remove('mobile-open');
    if (backdrop) backdrop.classList.add('hidden');
    if (menuBtn) menuBtn.setAttribute('aria-expanded', 'false');
    if (document.body.style.overflow === 'hidden') {
      document.body.style.overflow = '';
    }
  }
};

// Real-time multi-device sync is handled by Firebase Firestore listeners in js/firebase.js.
// Global exports
window.app = app;

// Bootstrap when document loads
document.addEventListener('DOMContentLoaded', () => {
  // Restore saved theme (light is default)
  try {
    if (localStorage.getItem('hotelpro_theme') === 'dark') {
      document.body.classList.add('dark');
    }
  } catch (err) { /* ignore */ }

  window.auth.checkSession();
  
  // Login Form Submission
  const loginForm = document.getElementById('login-form');
  if (loginForm) {
    loginForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const u = document.getElementById('login-username').value;
      const p = document.getElementById('login-password').value;
      window.auth.login(u, p);
    });
  }

  // Logout button trigger
  const logoutBtn = document.getElementById('logout-btn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', (e) => {
      e.preventDefault();
      window.auth.logout();
    });
  }

  // Boot main app shell immediately if a session is already active (live updates come from Firestore/local listeners)
  if (window.STATE.currentUser) {
    app.init();
  }
});
