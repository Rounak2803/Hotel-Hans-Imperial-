/**
 * HOTELPRO KITCHEN ORDER TRACKER (KOT)
 */

const kitchenPage = {
  render: (container) => {
    // Perform database migration to ensure all old KOTs have a date property
    let kots = window.DB.get('kots', []);
    let migrated = false;
    kots.forEach(k => {
      if (!k.date) {
        // Fallback to today's date format
        k.date = window.utils.getBusinessDate();
        migrated = true;
      }
    });
    if (migrated) {
      window.DB.set('kots', kots);
    }

    // Initialize tab state if not present
    if (!window.STATE.kitchenSubTab) {
      window.STATE.kitchenSubTab = 'active';
    }
    // Initialize date filter state if not present
    if (!window.STATE.kitchenHistoryDate) {
      window.STATE.kitchenHistoryDate = window.utils.getBusinessDate();
    }

    const activeKots = kots.filter(k => k.status === 'pending' || k.status === 'cooking' || k.status === 'ready');
    const todayStr = window.utils.getBusinessDate();
    const cancelledKots = kots.filter(k => k.status === 'cancelled' && k.date === todayStr);

    const html = `
      <div class="billing-tab-bar" style="margin-bottom: 20px; display: flex; gap: 8px;">
        <button class="btab-btn ${window.STATE.kitchenSubTab === 'active' ? 'active' : ''}" id="btn-ktab-active">
          Active Queue (${activeKots.length})
        </button>
        <button class="btab-btn ${window.STATE.kitchenSubTab === 'cancelled' ? 'active' : ''}" id="btn-ktab-cancelled">
          Cancelled Tickets (${cancelledKots.length})
        </button>
        <button class="btab-btn ${window.STATE.kitchenSubTab === 'history' ? 'active' : ''}" id="btn-ktab-history">
          KOT History
        </button>
      </div>

      <div class="card" style="margin-bottom: 20px;">
        <div class="card-header" style="flex-wrap: wrap; gap: 10px; display: flex; justify-content: space-between; align-items: center;">
          <h3 class="card-title">
            ${window.STATE.kitchenSubTab === 'active' 
              ? 'Live Kitchen Queue' 
              : window.STATE.kitchenSubTab === 'cancelled' 
                ? 'Cancelled KOT Queue' 
                : 'KOT History Log'
            }
          </h3>
          ${window.STATE.kitchenSubTab === 'history' ? `
            <div style="display: flex; align-items: center; gap: 8px;">
              <label for="kot-history-date" style="font-size: 0.85rem; font-weight: 600; color: var(--text-secondary);">Select Date:</label>
              <input type="date" id="kot-history-date" value="${window.STATE.kitchenHistoryDate}" style="padding: 6px 12px; border-radius: var(--radius-sm); border: 1px solid var(--border); background: var(--bg-card); color: var(--text-primary); font-size: 0.85rem;">
            </div>
          ` : `
            <span class="badge ${window.STATE.kitchenSubTab === 'active' ? 'badge-primary' : 'badge-danger'}" id="kitchen-active-count">
              ${window.STATE.kitchenSubTab === 'active' ? `${activeKots.length} Active Tickets` : `${cancelledKots.length} Cancelled Tickets`}
            </span>
          `}
        </div>
      </div>

      <div class="kot-grid" id="kitchen-kot-grid">
        ${window.STATE.kitchenSubTab === 'active' 
          ? kitchenPage.renderKotsList(activeKots, true)
          : window.STATE.kitchenSubTab === 'cancelled'
            ? kitchenPage.renderKotsList(cancelledKots, false)
            : kitchenPage.renderHistoryKots()
        }
      </div>
    `;

    container.innerHTML = html;
    kitchenPage.bindEvents();
  },

  renderKotsList: (kotsList, isActiveQueue) => {
    if (kotsList.length === 0) {
      return `
        <div style="grid-column: 1/-1; text-align: center; padding: 60px; color: var(--text-muted); font-size: 0.95rem;">
          ${isActiveQueue 
            ? 'All clear! No pending orders for the kitchen right now.' 
            : 'No cancelled KOTs found in history.'}
        </div>
      `;
    }

    return kotsList.map(k => {
      let statusBadge = 'badge-warning';
      if (k.status === 'cooking' || k.status === 'ready') statusBadge = 'badge-primary';
      if (k.status === 'cancelled') statusBadge = 'badge-danger';
      
      const cancelledStyle = k.status === 'cancelled' ? 'border: 1px solid rgba(239, 68, 68, 0.4); background: rgba(239, 68, 68, 0.03);' : '';
      
      return `
        <div class="kot-card card" style="${cancelledStyle}">
          <div class="kot-header">
            <div>
              <span class="kot-number">${k.id}</span>
              <div class="kot-table">${k.tableName}</div>
            </div>
            <div style="text-align: right;">
              <span class="badge ${statusBadge}">${k.status}</span>
              <div class="kot-meta" style="margin-top: 4px;">Time: ${k.timestamp}</div>
            </div>
          </div>

          <div class="kot-items">
            ${k.items.map(item => `
              <div class="kot-item" style="${k.status === 'cancelled' ? 'text-decoration: line-through; opacity: 0.6;' : ''}">
                <span class="kot-item-name">${item.name}</span>
                <span class="kot-item-qty">x${item.qty}</span>
              </div>
            `).join('')}
          </div>

          ${k.comments ? `
            <div style="background: rgba(245, 158, 11, 0.08); padding: 8px; border-radius: var(--radius-sm); font-size: 0.72rem; color: var(--warning); border-left: 2px solid var(--warning); font-style: italic; margin-bottom: 8px;">
              Note: "${k.comments}"
            </div>
          ` : ''}

          <div class="kot-actions" style="display: flex; flex-direction: column; gap: 6px;">
            ${(k.status === 'pending' || k.status === 'cooking' || k.status === 'ready') ? `
              <button class="btn btn-sm btn-success btn-full" style="font-weight: 600;" onclick="kitchenPage.updateStatus('${k.id}', 'dispatched')">
                Done / Serve
              </button>
              <button class="btn btn-sm btn-outline btn-full text-danger" onclick="kitchenPage.cancelKOT('${k.id}')" style="color: var(--danger); border-color: rgba(239, 68, 68, 0.4);">
                Cancel Order / KOT
              </button>
            ` : `
              <div style="text-align: center; color: var(--danger); font-weight: bold; font-size: 0.85rem; padding: 6px; letter-spacing: 0.5px;">
                CANCELLED
              </div>
            `}
          </div>
        </div>
      `;
    }).join('');
  },

  renderHistoryKots: () => {
    const kots = window.DB.get('kots', []);
    const targetDate = window.STATE.kitchenHistoryDate || window.utils.getBusinessDate();
    
    // Filter KOTs by the selected date
    const dayKots = kots.filter(k => k.date === targetDate);

    // Initialize history filter
    if (!window.STATE.kitchenHistoryFilter) {
      window.STATE.kitchenHistoryFilter = 'all';
    }
    const filter = window.STATE.kitchenHistoryFilter;

    const dispatchedCount = dayKots.filter(k => k.status === 'dispatched').length;
    const cancelledCount = dayKots.filter(k => k.status === 'cancelled').length;
    const totalCount = dayKots.length;

    const filterBarHtml = `
      <div style="display: flex; gap: 10px; margin-bottom: 20px; grid-column: 1 / -1; background: var(--bg-secondary); padding: 10px 15px; border-radius: var(--radius-md); border: 1px solid var(--border); align-items: center; justify-content: space-between; flex-wrap: wrap; width: 100%;">
        <div style="font-size: 0.85rem; font-weight: bold; color: var(--text-secondary);">History Status Filter:</div>
        <div style="display: flex; gap: 8px;">
          <button class="btn btn-sm ${filter === 'all' ? 'btn-primary' : 'btn-secondary'}" onclick="kitchenPage.setHistoryFilter('all')" style="display: inline-flex; align-items: center; gap: 4px;">
            Combined (${totalCount})
          </button>
          <button class="btn btn-sm ${filter === 'dispatched' ? 'btn-primary' : 'btn-secondary'}" onclick="kitchenPage.setHistoryFilter('dispatched')" style="display: inline-flex; align-items: center; gap: 4px; color: ${filter === 'dispatched' ? '#fff' : 'var(--success)'}; border-color: rgba(16, 185, 129, 0.3);">
            Dispatched (${dispatchedCount})
          </button>
          <button class="btn btn-sm ${filter === 'cancelled' ? 'btn-primary' : 'btn-secondary'}" onclick="kitchenPage.setHistoryFilter('cancelled')" style="display: inline-flex; align-items: center; gap: 4px; color: ${filter === 'cancelled' ? '#fff' : 'var(--danger)'}; border-color: rgba(239, 68, 68, 0.3);">
            Cancelled (${cancelledCount})
          </button>
        </div>
      </div>
    `;

    let filteredKots = dayKots;
    if (filter === 'dispatched') {
      filteredKots = dayKots.filter(k => k.status === 'dispatched');
    } else if (filter === 'cancelled') {
      filteredKots = dayKots.filter(k => k.status === 'cancelled');
    }

    let listHtml = '';
    if (filteredKots.length === 0) {
      listHtml = `
        <div style="grid-column: 1/-1; text-align: center; padding: 60px; color: var(--text-muted); font-size: 0.95rem;">
          No ${filter !== 'all' ? filter : ''} KOTs found for ${targetDate}.
        </div>
      `;
    } else {
      listHtml = kitchenPage.renderHistoryKotsList(filteredKots);
    }

    return `
      ${filterBarHtml}
      ${listHtml}
    `;
  },

  renderHistoryKotsList: (kotsList) => {
    return kotsList.map(k => {
      let statusBadge = 'badge-warning';
      if (k.status === 'cooking') statusBadge = 'badge-primary';
      if (k.status === 'dispatched') statusBadge = 'badge-success';
      if (k.status === 'cancelled') statusBadge = 'badge-danger';
      
      const cardStyle = k.status === 'cancelled' 
        ? 'border: 1px solid rgba(239, 68, 68, 0.4); background: rgba(239, 68, 68, 0.03);' 
        : k.status === 'dispatched'
          ? 'border: 1px solid rgba(16, 185, 129, 0.3); background: rgba(16, 185, 129, 0.02);'
          : '';
      
      return `
        <div class="kot-card card" style="${cardStyle}">
          <div class="kot-header">
            <div>
              <span class="kot-number">${k.id}</span>
              <div class="kot-table">${k.tableName}</div>
            </div>
            <div style="text-align: right;">
              <span class="badge ${statusBadge}">${k.status}</span>
              <div class="kot-meta" style="margin-top: 4px;">Time: ${k.timestamp}</div>
            </div>
          </div>

          <div class="kot-items">
            ${k.items.map(item => `
              <div class="kot-item" style="${k.status === 'cancelled' ? 'text-decoration: line-through; opacity: 0.6;' : ''}">
                <span class="kot-item-name">${item.name}</span>
                <span class="kot-item-qty">x${item.qty}</span>
              </div>
            `).join('')}
          </div>

          ${k.comments ? `
            <div style="background: rgba(245, 158, 11, 0.08); padding: 8px; border-radius: var(--radius-sm); font-size: 0.72rem; color: var(--warning); border-left: 2px solid var(--warning); font-style: italic; margin-bottom: 8px;">
              Note: "${k.comments}"
            </div>
          ` : ''}

          <div class="kot-actions" style="margin-top: auto; display: flex; flex-direction: column; gap: 6px;">
            <button class="btn btn-sm btn-outline btn-full" onclick="kitchenPage.reprintKOTById('${k.id}')">
              Re-print KOT Slip
            </button>
          </div>
        </div>
      `;
    }).join('');
  },

  bindEvents: () => {
    const btnActive = document.getElementById('btn-ktab-active');
    const btnCancelled = document.getElementById('btn-ktab-cancelled');
    const btnHistory = document.getElementById('btn-ktab-history');
    const dateInput = document.getElementById('kot-history-date');

    if (btnActive) {
      btnActive.addEventListener('click', () => {
        window.STATE.kitchenSubTab = 'active';
        kitchenPage.render(document.getElementById('main-content-area'));
      });
    }
    if (btnCancelled) {
      btnCancelled.addEventListener('click', () => {
        window.STATE.kitchenSubTab = 'cancelled';
        kitchenPage.render(document.getElementById('main-content-area'));
      });
    }
    if (btnHistory) {
      btnHistory.addEventListener('click', () => {
        window.STATE.kitchenSubTab = 'history';
        kitchenPage.render(document.getElementById('main-content-area'));
      });
    }
    if (dateInput) {
      dateInput.addEventListener('change', (e) => {
        window.STATE.kitchenHistoryDate = e.target.value;
        kitchenPage.render(document.getElementById('main-content-area'));
      });
    }
  },

  updateStatus: (kotId, newStatus) => {
    const kots = window.DB.get('kots', []);
    const kotIdx = kots.findIndex(k => k.id === kotId);

    if (kotIdx !== -1) {
      kots[kotIdx].status = newStatus;
      window.DB.set('kots', kots);
      
      if (newStatus === 'cooking') {
        utils.showToast(`${kotId} accepted and is now cooking.`, 'info');
      } else {
        utils.showToast(`${kotId} marked as ready and dispatched.`, 'success');
      }

      // Re-render view
      kitchenPage.render(document.getElementById('main-content-area'));
      
      // Update sidebar notification badges
      if (window.app && typeof window.app.renderSidebar === 'function') {
        window.app.renderSidebar();
      }
    }
  },

  printKOT: (kot) => {
    const isCancelled = kot.status === 'cancelled';
    const titleText = isCancelled ? 'KOT CANCELLED' : 'KITCHEN ORDER TICKET (KOT)';
    const titleStyle = isCancelled 
      ? 'color: #ef4444; border: 2px solid #ef4444; padding: 4px; font-weight: 800; font-size: 1.25rem;' 
      : 'font-weight: 800; font-size: 1.1rem;';

    const itemsHtml = kot.items.map(item => `
      <tr style="${isCancelled ? 'color: #ef4444; text-decoration: line-through;' : ''}">
        <td style="padding: 4px 0;">${item.name} (#${item.id})</td>
        <td style="text-align: right; padding: 4px 0;">${item.qty}</td>
      </tr>
    `).join('');

    const html = `
      <div style="text-align: center; margin-bottom: 8px;">
        <h3 style="margin: 0 0 4px 0; ${titleStyle}">${titleText}</h3>
        <p style="margin: 4px 0 2px 0; font-weight: bold; font-size: 1.05rem;">${kot.id}</p>
      </div>
      <hr style="border: 0; border-top: 1px dashed #000; margin: 6px 0;">
      <div style="display: flex; justify-content: space-between;">
        <span>Table: ${kot.tableName}</span>
        <span>Date: ${kot.date || window.utils.formatReceiptDate(new Date())}</span>
      </div>
      <div style="display: flex; justify-content: space-between;">
        <span>Waiter: ${kot.waiter}</span>
        <span>Time: ${kot.timestamp}</span>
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
          ${itemsHtml}
        </tbody>
      </table>
      ${kot.comments ? `
        <hr style="border: 0; border-top: 1px dashed #000; margin: 6px 0;">
        <div style="font-size: 11px; font-style: italic;">
          <strong>Note:</strong> "${kot.comments}"
        </div>
      ` : ''}
      <hr style="border: 0; border-top: 1px dashed #000; margin: 6px 0;">
      <div style="text-align: center; font-size: 10px; margin-top: 6px; color: ${isCancelled ? '#ef4444' : '#555'}; font-weight: ${isCancelled ? 'bold' : 'normal'};">
        ${isCancelled ? 'STOP PREPARATION IMMEDIATELY' : 'Sent to Kitchen &bull; Powered by HotelPro'}
      </div>
    `;

    const printWindow = window.open('', '_blank', 'width=450,height=600');
    if (!printWindow) {
      utils.showToast('Popup blocker prevented printing. Please allow popups.', 'warning');
      return;
    }
    printWindow.document.write('<html><head><title>Print Receipt</title>');
    printWindow.document.write('<style>');
    printWindow.document.write(`
      body { margin: 0; padding: 10px; font-family: monospace; font-size: 12px; color: #000; background: #fff; }
      table { width: 100%; border-collapse: collapse; }
      th, td { font-family: monospace; font-size: 12px; padding: 3px 0; }
      hr { border: 0; border-top: 1px dashed #000; margin: 6px 0; }
      .text-center { text-align: center; }
      .text-right { text-align: right; }
      .bold { font-weight: bold; }
    `);
    printWindow.document.write('</style></head><body>');
    printWindow.document.write(html);
    printWindow.document.write('</body></html>');
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => {
      printWindow.print();
      printWindow.close();
    }, 500);
  },

  reprintKOTById: (kotId) => {
    const kots = window.DB.get('kots', []);
    const kot = kots.find(k => k.id === kotId);
    if (kot) {
      kitchenPage.printKOT(kot);
    } else {
      utils.showToast('KOT not found!', 'error');
    }
  },

  cancelKOT: (kotId) => {
    utils.confirm(
      'CANCEL KOT ORDER?',
      `Are you sure you want to cancel KOT ticket ${kotId}? This will remove the items from the active table order and print a cancellation KOT slip.`,
      () => {
        const kots = window.DB.get('kots', []);
        const kot = kots.find(k => k.id === kotId);
        if (!kot) return;

        // 1. Mark KOT status as cancelled
        kot.status = 'cancelled';
        window.DB.set('kots', kots);

        // Refund stock for items in the cancelled KOT ticket
        const products = window.DB.get('products', []);
        kot.items.forEach(cItem => {
          const prod = products.find(p => p.id === cItem.id);
          if (prod) {
            if (prod.isBar) {
              prod.counterStock = (prod.counterStock || 0) + cItem.qty;
            } else {
              prod.stock += cItem.qty;
            }
          }
        });
        window.DB.set('products', products);

        // 2. Remove items from active orders
        const activeOrders = window.DB.get('active_orders', {});
        const tableOrder = activeOrders[kot.tableId];
        if (tableOrder) {
          // Deduct each item in the cancelled KOT from the active order
          kot.items.forEach(cItem => {
            const matchIdx = tableOrder.items.findIndex(it => it.id === cItem.id);
            if (matchIdx !== -1) {
              tableOrder.items[matchIdx].qty -= cItem.qty;
              if (tableOrder.items[matchIdx].qty <= 0) {
                tableOrder.items.splice(matchIdx, 1);
              }
            }
          });

          // If no items are left, delete the active order and free the table
          if (tableOrder.items.length === 0) {
            delete activeOrders[kot.tableId];
            
            // Mark Table as Available
            const tables = window.DB.get('tables', []);
            const tblIdx = tables.findIndex(t => parseInt(t.id) === parseInt(kot.tableId));
            if (tblIdx !== -1) {
              tables[tblIdx].status = 'available';
              tables[tblIdx].waiter = '';
              tables[tblIdx].time = '';
              tables[tblIdx].amount = 0;
              window.DB.set('tables', tables);
            }
          } else {
            // Update table totals
            const tables = window.DB.get('tables', []);
            const tblIdx = tables.findIndex(t => t.id === kot.tableId);
            if (tblIdx !== -1) {
              const foodSubtotal = tableOrder.items
                .filter(item => !window.isBarItem(item))
                .reduce((acc, item) => acc + (item.price * item.qty), 0);
              const barSubtotal = tableOrder.items
                .filter(item => window.isBarItem(item))
                .reduce((acc, item) => acc + (item.price * item.qty), 0);
              const subtotal = foodSubtotal + barSubtotal;
              const cgst = foodSubtotal * 0.025;
              const sgst = foodSubtotal * 0.025;
              tables[tblIdx].amount = subtotal + cgst + sgst;
              window.DB.set('tables', tables);
            }
          }
          window.DB.set('active_orders', activeOrders);
        }

        // 3. Print KOT Cancel slip
        kitchenPage.printKOT(kot);

        utils.showToast(`${kotId} has been cancelled.`, 'info');
        
        // 4. Re-render view
        kitchenPage.render(document.getElementById('main-content-area'));
        
        // Update sidebar notification badges
        if (window.app && typeof window.app.renderSidebar === 'function') {
          window.app.renderSidebar();
        }
      }
    );
  },

  setHistoryFilter: (filterValue) => {
    window.STATE.kitchenHistoryFilter = filterValue;
    kitchenPage.render(document.getElementById('main-content-area'));
  }
};

window.kitchenPage = kitchenPage;
