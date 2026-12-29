/**
 * HOTELPRO FLOOR TABLES MAP
 */

const tablesPage = {
  render: (container) => {
    const rawTables = window.DB.get('tables', []);
    const tables = typeof window.sortTables === 'function' ? window.sortTables(rawTables) : rawTables;
    const activeOrders = window.DB.get('active_orders', {});

    // Compute floor statistics
    const totalCount = tables.length;
    const occupiedCount = tables.filter(t => t.status === 'occupied' || t.status === 'payment_due').length;
    const availableCount = totalCount - occupiedCount;

    const html = `
      <div class="card" style="margin-bottom: 20px;">
        <div class="card-header" style="flex-wrap: wrap; gap: 10px;">
          <h3 class="card-title">Live Floor Seating</h3>
          <div style="display: flex; gap: 12px; font-size: 0.8rem; font-weight: 600;">
            <span style="color: var(--success);">Available: ${availableCount}</span>
            <span style="color: var(--danger);">Occupied: ${occupiedCount}</span>
            <span>Total Covers: ${totalCount}</span>
          </div>
        </div>
      </div>

      <div class="table-floor" id="floor-tables-grid">
        ${(() => {
          const tableShortcuts = Array.isArray(window.TABLE_SHORTCUT_KEYS)
            ? window.TABLE_SHORTCUT_KEYS
            : ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', 'Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'];
          return tables.map((t, idx) => {
            const hasOrd = activeOrders[t.id];
            const statusClass = t.status; // available, occupied, reserved, payment_due
            const amountText = hasOrd ? window.utils.formatCurrency(t.amount) : '';
            const timeText = t.time ? `${t.time}` : '';
            const waiterText = t.waiter ? `Waiter: ${t.waiter}` : '';
            const keyLabel = tableShortcuts[idx] || '';

            return `
              <div class="floor-table ${statusClass}" onclick="tablesPage.redirectToBilling('${String(t.id)}', 'new')">
                <div class="ft-number" style="display: flex; justify-content: space-between; align-items: center; gap: 6px; width: 100%;">
                  <span>${t.number}</span>
                  ${keyLabel ? `<kbd style="font-size: 0.7rem; font-weight: 600; background: var(--surface); border: 1px solid var(--border); padding: 1px 6px; border-radius: 5px; font-family: var(--font-mono); color: var(--text-muted); flex-shrink: 0;">${keyLabel}</kbd>` : ''}
                </div>
                <div class="ft-capacity">${t.capacity} Seater</div>
                <div class="ft-status">${t.status === 'payment_due' ? 'Payment Due, Bill Printed' : t.status}</div>
                ${waiterText ? `<div class="ft-waiter">${waiterText}</div>` : ''}
                ${timeText ? `<div class="ft-time">${timeText}</div>` : ''}
                ${amountText ? `<div class="ft-amount">${amountText}</div>` : ''}
              </div>
            `;
          }).join('');
        })()}
      </div>
    `;

    container.innerHTML = html;
  },

  handleTableClick: (tableId) => {
    const tables = window.DB.get('tables', []);
    const table = tables.find(t => t.id === tableId);
    if (!table) return;

    const activeOrders = window.DB.get('active_orders', {});
    const order = activeOrders[tableId];

    if (order) {
      // Table is occupied: Show beautiful details of ongoing orders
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

      const bodyHtml = `
        <div style="display: flex; flex-direction: column; gap: 12px; color: var(--text-primary);">
          <div style="display: flex; justify-content: space-between; font-size: 0.85rem; border-bottom: 1px solid var(--border); padding-bottom: 8px;">
            <span><strong>Seated:</strong> ${order.timestamp}</span>
            <span><strong>Waiter:</strong> ${order.waiter}</span>
          </div>

          <div style="font-size: 0.82rem; font-weight: 700; text-transform: uppercase; color: var(--text-secondary);">Ongoing Order Items</div>
          <div class="table-existing-orders-box" style="margin-top: 0; background: transparent; border: 1px solid var(--border);">
            <div class="teo-items" style="max-height: 250px;">
              ${order.items.map(item => `
                <div class="teo-item" style="border-bottom: 1px solid var(--border-light);">
                  <span class="teo-emoji">${window.utils.getInitial(item.name)}</span>
                  <span class="teo-name"><strong>${item.name}</strong> <span style="font-size:0.68rem; color:var(--text-muted);">#${item.id}</span></span>
                  <span class="teo-qty-badge">x${item.qty}</span>
                  <span class="teo-price">${window.utils.formatCurrency(item.price * item.qty)}</span>
                </div>
              `).join('')}
            </div>
          </div>

          ${order.comments ? `
            <div style="background: rgba(var(--warning-hsl), 0.08); padding: 10px; border-radius: var(--radius-sm); border-left: 3px solid var(--warning); font-size: 0.78rem; font-style: italic;">
              <strong>Chef Note:</strong> "${order.comments}"
            </div>
          ` : ''}

          <div style="display: flex; justify-content: flex-end; font-size: 1rem; font-weight: 800; border-top: 1px solid var(--border); padding-top: 10px; color: var(--accent);">
            Total Due: ${window.utils.formatCurrency(total)}
          </div>
        </div>
      `;

      const footerHtml = `
        <button class="btn btn-secondary" onclick="utils.hideModal()">Close</button>
        <button class="btn btn-primary" onclick="tablesPage.redirectToBilling(${tableId}, 'active')">View/Modify Order</button>
      `;

      window.utils.showModal(`Ongoing Orders: Table ${tableId}`, bodyHtml, footerHtml);
    } else {
      // Table is available: Ask if they want to start a new order
      const bodyHtml = `
        <p style="font-size: 0.9rem; color: var(--text-secondary); line-height: 1.5;">
          Table ${tableId} is currently vacant. Would you like to occupy this table and place a new order?
        </p>
      `;

      const footerHtml = `
        <button class="btn btn-secondary" onclick="utils.hideModal()">Cancel</button>
        <button class="btn btn-primary" onclick="tablesPage.redirectToBilling(${tableId}, 'new')">Start Order</button>
      `;

      window.utils.showModal(`Empty Table: Table ${tableId}`, bodyHtml, footerHtml);
    }
  },

  _focusTimer: null,

  redirectToBilling: (tableId, subtab) => {
    window.utils.hideModal();
    if (tablesPage._focusTimer) {
      clearTimeout(tablesPage._focusTimer);
      tablesPage._focusTimer = null;
    }

    const rawTables = window.DB.get('tables', []);
    const matched = rawTables.find(t => String(t.id) === String(tableId));
    const resolvedId = matched ? matched.id : (/^\d+$/.test(String(tableId)) ? Number(tableId) : tableId);

    window.STATE.selectedTableId = resolvedId;
    window.DB.set('state_selectedTableId', resolvedId);
    window.STATE.managerBillingSubTab = subtab || 'new';
    window.DB.set('state_managerBillingSubTab', window.STATE.managerBillingSubTab);
    window.app.route('billing');

    // Focus global search bar only while still on billing
    tablesPage._focusTimer = setTimeout(() => {
      tablesPage._focusTimer = null;
      if (window.STATE.activeTab !== 'billing') return;
      const searchInput = document.getElementById('global-search-input');
      if (searchInput) {
        searchInput.focus();
        searchInput.select();
      }
    }, 50);
  }
};

window.tablesPage = tablesPage;
