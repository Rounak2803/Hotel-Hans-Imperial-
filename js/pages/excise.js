/**
 * HOTELPRO FLR EXCISE REGISTER
 */

const excisePage = {
  render: (container) => {
    const products = window.DB.get('products', []).filter(p => p.isBar);
    const orders = window.DB.get('orders', []);
    const allExciseLogs = window.DB.get('excise_closing', []);
    const allInventoryLogs = window.DB.get('inventory_logs', []);

    // Calculate today's sales per liquor brand
    const todayStr = window.utils.getBusinessDate();
    
    // Section B (Sales Logs) State
    if (!window.STATE.excisePeriodMode) window.STATE.excisePeriodMode = 'daily';
    if (!window.STATE.exciseSelectedDate) window.STATE.exciseSelectedDate = todayStr;
    if (!window.STATE.exciseSelectedMonth) window.STATE.exciseSelectedMonth = todayStr.substring(0, 7);
    if (!window.STATE.exciseSelectedQuarterYear) window.STATE.exciseSelectedQuarterYear = todayStr.substring(0, 4);
    if (!window.STATE.exciseSelectedQuarter) {
      const m = parseInt(todayStr.substring(5, 7));
      window.STATE.exciseSelectedQuarter = m <= 3 ? 'Q1' : m <= 6 ? 'Q2' : m <= 9 ? 'Q3' : 'Q4';
    }

    const pMode = window.STATE.excisePeriodMode;
    const selectedDate = window.STATE.exciseSelectedDate;
    const selectedMonth = window.STATE.exciseSelectedMonth;
    const selQ = window.STATE.exciseSelectedQuarter;
    const selQY = window.STATE.exciseSelectedQuarterYear;

    const exciseLogs = allExciseLogs.filter(e => {
      if (pMode === 'daily') return e.date === selectedDate;
      if (pMode === 'monthly') return e.date.startsWith(selectedMonth);
      if (pMode === 'quarterly') {
        if (!e.date.startsWith(selQY)) return false;
        const m = parseInt(e.date.substring(5, 7));
        const q = m <= 3 ? 'Q1' : m <= 6 ? 'Q2' : m <= 9 ? 'Q3' : 'Q4';
        return q === selQ;
      }
      return true;
    });
    const todayOrders = orders.filter(o => o.date === todayStr);

    const brandSalesToday = {};
    todayOrders.forEach(o => {
      o.items.forEach(item => {
        if (item.isBar) {
          brandSalesToday[item.id] = (brandSalesToday[item.id] || 0) + item.qty;
        }
      });
    });

    // Section A (Closing Register) State
    if (!window.STATE.exciseRegPeriodMode) window.STATE.exciseRegPeriodMode = 'daily';
    if (!window.STATE.exciseRegSelectedDate) window.STATE.exciseRegSelectedDate = todayStr;
    if (!window.STATE.exciseRegSelectedMonth) window.STATE.exciseRegSelectedMonth = todayStr.substring(0, 7);
    if (!window.STATE.exciseRegSelectedQuarterYear) window.STATE.exciseRegSelectedQuarterYear = todayStr.substring(0, 4);
    if (!window.STATE.exciseRegSelectedQuarter) {
      const m = parseInt(todayStr.substring(5, 7));
      window.STATE.exciseRegSelectedQuarter = m <= 3 ? 'Q1' : m <= 6 ? 'Q2' : m <= 9 ? 'Q3' : 'Q4';
    }
    if (!window.STATE.exciseRegStockCategory) window.STATE.exciseRegStockCategory = 'bar_counter';

    const regPMode = window.STATE.exciseRegPeriodMode;
    const regSelectedDate = window.STATE.exciseRegSelectedDate;
    const regSelectedMonth = window.STATE.exciseRegSelectedMonth;
    const regSelQ = window.STATE.exciseRegSelectedQuarter;
    const regSelQY = window.STATE.exciseRegSelectedQuarterYear;
    const stockCategory = window.STATE.exciseRegStockCategory;

    // Helpers to identify dates in/after selected period for Section A
    const isInPeriod = (dateStr) => {
      if (regPMode === 'daily') {
        return dateStr === regSelectedDate;
      }
      if (regPMode === 'monthly') {
        return dateStr.startsWith(regSelectedMonth);
      }
      if (regPMode === 'quarterly') {
        if (!dateStr.startsWith(regSelQY)) return false;
        const m = parseInt(dateStr.substring(5, 7));
        const q = m <= 3 ? 'Q1' : m <= 6 ? 'Q2' : m <= 9 ? 'Q3' : 'Q4';
        return q === regSelQ;
      }
      return false;
    };

    const isAfterPeriod = (dateStr) => {
      if (regPMode === 'daily') {
        return dateStr > regSelectedDate;
      }
      if (regPMode === 'monthly') {
        return dateStr.substring(0, 7) > regSelectedMonth;
      }
      if (regPMode === 'quarterly') {
        const y = dateStr.substring(0, 4);
        if (y > regSelQY) return true;
        if (y < regSelQY) return false;
        
        // Same year, check quarter
        const m = parseInt(dateStr.substring(5, 7));
        const q = m <= 3 ? 'Q1' : m <= 6 ? 'Q2' : m <= 9 ? 'Q3' : 'Q4';
        
        const qVal = (val) => parseInt(val.substring(1));
        return qVal(q) > qVal(regSelQ);
      }
      return false;
    };

    let regPeriodText = '';
    if (regPMode === 'daily') {
      regPeriodText = regSelectedDate === todayStr ? 'Today' : regSelectedDate;
    } else if (regPMode === 'monthly') {
      const parts = regSelectedMonth.split('-');
      const year = parts[0];
      const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
      const monthIdx = parseInt(parts[1]) - 1;
      regPeriodText = isNaN(monthIdx) ? regSelectedMonth : `${monthNames[monthIdx]} ${year}`;
    } else {
      regPeriodText = `${regSelQ} ${regSelQY}`;
    }

    const html = `
      <div class="card" style="margin-bottom: 20px;">
        <div class="card-header" style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px;">
          <div style="display: flex; align-items: center; gap: 10px;">
            <h3 class="card-title">FLR Excise Closing Register (${regPeriodText})</h3>
            <span class="badge badge-accent">Excise Code: FLR-2026</span>
          </div>
          <div style="display: flex; align-items: center; gap: 8px;">
            <select id="flr-reg-stock-category" class="form-input" style="width: auto; padding: 4px 8px; font-size: 0.85rem; font-weight: 700; border-color: var(--accent);">
              <option value="bar_counter" ${stockCategory === 'bar_counter' ? 'selected' : ''}>Bar Counter Stock</option>
              <option value="warehouse" ${stockCategory === 'warehouse' ? 'selected' : ''}>Warehouse Stock</option>
              <option value="total" ${stockCategory === 'total' ? 'selected' : ''}>Total Stock</option>
            </select>
            <select id="flr-reg-period-select" class="form-input" style="width: auto; padding: 4px 8px; font-size: 0.85rem;">
              <option value="daily" ${regPMode === 'daily' ? 'selected' : ''}>Daily</option>
              <option value="monthly" ${regPMode === 'monthly' ? 'selected' : ''}>Monthly</option>
              <option value="quarterly" ${regPMode === 'quarterly' ? 'selected' : ''}>Quarterly</option>
            </select>
            
            ${regPMode === 'daily' ? `
              <input type="date" id="flr-reg-date-filter" class="form-input" style="width: auto; padding: 4px 8px; font-size: 0.85rem;" value="${regSelectedDate}">
            ` : regPMode === 'monthly' ? `
              <input type="month" id="flr-reg-month-filter" class="form-input" style="width: auto; padding: 4px 8px; font-size: 0.85rem;" value="${regSelectedMonth}">
            ` : `
              <select id="flr-reg-quarter-filter" class="form-input" style="width: auto; padding: 4px 8px; font-size: 0.85rem;">
                <option value="Q1" ${regSelQ === 'Q1' ? 'selected' : ''}>Q1 (Jan-Mar)</option>
                <option value="Q2" ${regSelQ === 'Q2' ? 'selected' : ''}>Q2 (Apr-Jun)</option>
                <option value="Q3" ${regSelQ === 'Q3' ? 'selected' : ''}>Q3 (Jul-Sep)</option>
                <option value="Q4" ${regSelQ === 'Q4' ? 'selected' : ''}>Q4 (Oct-Dec)</option>
              </select>
              <input type="number" id="flr-reg-qyear-filter" class="form-input" style="width: 80px; padding: 4px 8px; font-size: 0.85rem;" value="${regSelQY}">
            `}
          </div>
        </div>
      </div>

      <!-- Section A: Closing Register Table -->
      <div class="card" style="margin-bottom: 20px;">
        <div class="table-wrap">
          <table>
            <thead>
              ${(() => {
                if (stockCategory === 'warehouse') {
                  return `
                    <tr>
                      <th>Brand Code</th>
                      <th>Brand Name</th>
                      <th>Category</th>
                      <th>Opening Stock</th>
                      <th>Purchase</th>
                      <th>Transfer</th>
                      <th>Closing Stock</th>
                      <th>Rate / Unit</th>
                      <th>Stock Value</th>
                    </tr>
                  `;
                } else if (stockCategory === 'bar_counter') {
                  return `
                    <tr>
                      <th>Brand Code</th>
                      <th>Brand Name</th>
                      <th>Category</th>
                      <th>Opening Stock</th>
                      <th>Transfer</th>
                      <th>Sold (${regPeriodText})</th>
                      <th>Closing Balance</th>
                      <th>Rate / Unit</th>
                      <th>Revenue Generated</th>
                    </tr>
                  `;
                } else {
                  return `
                    <tr>
                      <th>Brand Code</th>
                      <th>Brand Name</th>
                      <th>Category</th>
                      <th>Warehouse Opening</th>
                      <th>Bar Counter Opening</th>
                      <th>Purchase</th>
                      <th>Sale</th>
                      <th>Closing Stock</th>
                      <th>Rate / Unit</th>
                      <th>Total Value</th>
                    </tr>
                  `;
                }
              })()}
            </thead>
            <tbody>
              ${products.map(p => {
                // Calculate transfers
                const transfersAfter = allInventoryLogs.filter(l => l.type === 'transfer' && l.name === p.name && isAfterPeriod(l.date));
                const transfersDuring = allInventoryLogs.filter(l => l.type === 'transfer' && l.name === p.name && isInPeriod(l.date));
                const qtyTransfersAfter = transfersAfter.reduce((sum, l) => sum + l.qty, 0);
                const qtyTransfersDuring = transfersDuring.reduce((sum, l) => sum + l.qty, 0);

                // Calculate purchases (type === 'in' logs in inventory_logs)
                const purchasesAfter = allInventoryLogs.filter(l => l.type === 'in' && l.name === p.name && isAfterPeriod(l.date));
                const purchasesDuring = allInventoryLogs.filter(l => l.type === 'in' && l.name === p.name && isInPeriod(l.date));
                const qtyPurchasesAfter = purchasesAfter.reduce((sum, l) => sum + l.qty, 0);
                const qtyPurchasesDuring = purchasesDuring.reduce((sum, l) => sum + l.qty, 0);

                // Calculate sales
                const salesAfter = allExciseLogs.filter(e => (e.brandId === p.id || e.brandName === p.name) && isAfterPeriod(e.date));
                const salesDuring = allExciseLogs.filter(e => (e.brandId === p.id || e.brandName === p.name) && isInPeriod(e.date));
                const qtySalesAfter = salesAfter.reduce((sum, e) => sum + e.qtySold, 0);
                const qtySalesDuring = salesDuring.reduce((sum, e) => sum + e.qtySold, 0);

                const rate = p.price;

                if (stockCategory === 'warehouse') {
                  const closing = (p.stock || 0) - qtyPurchasesAfter + qtyTransfersAfter;
                  const opening = closing - qtyPurchasesDuring + qtyTransfersDuring;
                  const value = rate * closing;

                  return `
                    <tr>
                      <td><strong>#${p.id}</strong></td>
                      <td><strong>${p.name}</strong></td>
                      <td>${p.category}</td>
                      <td>${opening} ${p.unit}s</td>
                      <td style="color: var(--info); font-weight: 700;">${qtyPurchasesDuring}</td>
                      <td style="color: var(--warning); font-weight: 700;">${qtyTransfersDuring}</td>
                      <td style="color: var(--success); font-weight: 700;">${closing} ${p.unit}s</td>
                      <td>${window.utils.formatCurrency(rate)}</td>
                      <td style="font-weight: 700;">${window.utils.formatCurrency(value)}</td>
                    </tr>
                  `;
                } else if (stockCategory === 'bar_counter') {
                  const closing = (p.counterStock || 0) + qtySalesAfter - qtyTransfersAfter;
                  const opening = closing - qtyTransfersDuring + qtySalesDuring;
                  const revenue = rate * qtySalesDuring;

                  return `
                    <tr>
                      <td><strong>#${p.id}</strong></td>
                      <td><strong>${p.name}</strong></td>
                      <td>${p.category}</td>
                      <td>${opening} ${p.unit}s</td>
                      <td style="color: var(--warning); font-weight: 700;">${qtyTransfersDuring}</td>
                      <td style="color: var(--accent); font-weight: 700;">${qtySalesDuring}</td>
                      <td style="color: var(--success); font-weight: 700;">${closing} ${p.unit}s</td>
                      <td>${window.utils.formatCurrency(rate)}</td>
                      <td style="font-weight: 700;">${window.utils.formatCurrency(revenue)}</td>
                    </tr>
                  `;
                } else {
                  // Total stock
                  const whClosing = (p.stock || 0) - qtyPurchasesAfter + qtyTransfersAfter;
                  const whOpening = whClosing - qtyPurchasesDuring + qtyTransfersDuring;
                  
                  const bcClosing = (p.counterStock || 0) + qtySalesAfter - qtyTransfersAfter;
                  const bcOpening = bcClosing - qtyTransfersDuring + qtySalesDuring;

                  const totalClosing = whClosing + bcClosing;
                  const value = rate * totalClosing;

                  return `
                    <tr>
                      <td><strong>#${p.id}</strong></td>
                      <td><strong>${p.name}</strong></td>
                      <td>${p.category}</td>
                      <td>${whOpening} ${p.unit}s</td>
                      <td>${bcOpening} ${p.unit}s</td>
                      <td style="color: var(--info); font-weight: 700;">${qtyPurchasesDuring}</td>
                      <td style="color: var(--accent); font-weight: 700;">${qtySalesDuring}</td>
                      <td style="color: var(--success); font-weight: 700;">${totalClosing} ${p.unit}s</td>
                      <td>${window.utils.formatCurrency(rate)}</td>
                      <td style="font-weight: 700;">${window.utils.formatCurrency(value)}</td>
                    </tr>
                  `;
                }
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <!-- Section B: Excise Audit Ledger -->
      <div class="card">
        <div class="card-header" style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px;">
          <h3 class="card-title">${pMode === 'daily' ? 'Daily' : pMode === 'monthly' ? 'Monthly' : 'Quarterly'} FLR Sales Register Logs</h3>
          <div style="display: flex; align-items: center; gap: 8px;">
            <select id="flr-period-select" class="form-input" style="width: auto; padding: 4px 8px; font-size: 0.85rem;">
              <option value="daily" ${pMode === 'daily' ? 'selected' : ''}>Daily</option>
              <option value="monthly" ${pMode === 'monthly' ? 'selected' : ''}>Monthly</option>
              <option value="quarterly" ${pMode === 'quarterly' ? 'selected' : ''}>Quarterly</option>
            </select>
            
            ${pMode === 'daily' ? `
              <input type="date" id="flr-date-filter" class="form-input" style="width: auto; padding: 4px 8px; font-size: 0.85rem;" value="${selectedDate}">
            ` : pMode === 'monthly' ? `
              <input type="month" id="flr-month-filter" class="form-input" style="width: auto; padding: 4px 8px; font-size: 0.85rem;" value="${selectedMonth}">
            ` : `
              <select id="flr-quarter-filter" class="form-input" style="width: auto; padding: 4px 8px; font-size: 0.85rem;">
                <option value="Q1" ${selQ === 'Q1' ? 'selected' : ''}>Q1 (Jan-Mar)</option>
                <option value="Q2" ${selQ === 'Q2' ? 'selected' : ''}>Q2 (Apr-Jun)</option>
                <option value="Q3" ${selQ === 'Q3' ? 'selected' : ''}>Q3 (Jul-Sep)</option>
                <option value="Q4" ${selQ === 'Q4' ? 'selected' : ''}>Q4 (Oct-Dec)</option>
              </select>
              <input type="number" id="flr-qyear-filter" class="form-input" style="width: 80px; padding: 4px 8px; font-size: 0.85rem;" value="${selQY}">
            `}
          </div>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Entry ID</th>
                <th>Date</th>
                <th>Brand Name</th>
                <th>Quantity Sold</th>
                <th>Sale Rate</th>
                <th>Total Sales Value</th>
              </tr>
            </thead>
            <tbody>
              ${(() => {
                if (exciseLogs.length === 0) {
                  const periodTxt = pMode === 'daily' ? selectedDate : pMode === 'monthly' ? selectedMonth : `${selQ} ${selQY}`;
                  return `<tr><td colspan="6" style="text-align: center; color: var(--text-muted);">No liquor sales recorded for ${periodTxt}.</td></tr>`;
                }

                // Group by brand
                const grouped = {};
                exciseLogs.forEach(e => {
                  const key = e.brandName;
                  if (!grouped[key]) {
                    grouped[key] = {
                      brandName: e.brandName,
                      totalQty: 0,
                      totalSale: 0,
                      rate: e.rate,
                      logs: []
                    };
                  }
                  grouped[key].totalQty += e.qtySold;
                  grouped[key].totalSale += e.totalSale;
                  grouped[key].logs.push(e);
                });

                const groupList = Object.values(grouped).sort((a, b) => b.totalSale - a.totalSale);
                const maxVisible = 5;

                let rowsHtml = groupList.map((g, idx) => {
                  const toggleClass = 'flr-details-' + idx;
                  const periodTxt = pMode === 'daily' ? selectedDate : pMode === 'monthly' ? selectedMonth : `${selQ} ${selQY}`;
                  
                  let nestedLogs = g.logs.slice().reverse().map(l => `
                    <tr class="${toggleClass}" style="display: none; background: var(--bg-secondary);">
                      <td style="padding-left: 20px; font-size: 0.85em; color: var(--text-secondary);">Entry #${l.id}</td>
                      <td style="font-size: 0.85em; color: var(--text-secondary);">${l.date}</td>
                      <td style="font-size: 0.85em; color: var(--text-secondary);">↳ Bill wise log</td>
                      <td style="font-size: 0.85em; font-weight: 600;">${l.qtySold}</td>
                      <td style="font-size: 0.85em;">${window.utils.formatCurrency(l.rate)}</td>
                      <td style="font-size: 0.85em; font-weight: 600;">${window.utils.formatCurrency(l.totalSale)}</td>
                    </tr>
                  `).join('');

                  return `
                    <tr class="flr-log-row ${idx >= maxVisible ? 'hidden' : ''}" style="cursor: pointer;" onclick="
                      document.querySelectorAll('.${toggleClass}').forEach(el => {
                        el.style.display = el.style.display === 'none' ? 'table-row' : 'none';
                      });
                    ">
                      <td><span style="font-size: 0.75rem; padding: 3px 6px; border-radius: 4px; background: var(--accent); color: white;">+ Expand</span></td>
                      <td style="color: var(--text-muted);">${periodTxt}</td>
                      <td><strong>${g.brandName}</strong></td>
                      <td style="font-weight: 700; color: var(--accent);">${g.totalQty}</td>
                      <td>${window.utils.formatCurrency(g.rate)}</td>
                      <td style="color: var(--success); font-weight: 700;">${window.utils.formatCurrency(g.totalSale)}</td>
                    </tr>
                    ${nestedLogs}
                  `;
                }).join('');

                if (groupList.length > maxVisible) {
                  rowsHtml += `
                    <tr id="flr-show-more-row">
                      <td colspan="6" style="text-align: center; padding: 15px;">
                        <button class="btn btn-outline btn-sm" onclick="
                          document.querySelectorAll('.flr-log-row.hidden').forEach(el => el.classList.remove('hidden'));
                          document.getElementById('flr-show-more-row').classList.add('hidden');
                        ">View All Brands (${groupList.length - maxVisible} more) </button>
                      </td>
                    </tr>
                  `;
                }
                return rowsHtml;
              })()}
            </tbody>
          </table>
        </div>
      </div>
    `;

    container.innerHTML = html;

    // Section A event listeners
    const regStockCategory = document.getElementById('flr-reg-stock-category');
    if (regStockCategory) {
      regStockCategory.addEventListener('change', (e) => {
        window.STATE.exciseRegStockCategory = e.target.value;
        excisePage.render(container);
      });
    }

    const regPeriodSelect = document.getElementById('flr-reg-period-select');
    if (regPeriodSelect) {
      regPeriodSelect.addEventListener('change', (e) => {
        window.STATE.exciseRegPeriodMode = e.target.value;
        excisePage.render(container);
      });
    }

    const regDateFilter = document.getElementById('flr-reg-date-filter');
    if (regDateFilter) {
      regDateFilter.addEventListener('change', (e) => {
        window.STATE.exciseRegSelectedDate = e.target.value;
        excisePage.render(container);
      });
    }

    const regMonthFilter = document.getElementById('flr-reg-month-filter');
    if (regMonthFilter) {
      regMonthFilter.addEventListener('change', (e) => {
        window.STATE.exciseRegSelectedMonth = e.target.value;
        excisePage.render(container);
      });
    }

    const regQFilter = document.getElementById('flr-reg-quarter-filter');
    if (regQFilter) {
      regQFilter.addEventListener('change', (e) => {
        window.STATE.exciseRegSelectedQuarter = e.target.value;
        excisePage.render(container);
      });
    }

    const regQYearFilter = document.getElementById('flr-reg-qyear-filter');
    if (regQYearFilter) {
      regQYearFilter.addEventListener('change', (e) => {
        window.STATE.exciseRegSelectedQuarterYear = e.target.value;
        excisePage.render(container);
      });
    }

    // Section B event listeners
    const periodSelect = document.getElementById('flr-period-select');
    if (periodSelect) {
      periodSelect.addEventListener('change', (e) => {
        window.STATE.excisePeriodMode = e.target.value;
        excisePage.render(container);
      });
    }

    const dateFilter = document.getElementById('flr-date-filter');
    if (dateFilter) {
      dateFilter.addEventListener('change', (e) => {
        window.STATE.exciseSelectedDate = e.target.value;
        excisePage.render(container);
      });
    }

    const monthFilter = document.getElementById('flr-month-filter');
    if (monthFilter) {
      monthFilter.addEventListener('change', (e) => {
        window.STATE.exciseSelectedMonth = e.target.value;
        excisePage.render(container);
      });
    }

    const qFilter = document.getElementById('flr-quarter-filter');
    if (qFilter) {
      qFilter.addEventListener('change', (e) => {
        window.STATE.exciseSelectedQuarter = e.target.value;
        excisePage.render(container);
      });
    }

    const qYearFilter = document.getElementById('flr-qyear-filter');
    if (qYearFilter) {
      qYearFilter.addEventListener('change', (e) => {
        window.STATE.exciseSelectedQuarterYear = e.target.value;
        excisePage.render(container);
      });
    }
  }
};

window.excisePage = excisePage;
