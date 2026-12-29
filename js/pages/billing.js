/**
 * HOTELPRO BILLING & ORDER terminal
 */

const billingPage = {
  render: (container) => {
    // Reset page search queries
    window.STATE.billingSearchQuery = '';
    window.STATE.billingSelectedCategory = 'All';

    const rawTables = window.DB.get('tables', []);
    const sortedTables = typeof window.sortTables === 'function' ? window.sortTables(rawTables) : rawTables;
    // If no selected table, choose the first sorted table
    if (window.STATE.selectedTableId === null || window.STATE.selectedTableId === undefined || window.STATE.selectedTableId === '') {
      window.STATE.selectedTableId = sortedTables[0] ? sortedTables[0].id : 1;
    }

    const tableId = window.STATE.selectedTableId;
    const table = sortedTables.find(t => String(t.id) === String(tableId));
    const isPaymentTabVisible = (table && table.status === 'payment_due') || window.STATE.managerBillingSubTab === 'payment';

    const isAdmin = window.STATE.currentUser && window.STATE.currentUser.role === 'admin';

    // Admin can only view Active Orders — force them to the active sub-tab
    if (isAdmin && window.STATE.managerBillingSubTab !== 'active') {
      window.STATE.managerBillingSubTab = 'active';
    }

    const html = `
      <div class="billing-layout">
        <!-- Left Panel: Tabs & Menu/Order view -->
        <div class="left-billing-panel">
          <div class="billing-tab-bar">
            <button class="btab-btn ${window.STATE.managerBillingSubTab === 'active' ? 'active' : ''}" id="btn-subtab-active">
              Active Tables & Orders ${!isAdmin ? '<span style="font-size:0.65rem; opacity:0.6; font-weight:400;">[←]</span>' : ''}
            </button>
            ${!isAdmin ? `
            <button class="btab-btn ${window.STATE.managerBillingSubTab === 'new' ? 'active' : ''}" id="btn-subtab-new">
              Quick Order Pad (Menu) <span style="font-size:0.65rem; opacity:0.6; font-weight:400;">[→]</span>
            </button>
            ` : ''}
            ${!isAdmin && isPaymentTabVisible ? `
              <button class="btab-btn ${window.STATE.managerBillingSubTab === 'payment' ? 'active' : ''}" id="btn-subtab-payment">
                Settle Payment
              </button>
            ` : ''}
          </div>

          <!-- Section A: Active Orders Grid -->
          <div id="subtab-active-content" class="${window.STATE.managerBillingSubTab === 'active' ? '' : 'hidden'}">
            <div class="card" style="margin-bottom: 20px;">
              <div class="card-header">
                <h3 class="card-title">Live Occupied Tables</h3>
                <span class="badge badge-warning" id="live-occupied-count">0 Occupied</span>
              </div>
              <div id="live-tables-orders-grid" class="dashboard-grid" style="grid-template-columns: 1fr;">
                <!-- Filled dynamically -->
              </div>
            </div>
          </div>

          <!-- Section B: Menu Card Order Pad -->
          <div id="subtab-new-content" class="${window.STATE.managerBillingSubTab === 'new' ? '' : 'hidden'}">
            <div class="card">
              <div class="card-header" style="flex-wrap: wrap; gap: 12px;">
                <h3 class="card-title">Menu Card Search</h3>
                
                <!-- Category Filters -->
                <div class="category-filters" style="display: flex; gap: 6px; overflow-x: auto; max-width: 100%; padding-bottom: 4px;">
                  <button class="btn btn-sm btn-primary cat-filter-btn" data-cat="All">All</button>
                  <button class="btn btn-sm btn-outline cat-filter-btn" data-cat="Veg Starter">Veg Starter</button>
                  <button class="btn btn-sm btn-outline cat-filter-btn" data-cat="Non-Veg Starter">Non-Veg Starter</button>
                  <button class="btn btn-sm btn-outline cat-filter-btn" data-cat="Roti">Roti</button>
                  <button class="btn btn-sm btn-outline cat-filter-btn" data-cat="Rice">Rice</button>
                  <button class="btn btn-sm btn-outline cat-filter-btn" data-cat="Veg">Veg</button>
                  <button class="btn btn-sm btn-outline cat-filter-btn" data-cat="Non-Veg">Non-Veg</button>
                  <button class="btn btn-sm btn-outline cat-filter-btn" data-cat="Beer">Beer</button>
                  <button class="btn btn-sm btn-outline cat-filter-btn" data-cat="Whisky">Whisky</button>
                  <button class="btn btn-sm btn-outline cat-filter-btn" data-cat="Cocktail">Cocktail</button>
                </div>
              </div>

              <!-- Menu grid grouped by Food vs Bar -->
              <div id="billing-menu-scroller" style="max-height: 500px; overflow-y: auto; padding-right: 4px; display: flex; flex-direction: column; gap: 20px; margin-top: 14px;">
                <div class="food-menu-section">
                  <h4 class="food-menu-section-title">Food Menu</h4>
                  <div id="food-menu-grid" class="food-menu-grid"></div>
                </div>
                <div class="food-menu-section">
                  <h4 class="food-menu-section-title">Bar Menu</h4>
                  <div id="bar-menu-grid" class="food-menu-grid"></div>
                </div>
              </div>
            </div>
          </div>

          <!-- Section C: Payment Mode -->
          <div id="subtab-payment-content" class="${window.STATE.managerBillingSubTab === 'payment' ? '' : 'hidden'}"></div>
        </div>

        <!-- Right Panel: Checkout / Table Order Sidebar -->
        <div class="bill-panel card">
          <div class="card-header" style="border-bottom: 1px solid var(--border); padding-bottom: 10px;">
            <h3 class="card-title" id="bill-panel-title">Order Sheet</h3>
            <span class="badge" id="table-status-badge">Available</span>
          </div>

          <!-- Table & Waiter selection -->
          <div class="form-group" style="margin-top: 10px;">
            <label for="bill-table-select">Select Table</label>
            <select id="bill-table-select" style="font-weight: 700; font-size: 0.95rem;"></select>
          </div>

          <div class="form-group">
            <label for="bill-waiter-select">Assigned Waiter</label>
            <select id="bill-waiter-select" ${isAdmin ? 'disabled' : ''}>
              <option value="">-- Choose Waiter --</option>
              ${window.PHYSICAL_WAITERS.map(w => `<option value="${w}">${w}</option>`).join('')}
            </select>
          </div>

          <!-- Items in current order sheet -->
          <div style="font-size: 0.8rem; font-weight: 700; color: var(--text-secondary);">ITEMS LIST</div>
          <div id="bill-items-list" class="bill-items">
            <!-- Dynamic order list -->
          </div>

          ${!isAdmin ? `
          <div class="form-group">
            <label for="bill-comment">Chef/KOT Notes</label>
            <input type="text" id="bill-comment" placeholder="No spicy, extra cheese, etc.">
          </div>
          ` : `<input type="hidden" id="bill-comment" value="">`}

          <!-- Totals -->
          <div class="bill-totals">
            <div class="bt-row">
              <span>Sub Total</span>
              <span id="bill-subtotal">₹0.00</span>
            </div>
            <div class="bt-row">
              <span>CGST (2.5%)</span>
              <span id="bill-cgst">₹0.00</span>
            </div>
            <div class="bt-row">
              <span>SGST (2.5%)</span>
              <span id="bill-sgst">₹0.00</span>
            </div>
            <div class="bt-row total">
              <span>Grand Total</span>
              <span id="bill-total">₹0.00</span>
            </div>
          </div>

          <!-- Action Buttons (hidden for admin - view only) -->
          <div style="display: flex; flex-direction: column; gap: 8px; margin-top: 10px;">
            ${isAdmin ? `
            <div style="background: var(--warning-soft); border: 1px solid rgba(var(--warning-rgb), 0.3); border-radius: 10px; padding: 14px 16px; text-align: center;">
              
              <div style="font-size: 0.82rem; font-weight: 700; color: var(--warning); letter-spacing: 0.04em; text-transform: uppercase;">View-Only Mode</div>
              <div style="font-size: 0.75rem; color: var(--text-secondary); margin-top: 4px; line-height: 1.4;">Admin accounts cannot place or modify orders. Use a cashier or waiter account to take orders.</div>
            </div>
            ` : `
            <button class="btn btn-primary btn-full" id="btn-save-kot">
              Send KOT (Order) [F11]
            </button>
            <button class="btn btn-success btn-full hidden" id="btn-checkout-bill">
              Bill Out & Print Receipt [F12]
            </button>
            <button class="btn btn-outline btn-full text-danger hidden" id="btn-cancel-order" style="color: var(--danger);">
              Cancel Entire Order [Shift+Del]
            </button>
            `}
          </div>
        </div>
      </div>
    `;

    container.innerHTML = html;

    // Load setup and bindings
    billingPage.setupDropdowns();
    billingPage.bindTabButtons();
    billingPage.loadTableData();
    billingPage.renderMenu();
    billingPage.renderActiveOrders();

    if (window.STATE.managerBillingSubTab === 'payment') {
      billingPage.renderPaymentTab();
    }

    // Check if redirect query exists in global state and filter
    if (window.STATE.billingSearchQuery) {
      const gSearch = document.getElementById('global-search-input');
      if (gSearch) gSearch.value = window.STATE.billingSearchQuery;
      billingPage.filterMenu(window.STATE.billingSearchQuery);
    }
  },

  setupDropdowns: () => {
    const tableSelect = document.getElementById('bill-table-select');
    if (!tableSelect) return;

    const rawTables = window.DB.get('tables', []);
    const tables = typeof window.sortTables === 'function' ? window.sortTables(rawTables) : rawTables;
    tableSelect.innerHTML = tables.map(t => {
      const activeOrd = window.DB.get('active_orders', {})[t.id];
      const prefix = activeOrd ? '● ' : '○ ';
      return `<option value="${t.id}" ${String(t.id) === String(window.STATE.selectedTableId) ? 'selected' : ''}>${prefix}${t.number} (${t.capacity} Pax)</option>`;
    }).join('');

    tableSelect.addEventListener('change', (e) => {
      billingPage.cancelKOTSend();
      const rawVal = e.target.value;
      window.STATE.selectedTableId = /^\d+$/.test(rawVal) ? Number(rawVal) : rawVal;
      window.DB.set('state_selectedTableId', window.STATE.selectedTableId);
      billingPage.loadTableData();
      // Re-render active orders list so selected table floats to top
      if (window.STATE.managerBillingSubTab === 'active') {
        billingPage.renderActiveOrders();
      }
    });
  },

  bindTabButtons: () => {
    const btnActive = document.getElementById('btn-subtab-active');
    const btnNew = document.getElementById('btn-subtab-new');
    const btnPayment = document.getElementById('btn-subtab-payment');
    const contentActive = document.getElementById('subtab-active-content');
    const contentNew = document.getElementById('subtab-new-content');
    const contentPayment = document.getElementById('subtab-payment-content');

    const isAdmin = window.STATE.currentUser && window.STATE.currentUser.role === 'admin';

    if (btnActive) {
      btnActive.addEventListener('click', () => {
        window.STATE.managerBillingSubTab = 'active';
        window.DB.set('state_managerBillingSubTab', 'active');
        btnActive.classList.add('active');
        if (btnNew) btnNew.classList.remove('active');
        if (btnPayment) btnPayment.classList.remove('active');
        contentActive.classList.remove('hidden');
        if (contentNew) contentNew.classList.add('hidden');
        if (contentPayment) contentPayment.classList.add('hidden');
        billingPage.renderActiveOrders();
      });
    }

    if (btnNew && !isAdmin) {
      btnNew.addEventListener('click', () => {
        window.STATE.managerBillingSubTab = 'new';
        window.DB.set('state_managerBillingSubTab', 'new');
        btnNew.classList.add('active');
        btnActive.classList.remove('active');
        if (btnPayment) btnPayment.classList.remove('active');
        contentNew.classList.remove('hidden');
        contentActive.classList.add('hidden');
        if (contentPayment) contentPayment.classList.add('hidden');
        billingPage.renderMenu();
        
        // Auto-focus the search menu when opening Quick Order Pad
        setTimeout(() => {
          if (window.STATE.activeTab !== 'billing') return;
          const searchInput = document.getElementById('global-search-input');
          if (searchInput) searchInput.focus();
        }, 50);
      });
    }

    if (btnPayment && !isAdmin) {
      btnPayment.addEventListener('click', () => {
        window.STATE.managerBillingSubTab = 'payment';
        window.DB.set('state_managerBillingSubTab', 'payment');
        btnPayment.classList.add('active');
        btnActive.classList.remove('active');
        if (btnNew) btnNew.classList.remove('active');
        if (contentPayment) contentPayment.classList.remove('hidden');
        contentActive.classList.add('hidden');
        if (contentNew) contentNew.classList.add('hidden');
        billingPage.renderPaymentTab();
      });
    }

    // Category button filters (non-admin only)
    if (!isAdmin) {
      document.querySelectorAll('.cat-filter-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
          document.querySelectorAll('.cat-filter-btn').forEach(b => {
            b.classList.remove('btn-primary');
            b.classList.add('btn-outline');
          });
          btn.classList.add('btn-primary');
          btn.classList.remove('btn-outline');

          window.STATE.billingSelectedCategory = btn.getAttribute('data-cat');
          billingPage.filterMenu(window.STATE.billingSearchQuery);
        });
      });

      // Save KOT
      const saveKotBtn = document.getElementById('btn-save-kot');
      if (saveKotBtn) saveKotBtn.addEventListener('click', () => { billingPage.saveKOT(); });

      // Checkout
      const checkoutBtn = document.getElementById('btn-checkout-bill');
      if (checkoutBtn) checkoutBtn.addEventListener('click', () => { billingPage.checkoutBill(); });

      // Cancel Order
      const cancelBtn = document.getElementById('btn-cancel-order');
      if (cancelBtn) cancelBtn.addEventListener('click', () => { billingPage.cancelOrder(); });
    }
  },

  // Loads active order from localStorage for the selected table
  loadTableData: () => {
    const tableId = parseInt(window.STATE.selectedTableId);
    const tables = window.DB.get('tables', []);
    const table = tables.find(t => t.id === tableId);
    if (!table) return;

    // Load active orders from DB
    const activeOrders = window.DB.get('active_orders', {});
    const tableOrder = activeOrders[tableId];

    const isAdmin = window.STATE.currentUser && window.STATE.currentUser.role === 'admin';

    const statusBadge = document.getElementById('table-status-badge');
    const waiterSelect = document.getElementById('bill-waiter-select');
    const commentInput = document.getElementById('bill-comment');
    const checkoutBtn = document.getElementById('btn-checkout-bill');
    const cancelBtn = document.getElementById('btn-cancel-order');
    const saveKotBtn = document.getElementById('btn-save-kot');

    // Admin is view-only — never show action buttons
    if (isAdmin) {
      if (checkoutBtn) checkoutBtn.classList.add('hidden');
      if (cancelBtn) cancelBtn.classList.add('hidden');
      if (saveKotBtn) saveKotBtn.classList.add('hidden');
    }

    // Check if there is a draft in localStorage
    const draftItems = window.DB.get(`draft_items_${tableId}`, null);

    const isCounter = table && table.number.toLowerCase() === 'counter';

    if (draftItems !== null) {
      window.STATE.activeOrderItems = draftItems;
      if (waiterSelect) waiterSelect.value = tableOrder ? (tableOrder.waiter || '') : (isCounter ? '' : (window.PHYSICAL_WAITERS ? window.PHYSICAL_WAITERS[0] : ''));
      if (commentInput) commentInput.value = tableOrder ? (tableOrder.comments || '') : '';
      
      if (tableOrder) {
        const isPaymentDue = table && table.status === 'payment_due';
        if (statusBadge) {
          statusBadge.innerText = isPaymentDue ? 'Payment Due, Bill Printed' : 'Occupied';
          statusBadge.className = isPaymentDue ? 'badge badge-warning' : 'badge badge-danger';
        }
        if (!isAdmin) {
          if (checkoutBtn) {
            checkoutBtn.classList.remove('hidden');
            checkoutBtn.innerText = isPaymentDue ? 'Settle Payment [F12]' : 'Bill Out & Print Receipt [F12]';
            checkoutBtn.className = isPaymentDue ? 'btn btn-warning btn-full' : 'btn btn-success btn-full';
          }
          if (cancelBtn) cancelBtn.classList.remove('hidden');
          if (saveKotBtn) saveKotBtn.innerText = 'Update KOT (Add/Change) [F11]';
        }
      } else {
        if (statusBadge) {
          statusBadge.innerText = 'Available';
          statusBadge.className = 'badge badge-success';
        }
        if (!isAdmin) {
          if (checkoutBtn) checkoutBtn.classList.add('hidden');
          if (cancelBtn) cancelBtn.classList.add('hidden');
          if (saveKotBtn) saveKotBtn.innerText = 'Send KOT (Order) [F11]';
        }
      }
    } else if (tableOrder) {
      // Table is occupied
      window.STATE.activeOrderItems = JSON.parse(JSON.stringify(tableOrder.items));
      if (waiterSelect) waiterSelect.value = tableOrder.waiter || '';
      if (commentInput) commentInput.value = tableOrder.comments || '';
      
      const isPaymentDue = table && table.status === 'payment_due';
      if (statusBadge) {
        statusBadge.innerText = isPaymentDue ? 'Payment Due, Bill Printed' : 'Occupied';
        statusBadge.className = isPaymentDue ? 'badge badge-warning' : 'badge badge-danger';
      }
      if (!isAdmin) {
        if (checkoutBtn) {
          checkoutBtn.classList.remove('hidden');
          checkoutBtn.innerText = isPaymentDue ? 'Settle Payment [F12]' : 'Bill Out & Print Receipt [F12]';
          checkoutBtn.className = isPaymentDue ? 'btn btn-warning btn-full' : 'btn btn-success btn-full';
        }
        if (cancelBtn) cancelBtn.classList.remove('hidden');
        if (saveKotBtn) saveKotBtn.innerText = 'Update KOT (Add/Change) [F11]';
      }
    } else {
      // Table is available
      window.STATE.activeOrderItems = [];
      if (waiterSelect) waiterSelect.value = isCounter ? '' : (window.PHYSICAL_WAITERS ? window.PHYSICAL_WAITERS[0] : '');
      if (commentInput) commentInput.value = '';

      if (statusBadge) {
        statusBadge.innerText = 'Available';
        statusBadge.className = 'badge badge-success';
      }
      if (!isAdmin) {
        if (checkoutBtn) {
          checkoutBtn.classList.add('hidden');
          checkoutBtn.innerText = 'Bill Out & Print Receipt [F12]';
          checkoutBtn.className = 'btn btn-success btn-full';
        }
        if (cancelBtn) cancelBtn.classList.add('hidden');
        if (saveKotBtn) saveKotBtn.innerText = 'Send KOT (Order) [F11]';
      }
    }

    billingPage.updateBillTotals();
    billingPage.renderBillItems();
    
    // Refresh table selectors to update prefix dots
    const tableSelect = document.getElementById('bill-table-select');
    if (tableSelect && tableSelect.options) {
      Array.from(tableSelect.options).forEach(opt => {
        if (!opt || !opt.value) return;
        const tId = parseInt(opt.value);
        if (isNaN(tId)) return;
        const hasOrd = activeOrders && activeOrders[tId];
        const matchingTable = tables.find(tb => tb.id === tId);
        if (matchingTable) {
          opt.text = (hasOrd ? '● ' : '○ ') + matchingTable.number;
        }
      });
    }
  },

  renderBillItems: () => {
    const list = document.getElementById('bill-items-list');
    if (!list) return;

    if (window.STATE.activeOrderItems.length === 0) {
      list.innerHTML = `<div style="text-align: center; color: var(--text-muted); font-size: 0.8rem; padding: 20px;">No items added yet. Choose "Quick Order Pad" to select items.</div>`;
      return;
    }

    const isAdminView = window.STATE.currentUser && window.STATE.currentUser.role === 'admin';

    list.innerHTML = window.STATE.activeOrderItems.map((item, idx) => `
      <div class="bill-item">
        <span class="mop-item-emoji">${window.utils.getInitial(item.name)}</span>
        <div class="bi-name">
          <div>${item.name} <span style="font-size: 0.68rem; color: var(--text-muted); display: block; font-weight: normal; margin-top: 1px;">${window.utils.getMarathiName(item.name)}</span></div>
          <span style="font-size: 0.68rem; color: var(--text-muted);">#${item.id} | ${item.category}</span>
        </div>
        ${isAdminView ? `
        <div class="bi-qty" style="opacity: 0.5; pointer-events: none;">
          <span style="font-weight: 700; width: 40px; text-align: center; font-size: 0.9rem;">x${item.qty}</span>
        </div>
        ` : `
        <div class="bi-qty">
          <button onclick="billingPage.changeQty(${idx}, -1)">-</button>
          <span style="font-weight: 700; width: 18px; text-align: center;">${item.qty}</span>
          <button onclick="billingPage.changeQty(${idx}, 1)">+</button>
        </div>
        `}
        <div class="bi-price">${window.utils.formatCurrency(item.price * item.qty)}</div>
        ${isAdminView ? '' : `<div class="bi-del" onclick="billingPage.removeItem(${idx})" title="Remove item">&times;</div>`}
      </div>
    `).join('');
  },

  changeQty: (idx, delta) => {
    // Block admin from modifying order quantities
    if (window.STATE.currentUser && window.STATE.currentUser.role === 'admin') {
      utils.showToast('Admin accounts cannot modify orders.', 'warning');
      return;
    }
    billingPage.cancelKOTSend();
    const item = window.STATE.activeOrderItems[idx];
    if (!item) return;

    if (delta > 0) {
      if (window.isStockItem(item)) {
        const success = billingPage.autoCommitBarItemChange(item.id, delta);
        if (!success) return; // Abort!
      }
    } else if (delta < 0) {
      if (window.isStockItem(item)) {
        billingPage.autoCommitBarItemChange(item.id, delta);
      }
    }

    item.qty += delta;
    if (item.qty <= 0) {
      window.STATE.activeOrderItems.splice(idx, 1);
    }
    
    billingPage.updateBillTotals();
    billingPage.renderBillItems();
    billingPage.syncHighlightButton();
    billingPage.saveDraft();
  },

  removeItem: (idx) => {
    billingPage.cancelKOTSend();
    const item = window.STATE.activeOrderItems[idx];
    if (!item) return;

    if (window.isStockItem(item)) {
      billingPage.autoCommitBarItemChange(item.id, -item.qty);
    }

    window.STATE.activeOrderItems.splice(idx, 1);
    billingPage.updateBillTotals();
    billingPage.renderBillItems();
    billingPage.syncHighlightButton();
    billingPage.saveDraft();
  },

  syncHighlightButton: () => {
    // Synchronize Menu add buttons state
    document.querySelectorAll('.fmc-add-btn').forEach(btn => {
      const pid = btn.getAttribute('data-pid');
      const inScratch = window.STATE.activeOrderItems.find(it => it.id === pid);
      if (inScratch) {
        btn.innerText = `Added (${inScratch.qty})`;
        btn.classList.add('added');
      } else {
        btn.innerText = 'ADD';
        btn.classList.remove('added');
      }
    });
  },

  updateBillTotals: () => {
    const foodSubtotal = window.STATE.activeOrderItems
      .filter(item => !window.isBarItem(item))
      .reduce((acc, item) => acc + (item.price * item.qty), 0);
    const barSubtotal = window.STATE.activeOrderItems
      .filter(item => window.isBarItem(item))
      .reduce((acc, item) => acc + (item.price * item.qty), 0);

    const subtotal = foodSubtotal + barSubtotal;
    const cgst = foodSubtotal * 0.025;
    const sgst = foodSubtotal * 0.025;
    const total = subtotal + cgst + sgst;

    document.getElementById('bill-subtotal').innerText = window.utils.formatCurrency(subtotal);
    document.getElementById('bill-cgst').innerText = window.utils.formatCurrency(cgst);
    document.getElementById('bill-sgst').innerText = window.utils.formatCurrency(sgst);
    document.getElementById('bill-total').innerText = window.utils.formatCurrency(total);

    const saveKotBtn = document.getElementById('btn-save-kot');
    if (saveKotBtn) {
      const hasFoodItems = window.STATE.activeOrderItems.some(item => window.shouldGenerateKOT(item));
      const tableId = parseInt(window.STATE.selectedTableId);
      const activeOrders = window.DB.get('active_orders', {});
      const tableOrder = activeOrders[tableId];

      if (tableOrder) {
        saveKotBtn.innerText = hasFoodItems ? 'Update KOT (Add/Change) [F11]' : 'Save Order to Bill [F11]';
      } else {
        saveKotBtn.innerText = hasFoodItems ? 'Send KOT (Order) [F11]' : 'Save Order to Bill [F11]';
      }
    }
  },

  renderMenu: () => {
    const foodGrid = document.getElementById('food-menu-grid');
    const barGrid = document.getElementById('bar-menu-grid');
    if (!foodGrid || !barGrid) return;

    const products = window.DB.get('products', []);
    
    // Filters products based on selected category and query
    const filtered = products.filter(p => {
      // Exclude "half" versions of rotis and papads
      const nameLower = p.name.toLowerCase();
      const isRotiOrPapad = p.category.toLowerCase() === 'roti' || nameLower.includes('papad');
      const isHalf = /\b(half|hf)\b|[-/](half|hf)$/i.test(p.name);
      if (isRotiOrPapad && isHalf) {
        return false;
      }

      const matchesCat = window.STATE.billingSelectedCategory === 'All' || p.category === window.STATE.billingSelectedCategory;
      const q = (window.STATE.billingSearchQuery || '').toLowerCase();
      // Search matches English name OR Marathi name OR unique item ID
      const marathi = window.utils.getMarathiName(p.name).toLowerCase();
      const matchesSearch = !q || p.name.toLowerCase().includes(q) || marathi.includes(q) || p.id.toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });

    const foodItems = filtered.filter(p => !window.isBarItem(p));
    const barItems = filtered.filter(p => window.isBarItem(p));

    // Render Food items
    if (foodItems.length === 0) {
      foodGrid.innerHTML = `<div style="grid-column: 1/-1; text-align: center; color: var(--text-muted); font-size: 0.82rem; padding: 20px;">No food items match filters.</div>`;
    } else {
      foodGrid.innerHTML = foodItems.map(p => {
        const inScratch = window.STATE.activeOrderItems.find(it => it.id === p.id);
        const addBtnText = inScratch ? `Added (${inScratch.qty})` : 'ADD';
        const addBtnClass = inScratch ? 'added' : '';
        return `
          <div class="food-menu-card" onclick="billingPage.openFoodQuantityModal('${p.id}')">
            <div class="fmc-left">
              <div class="fmc-top" style="align-items: flex-start;">
                <span class="fmc-veg-dot" style="background: ${p.category.includes('Non-Veg') ? '#ef4444' : 'var(--accent)'}; margin-top: 4px;"></span>
                <span class="fmc-name" style="display: flex; flex-direction: column; gap: 1px;">
                  <span>${p.name}</span>
                  <span style="font-size: 0.72rem; color: var(--text-muted); font-weight: normal;">${window.utils.getMarathiName(p.name)}</span>
                </span>
              </div>
              <span class="fmc-desc">Item Code: #${p.id}</span>
              <div class="fmc-meta">
                ${window.isStockItem(p) ? `<span>Stock: ${p.counterStock || 0} ${p.unit}</span>` : ''}
                <span>Cat: ${p.category}</span>
              </div>
            </div>
            <div class="fmc-right">
              <span class="fmc-emoji">${window.utils.getInitial(p.name)}</span>
              <span class="fmc-price">${window.utils.formatCurrency(p.price)}</span>
              <button class="fmc-add-btn ${addBtnClass}" data-pid="${p.id}">${addBtnText}</button>
            </div>
          </div>
        `;
      }).join('');
    }

    // Render Bar items
    if (barItems.length === 0) {
      barGrid.innerHTML = `<div style="grid-column: 1/-1; text-align: center; color: var(--text-muted); font-size: 0.82rem; padding: 20px;">No bar items match filters.</div>`;
    } else {
      barGrid.innerHTML = barItems.map(p => {
        const inScratch = window.STATE.activeOrderItems.find(it => (it.baseId === p.id || it.id === p.id));
        const addBtnText = inScratch ? `Added (${inScratch.qty})` : 'ADD';
        const addBtnClass = inScratch ? 'added' : '';
        const bCapacity = p.bottleSizeMl || 750;
        const stockStr = window.utils.formatStockDisplay(p.counterStock || 0, p.unit || 'Bottle', bCapacity);

        return `
          <div class="food-menu-card" onclick="billingPage.handleBarItemClick('${p.id}')">
            <div class="fmc-left">
              <div class="fmc-top" style="align-items: flex-start;">
                <span class="fmc-veg-dot" style="background: #a855f7; margin-top: 4px;"></span>
                <span class="fmc-name" style="display: flex; flex-direction: column; gap: 1px;">
                  <span>${p.name}</span>
                  <span style="font-size: 0.72rem; color: var(--text-muted); font-weight: normal;">${window.utils.getMarathiName(p.name)}</span>
                </span>
              </div>
              <span class="fmc-desc">Item Code: #${p.id} ${p.bottleSizeMl ? `(${p.bottleSizeMl}ml)` : ''}</span>
              <div class="fmc-meta">
                <span>Stock: ${stockStr}</span>
                <span>Cat: ${p.category}</span>
              </div>
            </div>
            <div class="fmc-right">
              <span class="fmc-emoji">${window.utils.getInitial(p.name)}</span>
              <span class="fmc-price">${window.utils.formatCurrency(p.price)}</span>
              <button class="fmc-add-btn ${addBtnClass}" data-pid="${p.id}">${addBtnText}</button>
            </div>
          </div>
        `;
      }).join('');
    }
  },

  handleBarItemClick: (pid) => {
    const products = window.DB.get('products', []);
    const product = products.find(p => p.id === pid);
    if (!product) return;

    if (product.isBar || product.unit === 'Bottle' || product.unit === 'Peg') {
      billingPage.openBarPortionModal(product, (portion, qty) => {
        billingPage.addMenuProductWithPortion(pid, portion, qty);
      });
    } else {
      billingPage.openFoodQuantityModal(pid);
    }
  },

  // Ask for the total quantity of a food/dessert item before adding it to the order.
  // When the item is already on the order sheet, the entered quantity becomes the new total.
  openFoodQuantityModal: (pid, options = {}) => {
    if (window.STATE.currentUser && window.STATE.currentUser.role === 'admin') {
      utils.showToast('Admin accounts cannot place orders. Use a cashier or waiter account.', 'warning');
      return false;
    }

    billingPage.cancelKOTSend();

    const products = window.DB.get('products', []);
    const product = products.find(p => p.id === pid);
    if (!product) return false;

    const existing = window.STATE.activeOrderItems.find(it => it.id === pid);
    const currentQty = existing ? (Number(existing.qty) || 0) : 0;
    const startQty = Math.max(1, currentQty);
    const isStock = window.isStockItem(product);
    const stockQty = product.counterStock || 0;
    const stockText = isStock ? ` &middot; Available: ${stockQty} ${product.unit || 'units'}` : '';
    const actionLabel = currentQty > 0 ? 'Set Quantity [Enter]' : 'Add to Order [Enter]';
    const helpText = currentQty > 0
      ? `Already added: ${currentQty}. Enter the new total for this order.`
      : 'Enter how many of this item to add.';

    const bodyHtml = `
      <div style="display: flex; align-items: center; gap: 12px; background: var(--bg-secondary); padding: 12px; border-radius: var(--radius-sm); border: 1px solid var(--border);">
        <span class="pc-emoji" style="width: 46px; height: 46px; font-size: 1.15rem;">${window.utils.getInitial(product.name)}</span>
        <div>
          <h4 style="margin: 0; font-size: 1.2rem; font-weight: 700;">${product.name}</h4>
          <span style="font-size: 0.85rem; color: var(--primary); font-family: monospace; font-weight: 700;">Code: #${product.id}</span>
          <div style="font-size: 0.8rem; color: var(--text-secondary); margin-top: 2px;">
            ${window.utils.formatCurrency(product.price)} each${stockText}
          </div>
        </div>
      </div>

      <div style="display: flex; flex-direction: column; gap: 10px; margin-top: 14px; background: var(--border-light); padding: 14px; border-radius: var(--radius-sm); border: 1px solid var(--border);">
        <div style="display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap;">
          <div>
            <label for="food-qty-input" style="font-weight: 700; font-size: 0.88rem; text-transform: uppercase; letter-spacing: 0.5px; color: var(--text-secondary);">Total Quantity</label>
            <div style="font-size: 0.78rem; color: var(--text-muted); margin-top: 2px;">${helpText}</div>
          </div>
          <div style="display: flex; align-items: center; gap: 8px;">
            <button type="button" class="btn btn-sm btn-outline" id="food-qty-minus" style="width: 36px; height: 36px; font-size: 1.3rem; font-weight: bold; border-radius: 50%;">-</button>
            <input type="number" id="food-qty-input" min="1" step="1" value="${startQty}" style="width: 72px; text-align: center; font-weight: 800; font-size: 1.25rem; border: 1px solid var(--border); background: var(--bg-secondary); border-radius: 8px; padding: 4px; color: var(--text-primary);">
            <button type="button" class="btn btn-sm btn-outline" id="food-qty-plus" style="width: 36px; height: 36px; font-size: 1.3rem; font-weight: bold; border-radius: 50%;">+</button>
          </div>
        </div>

        <div style="display: flex; gap: 6px; justify-content: flex-end; flex-wrap: wrap;" id="food-qty-quick-btns">
          ${[1, 2, 3, 5, 10].map(q => `<button type="button" class="btn btn-xs btn-outline food-qty-quick-btn" data-qty="${q}" style="padding: 4px 10px; font-size: 0.8rem; font-weight: 700;">${q}</button>`).join('')}
        </div>
      </div>
    `;

    const footerHtml = `
      <button class="btn btn-secondary" onclick="utils.hideModal()">Cancel</button>
      <button class="btn btn-primary" id="food-qty-confirm-btn" style="font-weight: 600;">${actionLabel}</button>
    `;

    window.utils.showModal(`Select Quantity - ${product.name}`, bodyHtml, footerHtml);

    const confirmBtn = document.getElementById('food-qty-confirm-btn');
    const qtyInput = document.getElementById('food-qty-input');
    const minusBtn = document.getElementById('food-qty-minus');
    const plusBtn = document.getElementById('food-qty-plus');
    const quickBtns = document.querySelectorAll('.food-qty-quick-btn');

    const getQty = () => {
      const parsed = parseInt(qtyInput.value, 10);
      return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
    };

    const setQty = (value) => {
      const parsed = parseInt(value, 10);
      qtyInput.value = Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
    };

    minusBtn.addEventListener('click', () => setQty(getQty() - 1));
    plusBtn.addEventListener('click', () => setQty(getQty() + 1));
    quickBtns.forEach(btn => {
      btn.addEventListener('click', () => setQty(btn.getAttribute('data-qty')));
    });

    qtyInput.addEventListener('blur', () => setQty(qtyInput.value));
    qtyInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        confirmBtn.click();
      }
    });

    confirmBtn.addEventListener('click', () => {
      const totalQty = getQty();
      const delta = totalQty - currentQty;
      window.utils.hideModal();

      if (delta === 0) {
        window.utils.showToast(`${product.name} quantity unchanged`, 'info');
      } else if (currentQty > 0) {
        const idx = window.STATE.activeOrderItems.findIndex(it => it.id === pid);
        if (idx !== -1) {
          const beforeQty = window.STATE.activeOrderItems[idx].qty;
          billingPage.changeQty(idx, delta);
          const afterItem = window.STATE.activeOrderItems[idx];
          const afterQty = afterItem ? afterItem.qty : 0;
          if (afterQty !== beforeQty) {
            window.utils.showToast(`${product.name} total quantity set to ${totalQty}`, 'success');
          }
        }
      } else if (delta > 0) {
        if (!billingPage.addMenuProduct(pid, delta)) return;
      }

      if (typeof options.onDone === 'function') options.onDone();
    });

    setTimeout(() => {
      if (qtyInput) {
        qtyInput.focus();
        qtyInput.select();
      }
    }, 0);

    return true;
  },

  openBarPortionModal: (product, callback) => {
    billingPage.cancelKOTSend();

    const bCapacity = product.bottleSizeMl || (product.category === 'Beer' ? 650 : 750);
    const fullBottlePrice = product.price;
    const isBeer = product.category === 'Beer' || (product.unit === 'Bottle' && !product.pegPrice30ml);
    const isGlass = product.unit === 'Glass';

    let portions = [];
    if (isBeer) {
      portions = [
        { label: `Full Bottle / Can (${bCapacity} ml)`, ml: bCapacity, price: fullBottlePrice }
      ];
    } else if (isGlass) {
      portions = [
        { label: '1 Glass / Serve', ml: 1, price: fullBottlePrice }
      ];
    } else {
      const base30mlPrice = product.pegPrice30ml || (product.unit === 'Peg' ? product.price : Math.round((product.price / bCapacity) * 30));
      portions = [
        { label: '30 ml (Small Peg)', ml: 30, price: base30mlPrice },
        { label: '60 ml (Large Peg)', ml: 60, price: base30mlPrice * 2 },
        { label: '90 ml (3 Pegs)', ml: 90, price: base30mlPrice * 3 },
        { label: '180 ml (Quarter / Nip)', ml: 180, price: base30mlPrice * 6 },
        { label: '375 ml (Half Bottle)', ml: 375, price: Math.round((fullBottlePrice / bCapacity) * 375) },
        { label: `Full Bottle (${bCapacity} ml)`, ml: bCapacity, price: fullBottlePrice }
      ];
    }

    // Default selection: for spirits default to 60ml or Full Bottle, for Beer default to Full Bottle
    let defaultIdx = isBeer || isGlass ? 0 : (portions.findIndex(p => p.ml === 60) !== -1 ? portions.findIndex(p => p.ml === 60) : 0);
    let selectedPortion = portions[defaultIdx];

    const bodyHtml = `
      <div style="display: flex; flex-direction: column; gap: 14px;">
        <div style="display: flex; align-items: center; gap: 12px; background: var(--bg-secondary); padding: 12px; border-radius: var(--radius-sm); border: 1px solid var(--border);">
          <span class="pc-emoji" style="width: 46px; height: 46px; font-size: 1.15rem;">${window.utils.getInitial(product.name)}</span>
          <div>
            <h4 style="margin: 0; font-size: 1.2rem; font-weight: 700;">${product.name}</h4>
            <span style="font-size: 0.85rem; color: var(--primary); font-family: monospace; font-weight: 700;">Code: #${product.id}</span>
            <div style="font-size: 0.8rem; color: var(--text-secondary); margin-top: 2px;">
              Bar Counter Stock: <strong style="color: var(--success);">${window.utils.formatStockDisplay(product.counterStock || 0, product.unit || 'Bottle', bCapacity)}</strong>
            </div>
          </div>
        </div>

        <div style="font-size: 0.85rem; font-weight: 700; text-transform: uppercase; color: var(--text-secondary);">${isBeer ? 'Portion Size' : 'Select Peg / Portion Size'}</div>

        <div style="display: grid; grid-template-columns: ${portions.length === 1 ? '1fr' : '1fr 1fr'}; gap: 10px;" id="portion-options-grid">
          ${portions.map((p, idx) => {
            const isSelected = idx === defaultIdx;
            const borderStyle = isSelected ? 'border: 2px solid var(--primary); background: var(--primary-soft);' : 'border: 1.5px solid var(--border); background: var(--bg-secondary);';
            return `
              <button type="button" class="btn btn-outline portion-opt-btn" data-idx="${idx}" style="display: flex; flex-direction: column; align-items: flex-start; padding: 10px 14px; text-align: left; border-radius: var(--radius-sm); ${borderStyle} cursor: pointer; transition: all 0.2s;">
                <span style="font-weight: 700; font-size: 0.95rem; color: var(--text-primary);">${p.label}</span>
                <span style="font-size: 0.88rem; color: var(--accent); font-weight: 700; margin-top: 2px;">₹${p.price}</span>
              </button>
            `;
          }).join('')}
        </div>

        <div style="display: flex; flex-direction: column; gap: 8px; margin-top: 6px; background: var(--border-light); padding: 12px; border-radius: var(--radius-sm); border: 1px solid var(--border);">
          <div style="display: flex; align-items: center; justify-content: space-between;">
            <label for="portion-qty-input" style="font-weight: 700; font-size: 0.88rem; text-transform: uppercase; letter-spacing: 0.5px; color: var(--text-secondary);">Select Quantity:</label>
            <div style="display: flex; align-items: center; gap: 8px;">
              <button type="button" class="btn btn-sm btn-outline" id="portion-qty-minus" style="width: 36px; height: 36px; font-size: 1.3rem; font-weight: bold; border-radius: 50%;">-</button>
              <input type="number" id="portion-qty-input" min="1" value="1" style="width: 65px; text-align: center; font-weight: 800; font-size: 1.25rem; border: 1px solid var(--border); background: var(--bg-secondary); border-radius: 8px; padding: 4px; color: var(--text-primary);">
              <button type="button" class="btn btn-sm btn-outline" id="portion-qty-plus" style="width: 36px; height: 36px; font-size: 1.3rem; font-weight: bold; border-radius: 50%;">+</button>
            </div>
          </div>

          <div style="display: flex; gap: 6px; justify-content: flex-end; margin-top: 4px;" id="portion-quick-qty-btns">
            <button type="button" class="btn btn-xs btn-outline quick-qty-btn" data-qty="1" style="padding: 4px 10px; font-size: 0.8rem; font-weight: 700;">1</button>
            <button type="button" class="btn btn-xs btn-outline quick-qty-btn" data-qty="2" style="padding: 4px 10px; font-size: 0.8rem; font-weight: 700;">2</button>
            <button type="button" class="btn btn-xs btn-outline quick-qty-btn" data-qty="3" style="padding: 4px 10px; font-size: 0.8rem; font-weight: 700;">3</button>
            <button type="button" class="btn btn-xs btn-outline quick-qty-btn" data-qty="5" style="padding: 4px 10px; font-size: 0.8rem; font-weight: 700;">5</button>
            <button type="button" class="btn btn-xs btn-outline quick-qty-btn" data-qty="12" style="padding: 4px 10px; font-size: 0.8rem; font-weight: 700;">12 (Case)</button>
          </div>
        </div>
      </div>
    `;

    const footerHtml = `
      <button class="btn btn-secondary" onclick="utils.hideModal()">Cancel</button>
      <button class="btn btn-primary" id="portion-modal-confirm-btn" style="background: var(--primary); font-weight: 600;">Add to Order [Enter]</button>
    `;

    window.utils.showModal(`Bar Item - ${product.name}`, bodyHtml, footerHtml);

    const confirmBtn = document.getElementById('portion-modal-confirm-btn');
    const qtyInput = document.getElementById('portion-qty-input');
    const optBtns = document.querySelectorAll('.portion-opt-btn');
    const quickQtyBtns = document.querySelectorAll('.quick-qty-btn');

    optBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        optBtns.forEach(b => {
          b.style.border = '1.5px solid var(--border)';
          b.style.background = 'var(--bg-secondary)';
        });
        btn.style.border = '2px solid var(--primary)';
        btn.style.background = 'var(--primary-soft)';
        const idx = parseInt(btn.getAttribute('data-idx'));
        selectedPortion = portions[idx];
        if (confirmBtn) confirmBtn.disabled = false;
      });
    });

    document.getElementById('portion-qty-minus').addEventListener('click', () => {
      let q = parseInt(qtyInput.value) || 1;
      if (q > 1) qtyInput.value = q - 1;
    });

    document.getElementById('portion-qty-plus').addEventListener('click', () => {
      let q = parseInt(qtyInput.value) || 1;
      qtyInput.value = q + 1;
    });

    quickQtyBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const q = parseInt(btn.getAttribute('data-qty'));
        if (qtyInput) qtyInput.value = q;
      });
    });

    if (qtyInput) {
      qtyInput.focus();
      qtyInput.select();
      qtyInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          if (confirmBtn) confirmBtn.click();
        }
      });
    }

    if (confirmBtn) {
      confirmBtn.addEventListener('click', () => {
        if (!selectedPortion) return;
        const qty = parseInt(qtyInput.value) || 1;
        window.utils.hideModal();
        if (typeof callback === 'function') {
          callback(selectedPortion, qty);
        }
      });
    }
  },

  addMenuProductWithPortion: (pid, portion, customQty = 1) => {
    if (window.STATE.currentUser && window.STATE.currentUser.role === 'admin') {
      utils.showToast('Admin accounts cannot place orders. Use a cashier or waiter account.', 'warning');
      return false;
    }

    billingPage.cancelKOTSend();

    const products = window.DB.get('products', []);
    const product = products.find(p => p.id === pid);
    if (!product) return false;

    const bCapacity = product.bottleSizeMl || 750;
    const mlNeeded = (portion.ml * customQty);
    const bottleEquivalent = mlNeeded / bCapacity;

    const currentStock = product.counterStock || 0;
    if (bottleEquivalent > currentStock) {
      const bodyHtml = `
        <div style="text-align: center; padding: 20px 10px;">
          
          <h3 style="color: var(--danger); font-size: 1.8rem; margin: 0 0 10px 0; font-weight: 800;">INSUFFICIENT BAR STOCK</h3>
          <p style="font-size: 1.15rem; line-height: 1.5; color: var(--text-primary); margin: 0 0 10px 0;">
            Requested <strong style="color: var(--danger);">${customQty} x ${portion.label} (${mlNeeded} ml)</strong> of <strong>${product.name}</strong>
          </p>
          <p style="font-size: 1.05rem; color: var(--text-secondary); margin: 0;">
            Bar counter stock has <strong style="color: var(--success);">${window.utils.formatStockDisplay(currentStock, product.unit || 'Bottle', bCapacity)}</strong>.
          </p>
        </div>
      `;
      const footerHtml = `<button class="btn btn-primary btn-full" onclick="utils.hideModal()">Understand & Close</button>`;
      utils.showModal('Insufficient Bar Stock', bodyHtml, footerHtml);
      return false;
    }

    const itemCompositeId = `${pid}_${portion.ml}`;
    const itemName = `${product.name} (${portion.ml}ml)`;

    // Commit bar stock deduction
    const commitSuccess = billingPage.autoCommitBarItemChange(pid, bottleEquivalent, {
      compositeId: itemCompositeId,
      name: itemName,
      price: portion.price,
      portionMl: portion.ml,
      customQty: customQty
    });

    if (!commitSuccess) return false;

    const existing = window.STATE.activeOrderItems.find(it => it.id === itemCompositeId);
    if (existing) {
      existing.qty += customQty;
    } else {
      window.STATE.activeOrderItems.push({
        id: itemCompositeId,
        baseId: pid,
        name: itemName,
        price: portion.price,
        category: product.category,
        emoji: product.emoji,
        isBar: true,
        portionMl: portion.ml,
        qty: customQty,
        kotQty: 0
      });
    }

    billingPage.updateBillTotals();
    billingPage.renderBillItems();
    billingPage.syncHighlightButton();
    billingPage.saveDraft();
    utils.showToast(`Added ${itemName} (x${customQty}) to order`, 'success');
    return true;
  },

  addMenuProduct: (pid, customQty = 1) => {
    // Block admin from placing orders
    if (window.STATE.currentUser && window.STATE.currentUser.role === 'admin') {
      utils.showToast('Admin accounts cannot place orders. Use a cashier or waiter account.', 'warning');
      return false;
    }
    billingPage.cancelKOTSend();
    const products = window.DB.get('products', []);
    const product = products.find(p => p.id === pid);
    if (!product) return false;

    const existing = window.STATE.activeOrderItems.find(it => it.id === pid);
    const currentQty = existing ? existing.qty : 0;
    const requestedQty = currentQty + customQty;

    const stockToCheck = window.isStockItem(product) 
      ? (product.counterStock || 0) 
      : Infinity;
    if (requestedQty > stockToCheck) {
      const stockType = product.isBar ? 'Bar Counter' : 'Warehouse';
      const bodyHtml = `
        <div style="text-align: center; padding: 20px 10px;">
          
          <h3 style="color: var(--danger); font-size: 1.8rem; margin: 0 0 10px 0; font-weight: 800; letter-spacing: 0.5px;">INSUFFICIENT STOCK</h3>
          <p style="font-size: 1.2rem; line-height: 1.5; color: var(--text-primary); margin: 0 0 10px 0; font-weight: 600;">
            Requested: <span style="color: var(--danger); font-size: 1.35rem;">${requestedQty} units</span> of <strong style="color: var(--accent);">${product.name}</strong>
          </p>
          <p style="font-size: 1.1rem; color: var(--text-secondary); margin: 0;">
            Only <strong style="color: var(--success); font-size: 1.25rem;">${stockToCheck}</strong> units are available in <strong>${stockType} Stock</strong>.
          </p>
        </div>
      `;
      const footerHtml = `
        <button class="btn btn-primary btn-full" id="btn-understand-close" onclick="utils.hideModal()" style="padding: 10px; font-weight: 700; font-size: 0.95rem;">Understand & Close</button>
      `;
      utils.showModal('Product Unavailable', bodyHtml, footerHtml);
      return false;
    }

    if (window.isStockItem(product)) {
      const success = billingPage.autoCommitBarItemChange(pid, customQty);
      if (!success) return false; // Abort!
    }

    if (existing) {
      existing.qty += customQty;
    } else {
      window.STATE.activeOrderItems.push({
        id: product.id,
        name: product.name,
        price: product.price,
        category: product.category,
        emoji: product.emoji,
        isBar: product.isBar,
        qty: customQty,
        kotQty: 0
      });
    }

    billingPage.updateBillTotals();
    billingPage.renderBillItems();
    billingPage.syncHighlightButton();
    billingPage.saveDraft();
    utils.showToast(`Added ${product.name} (x${customQty}) to order sheet`, 'success');
    return true;
  },

  filterMenu: (query) => {
    window.STATE.billingSearchQuery = query;
    billingPage.renderMenu();
  },

  // The first Enter only arms the KOT send. The second Enter generates/prints the KOT.
  // This applies to new tables and ongoing tables alike, so more items can be added safely.
  requestKOTSend: (options = {}) => {
    const hasPendingKotItems = (window.STATE.activeOrderItems || []).some(item => {
      const isFood = typeof window.shouldGenerateKOT === 'function' ? window.shouldGenerateKOT(item) : !item.isBar;
      return isFood && (item.qty || 0) > (item.kotQty || 0);
    });

    // With no pending KOT items there is nothing to print; keep the normal save behaviour.
    if (!hasPendingKotItems) {
      return billingPage.saveKOT(options);
    }

    if (window.STATE.kotSendArmed) {
      billingPage.cancelKOTSend();
      return billingPage.saveKOT(options);
    }

    window.STATE.kotSendArmed = true;
    if (window.STATE.kotSendTimer) clearTimeout(window.STATE.kotSendTimer);
    window.STATE.kotSendTimer = setTimeout(() => {
      window.STATE.kotSendArmed = false;
      window.STATE.kotSendTimer = null;
    }, 4000);
    utils.showToast('Press Enter again to generate & print the KOT', 'info');
    return false;
  },

  cancelKOTSend: () => {
    window.STATE.kotSendArmed = false;
    if (window.STATE.kotSendTimer) {
      clearTimeout(window.STATE.kotSendTimer);
      window.STATE.kotSendTimer = null;
    }
  },

  // Save/Send KOT (Adds/updates items to table ongoing order)
  // options.keepTab keeps the Quick Order Pad open for consecutive item entry.
  saveKOT: (options = {}) => {
    billingPage.cancelKOTSend();

    // Block admin from sending/modifying KOTs
    if (window.STATE.currentUser && window.STATE.currentUser.role === 'admin') {
      utils.showToast('Admin accounts cannot place or modify orders.', 'warning');
      return;
    }
    const tableId = parseInt(window.STATE.selectedTableId);
    const tables = window.DB.get('tables', []);
    const table = tables.find(t => t.id === tableId);
    const isCounter = table && table.number.toLowerCase() === 'counter';

    const waiterSelect = document.getElementById('bill-waiter-select');
    if (waiterSelect && !waiterSelect.value && window.PHYSICAL_WAITERS && window.PHYSICAL_WAITERS.length > 0 && !isCounter) {
      waiterSelect.value = window.PHYSICAL_WAITERS[0];
    }
    const waiter = waiterSelect ? waiterSelect.value : '';
    const comments = document.getElementById('bill-comment').value;

    if (window.STATE.activeOrderItems.length === 0) {
      utils.showToast('Please add at least one item to the order sheet!', 'warning');
      return;
    }

    if (!waiter && !isCounter) {
      utils.showToast('Please assign a physical waiter for service!', 'warning');
      return;
    }

    // Save to active_orders
    const activeOrders = window.DB.get('active_orders', {});
    const oldOrder = activeOrders[tableId];
    const oldItems = oldOrder ? oldOrder.items : [];

    const kots = window.DB.get('kots', []);
    // Find active cooking/pending KOTs for this table in kitchen queue (handle numeric or string tableId)
    const activeTableKots = kots.filter(k => String(k.tableId) === String(tableId) && (k.status === 'pending' || k.status === 'cooking'));

    const allItemsToAdd = [];
    const allItemsToReduce = [];

    // Compare window.STATE.activeOrderItems with oldItems to find increases and decreases
    window.STATE.activeOrderItems.forEach(newItem => {
      const oldItem = oldItems.find(o => o.id === newItem.id);
      const oldKotQty = oldItem ? (oldItem.kotQty || 0) : 0;
      const diff = newItem.qty - oldKotQty;

      if (diff > 0) {
        allItemsToAdd.push({ ...newItem, qty: diff });
      } else if (diff < 0) {
        allItemsToReduce.push({ ...newItem, qty: Math.abs(diff) });
      }
    });

    // Also check for completely removed items
    oldItems.forEach(oldItem => {
      const newItem = window.STATE.activeOrderItems.find(n => n.id === oldItem.id);
      const oldKotQty = oldItem ? (oldItem.kotQty || 0) : 0;
      if (!newItem && oldKotQty > 0) {
        allItemsToReduce.push({ ...oldItem, qty: oldKotQty });
      }
    });

    // Filter food/dessert items only for KOT generation
    const itemsToAdd = allItemsToAdd.filter(item => window.shouldGenerateKOT(item));
    const itemsToReduce = allItemsToReduce.filter(item => window.shouldGenerateKOT(item));

    // Handle reductions in the active KOTs first
    itemsToReduce.forEach(redItem => {
      let qtyNeededToReduce = redItem.qty;

      // Reduce from active KOTs (starting from most recent)
      for (let i = activeTableKots.length - 1; i >= 0 && qtyNeededToReduce > 0; i--) {
        const currentKot = activeTableKots[i];
        const kotItem = currentKot.items.find(it => it.id === redItem.id);

        if (kotItem) {
          const reduceQty = Math.min(kotItem.qty, qtyNeededToReduce);
          kotItem.qty -= reduceQty;
          qtyNeededToReduce -= reduceQty;

          if (kotItem.qty <= 0) {
            currentKot.items = currentKot.items.filter(it => it.id !== redItem.id);
          }
        }
      }
    });

    let printKotHtml = '';
    let newKotIdGenerated = '';

    // Generate a fresh KOT for every batch of newly ordered items,
    // even when the table already has a KOT in progress.
    if (itemsToAdd.length > 0) {
      const kotId = `KOT-${Math.floor(1000 + Math.random() * 9000)}`;
      newKotIdGenerated = kotId;
      const newKot = {
        id: kotId,
        tableId: tableId,
        tableName: table ? table.number : `Table ${tableId}`,
        waiter: waiter,
        items: itemsToAdd.map(item => ({
          id: item.id,
          name: item.name,
          qty: item.qty,
          category: item.category,
          emoji: item.emoji,
          isBar: item.isBar
        })),
        comments: comments,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        date: window.utils.getBusinessDate(),
        status: 'cooking'
      };
      kots.push(newKot);
      utils.showToast(`New KOT generated successfully (${kotId})`, 'success');
    }

    // Cancel any active KOTs that have become empty
    activeTableKots.forEach(kot => {
      if (kot.items.length === 0) {
        kot.status = 'cancelled';
      }
    });

    // Save updated KOTs list
    window.DB.set('kots', kots);

    // Update kotQty in activeOrderItems
    window.STATE.activeOrderItems.forEach(item => {
      if (window.shouldGenerateKOT(item)) {
        item.kotQty = item.qty;
      } else {
        item.kotQty = 0;
      }
    });

    // Save to active_orders (clear comments so they don't persist for future items)
    activeOrders[tableId] = {
      items: window.STATE.activeOrderItems,
      waiter: waiter,
      comments: '',
      timestamp: oldOrder ? oldOrder.timestamp : new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })
    };
    window.DB.set('active_orders', activeOrders);
    billingPage.clearDraft(tableId);

    // Print slip if there were items added
    if (itemsToAdd.length > 0 && newKotIdGenerated) {
      const getTableCode = (tblNum) => {
        const digits = tblNum.match(/\d+/);
        if (digits) {
          if (tblNum.includes('AC')) return `AC${digits[0]}`;
          return `G${digits[0]}`;
        }
        return tblNum;
      };
      
      const tablesList = window.DB.get('tables', []);
      const currentTable = tablesList.find(t => t.id === tableId);
      const tableCode = currentTable ? getTableCode(currentTable.number) : `T${tableId}`;

      const kotDateStr = window.utils.formatReceiptDate(new Date());
      const kotTimeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true });

      const kotHtml = `
        <div style="text-align: center; margin-bottom: 8px;">
          <h3 style="font-weight: 800; font-size: 1.1rem; margin: 0 0 4px 0;">KITCHEN ORDER TICKET (KOT)</h3>
          <p style="margin: 0 0 2px 0; font-weight: bold; font-size: 1.05rem;">${newKotIdGenerated}</p>
        </div>
        <hr style="border: 0; border-top: 1px dashed #000; margin: 6px 0;">
        <div style="display: flex; justify-content: space-between;">
          <span>Table: ${currentTable ? currentTable.number : `Table ${tableId}`} (${tableCode})</span>
          <span>Date: ${kotDateStr}</span>
        </div>
        <div style="display: flex; justify-content: space-between;">
          <span>Waiter: ${waiter || 'None'}</span>
          <span>Time: ${kotTimeStr}</span>
        </div>
        <hr style="border: 0; border-top: 1px dashed #000; margin: 6px 0;">
        <table style="width: 100%; border-collapse: collapse; font-family: monospace; font-size: 12px;">
          <thead>
            <tr style="border-bottom: 1px dashed #000;">
              <th style="text-align: left; padding: 4px 0; width: 80%;">Item Name</th>
              <th style="text-align: right; padding: 4px 0; width: 20%;">Qty</th>
            </tr>
          </thead>
          <tbody>
            ${itemsToAdd.map(item => `
              <tr>
                <td style="padding: 4px 0;">${item.name} (#${item.id})</td>
                <td style="text-align: right; padding: 4px 0;">${item.qty}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
        ${comments ? `
          <hr style="border: 0; border-top: 1px dashed #000; margin: 6px 0;">
          <div style="font-size: 11px; font-style: italic;">
            <strong>Note:</strong> "${comments}"
          </div>
        ` : ''}
        <hr style="border: 0; border-top: 1px dashed #000; margin: 6px 0;">
        <div style="text-align: center; font-size: 10px; margin-top: 6px; color: #555;">
          Sent to Kitchen &bull; Powered by HotelPro
        </div>
      `;
      
      setTimeout(() => {
        billingPage.printThermalReceipt(kotHtml);
      }, 300);
    } else if (itemsToReduce.length > 0) {
      utils.showToast('KOT updated (items reduced) successfully', 'success');
      
      // Print a KOT cancellation/reduction slip so the kitchen knows!
      const getTableCode = (tblNum) => {
        const digits = tblNum.match(/\d+/);
        if (digits) {
          if (tblNum.includes('AC')) return `AC${digits[0]}`;
          return `G${digits[0]}`;
        }
        return tblNum;
      };
      
      const tablesList = window.DB.get('tables', []);
      const currentTable = tablesList.find(t => t.id === tableId);
      const tableCode = currentTable ? getTableCode(currentTable.number) : `T${tableId}`;

      const kotDateStr = window.utils.formatReceiptDate(new Date());
      const kotTimeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true });

      const reduceKotHtml = `
        <div style="text-align: center; margin-bottom: 8px;">
          <h2 style="font-weight: 800; font-size: 1.25rem; margin: 0 0 4px 0; color: var(--danger); border: 2px solid var(--danger); padding: 4px;">KOT REDUCED</h2>
          <p style="margin: 4px 0 2px 0; font-weight: bold; font-size: 1.05rem;">${currentTable ? currentTable.number : `Table ${tableId}`} Update</p>
        </div>
        <hr style="border: 0; border-top: 1px dashed #000; margin: 6px 0;">
        <div style="display: flex; justify-content: space-between;">
          <span>Table: ${currentTable ? currentTable.number : `Table ${tableId}`} (${tableCode})</span>
          <span>Date: ${kotDateStr}</span>
        </div>
        <div style="display: flex; justify-content: space-between;">
          <span>Waiter: ${waiter || 'None'}</span>
          <span>Time: ${kotTimeStr}</span>
        </div>
        <hr style="border: 0; border-top: 1px dashed #000; margin: 6px 0;">
        <table style="width: 100%; border-collapse: collapse; font-family: monospace; font-size: 12px;">
          <thead>
            <tr style="border-bottom: 1px dashed #000;">
              <th style="text-align: left; padding: 4px 0; width: 80%;">Item Name</th>
              <th style="text-align: right; padding: 4px 0; width: 20%;">Qty Cancelled</th>
            </tr>
          </thead>
          <tbody>
            ${itemsToReduce.map(item => `
              <tr style="color: #ef4444; text-decoration: line-through;">
                <td style="padding: 4px 0;">${item.name} (#${item.id})</td>
                <td style="text-align: right; padding: 4px 0;">${item.qty}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
        <hr style="border: 0; border-top: 1px dashed #000; margin: 6px 0;">
        <div style="text-align: center; font-size: 10px; margin-top: 6px; color: #ef4444; font-weight: bold;">
          STOP PREPARING REDUCED ITEMS
        </div>
      `;
      
      setTimeout(() => {
        billingPage.printThermalReceipt(reduceKotHtml);
      }, 300);
    } else {
      utils.showToast('Order sheet updated successfully', 'success');
    }

    // Update table details in tables list
    const tableIdx = tables.findIndex(t => parseInt(t.id) === parseInt(tableId));
    if (tableIdx !== -1) {
      const foodSubtotal = window.STATE.activeOrderItems
        .filter(item => !window.isBarItem(item))
        .reduce((acc, item) => acc + (item.price * item.qty), 0);
      const barSubtotal = window.STATE.activeOrderItems
        .filter(item => window.isBarItem(item))
        .reduce((acc, item) => acc + (item.price * item.qty), 0);
      const subtotal = foodSubtotal + barSubtotal;
      const cgst = foodSubtotal * 0.025;
      const sgst = foodSubtotal * 0.025;
      tables[tableIdx].status = 'occupied';
      tables[tableIdx].waiter = waiter;
      tables[tableIdx].time = activeOrders[tableId].timestamp;
      tables[tableIdx].amount = subtotal + cgst + sgst;
      window.DB.set('tables', tables);
    }

    // Deduct stock for new items added (bar only)
    const products = window.DB.get('products', []);
    allItemsToAdd.forEach(item => {
      const prod = products.find(p => p.id === item.id);
      if (prod && prod.isBar) {
        prod.counterStock = Math.max(0, (prod.counterStock || 0) - item.qty);
      }
    });
    // Add back stock for reduced items (bar only)
    allItemsToReduce.forEach(item => {
      const prod = products.find(p => p.id === item.id);
      if (prod && prod.isBar) {
        prod.counterStock = (prod.counterStock || 0) + item.qty;
      }
    });
    window.DB.set('products', products);

    if (options.keepTab) {
      // Refresh the order sheet in place so the Quick Order Pad, category,
      // scroll position and search field stay ready for the next item.
      billingPage.loadTableData();
      billingPage.syncHighlightButton();
    } else {
      // Normal manual Send KOT keeps the existing behaviour.
      window.STATE.managerBillingSubTab = 'active';
      billingPage.render(document.getElementById('main-content-area'));
    }
  },

  // Checkout table and print receipt (Generates invoice record, frees table)
  printThermalReceipt: (htmlContent) => {
    const printWindow = window.open('', '_blank', 'width=450,height=600');
    if (!printWindow) {
      utils.showToast('Popup blocker prevented printing. Please allow popups.', 'warning');
      return;
    }
    printWindow.document.write('<html><head><title>Print Receipt</title>');
    printWindow.document.write('<style>');
    printWindow.document.write(`
      body {
        margin: 0;
        padding: 10px;
        font-family: monospace;
        font-size: 12px;
        color: #000;
        background: #fff;
      }
      table {
        width: 100%;
        border-collapse: collapse;
      }
      th, td {
        font-family: monospace;
        font-size: 12px;
        padding: 3px 0;
      }
      hr {
        border: 0;
        border-top: 1px dashed #000;
        margin: 6px 0;
      }
      .text-center { text-align: center; }
      .text-right { text-align: right; }
      .bold { font-weight: bold; }
    `);
    printWindow.document.write('</style></head><body>');
    printWindow.document.write(htmlContent);
    printWindow.document.write('</body></html>');
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => {
      printWindow.print();
      printWindow.close();
    }, 500);
  },

  // Checkout table and print receipt (Generates invoice record, frees table)
  checkoutBill: () => {
    const tableId = parseInt(window.STATE.selectedTableId);
    const settings = window.DB.get('hotel_settings', {
      hotelName: 'Hotel Hans Imperial & Bar',
      address: 'Vadala Road, Dhangaon, Paithan',
      gstin: '27AGRPP4249H1ZU',
      phone: '7057514444'
    });
    const activeOrders = window.DB.get('active_orders', {});
    const order = activeOrders[tableId];

    if (!order) {
      utils.showToast('No active orders found for this table!', 'error');
      return;
    }

    const tables = window.DB.get('tables', []);
    const table = tables.find(t => t.id === tableId);
    if (!table) return;

    // Split items into food and bar
    const foodItems = order.items.filter(item => !window.isBarItem(item));
    const barItems = order.items.filter(item => window.isBarItem(item));

    // Calculate food totals
    const foodSubtotal = foodItems.reduce((acc, item) => acc + (item.price * item.qty), 0);
    const cgst = foodSubtotal * 0.025;
    const sgst = foodSubtotal * 0.025;
    const totalFoodAmount = foodSubtotal + cgst + sgst;

    // Calculate bar totals (tax-free or tax built-in)
    const barSubtotal = barItems.reduce((acc, item) => acc + (item.price * item.qty), 0);

    // Grand total
    const grandTotal = totalFoodAmount + barSubtotal;
    const grandTotalWords = window.utils.numToWords(grandTotal);

    const invoiceId = window.utils.generateId('INV');
    const completedOrders = window.DB.get('orders', []);
    
    // Sequential receipt numbers
    const foodBillCount = completedOrders.filter(o => o.items.some(item => !window.isBarItem(item))).length;
    const liquorBillCount = completedOrders.filter(o => o.items.some(item => window.isBarItem(item))).length;

    const foodBillNoVal = 6117 + foodBillCount;
    const foodBillNo = foodBillNoVal.toLocaleString('en-IN');
    const liquorBillNo = (94 + liquorBillCount).toString();

    const getTableCode = (tblNum) => {
      const digits = tblNum.match(/\d+/);
      if (digits) {
        if (tblNum.includes('AC')) {
          return `AC${digits[0]}`;
        }
        return `G${digits[0]}`;
      }
      return tblNum;
    };
    const tableCode = getTableCode(table.number);

    const transNo = 130 + completedOrders.length;
    const receiptDateStr = window.utils.formatReceiptDate(new Date());
    const endTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true });

    // Build Receipt Body
    let receiptBody = '';
    
    // --- FOOD BILL SECTION ---
    if (foodItems.length > 0) {
      receiptBody += `
        <tr style="border-bottom: 1px dashed var(--border); background: var(--bg-secondary);">
          <td colspan="3" style="font-weight: bold; padding: 6px 4px; color: var(--accent); font-family: monospace;">Food Bill No. ${foodBillNo}</td>
        </tr>
      `;
      foodItems.forEach(item => {
        receiptBody += `
          <tr>
            <td style="padding: 4px 4px; font-family: monospace;">${item.name}</td>
            <td style="text-align: center; padding: 4px 0; font-family: monospace;">${item.qty}</td>
            <td style="text-align: right; padding: 4px 4px; font-family: monospace;">${window.utils.formatCurrency(item.price * item.qty)}</td>
          </tr>
        `;
      });
      receiptBody += `
        <tr style="border-top: 1px dashed var(--border); font-size: 0.78rem; color: var(--text-secondary);">
          <td style="padding: 4px 4px; font-style: italic; font-family: monospace;">GST No. ${settings.gstin}</td>
          <td style="text-align: center; padding: 4px 0; font-family: monospace;">Food Tax:</td>
          <td style="text-align: right; padding: 4px 4px; font-family: monospace;">${window.utils.formatCurrency(cgst + sgst)}</td>
        </tr>
      `;
    }

    // --- LIQUOR BILL SECTION ---
    if (barItems.length > 0) {
      receiptBody += `
        <tr style="border-bottom: 1px dashed var(--border); background: var(--bg-secondary);">
          <td colspan="3" style="font-weight: bold; padding: 6px 4px; color: var(--primary); font-family: monospace;">Liquor Bill No. ${liquorBillNo}</td>
        </tr>
      `;
      barItems.forEach(item => {
        receiptBody += `
          <tr>
            <td style="padding: 4px 4px; font-family: monospace;">${item.name}</td>
            <td style="text-align: center; padding: 4px 0; font-family: monospace;">${item.qty}</td>
            <td style="text-align: right; padding: 4px 4px; font-family: monospace;">${window.utils.formatCurrency(item.price * item.qty)}</td>
          </tr>
        `;
      });
      receiptBody += `
        <tr style="border-top: 1px dashed var(--border); font-size: 0.78rem; color: var(--text-secondary);">
          <td colspan="2" style="padding: 4px 4px; font-style: italic; font-family: monospace;">VATINN No. 27890110475V</td>
          <td style="text-align: right; padding: 4px 4px; font-family: monospace;">VAT: Incl.</td>
        </tr>
      `;
    }

    if (table.status === 'payment_due') {
      // Direct redirect to payment mode tab
      window.STATE.managerBillingSubTab = 'payment';
      window.DB.set('state_managerBillingSubTab', 'payment');
      window.STATE.selectedPaymentIndex = 0; // Default to Cash
      window.STATE.paymentTabState = null; // Clear old states
      
      // Render page (which will render the tab bar and call renderPaymentTab)
      billingPage.render(document.getElementById('main-content-area'));
    } else {
      // --- STEP 1: PRINT BILL SLIP & MARK PAYMENT DUE ---
      const bodyHtml = `
        <div style="font-family: monospace; font-size: 0.82rem; color: var(--text-primary); line-height: 1.4; padding: 10px; border: 1px dashed var(--border);">
          <div style="text-align: center; margin-bottom: 8px;">
            <h3 style="font-weight: 800; font-size: 1.05rem; margin: 0 0 4px 0; color: var(--text-primary);">${settings.hotelName}</h3>
            <p style="margin: 0; font-size: 0.75rem; color: var(--text-secondary);">${settings.address}</p>
            <p style="margin: 0; font-size: 0.75rem; color: var(--text-secondary);">Phone: ${settings.phone || '7057514444'}</p>
          </div>
          <hr style="border: 0; border-top: 1px dashed var(--border); margin: 6px 0;">
          <div style="display: flex; justify-content: space-between;">
            <span>Invoice No: ${invoiceId}</span>
            <span>Date: ${receiptDateStr}</span>
          </div>
          <div style="display: flex; justify-content: space-between;">
            <span>Table: ${table ? table.number : `Table ${tableId}`} (${tableCode})</span>
            <span>Time: ${endTime}</span>
          </div>
          <div style="display: flex; justify-content: space-between;">
            <span>Staff: Manager</span>
            <span>Waiter: ${order.waiter || 'None'}</span>
          </div>
          <hr style="border: 0; border-top: 1px dashed var(--border); margin: 6px 0;">
          
          <table style="width: 100%; border-collapse: collapse; font-family: monospace; font-size: 0.82rem;">
            <thead>
              <tr style="border-bottom: 1px dashed var(--border);">
                <th style="text-align: left; padding: 4px 4px; background: transparent; font-family: monospace; font-size: 0.82rem; color: var(--text-primary);">Item Name</th>
                <th style="text-align: center; padding: 4px 0; background: transparent; font-family: monospace; font-size: 0.82rem; color: var(--text-primary);">Qty</th>
                <th style="text-align: right; padding: 4px 4px; background: transparent; font-family: monospace; font-size: 0.82rem; color: var(--text-primary);">Amount</th>
              </tr>
            </thead>
            <tbody>
              ${receiptBody}
            </tbody>
          </table>
          
          <hr style="border: 0; border-top: 1px dashed var(--border); margin: 6px 0;">
          <div style="display: flex; justify-content: space-between;">
            <span>Sub Total:</span>
            <span>${window.utils.formatCurrency(foodSubtotal + barSubtotal)}</span>
          </div>
          <div style="display: flex; justify-content: space-between;">
            <span>CGST (2.5% on Food):</span>
            <span>${window.utils.formatCurrency(cgst)}</span>
          </div>
          <div style="display: flex; justify-content: space-between;">
            <span>SGST (2.5% on Food):</span>
            <span>${window.utils.formatCurrency(sgst)}</span>
          </div>
          ${barSubtotal > 0 ? `
          <div style="display: flex; justify-content: space-between; color: var(--text-secondary);">
            <span>Liquor Total:</span>
            <span>${window.utils.formatCurrency(barSubtotal)}</span>
          </div>
          ` : ''}
          <div style="display: flex; justify-content: space-between; font-weight: 800; font-size: 0.95rem; margin-top: 4px;">
            <span>GRAND TOTAL:</span>
            <span style="color: var(--accent);">${window.utils.formatCurrency(grandTotal)}</span>
          </div>
          <hr style="border: 0; border-top: 1px dashed var(--border); margin: 6px 0;">
          <div style="font-size: 0.8rem; font-weight: bold; color: var(--text-secondary); margin-bottom: 4px; text-align: left;">
            ${grandTotalWords}
          </div>
          <hr style="border: 0; border-top: 1px dashed var(--border); margin: 6px 0;">
          <div style="text-align: center; margin-top: 8px; font-size: 0.76rem; color: var(--text-secondary);">
            <p style="margin: 0 0 2px 0;">Thank You! Visit Again.</p>
            <p style="margin: 0 0 2px 0; font-size: 0.72rem; color: var(--text-muted);">${settings.address}</p>
            <p style="margin: 0; font-size: 0.7rem; color: var(--text-muted);">Food Lic. No. 22718104000327 | Vat : 27890110475V</p>
            <p style="margin: 2px 0 0 0; font-size: 0.68rem; color: var(--text-muted);">Powered by HotelPro</p>
          </div>
        </div>
      `;

      const footerHtml = `
        <button class="btn btn-secondary" onclick="utils.hideModal()">Cancel</button>
        <button class="btn btn-primary" id="btn-print-slip-only">Print Slip [Enter]</button>
      `;

      utils.showModal('Print Receipt / Checkout', bodyHtml, footerHtml);

      // Auto-focus the Print Slip button
      setTimeout(() => {
        const btn = document.getElementById('btn-print-slip-only');
        if (btn) btn.focus();
      }, 100);

      document.getElementById('btn-print-slip-only').addEventListener('click', () => {
        // Generate Thermal Receipt
        const thermalHtml = `
          <div style="text-align: center; margin-bottom: 8px;">
            <h3 style="font-weight: 800; font-size: 1.1rem; margin: 0 0 4px 0;">${settings.hotelName}</h3>
            <p style="margin: 0 0 2px 0;">${settings.address}</p>
            <p style="margin: 0 0 4px 0;">Phone: ${settings.phone || '7057514444'}</p>
          </div>
          <div style="display: flex; justify-content: space-between;">
            <span>Invoice No: ${invoiceId}</span>
            <span>${receiptDateStr}</span>
          </div>
          <div style="display: flex; justify-content: space-between;">
            <span>Table: ${table ? table.number : `Table ${tableId}`} (${tableCode})</span>
            <span>Time: ${endTime}</span>
          </div>
          <div style="display: flex; justify-content: space-between;">
            <span>Staff: Manager</span>
            <span>Waiter: ${order.waiter || 'None'}</span>
          </div>
          <hr style="border: 0; border-top: 1px dashed #000; margin: 6px 0;">
          <table style="width: 100%; border-collapse: collapse; font-family: monospace; font-size: 11px;">
            <thead>
              <tr style="border-bottom: 1px dashed #000;">
                <th style="text-align: left; padding: 4px 0;">Item Name</th>
                <th style="text-align: center; padding: 4px 0;">Qty</th>
                <th style="text-align: right; padding: 4px 0;">Amount</th>
              </tr>
            </thead>
            <tbody>
              ${foodItems.length > 0 ? `
                <tr style="border-bottom: 1px dashed #000;">
                  <td colspan="3" style="font-weight: bold; padding: 4px 0;">Food Bill No. ${foodBillNo}</td>
                </tr>
                ${foodItems.map(item => `
                  <tr>
                    <td>${item.name}</td>
                    <td style="text-align: center;">${item.qty}</td>
                    <td style="text-align: right;">${(item.price * item.qty).toFixed(2)}</td>
                  </tr>
                `).join('')}
                <tr style="border-top: 1px dashed #000;">
                  <td colspan="2">GST No. 27AGRPP4249H1ZU (Taxable ${foodSubtotal.toFixed(2)})</td>
                  <td style="text-align: right;">${(cgst + sgst).toFixed(2)}</td>
                </tr>
              ` : ''}
              ${barItems.length > 0 ? `
                <tr style="border-bottom: 1px dashed #000;">
                  <td colspan="3" style="font-weight: bold; padding: 4px 0;">Liquor Bill No. ${liquorBillNo}</td>
                </tr>
                ${barItems.map(item => `
                  <tr>
                    <td>${item.name}</td>
                    <td style="text-align: center;">${item.qty}</td>
                    <td style="text-align: right;">${(item.price * item.qty).toFixed(2)}</td>
                  </tr>
                `).join('')}
                <tr style="border-top: 1px dashed #000;">
                  <td colspan="2">VATINN No. 27890110475V</td>
                  <td style="text-align: right;">VAT: Incl.</td>
                </tr>
              ` : ''}
            </tbody>
          </table>
          <hr style="border: 0; border-top: 1px dashed #000; margin: 6px 0;">
          <div style="display: flex; justify-content: space-between;">
            <span>Sub Total:</span>
            <span>${(foodSubtotal + barSubtotal).toFixed(2)}</span>
          </div>
          <div style="display: flex; justify-content: space-between;">
            <span>CGST (2.5%):</span>
            <span>${cgst.toFixed(2)}</span>
          </div>
          <div style="display: flex; justify-content: space-between;">
            <span>SGST (2.5%):</span>
            <span>${sgst.toFixed(2)}</span>
          </div>
          ${barSubtotal > 0 ? `
          <div style="display: flex; justify-content: space-between;">
            <span>Liquor Total:</span>
            <span>${barSubtotal.toFixed(2)}</span>
          </div>
          ` : ''}
          <div style="display: flex; justify-content: space-between; font-weight: bold;">
            <span>GRAND TOTAL:</span>
            <span>${grandTotal.toFixed(2)}</span>
          </div>
          <hr style="border: 0; border-top: 1px dashed #000; margin: 6px 0;">
          <div style="text-align: left; font-weight: bold;">
            ${grandTotalWords}
          </div>
          <hr style="border: 0; border-top: 1px dashed #000; margin: 6px 0;">
          <div style="text-align: center; margin-top: 8px;">
            <p>Thank You! Visit Again.</p>
            <p style="font-size: 11px; margin: 2px 0;">Vadala Road, Dhangaon, Paithan</p>
            <p style="font-size: 10px;">Food Lic. No. 22718104000327 | Vat : 27890110475V</p>
          </div>
        `;
        billingPage.printThermalReceipt(thermalHtml);

        // Update Table Status to payment_due in localStorage
        const tables = window.DB.get('tables', []);
        const tblIdx = tables.findIndex(t => parseInt(t.id) === parseInt(tableId));
        if (tblIdx !== -1) {
          tables[tblIdx].status = 'payment_due';
          window.DB.set('tables', tables);
        }

        utils.hideModal();
        utils.showToast(`Bill printed! Table marked as Payment Due.`, 'success');
        billingPage.render(document.getElementById('main-content-area'));
      });
    }
  },

  // Cancel order entirely (refunds table state)
  cancelOrder: () => {
    // Block admin from cancelling orders
    if (window.STATE.currentUser && window.STATE.currentUser.role === 'admin') {
      utils.showToast('Admin accounts cannot cancel orders.', 'warning');
      return;
    }
    const tableId = parseInt(window.STATE.selectedTableId);
    const tablesList = window.DB.get('tables', []);
    const currentTable = tablesList.find(t => t.id === tableId);
    const tblName = currentTable ? currentTable.number : `Table ${tableId}`;
    
    utils.confirm(
      'Cancel Entire Order?',
      `Are you sure you want to cancel the entire order for ${tblName}? This will free the table and delete the current order sheet.`,
      () => {
        const activeOrders = window.DB.get('active_orders', {});
        const order = activeOrders[tableId];

        // Generate Cancel Order KOT and print cancel slip if there was an active order
        if (order && order.items && order.items.length > 0) {
          // Refund stock for all items in the cancelled order
          const products = window.DB.get('products', []);
          order.items.forEach(item => {
            const prod = products.find(p => p.id === item.id);
            if (prod) {
              if (window.isStockItem(prod)) {
                prod.counterStock = (prod.counterStock || 0) + item.qty;
              }
            }
          });
          window.DB.set('products', products);

          const kots = window.DB.get('kots', []);

          // Mark any existing open KOTs for this table as cancelled
          kots.forEach(k => {
            if (String(k.tableId) === String(tableId) && (k.status === 'pending' || k.status === 'cooking' || k.status === 'ready')) {
              k.status = 'cancelled';
            }
          });

          // Filter out bar items for kitchen cancellation KOT
          const cancelledFoodItems = order.items.filter(item => window.shouldGenerateKOT(item));

          if (cancelledFoodItems.length > 0) {
            const kotId = `KOT-CAN-${Math.floor(1000 + Math.random() * 9000)}`;

            // Add new cancellation KOT ticket (food only)
            const cancelKot = {
              id: kotId,
              tableId: tableId,
              tableName: tblName,
              waiter: order.waiter || 'Manager',
              items: cancelledFoodItems.map(item => ({
                id: item.id,
                name: item.name,
                qty: item.qty,
                category: item.category,
                emoji: item.emoji,
                isBar: item.isBar
              })),
              comments: 'ORDER CANCELLED BY MANAGER',
              timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
              date: window.utils.getBusinessDate(),
              status: 'cancelled'
            };
            kots.push(cancelKot);

            // Thermal print slip
            const cancelKotHtml = `
              <div style="text-align: center; margin-bottom: 8px;">
                <h2 style="font-weight: 800; font-size: 1.25rem; margin: 0 0 4px 0; color: var(--danger); border: 2px solid var(--danger); padding: 4px;">KOT CANCELLED</h2>
                <p style="margin: 4px 0 2px 0; font-weight: bold; font-size: 1.05rem;">${kotId}</p>
              </div>
              <hr style="border: 0; border-top: 1px dashed #000; margin: 6px 0;">
              <div style="display: flex; justify-content: space-between;">
                <span>Table: ${tblName}</span>
                <span>Date: ${window.utils.formatReceiptDate(new Date())}</span>
              </div>
              <div style="display: flex; justify-content: space-between;">
                <span>Waiter: ${order.waiter || 'Manager'}</span>
                <span>Time: ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true })}</span>
              </div>
              <hr style="border: 0; border-top: 1px dashed #000; margin: 6px 0;">
              <table style="width: 100%; border-collapse: collapse; font-family: monospace; font-size: 12px;">
                <thead>
                  <tr style="border-bottom: 1px dashed #000;">
                    <th style="text-align: left; padding: 4px 0; width: 80%;">Item Name</th>
                    <th style="text-align: right; padding: 4px 0; width: 20%;">Qty</th>
                  </tr>
                </thead>
                <tbody>
                  ${cancelledFoodItems.map(item => `
                    <tr style="color: #ef4444; text-decoration: line-through;">
                      <td style="padding: 4px 0;">${item.name} (#${item.id})</td>
                      <td style="text-align: right; padding: 4px 0;">${item.qty}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
              <hr style="border: 0; border-top: 1px dashed #000; margin: 6px 0;">
              <div style="text-align: center; font-size: 10px; margin-top: 6px; color: #ef4444; font-weight: bold;">
                STOP PREPARATION IMMEDIATELY
              </div>
            `;
            billingPage.printThermalReceipt(cancelKotHtml);
          }
          window.DB.set('kots', kots);
        }

        // Wipe active order
        delete activeOrders[tableId];
        window.DB.set('active_orders', activeOrders);
        billingPage.clearDraft(tableId);

        // Mark Table as Available
        const tables = window.DB.get('tables', []);
        const tblIdx = tables.findIndex(t => parseInt(t.id) === parseInt(tableId));
        if (tblIdx !== -1) {
          tables[tblIdx].status = 'available';
          tables[tblIdx].waiter = '';
          tables[tblIdx].time = '';
          tables[tblIdx].amount = 0;
          window.DB.set('tables', tables);
        }

        utils.showToast(`Order for ${tblName} has been cancelled.`, 'info');
        billingPage.render(document.getElementById('main-content-area'));
      }
    );
  },

  // Render list of active occupied tables with their ongoing order status
  renderActiveOrders: () => {
    const grid = document.getElementById('live-tables-orders-grid');
    const badge = document.getElementById('live-occupied-count');
    if (!grid) return;

    const activeOrders = window.DB.get('active_orders', {});
    const activeKeys = Object.keys(activeOrders);

    badge.innerText = `${activeKeys.length} Occupied`;

    const isAdmin = window.STATE.currentUser && window.STATE.currentUser.role === 'admin';

    if (activeKeys.length === 0) {
      grid.innerHTML = `
        <div style="text-align: center; padding: 40px; color: var(--text-muted); font-size: 0.9rem;">
          No active tables are currently occupied.
          ${!isAdmin ? 'Select "Quick Order Pad" above to book tables.' : ''}
        </div>
      `;
      return;
    }

    const selectedTableId = String(window.STATE.selectedTableId);
    const tablesList = window.DB.get('tables', []);
    const sortedTables = typeof window.sortTables === 'function' ? window.sortTables(tablesList) : tablesList;
    const tableOrderIndex = new Map(sortedTables.map((t, idx) => [String(t.id), idx]));

    // Keep active tables in stable floor sequence so arrow-key navigation cycles through all occupied tables
    const sortedKeys = [...activeKeys].sort((a, b) => {
      const idxA = tableOrderIndex.has(String(a)) ? tableOrderIndex.get(String(a)) : Number.MAX_SAFE_INTEGER;
      const idxB = tableOrderIndex.has(String(b)) ? tableOrderIndex.get(String(b)) : Number.MAX_SAFE_INTEGER;
      if (idxA !== idxB) return idxA - idxB;
      return String(a).localeCompare(String(b), undefined, { numeric: true });
    });

    grid.innerHTML = sortedKeys.map(tableId => {
      const order = activeOrders[tableId];
      const currentTable = tablesList.find(t => String(t.id) === String(tableId));
      const tblName = currentTable ? currentTable.number : `Table ${tableId}`;

      const foodSubtotal = order.items
        .filter(item => !window.isBarItem(item))
        .reduce((acc, item) => acc + (item.price * item.qty), 0);
      const barSubtotal = order.items
        .filter(item => window.isBarItem(item))
        .reduce((acc, item) => acc + (item.price * item.qty), 0);
      
      const subtotal = foodSubtotal + barSubtotal;
      const cgst = foodSubtotal * 0.025;
      const sgst = foodSubtotal * 0.025;
      const total = subtotal + cgst + sgst;

      const isSelected = String(tableId) === selectedTableId;

      return `
        <div class="mop-table-card" id="mop-card-${tableId}" style="${isSelected ? 'border: 2px solid var(--primary); box-shadow: 0 0 0 3px rgba(var(--primary-rgb, 99,102,241),0.18); transition: box-shadow 0.2s;' : ''}">
          <div class="mop-table-header">
            <div>
              <span class="mop-table-name">${tblName}${isSelected ? ' <span style="font-size:0.7rem; font-weight:600; color:var(--primary); background:rgba(var(--primary-rgb,99,102,241),0.12); border-radius:4px; padding:1px 6px; margin-left:4px;">Selected</span>' : ''}</span>
              <span class="mop-table-meta">Waiter: ${order.waiter || 'None'} | Time: ${order.timestamp}</span>
            </div>
            ${isAdmin ? `
            <button class="btn btn-sm btn-outline" onclick="billingPage.selectAndModifyTable('${String(tableId)}')" style="gap: 5px; display: inline-flex; align-items: center;">
              View Order
            </button>
            ` : `
            <button class="btn btn-sm btn-primary" onclick="billingPage.selectAndModifyTable('${String(tableId)}')">
              Modify Sheet
            </button>
            `}
          </div>

          <div class="mop-section">
            <div class="mop-section-title">Ongoing KOT Items</div>
            ${order.items.map(item => `
              <div class="mop-item">
                <span class="mop-item-emoji">${window.utils.getInitial(item.name)}</span>
                <span class="mop-item-name">${item.name}</span>
                <span style="color: var(--text-muted); font-size: 0.75rem;">x${item.qty}</span>
                <span class="mop-item-price">${window.utils.formatCurrency(item.price * item.qty)}</span>
              </div>
            `).join('')}
          </div>

          ${order.comments ? `<div style="font-size: 0.72rem; color: var(--warning); margin-bottom: 8px; font-style: italic;">Note: "${order.comments}"</div>` : ''}

          <div class="mop-grand-total">
            Total: <span class="amount-pill">${window.utils.formatCurrency(total)}</span>
          </div>
        </div>
      `;
    }).join('');
  },

  selectAndModifyTable: (tableId) => {
    const tablesList = window.DB.get('tables', []);
    const currentTable = tablesList.find(t => String(t.id) === String(tableId));
    const resolvedId = currentTable ? currentTable.id : (/^\d+$/.test(String(tableId)) ? Number(tableId) : tableId);

    window.STATE.selectedTableId = resolvedId;
    window.DB.set('state_selectedTableId', resolvedId);
    billingPage.loadTableData();
    billingPage.renderActiveOrders();

    const selectedCard = document.getElementById(`mop-card-${resolvedId}`);
    if (selectedCard && typeof selectedCard.scrollIntoView === 'function') {
      selectedCard.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }

    const tblName = currentTable ? currentTable.number : `Table ${resolvedId}`;
    const isAdmin = window.STATE.currentUser && window.STATE.currentUser.role === 'admin';
    utils.showToast(
      isAdmin ? `Viewing order for ${tblName} (Read-Only)` : `Loaded ${tblName} into active Order Sheet`,
      'info'
    );
  },

  renderPaymentTab: () => {
    const container = document.getElementById('subtab-payment-content');
    if (!container) return;

    const tableId = parseInt(window.STATE.selectedTableId);
    const tables = window.DB.get('tables', []);
    const table = tables.find(t => t.id === tableId);
    if (!table) return;

    const activeOrders = window.DB.get('active_orders', {});
    const order = activeOrders[tableId];
    if (!order) {
      container.innerHTML = `<div style="padding: 20px; color: var(--text-muted); font-family: monospace;">No active order to settle.</div>`;
      return;
    }

    // Calculations
    const foodItems = order.items.filter(item => !window.isBarItem(item));
    const foodSubtotal = foodItems.reduce((acc, item) => acc + (item.price * item.qty), 0);
    const cgst = foodSubtotal * 0.025;
    const sgst = foodSubtotal * 0.025;
    const totalFoodAmount = foodSubtotal + cgst + sgst;
    const barItems = order.items.filter(item => window.isBarItem(item));
    const barSubtotal = barItems.reduce((acc, item) => acc + (item.price * item.qty), 0);
    const grandTotal = totalFoodAmount + barSubtotal;
    const grandTotalWords = window.utils.numToWords(grandTotal);

    // sequential receipt numbers
    const completedOrders = window.DB.get('orders', []);
    const foodBillCount = completedOrders.filter(o => o.items.some(item => !window.isBarItem(item))).length;
    const liquorBillCount = completedOrders.filter(o => o.items.some(item => window.isBarItem(item))).length;

    const foodBillNoVal = 6117 + foodBillCount;
    const foodBillNo = foodBillNoVal.toLocaleString('en-IN');
    const liquorBillNo = (94 + liquorBillCount).toString();

    const getTableCode = (tblNum) => {
      const digits = tblNum.match(/\d+/);
      if (digits) {
        if (tblNum.includes('AC')) {
          return `AC${digits[0]}`;
        }
        return `G${digits[0]}`;
      }
      return tblNum;
    };
    const tableCode = getTableCode(table.number);
    const receiptDateStr = window.utils.formatReceiptDate(new Date());
    const endTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true });

    // Generate hypothetical invoiceId
    const invoiceId = window.utils.generateId('INV');

    // Otherwise render the payment mode selector options
    const options = [
      { id: 'Cash', name: 'Cash', desc: 'Direct cash register settlement' },
      { id: 'UPI', name: 'UPI / GPay / PhonePe', desc: 'Scan QR Code or pay via UPI ID' },
      { id: 'Card', name: 'Debit / Credit Card', desc: 'Swipe or Tap card terminal' }
    ];

    if (typeof window.STATE.selectedPaymentIndex === 'undefined') {
      window.STATE.selectedPaymentIndex = 0; // Default to Cash
    }

    const cardsHtml = options.map((opt, idx) => {
      const isSelected = idx === window.STATE.selectedPaymentIndex;
      return `
        <div class="payment-card" data-index="${idx}" onclick="billingPage.selectPaymentOption(${idx})" style="
          flex: 1;
          background: ${isSelected ? 'rgba(245, 158, 11, 0.1)' : 'var(--bg-secondary)'};
          border: 2px solid ${isSelected ? 'var(--accent)' : 'var(--border)'};
          padding: 20px;
          border-radius: var(--radius-md);
          text-align: center;
          cursor: pointer;
          transition: all 0.2s ease;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 8px;
        ">
          <div style="font-weight: bold; font-size: 1.1rem; color: ${isSelected ? 'var(--accent)' : 'var(--text-primary)'};">${opt.name}</div>
          <div style="font-size: 0.75rem; color: var(--text-muted);">${opt.desc}</div>
        </div>
      `;
    }).join('');

    container.innerHTML = `
      <div class="card" style="padding: 25px; font-family: monospace;">
        <h3 style="margin-top: 0; margin-bottom: 20px; color: var(--text-primary); font-size: 1.3rem; border-bottom: 1px solid var(--border); padding-bottom: 10px; display: flex; justify-content: space-between;">
          <span>Settle Payment: Table ${table.number}</span>
          <span style="color: var(--accent); font-size: 0.85rem; font-weight: normal; margin-top: 4px;">Use ↑ / ↓ Arrow Keys to select, [Enter] to Settle</span>
        </h3>

        <div style="background: var(--bg-secondary); padding: 15px; border-radius: var(--radius-md); margin-bottom: 25px; border: 1px dashed var(--border); display: flex; justify-content: space-between; align-items: center;">
          <div>
            <div style="font-size: 0.8rem; color: var(--text-muted); text-transform: uppercase; font-weight: 700; margin-bottom: 2px;">Grand Total Due</div>
            <div style="font-size: 1.6rem; font-weight: 800; color: var(--success);">${window.utils.formatCurrency(grandTotal)}</div>
          </div>
          <div style="text-align: right;">
            <div style="font-size: 0.75rem; color: var(--text-muted);">Invoice ID: <strong>${invoiceId}</strong></div>
            <div style="font-size: 0.75rem; color: var(--text-muted);">Assigned Waiter: <strong>${order.waiter || 'None'}</strong></div>
          </div>
        </div>

        <div style="display: flex; gap: 15px; margin-bottom: 25px;">
          ${cardsHtml}
        </div>

        <div style="display: flex; justify-content: flex-end; gap: 12px; border-top: 1px solid var(--border); padding-top: 15px;">
          <button class="btn btn-secondary" onclick="billingPage.cancelPaymentTab()">Cancel</button>
          <button class="btn btn-primary" id="btn-tab-confirm-settle" style="min-width: 150px;">Confirm & Settle [Enter]</button>
        </div>
      </div>
    `;

    // Focus the Settle button on render
    setTimeout(() => {
      const btn = document.getElementById('btn-tab-confirm-settle');
      if (btn) btn.focus();
    }, 50);

    document.getElementById('btn-tab-confirm-settle').onclick = () => {
      billingPage.confirmSettleTab(tableId, options[window.STATE.selectedPaymentIndex].id, grandTotal, invoiceId, order, foodSubtotal, barSubtotal, cgst, sgst);
    };
  },

  selectPaymentOption: (idx) => {
    window.STATE.selectedPaymentIndex = idx;
    billingPage.renderPaymentTab();
  },

  cancelPaymentTab: () => {
    window.STATE.managerBillingSubTab = 'active';
    window.DB.set('state_managerBillingSubTab', 'active');
    window.STATE.paymentTabState = null;
    billingPage.render(document.getElementById('main-content-area'));
  },

  confirmSettleTab: (tableId, paymentMode, grandTotal, invoiceId, order, foodSubtotal, barSubtotal, cgst, sgst) => {
    // 1. Settle Table in localStorage orders
    const orders = window.DB.get('orders', []);
    orders.push({
      id: invoiceId,
      tableId: tableId,
      waiter: order.waiter,
      items: order.items,
      subtotal: foodSubtotal + barSubtotal,
      tax: cgst + sgst,
      total: grandTotal,
      paymentMode: paymentMode,
      date: window.utils.getBusinessDate(),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      createdAtMs: Date.now()
    });
    window.DB.set('orders', orders);

    // Add to accounting ledger
    const ledger = window.DB.get('accounting', []);
    ledger.push({
      id: window.utils.generateId('T'),
      date: window.utils.getBusinessDate(),
      description: `Billing Settlement (${paymentMode}) - Table ${tableId} (Inv ${invoiceId})`,
      type: 'credit',
      category: 'Food & Bar Sales',
      amount: grandTotal
    });
    window.DB.set('accounting', ledger);

    // Add Excise register log for any Bar items
    const exciseLogs = window.DB.get('excise_closing', []);
    order.items.forEach(item => {
      if (item.isBar) {
        exciseLogs.push({
          id: window.utils.generateId('E'),
          date: window.utils.getBusinessDate(),
          brandId: item.id,
          brandName: item.name,
          qtySold: item.qty,
          rate: item.price,
          totalSale: item.price * item.qty
        });
      }
    });
    window.DB.set('excise_closing', exciseLogs);

    // Remove from active orders
    const activeOrders = window.DB.get('active_orders', {});
    delete activeOrders[tableId];
    window.DB.set('active_orders', activeOrders);
    
    // Clear draft
    billingPage.clearDraft(tableId);

    // Clear/close all open KOTs for this table in kitchen when order is marked paid
    const tables = window.DB.get('tables', []);
    const tblIdx = tables.findIndex(t => parseInt(t.id) === parseInt(tableId));
    const tblNum = tblIdx !== -1 ? tables[tblIdx].number : tableId;

    const kotsList = window.DB.get('kots', []);
    let closedKotCount = 0;
    kotsList.forEach(k => {
      const sameTable =
        String(k.tableId) === String(tableId) ||
        (!k.tableId && tblNum && String(k.tableName || '').trim().toLowerCase() === String(tblNum).trim().toLowerCase());
      if (sameTable && (k.status === 'pending' || k.status === 'cooking' || k.status === 'ready')) {
        k.status = 'dispatched';
        closedKotCount += 1;
      }
    });
    if (closedKotCount > 0) {
      window.DB.set('kots', kotsList);
    }

    // Mark Table as Available in DB immediately
    if (tblIdx !== -1) {
      tables[tblIdx].status = 'available';
      tables[tblIdx].waiter = '';
      tables[tblIdx].time = '';
      tables[tblIdx].amount = 0;
      window.DB.set('tables', tables);
    }

    // Reset payment tab states and redirect back to active tab
    window.STATE.paymentTabState = null;
    window.STATE.managerBillingSubTab = 'active';
    window.DB.set('state_managerBillingSubTab', 'active');

    if (window.app && typeof window.app.renderSidebar === 'function') {
      window.app.renderSidebar();
    }

    utils.showToast(
      closedKotCount > 0
        ? `Table ${tblNum} marked paid (${paymentMode}) & ${closedKotCount} kitchen KOT(s) closed!`
        : `Table ${tblNum} settled successfully via ${paymentMode}!`,
      'success'
    );
    billingPage.render(document.getElementById('main-content-area'));
  },

  saveDraft: () => {
    const tableId = parseInt(window.STATE.selectedTableId);
    if (!isNaN(tableId)) {
      window.DB.set(`draft_items_${tableId}`, window.STATE.activeOrderItems);
    }
  },

  clearDraft: (tableId) => {
    const tId = tableId || parseInt(window.STATE.selectedTableId);
    if (!isNaN(tId)) {
      window.DB.set(`draft_items_${tId}`, null);
    }
  },

  autoCommitBarItemChange: (pid, qtyDelta, portionMeta = null) => {
    const tableId = parseInt(window.STATE.selectedTableId);
    if (isNaN(tableId)) return false;

    const activeOrders = window.DB.get('active_orders', {});
    let order = activeOrders[tableId];
    if (!order) {
      const tablesList = window.DB.get('tables', []);
      const currentTable = tablesList.find(t => t.id === tableId);
      const isCounter = currentTable && currentTable.number.toLowerCase() === 'counter';

      const waiterSelect = document.getElementById('bill-waiter-select');
      const waiter = waiterSelect ? waiterSelect.value : '';
      order = {
        items: [],
        waiter: waiter || (isCounter ? '' : (window.PHYSICAL_WAITERS ? window.PHYSICAL_WAITERS[0] : 'Manager')),
        comments: '',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })
      };
      activeOrders[tableId] = order;
    }

    const products = window.DB.get('products', []);
    const product = products.find(p => p.id === pid);
    if (!product) return false;

    const itemId = portionMeta ? portionMeta.compositeId : pid;
    const itemName = portionMeta ? portionMeta.name : product.name;
    const itemPrice = portionMeta ? portionMeta.price : product.price;
    const displayQty = portionMeta ? portionMeta.customQty : qtyDelta;

    if (qtyDelta > 0) {
      let available = 0;
      if (window.isStockItem(product)) {
        available = product.counterStock || 0;
      } else {
        available = Infinity;
      }
      if (qtyDelta > available) {
        const stockType = window.isStockItem(product) ? 'Bar Counter' : 'Warehouse';
        const bodyHtml = `
          <div style="text-align: center; padding: 20px 10px;">
            
            <h3 style="color: var(--danger); font-size: 1.3rem; margin: 0 0 10px 0; font-weight: 800; letter-spacing: 0.5px;">INSUFFICIENT STOCK</h3>
            <p style="font-size: 1.05rem; line-height: 1.5; color: var(--text-primary); margin: 0 0 10px 0; font-weight: 600;">
              Cannot add <strong style="color: var(--accent);">${itemName}</strong>
            </p>
            <p style="font-size: 0.95rem; color: var(--text-secondary); margin: 0;">
              Only <strong style="color: var(--success); font-size: 1.1rem;">${window.utils.formatStockDisplay(available, product.unit || 'Bottle', product.bottleSizeMl || 750)}</strong> left in <strong>${stockType} Stock</strong>.
            </p>
          </div>
        `;
        const footerHtml = `
          <button class="btn btn-primary btn-full" id="btn-understand-close" onclick="utils.hideModal()" style="padding: 10px; font-weight: 700; font-size: 0.95rem;">Understand & Close</button>
        `;
        utils.showModal('Product Unavailable', bodyHtml, footerHtml);
        return false;
      }
    }

    // 1. Update active order items
    const existingInOrder = order.items.find(it => it.id === itemId);
    if (existingInOrder) {
      existingInOrder.qty += displayQty;
      if (existingInOrder.qty <= 0) {
        if (window.shouldGenerateKOT(product) && (existingInOrder.kotQty || 0) > 0) {
          existingInOrder.qty = 0;
        } else {
          order.items = order.items.filter(it => it.id !== itemId);
        }
      }
    } else if (displayQty > 0) {
      order.items.push({
        id: itemId,
        baseId: pid,
        name: itemName,
        price: itemPrice,
        category: product.category,
        emoji: product.emoji,
        isBar: product.isBar,
        portionMl: portionMeta ? portionMeta.portionMl : undefined,
        qty: displayQty,
        kotQty: 0
      });
    }

    // If active order has no items at all (including food), we clean it up
    if (order.items.length === 0) {
      delete activeOrders[tableId];
    }
    window.DB.set('active_orders', activeOrders);

    // 2. Update stock level
    if (window.isStockItem(product)) {
      product.counterStock = Math.max(0, (product.counterStock || 0) - qtyDelta);
    }
    window.DB.set('products', products);

    // 3. Update table details in tables list
    const tables = window.DB.get('tables', []);
    const tableIdx = tables.findIndex(t => parseInt(t.id) === tableId);
    if (tableIdx !== -1) {
      const currentOrder = activeOrders[tableId];
      if (currentOrder && currentOrder.items.length > 0) {
        const foodSubtotal = currentOrder.items
          .filter(item => !window.isBarItem(item))
          .reduce((acc, item) => acc + (item.price * item.qty), 0);
        const barSubtotal = currentOrder.items
          .filter(item => window.isBarItem(item))
          .reduce((acc, item) => acc + (item.price * item.qty), 0);
        const subtotal = foodSubtotal + barSubtotal;
        const cgst = foodSubtotal * 0.025;
        const sgst = foodSubtotal * 0.025;

        tables[tableIdx].status = 'occupied';
        tables[tableIdx].waiter = currentOrder.waiter;
        tables[tableIdx].time = currentOrder.timestamp;
        tables[tableIdx].amount = subtotal + cgst + sgst;
      } else {
        tables[tableIdx].status = 'available';
        tables[tableIdx].waiter = '';
        tables[tableIdx].time = '';
        tables[tableIdx].amount = 0;
      }
      window.DB.set('tables', tables);
    }

    // 4. Update UI states: checkout/cancel button visibility in the sidebar
    billingPage.updateSidebarButtonsState();
    return true;
  },

  updateSidebarButtonsState: () => {
    const tableId = parseInt(window.STATE.selectedTableId);
    const tables = window.DB.get('tables', []);
    const table = tables.find(t => t.id === tableId);
    if (!table) return;

    const activeOrders = window.DB.get('active_orders', {});
    const tableOrder = activeOrders[tableId];

    const statusBadge = document.getElementById('table-status-badge');
    const checkoutBtn = document.getElementById('btn-checkout-bill');
    const cancelBtn = document.getElementById('btn-cancel-order');

    if (!statusBadge || !checkoutBtn || !cancelBtn) return;

    if (tableOrder) {
      const isPaymentDue = table && table.status === 'payment_due';
      statusBadge.innerText = isPaymentDue ? 'Payment Due, Bill Printed' : 'Occupied';
      statusBadge.className = isPaymentDue ? 'badge badge-warning' : 'badge badge-danger';
      checkoutBtn.classList.remove('hidden');
      checkoutBtn.innerText = isPaymentDue ? 'Settle Payment [F12]' : 'Bill Out & Print Receipt [F12]';
      checkoutBtn.className = isPaymentDue ? 'btn btn-warning btn-full' : 'btn btn-success btn-full';
      cancelBtn.classList.remove('hidden');
    } else {
      statusBadge.innerText = 'Available';
      statusBadge.className = 'badge badge-success';
      checkoutBtn.classList.add('hidden');
      cancelBtn.classList.add('hidden');
    }
  }
};

window.billingPage = billingPage;
