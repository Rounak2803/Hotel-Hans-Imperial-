/**
 * HOTELPRO APP SHELL & ROUTER
 */

const NAV_ITEMS = [
  { tab: 'dashboard', label: 'Dashboard', icon: '📊', roles: ['admin', 'manager'] },
  { tab: 'billing', label: 'Billing & Order', icon: '💳', roles: ['admin', 'manager', 'cashier'] },
  { tab: 'tables', label: 'Table Status', icon: '📍', roles: ['admin', 'manager', 'cashier'] },
  { tab: 'kitchen', label: 'Kitchen Orders', icon: '🍳', roles: ['admin', 'manager', 'kitchen'] },
  { tab: 'inventory', label: 'Inventory Stock', icon: '📦', roles: ['admin', 'manager'] },
  { tab: 'itemmaster', label: 'Item Master', icon: '📋', roles: ['admin', 'manager', 'cashier'] },
  { tab: 'supplier', label: 'Supplier Ledger', icon: '🤝', roles: ['admin', 'manager'] },
  { tab: 'accounting', label: 'Accounts Ledger', icon: '📖', roles: ['admin'] },
  { tab: 'excise', label: 'Excise FLR', icon: '📜', roles: ['admin', 'manager'] },
  { tab: 'reports', label: 'Reports & Stats', icon: '📈', roles: ['admin', 'manager', 'cashier'] },
  { tab: 'settings', label: 'Settings', icon: '⚙️', roles: ['admin', 'manager'] }
];

const app = {
  init: () => {
    app.renderSidebar();
    app.setupGlobalEvents();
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

    NAV_ITEMS.forEach(item => {
      if (item.roles.includes(userRole)) {
        const a = document.createElement('a');
        a.href = '#';
        a.className = `nav-item ${window.STATE.activeTab === item.tab ? 'active' : ''}`;
        const index = NAV_ITEMS.findIndex(i => i.tab === item.tab);
        const shortcutKey = `F${index + 1}`;
        a.innerHTML = `
          <span class="nav-icon-emoji">${item.icon}</span> 
          <span style="flex: 1;">${item.label}</span>
          <kbd class="nav-shortcut-key" style="font-size: 0.65rem; background: rgba(255, 255, 255, 0.05); border: 1px solid var(--border); padding: 2px 4px; border-radius: var(--radius-sm); color: var(--text-muted); font-family: monospace; transition: all 0.2s;">${shortcutKey}</kbd>
        `;
        
        // Add badges for specific sections
        if (item.tab === 'kitchen') {
          const kots = window.DB.get('kots', []);
          const pendingCount = kots.filter(k => k.status === 'pending').length;
          if (pendingCount > 0) {
            a.innerHTML += `<span class="nav-badge alert pulse">${pendingCount}</span>`;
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

    // Top search bar logic: routes to Billing and filters
    const searchInput = document.getElementById('global-search-input');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        const query = e.target.value;
        window.STATE.billingSearchQuery = query;

        // Redirect to Billing tab if search contains text and user is not on Billing/Kitchen
        if (query.trim() && window.STATE.activeTab !== 'billing' && window.STATE.activeTab !== 'kitchen') {
          app.route('billing');
        }

        // Trigger billing page filter if it is actively rendered
        if (window.STATE.activeTab === 'billing' && window.billingPage && typeof window.billingPage.filterMenu === 'function') {
          window.billingPage.filterMenu(query);
        }
      });

      // Pressing Enter inside search bar shows quantity option, and second Enter confirms KOT
      // Admin is view-only in billing — block order placement via search
      searchInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          const query = e.target.value.trim().toLowerCase();
          if (!query) return;

          // Admin cannot place orders via the search bar
          if (window.STATE.currentUser && window.STATE.currentUser.role === 'admin') {
            e.preventDefault();
            return;
          }

          // Route to billing tab if not already active
          if (window.STATE.activeTab !== 'billing') {
            app.route('billing');
          }

          const products = window.DB.get('products', []);
          
          // Match exact item code first
          let match = products.find(p => p.id.toLowerCase() === query);
          
          // Match name if code not found
          if (!match) {
            match = products.find(p => p.name.toLowerCase().includes(query));
          }

          if (match) {
            e.preventDefault();

            // Render quantity selection modal
            const bodyHtml = `
              <div style="display: flex; flex-direction: column; gap: 16px; align-items: center; justify-content: center; text-align: center; padding: 10px 0;">
                <div style="font-size: 3.5rem; filter: drop-shadow(0 4px 6px rgba(0,0,0,0.15));">${match.emoji || '🍽️'}</div>
                <div>
                  <h4 style="margin: 0; font-size: 1.35rem; font-weight: 700; color: var(--text-primary);">${match.name}</h4>
                  <p style="margin: 6px 0 0 0; font-size: 0.95rem; color: var(--text-secondary); font-weight: 500;">
                    Item Code: <span style="color: var(--primary); font-family: monospace;">#${match.id}</span> | Price: <span style="color: #10b881; font-weight: 600;">${window.utils.formatCurrency(match.price)}</span>
                  </p>
                </div>
                
                <div style="width: 100%; max-width: 240px; margin-top: 8px;">
                  <label for="quantity-modal-input" style="display: block; font-size: 0.85rem; text-transform: uppercase; letter-spacing: 0.05em; color: var(--text-muted); font-weight: 700; margin-bottom: 8px; text-align: center;">Set Quantity</label>
                  <div style="display: flex; align-items: center; justify-content: center; gap: 12px; background: var(--bg-secondary); border: 1px solid var(--border); border-radius: 30px; padding: 6px 12px; box-shadow: inset 0 2px 4px rgba(0,0,0,0.05);">
                    <button type="button" class="btn-icon" id="qty-dec-btn" style="border: none; background: transparent; font-size: 1.5rem; width: 36px; height: 36px; border-radius: 50%; color: var(--text-muted); display: flex; align-items: center; justify-content: center; transition: all 0.2s; cursor: pointer;">-</button>
                    <input type="number" id="quantity-modal-input" min="1" value="1" style="text-align: center; width: 80px; font-size: 1.4rem; font-weight: 700; padding: 4px; border: none; background: transparent; color: var(--text-primary); outline: none;">
                    <button type="button" class="btn-icon" id="qty-inc-btn" style="border: none; background: transparent; font-size: 1.5rem; width: 36px; height: 36px; border-radius: 50%; color: var(--text-muted); display: flex; align-items: center; justify-content: center; transition: all 0.2s; cursor: pointer;">+</button>
                  </div>
                </div>
              </div>
            `;

            const footerHtml = `
              <button class="btn btn-secondary" id="quantity-modal-cancel-btn">Cancel</button>
              <button class="btn btn-primary" id="quantity-modal-confirm-btn" style="background: linear-gradient(135deg, var(--primary), var(--primary-hover)); border: none; font-weight: 600;">Confirm & Add [Enter]</button>
            `;

            window.utils.showModal('Select Quantity', bodyHtml, footerHtml);

            // Access modal elements
            const modalInput = document.getElementById('quantity-modal-input');
            const decBtn = document.getElementById('qty-dec-btn');
            const incBtn = document.getElementById('qty-inc-btn');
            const confirmBtn = document.getElementById('quantity-modal-confirm-btn');
            const cancelBtn = document.getElementById('quantity-modal-cancel-btn');
            const closeBtn = document.querySelector('#global-modal .btn-icon');

            let originalOnClick = null;

            if (modalInput) {
              modalInput.focus();
              modalInput.select();

              // Helper function to handle confirm
              const handleConfirm = () => {
                let qty = parseInt(modalInput.value);
                if (isNaN(qty) || qty <= 0) {
                  qty = 1;
                }

                cleanup();

                if (window.billingPage && typeof window.billingPage.addMenuProduct === 'function') {
                  // Pre-populate waiter if empty so it doesn't block KOT
                  const waiterSelect = document.getElementById('bill-waiter-select');
                  if (waiterSelect && !waiterSelect.value && window.PHYSICAL_WAITERS && window.PHYSICAL_WAITERS.length > 0) {
                    waiterSelect.value = window.PHYSICAL_WAITERS[0];
                  }

                  const success = window.billingPage.addMenuProduct(match.id, qty);
                  
                  if (success) {
                    // Clear search bar and refresh menu list
                    searchInput.value = '';
                    window.STATE.billingSearchQuery = '';
                    window.billingPage.filterMenu('');

                    // Hide Modal
                    window.utils.hideModal();

                    // Refocus search bar
                    searchInput.focus();
                    searchInput.select();
                  }
                }
              };

              // Helper function to handle cancel/close
              const handleCancel = () => {
                cleanup();
                window.utils.hideModal();
                searchInput.focus();
                searchInput.select();
              };

              const cleanup = () => {
                if (closeBtn) {
                  closeBtn.onclick = null;
                  if (originalOnClick) {
                    closeBtn.setAttribute('onclick', originalOnClick);
                  }
                }
              };

              // Override close button onclick
              if (closeBtn) {
                originalOnClick = closeBtn.getAttribute('onclick');
                closeBtn.removeAttribute('onclick');
                closeBtn.onclick = handleCancel;
              }

              // Keydown listener on quantity input
              modalInput.addEventListener('keydown', (evt) => {
                if (evt.key === 'Enter') {
                  evt.preventDefault();
                  evt.stopPropagation();
                  handleConfirm();
                } else if (evt.key === 'Escape') {
                  evt.preventDefault();
                  evt.stopPropagation();
                  handleCancel();
                }
              });

              // Increment / Decrement buttons
              if (decBtn) {
                decBtn.addEventListener('click', () => {
                  let v = parseInt(modalInput.value) || 1;
                  if (v > 1) {
                    modalInput.value = v - 1;
                  }
                  modalInput.focus();
                });
              }

              if (incBtn) {
                incBtn.addEventListener('click', () => {
                  let v = parseInt(modalInput.value) || 1;
                  modalInput.value = v + 1;
                  modalInput.focus();
                });
              }

              if (confirmBtn) {
                confirmBtn.addEventListener('click', handleConfirm);
              }

              if (cancelBtn) {
                cancelBtn.addEventListener('click', handleCancel);
              }
            }
          } else {
            utils.showToast(`No item found matching "${query}"`, 'error');
          }
        }
      });
    }

    // Theme Mode Toggle
    const themeBtn = document.getElementById('theme-toggle');
    if (themeBtn) {
      const cloneTheme = themeBtn.cloneNode(true);
      themeBtn.parentNode.replaceChild(cloneTheme, themeBtn);
      cloneTheme.addEventListener('click', () => {
        window.STATE.lightMode = !window.STATE.lightMode;
        if (window.STATE.lightMode) {
          document.body.classList.add('light');
          cloneTheme.innerText = '🌙';
          utils.showToast('Switched to Light Mode', 'info');
        } else {
          document.body.classList.remove('light');
          cloneTheme.innerText = '☀️';
          utils.showToast('Switched to Premium Dark Mode', 'info');
        }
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
      
      // F1 - F9: Switch pages
      const match = key.match(/^F([1-9])$/);
      if (match && !e.ctrlKey && !e.altKey && !e.shiftKey) {
        const num = parseInt(match[1]);
        const targetItem = NAV_ITEMS[num - 1];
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
            nextTab === 'active' ? '📋 Active Tables & Orders' :
            nextTab === 'new'    ? '🍽️ Quick Order Pad' :
                                   '💳 Settle Payment',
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

          if (activeTab === 'billing' && !isSearchActive && !isInputActive) {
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
          const activeKots = kots.filter(k => k.status === 'pending' || k.status === 'cooking');
          if (activeKots.length > 0) {
            e.preventDefault();
            if (window.kitchenPage && typeof window.kitchenPage.cancelKOT === 'function') {
              window.kitchenPage.cancelKOT(activeKots[0].id);
            }
          }
        }
        return;
      }

      // Table Status Tab specific shortcuts (1-9, 0, q, w, e, r, t, y)
      if (window.STATE.activeTab === 'tables' && !e.ctrlKey && !e.altKey && !e.shiftKey) {
        const key = e.key.toLowerCase();
        
        const tableMap = {
          '1': 1, '2': 2, '3': 3, '4': 4, '5': 5,
          '6': 6, '7': 7, '8': 8, '9': 9, '0': 10,
          'q': 11, 'w': 12, 'e': 13, 'r': 14, 't': 15, 'y': 16
        };

        if (tableMap[key] !== undefined) {
          const tableId = tableMap[key];
          e.preventDefault();
          
          const tables = window.DB.get('tables', []);
          const table = tables.find(t => t.id === tableId);
          if (table) {
            if (window.tablesPage && typeof window.tablesPage.redirectToBilling === 'function') {
              window.tablesPage.redirectToBilling(tableId, 'new');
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
  }
};

// Live synchronization with server database
let lastSyncTimestamp = 0;
async function syncDatabase() {
  try {
    if (!window.STATE) return;
    
    const response = await fetch('/api/sync-check?last=' + lastSyncTimestamp);
    if (!response.ok) return;
    const result = await response.json();
    
    if (result.hasChanges) {
      lastSyncTimestamp = result.timestamp;
      
      const dbResponse = await fetch('/api/sync-data');
      if (!dbResponse.ok) return;
      const serverData = await dbResponse.json();
      
      let hasKeysUpdated = false;
      for (const [key, value] of Object.entries(serverData)) {
        if (key === 'session_user' || key.startsWith('state_')) continue;
        
        const localKey = `hotelpro_${key}`;
        const localValueStr = localStorage.getItem(localKey);
        const serverValueStr = JSON.stringify(value);
        if (localValueStr !== serverValueStr) {
          localStorage.setItem(localKey, serverValueStr);
          hasKeysUpdated = true;
        }
      }
      
      if (hasKeysUpdated) {
        console.log("Database updated from server, refreshing active view...");
        const activeTab = window.STATE.activeTab;
        const container = document.getElementById('main-content-area');
        if (container) {
          if (activeTab === 'kitchen' && window.kitchenPage) {
            window.kitchenPage.render(container);
          } else if (activeTab === 'tables' && window.tablesPage) {
            window.tablesPage.render(container);
          } else if (activeTab === 'billing' && window.billingPage) {
            if (window.STATE.managerBillingSubTab === 'active') {
              window.billingPage.renderActiveOrders();
            }
          } else if (activeTab === 'dashboard' && window.dashboardPage) {
            window.dashboardPage.render(container);
          }
        }
        
        if (window.app && typeof window.app.renderSidebar === 'function') {
          window.app.renderSidebar();
        }
      }
    }
  } catch (err) {
    console.warn('Sync failed:', err);
  }
}

// Start sync loop
setInterval(syncDatabase, 3000);

// Global exports
window.app = app;

// Bootstrap when document loads
document.addEventListener('DOMContentLoaded', () => {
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

  // Always run initial sync on startup to download latest database from server
  syncDatabase().then(() => {
    if (window.STATE.currentUser) {
      app.init();
    }
  });
});
