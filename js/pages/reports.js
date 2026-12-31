/**
 * HOTELPRO REPORTS & ANALYTICS
 */

const reportsPage = {
  getFilteredOrders: () => {
    const allOrders = window.DB.get('orders', []);
    const mode = window.STATE.reportFilterMode || 'daily';
    let label = '';
    let orders = [];

    if (mode === 'daily') {
      const dateStr = window.STATE.selectedReportDate || window.utils.getBusinessDate();
      label = `Date: ${dateStr}`;
      orders = allOrders.filter(o => o.date === dateStr);
    } else if (mode === 'range') {
      const start = window.STATE.reportStartDate || window.utils.getBusinessDate();
      const end = window.STATE.reportEndDate || window.utils.getBusinessDate();
      label = `Range: ${start} to ${end}`;
      orders = allOrders.filter(o => o.date >= start && o.date <= end);
    } else if (mode === 'monthly') {
      const month = window.STATE.reportMonth || new Date().toISOString().substring(0, 7);
      label = `Month: ${month}`;
      orders = allOrders.filter(o => o.date.startsWith(month));
    } else if (mode === 'quarterly') {
      const year = window.STATE.reportQuarterYear || new Date().getFullYear().toString();
      const q = window.STATE.reportQuarter || `Q${Math.floor(new Date().getMonth() / 3) + 1}`;
      let prefixList = [];
      if (q === 'Q1') prefixList = [`${year}-01`, `${year}-02`, `${year}-03`];
      else if (q === 'Q2') prefixList = [`${year}-04`, `${year}-05`, `${year}-06`];
      else if (q === 'Q3') prefixList = [`${year}-07`, `${year}-08`, `${year}-09`];
      else if (q === 'Q4') prefixList = [`${year}-10`, `${year}-11`, `${year}-12`];
      label = `Quarter: ${year} ${q}`;
      orders = allOrders.filter(o => prefixList.some(p => o.date.startsWith(p)));
    } else if (mode === 'annual') {
      const year = window.STATE.reportAnnualYear || new Date().getFullYear().toString();
      label = `Year: ${year}`;
      orders = allOrders.filter(o => o.date.startsWith(year));
    }

    const deptFilter = window.STATE.reportDeptFilter || 'all';
    if (deptFilter !== 'all') {
      const processed = [];
      orders.forEach(o => {
        const filteredItems = o.items.filter(item => {
          if (deptFilter === 'food') return !item.isBar;
          if (deptFilter === 'bar') return item.isBar;
          return true;
        });

        if (filteredItems.length > 0) {
          const foodSubtotal = filteredItems.filter(item => !item.isBar).reduce((acc, item) => acc + (item.price * item.qty), 0);
          const barSubtotal = filteredItems.filter(item => item.isBar).reduce((acc, item) => acc + (item.price * item.qty), 0);
          const subtotal = foodSubtotal + barSubtotal;
          const tax = foodSubtotal * 0.05;
          const total = subtotal + tax;

          processed.push({
            ...o,
            items: filteredItems,
            subtotal: subtotal,
            tax: tax,
            total: total
          });
        }
      });
      orders = processed;
      label += ` (${deptFilter === 'food' ? 'Food Only' : 'Bar Only'})`;
    }

    return { label, orders };
  },

  render: (container) => {
    // Initialize filter states if not present
    if (!window.STATE.reportFilterMode) {
      window.STATE.reportFilterMode = 'daily';
    }
    if (!window.STATE.reportDeptFilter) {
      window.STATE.reportDeptFilter = 'all';
    }
    if (!window.STATE.selectedReportDate) {
      window.STATE.selectedReportDate = window.utils.getBusinessDate();
    }
    if (!window.STATE.reportStartDate) {
      window.STATE.reportStartDate = window.utils.getBusinessDate();
    }
    if (!window.STATE.reportEndDate) {
      window.STATE.reportEndDate = window.utils.getBusinessDate();
    }
    if (!window.STATE.reportMonth) {
      window.STATE.reportMonth = new Date().toISOString().substring(0, 7);
    }
    if (!window.STATE.reportQuarterYear) {
      window.STATE.reportQuarterYear = new Date().getFullYear().toString();
    }
    if (!window.STATE.reportQuarter) {
      window.STATE.reportQuarter = `Q${Math.floor(new Date().getMonth() / 3) + 1}`;
    }
    if (!window.STATE.reportAnnualYear) {
      window.STATE.reportAnnualYear = new Date().getFullYear().toString();
    }

    const { label, orders } = reportsPage.getFilteredOrders();

    // Summary calculations
    const totalBills = orders.length;
    const totalSales = orders.reduce((acc, o) => acc + o.total, 0);
    const avgTicket = totalBills > 0 ? totalSales / totalBills : 0;

    // Food vs Bar aggregation
    let foodSales = 0;
    let barSales = 0;
    const categorySales = {};
    const itemSalesCount = {};

    orders.forEach(o => {
      o.items.forEach(item => {
        const itemVal = item.price * item.qty;
        if (item.isBar) {
          barSales += itemVal;
        } else {
          foodSales += itemVal;
        }

        categorySales[item.category] = (categorySales[item.category] || 0) + itemVal;
        
        if (!itemSalesCount[item.id]) {
          itemSalesCount[item.id] = { name: item.name, emoji: item.emoji, qty: 0, revenue: 0, isBar: item.isBar };
        }
        itemSalesCount[item.id].qty += item.qty;
        itemSalesCount[item.id].revenue += itemVal;
      });
    });

    const totalProductSales = foodSales + barSales;
    const foodPercent = totalProductSales > 0 ? ((foodSales / totalProductSales) * 100).toFixed(0) : 0;
    const barPercent = totalProductSales > 0 ? ((barSales / totalProductSales) * 100).toFixed(0) : 0;

    // Sort items for Best Sellers list
    const bestSellers = Object.values(itemSalesCount).sort((a, b) => b.qty - a.qty).slice(0, 5);

    const mode = window.STATE.reportFilterMode;
    const deptFilter = window.STATE.reportDeptFilter || 'all';

    let filterControlsHtml = '';
    if (mode === 'daily') {
      filterControlsHtml = `
        <div style="display: flex; align-items: center; gap: 8px;">
          <label for="report-date-select" style="font-size: 0.82rem; font-weight: 600; color: var(--text-secondary);">Date:</label>
          <input type="date" id="report-date-select" value="${window.STATE.selectedReportDate}" style="padding: 6px 10px; border-radius: var(--radius-sm); border: 1px solid var(--border); background: var(--bg-secondary); color: var(--text-primary); font-family: monospace; font-size: 0.85rem;">
        </div>
      `;
    } else if (mode === 'range') {
      filterControlsHtml = `
        <div style="display: flex; align-items: center; gap: 8px;">
          <label style="font-size: 0.82rem; font-weight: 600; color: var(--text-secondary);">From:</label>
          <input type="date" id="report-start-date" value="${window.STATE.reportStartDate}" style="padding: 6px 10px; border-radius: var(--radius-sm); border: 1px solid var(--border); background: var(--bg-secondary); color: var(--text-primary); font-family: monospace; font-size: 0.85rem;">
          <label style="font-size: 0.82rem; font-weight: 600; color: var(--text-secondary);">To:</label>
          <input type="date" id="report-end-date" value="${window.STATE.reportEndDate}" style="padding: 6px 10px; border-radius: var(--radius-sm); border: 1px solid var(--border); background: var(--bg-secondary); color: var(--text-primary); font-family: monospace; font-size: 0.85rem;">
        </div>
      `;
    } else if (mode === 'monthly') {
      filterControlsHtml = `
        <div style="display: flex; align-items: center; gap: 8px;">
          <label for="report-month-select" style="font-size: 0.82rem; font-weight: 600; color: var(--text-secondary);">Month:</label>
          <input type="month" id="report-month-select" value="${window.STATE.reportMonth}" style="padding: 6px 10px; border-radius: var(--radius-sm); border: 1px solid var(--border); background: var(--bg-secondary); color: var(--text-primary); font-family: monospace; font-size: 0.85rem;">
        </div>
      `;
    } else if (mode === 'quarterly') {
      const years = [];
      const currentYear = new Date().getFullYear();
      for (let y = currentYear - 5; y <= currentYear + 1; y++) {
        years.push(y);
      }
      filterControlsHtml = `
        <div style="display: flex; align-items: center; gap: 8px;">
          <label style="font-size: 0.82rem; font-weight: 600; color: var(--text-secondary);">Year:</label>
          <select id="report-quarter-year" style="padding: 6px 10px; border-radius: var(--radius-sm); border: 1px solid var(--border); background: var(--bg-secondary); color: var(--text-primary); font-family: monospace; font-size: 0.85rem; cursor: pointer;">
            ${years.map(y => `<option value="${y}" ${y.toString() === window.STATE.reportQuarterYear ? 'selected' : ''}>${y}</option>`).join('')}
          </select>
          <label style="font-size: 0.82rem; font-weight: 600; color: var(--text-secondary);">Quarter:</label>
          <select id="report-quarter" style="padding: 6px 10px; border-radius: var(--radius-sm); border: 1px solid var(--border); background: var(--bg-secondary); color: var(--text-primary); font-family: monospace; font-size: 0.85rem; cursor: pointer;">
            <option value="Q1" ${window.STATE.reportQuarter === 'Q1' ? 'selected' : ''}>Q1 (Jan - Mar)</option>
            <option value="Q2" ${window.STATE.reportQuarter === 'Q2' ? 'selected' : ''}>Q2 (Apr - Jun)</option>
            <option value="Q3" ${window.STATE.reportQuarter === 'Q3' ? 'selected' : ''}>Q3 (Jul - Sep)</option>
            <option value="Q4" ${window.STATE.reportQuarter === 'Q4' ? 'selected' : ''}>Q4 (Oct - Dec)</option>
          </select>
        </div>
      `;
    } else if (mode === 'annual') {
      const years = [];
      const currentYear = new Date().getFullYear();
      for (let y = currentYear - 5; y <= currentYear + 1; y++) {
        years.push(y);
      }
      filterControlsHtml = `
        <div style="display: flex; align-items: center; gap: 8px;">
          <label style="font-size: 0.82rem; font-weight: 600; color: var(--text-secondary);">Year:</label>
          <select id="report-annual-year" style="padding: 6px 10px; border-radius: var(--radius-sm); border: 1px solid var(--border); background: var(--bg-secondary); color: var(--text-primary); font-family: monospace; font-size: 0.85rem; cursor: pointer;">
            ${years.map(y => `<option value="${y}" ${y.toString() === window.STATE.reportAnnualYear ? 'selected' : ''}>${y}</option>`).join('')}
          </select>
        </div>
      `;
    }

    const html = `
      <!-- Top Date Filter Card -->
      <div class="card" style="margin-bottom: 20px; display: flex; align-items: center; justify-content: space-between; padding: 12px 20px; flex-wrap: wrap; gap: 12px;">
        <h3 class="card-title" style="margin: 0; font-size: 1.05rem;">Reports & Operations Analytics</h3>
        
        <div style="display: flex; align-items: center; gap: 15px; flex-wrap: wrap;">
          <!-- Department Filter Segmented Control -->
          <div style="display: flex; align-items: center; gap: 8px;">
            <label style="font-size: 0.82rem; font-weight: 600; color: var(--text-secondary);">Department:</label>
            <div class="dept-segmented-control" style="display: flex; background: var(--border-light); border: 1px solid var(--border); border-radius: var(--radius-sm); padding: 2px; gap: 2px;">
              <button class="dept-filter-btn ${deptFilter === 'all' ? 'active' : ''}" data-dept="all" style="padding: 4px 12px; font-size: 0.78rem; font-weight: 700; border: none; background: ${deptFilter === 'all' ? 'var(--primary)' : 'transparent'}; color: ${deptFilter === 'all' ? '#fff' : 'var(--text-secondary)'}; border-radius: var(--radius-sm); cursor: pointer; transition: all 0.2s;">All</button>
              <button class="dept-filter-btn ${deptFilter === 'food' ? 'active' : ''}" data-dept="food" style="padding: 4px 12px; font-size: 0.78rem; font-weight: 700; border: none; background: ${deptFilter === 'food' ? 'var(--accent)' : 'transparent'}; color: ${deptFilter === 'food' ? '#fff' : 'var(--text-secondary)'}; border-radius: var(--radius-sm); cursor: pointer; transition: all 0.2s;">Food</button>
              <button class="dept-filter-btn ${deptFilter === 'bar' ? 'active' : ''}" data-dept="bar" style="padding: 4px 12px; font-size: 0.78rem; font-weight: 700; border: none; background: ${deptFilter === 'bar' ? 'var(--primary)' : 'transparent'}; color: ${deptFilter === 'bar' ? '#fff' : 'var(--text-secondary)'}; border-radius: var(--radius-sm); cursor: pointer; transition: all 0.2s;">Bar</button>
            </div>
          </div>

          <div style="display: flex; align-items: center; gap: 8px;">
            <label for="report-filter-mode-select" style="font-size: 0.82rem; font-weight: 600; color: var(--text-secondary);">Filter Mode:</label>
            <select id="report-filter-mode-select" style="padding: 6px 10px; border-radius: var(--radius-sm); border: 1px solid var(--border); background: var(--bg-secondary); color: var(--text-primary); font-family: sans-serif; font-size: 0.85rem; cursor: pointer; font-weight: 600;">
              <option value="daily" ${mode === 'daily' ? 'selected' : ''}>Daily</option>
              <option value="range" ${mode === 'range' ? 'selected' : ''}>Date Range</option>
              <option value="monthly" ${mode === 'monthly' ? 'selected' : ''}>Monthly</option>
              <option value="quarterly" ${mode === 'quarterly' ? 'selected' : ''}>Quarterly</option>
              <option value="annual" ${mode === 'annual' ? 'selected' : ''}>Annual</option>
            </select>
          </div>
          
          ${filterControlsHtml}
        </div>
      </div>

      <div class="dashboard-grid">
        <div class="card stat-card" id="card-total-invoices" style="cursor: pointer; transition: transform 0.2s, background-color 0.2s;">
          <div class="stat-info">
            <span class="stat-label">Total Invoices Settled</span>
            <span class="stat-val">${totalBills} Bills</span>
            <span style="font-size: 0.72rem; color: var(--text-muted); margin-top: 4px; font-weight: 600;">(Click to view list)</span>
          </div>
          
        </div>
        <div class="card stat-card">
          <div class="stat-info">
            <span class="stat-label">Cumulative Sales Gross</span>
            <span class="stat-val" style="color: var(--success);">${window.utils.formatCurrency(totalSales)}</span>
          </div>
          
        </div>
        <div class="card stat-card">
          <div class="stat-info">
            <span class="stat-label">Average Bill Size</span>
            <span class="stat-val" style="color: var(--accent);">${window.utils.formatCurrency(avgTicket)}</span>
          </div>
          
        </div>
      </div>

      <div class="responsive-two-col" style="margin-top: 4px;">
        <!-- Left: Sales Distribution Charts (HTML + CSS) -->
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">Department Revenue Share</h3>
          </div>
          
          <div style="display: flex; flex-direction: column; gap: 20px; margin-top: 14px;">
            <!-- Food vs Bar Progress Bar -->
            <div>
              <div style="display: flex; justify-content: space-between; font-size: 0.85rem; margin-bottom: 6px; font-weight: 600;">
                <span>Food: ${window.utils.formatCurrency(foodSales)} (${foodPercent}%)</span>
                <span>Bar: ${window.utils.formatCurrency(barSales)} (${barPercent}%)</span>
              </div>
              <div style="height: 12px; border-radius: 6px; background: var(--bg-secondary); overflow: hidden; display: flex; border: 1px solid var(--border);">
                <div style="width: ${foodPercent}%; background: var(--accent); transition: width 0.3s;"></div>
                <div style="width: ${barPercent}%; background: var(--primary); transition: width 0.3s;"></div>
              </div>
            </div>

            <!-- Category breakup progress list -->
            <div style="font-size: 0.82rem; font-weight: 700; text-transform: uppercase; color: var(--text-secondary); margin-bottom: -10px;">Category Breakdown</div>
            <div style="display: flex; flex-direction: column; gap: 10px;">
              ${Object.keys(categorySales).length === 0 ? `
                <div style="text-align: center; color: var(--text-muted); font-size: 0.85rem; padding: 20px;">No category sales data yet.</div>
              ` : Object.keys(categorySales).map(cat => {
                const val = categorySales[cat];
                const pct = totalProductSales > 0 ? ((val / totalProductSales) * 100).toFixed(0) : 0;
                return `
                  <div>
                    <div style="display: flex; justify-content: space-between; font-size: 0.78rem; margin-bottom: 4px;">
                      <span>${cat}</span>
                      <strong>${window.utils.formatCurrency(val)} (${pct}%)</strong>
                    </div>
                    <div style="height: 6px; border-radius: 3px; background: var(--bg-secondary); overflow: hidden; border: 1px solid var(--border-light);">
                      <div style="width: ${pct}%; background: var(--info); height: 100%;"></div>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        </div>

        <!-- Right: Top 5 Best Sellers -->
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">Top 5 Best-Selling Items</h3>
          </div>
          <div class="table-wrap" style="margin-top: 14px;">
            <table>
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Department</th>
                  <th>Total Qty</th>
                  <th>Revenue</th>
                </tr>
              </thead>
              <tbody>
                ${bestSellers.length === 0 ? `
                  <tr><td colspan="4" style="text-align: center; color: var(--text-muted); padding: 20px;">No product sales data logged yet.</td></tr>
                ` : bestSellers.map(b => `
                  <tr>
                    <td><strong>${b.name}</strong></td>
                    <td><span class="badge ${b.isBar ? 'badge-primary' : 'badge-warning'}">${b.isBar ? 'Bar' : 'Food'}</span></td>
                    <td style="font-weight: 700;">${b.qty} sold</td>
                    <td style="color: var(--accent); font-weight: 700;">${window.utils.formatCurrency(b.revenue)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- Particular Item Sales Report Section -->
      ${(() => {
        const productsList = window.DB.get('products', []);
        if (!window.STATE.itemReportDate) {
          window.STATE.itemReportDate = window.utils.getBusinessDate();
        }
        if (!window.STATE.itemReportProductId && productsList.length > 0) {
          window.STATE.itemReportProductId = productsList[0].id;
        }

        const selDate = window.STATE.itemReportDate;
        const selPid = window.STATE.itemReportProductId;
        const selProduct = productsList.find(p => p.id === selPid) || productsList[0];

        const allOrders = window.DB.get('orders', []);
        const dateOrders = allOrders.filter(o => o.date === selDate);

        let itemTotalQty = 0;
        let itemTotalRevenue = 0;
        const matchingBills = [];

        if (selProduct) {
          dateOrders.forEach(o => {
            let orderQty = 0;
            let orderRev = 0;
            o.items.forEach(item => {
              if (item.id === selProduct.id || item.baseId === selProduct.id || (item.name && item.name.startsWith(selProduct.name))) {
                orderQty += item.qty;
                orderRev += (item.price * item.qty);
              }
            });

            if (orderQty > 0) {
              itemTotalQty += orderQty;
              itemTotalRevenue += orderRev;
              matchingBills.push({
                billId: o.id,
                tableName: o.tableName || `Table ${o.tableId}`,
                waiter: o.waiter || 'N/A',
                time: o.time || o.timestamp || '',
                qty: orderQty,
                avgRate: orderRev / orderQty,
                total: orderRev
              });
            }
          });
        }

        return `
          <div class="card" style="margin-top: 20px;">
            <div class="card-header" style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px;">
              <div>
                <h3 class="card-title" style="display: flex; align-items: center; gap: 8px;">
                  <span>Particular Item Sales Report</span>
                </h3>
                <p style="margin: 4px 0 0 0; font-size: 0.8rem; color: var(--text-secondary);">
                  View total sales quantity, total revenue, and invoice breakdown for any specific menu item at any date.
                </p>
              </div>

              <div style="display: flex; align-items: center; gap: 12px; flex-wrap: wrap;">
                <div style="display: flex; align-items: center; gap: 6px;">
                  <label for="item-report-date" style="font-size: 0.82rem; font-weight: 700; color: var(--text-secondary);">Select Date:</label>
                  <input type="date" id="item-report-date" value="${selDate}" style="padding: 6px 10px; border-radius: var(--radius-sm); border: 1px solid var(--border); background: var(--bg-secondary); color: var(--text-primary); font-size: 0.85rem; font-weight: 600;">
                </div>

                <div style="display: flex; align-items: center; gap: 6px;">
                  <label for="item-report-product-select" style="font-size: 0.82rem; font-weight: 700; color: var(--text-secondary);">Select Item:</label>
                  <select id="item-report-product-select" style="padding: 6px 10px; border-radius: var(--radius-sm); border: 1px solid var(--border); background: var(--bg-secondary); color: var(--text-primary); font-size: 0.85rem; font-weight: 600; min-width: 180px; max-width: 100%;">
                    ${productsList.map(p => `<option value="${p.id}" ${p.id === selPid ? 'selected' : ''}>${p.name} (#${p.id})</option>`).join('')}
                  </select>
                </div>
              </div>
            </div>

            ${selProduct ? `
              <!-- Item Performance Header Bar -->
              <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 14px; margin-top: 14px; background: var(--bg-secondary); padding: 14px; border-radius: var(--radius-sm); border: 1px solid var(--border);">
                <div style="display: flex; align-items: center; gap: 10px;">
                  <span class="pc-emoji" style="width:46px;height:46px;font-size:1.15rem;">${window.utils.getInitial(selProduct.name)}</span>
                  <div>
                    <h4 style="margin: 0; font-size: 1.1rem; font-weight: 800; color: var(--text-primary);">${selProduct.name}</h4>
                    <span style="font-size: 0.8rem; color: var(--primary); font-family: monospace; font-weight: 700;">Code: #${selProduct.id} | Cat: ${selProduct.category}</span>
                  </div>
                </div>

                <div>
                  <span style="font-size: 0.75rem; text-transform: uppercase; color: var(--text-muted); font-weight: 700;">Total Sold on ${selDate}</span>
                  <div style="font-size: 1.3rem; font-weight: 800; color: var(--accent); margin-top: 2px;">
                    ${itemTotalQty} ${selProduct.unit || 'Portion'}(s)
                  </div>
                </div>

                <div>
                  <span style="font-size: 0.75rem; text-transform: uppercase; color: var(--text-muted); font-weight: 700;">Total Revenue Generated</span>
                  <div style="font-size: 1.3rem; font-weight: 800; color: var(--accent); margin-top: 2px;">
                    ${window.utils.formatCurrency(itemTotalRevenue)}
                  </div>
                </div>

                <div>
                  <span style="font-size: 0.75rem; text-transform: uppercase; color: var(--text-muted); font-weight: 700;">Orders Count</span>
                  <div style="font-size: 1.3rem; font-weight: 800; color: var(--info); margin-top: 2px;">
                    ${matchingBills.length} Bills
                  </div>
                </div>
              </div>

              <!-- Matching Bills Table -->
              <div class="table-wrap" style="margin-top: 14px; max-height: 300px; overflow-y: auto;">
                <table style="width: 100%;">
                  <thead>
                    <tr>
                      <th>Bill / Order ID</th>
                      <th>Date & Time</th>
                      <th>Table Number</th>
                      <th>Assigned Waiter</th>
                      <th style="text-align: right;">Quantity Sold</th>
                      <th style="text-align: right;">Item Line Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${matchingBills.length === 0 ? `
                      <tr>
                        <td colspan="6" style="text-align: center; color: var(--text-muted); padding: 24px;">
                          No sales recorded for <strong>${selProduct.name}</strong> on <strong>${selDate}</strong>.
                        </td>
                      </tr>
                    ` : matchingBills.map(b => `
                      <tr>
                        <td><strong style="color: var(--primary); font-family: monospace;">${b.billId}</strong></td>
                        <td>${selDate} ${b.time}</td>
                        <td><strong>${b.tableName}</strong></td>
                        <td>${b.waiter}</td>
                        <td style="text-align: right; font-weight: 700; color: var(--accent);">${b.qty} unit(s)</td>
                        <td style="text-align: right; font-weight: 700; color: var(--accent);">${window.utils.formatCurrency(b.total)}</td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>
              </div>
            ` : ''}
          </div>
        `;
      })()}
    `;

    container.innerHTML = html;
    reportsPage.bindEvents();
  },

  bindEvents: () => {
    // Department filter handlers
    const deptButtons = document.querySelectorAll('.dept-filter-btn');
    deptButtons.forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        const dept = btn.getAttribute('data-dept');
        window.STATE.reportDeptFilter = dept;
        reportsPage.render(document.getElementById('main-content-area'));
      });
    });

    // Filter mode handler
    const filterModeSelect = document.getElementById('report-filter-mode-select');
    if (filterModeSelect) {
      filterModeSelect.addEventListener('change', (e) => {
        window.STATE.reportFilterMode = e.target.value;
        reportsPage.render(document.getElementById('main-content-area'));
      });
    }

    // Daily date handler
    const dateInput = document.getElementById('report-date-select');
    if (dateInput) {
      dateInput.addEventListener('change', (e) => {
        window.STATE.selectedReportDate = e.target.value;
        reportsPage.render(document.getElementById('main-content-area'));
      });
    }

    // Start date handler
    const startDateInput = document.getElementById('report-start-date');
    if (startDateInput) {
      startDateInput.addEventListener('change', (e) => {
        window.STATE.reportStartDate = e.target.value;
        reportsPage.render(document.getElementById('main-content-area'));
      });
    }

    // End date handler
    const endDateInput = document.getElementById('report-end-date');
    if (endDateInput) {
      endDateInput.addEventListener('change', (e) => {
        window.STATE.reportEndDate = e.target.value;
        reportsPage.render(document.getElementById('main-content-area'));
      });
    }

    // Month handler
    const monthInput = document.getElementById('report-month-select');
    if (monthInput) {
      monthInput.addEventListener('change', (e) => {
        window.STATE.reportMonth = e.target.value;
        reportsPage.render(document.getElementById('main-content-area'));
      });
    }

    // Quarter year handler
    const quarterYearSelect = document.getElementById('report-quarter-year');
    if (quarterYearSelect) {
      quarterYearSelect.addEventListener('change', (e) => {
        window.STATE.reportQuarterYear = e.target.value;
        reportsPage.render(document.getElementById('main-content-area'));
      });
    }

    // Quarter handler
    const quarterSelect = document.getElementById('report-quarter');
    if (quarterSelect) {
      quarterSelect.addEventListener('change', (e) => {
        window.STATE.reportQuarter = e.target.value;
        reportsPage.render(document.getElementById('main-content-area'));
      });
    }

    // Annual year handler
    const annualYearSelect = document.getElementById('report-annual-year');
    if (annualYearSelect) {
      annualYearSelect.addEventListener('change', (e) => {
        window.STATE.reportAnnualYear = e.target.value;
        reportsPage.render(document.getElementById('main-content-area'));
      });
    }

    // Particular Item report date handler
    const itemReportDateInput = document.getElementById('item-report-date');
    if (itemReportDateInput) {
      itemReportDateInput.addEventListener('change', (e) => {
        window.STATE.itemReportDate = e.target.value;
        reportsPage.render(document.getElementById('main-content-area'));
      });
    }

    // Particular Item report product select handler
    const itemReportProdSelect = document.getElementById('item-report-product-select');
    if (itemReportProdSelect) {
      itemReportProdSelect.addEventListener('change', (e) => {
        window.STATE.itemReportProductId = e.target.value;
        reportsPage.render(document.getElementById('main-content-area'));
      });
    }

    // Click handler for total invoices stat card
    const invoiceCard = document.getElementById('card-total-invoices');
    if (invoiceCard) {
      invoiceCard.addEventListener('click', () => {
        reportsPage.showInvoicesModal();
      });
    }
  },

  showInvoicesModal: () => {
    const { label, orders: filteredOrders } = reportsPage.getFilteredOrders();
    const sortedOrders = typeof window.sortOrders === 'function'
      ? window.sortOrders(filteredOrders, true)
      : [...filteredOrders].reverse();
    const mode = window.STATE.reportFilterMode || 'daily';

    let tableRows = '';
    if (sortedOrders.length === 0) {
      tableRows = `
        <tr>
          <td colspan="7" style="text-align: center; padding: 24px; color: var(--text-muted); font-size: 0.85rem;">
            No bills settled for ${label}.
          </td>
        </tr>
      `;
    } else {
      const tablesList = window.DB.get('tables', []);
      tableRows = sortedOrders.map(o => {
        const currentTable = tablesList.find(t => String(t.id) === String(o.tableId));
        const tblName = currentTable ? currentTable.number : `Table ${o.tableId}`;
        const waiterName = o.waiter || (tblName.toLowerCase() === 'counter' ? 'Counter' : 'Manager');
        const displayTime = o.date && mode !== 'daily' ? `${o.date} · ${o.timestamp || '--'}` : (o.timestamp || '--');
        return `
          <tr style="border-bottom: 1px solid var(--border-light);">
            <td style="padding: 10px 4px; font-weight: 700;">#${o.id}</td>
            <td style="padding: 10px 4px;">${tblName}</td>
            <td style="padding: 10px 4px;">${waiterName}</td>
            <td style="padding: 10px 4px; font-family: monospace;">${displayTime}</td>
            <td style="padding: 10px 4px; text-align: right; font-family: monospace;">${window.utils.formatCurrency(o.subtotal)}</td>
            <td style="padding: 10px 4px; text-align: right; font-family: monospace; color: var(--text-secondary);">${window.utils.formatCurrency(o.tax)}</td>
            <td style="padding: 10px 4px; text-align: right; font-weight: 700; color: var(--success); font-family: monospace;">${window.utils.formatCurrency(o.total)}</td>
          </tr>
        `;
      }).join('');
    }

    const bodyHtml = `
      <div class="table-wrap" style="max-height: 400px; overflow-y: auto; padding-right: 4px;">
        <table style="width: 100%; border-collapse: collapse; font-size: 0.82rem;">
          <thead>
            <tr style="border-bottom: 2px solid var(--border); text-align: left;">
              <th style="padding: 8px 4px; color: var(--text-primary);">Bill ID</th>
              <th style="padding: 8px 4px; color: var(--text-primary);">Table</th>
              <th style="padding: 8px 4px; color: var(--text-primary);">Waiter</th>
              <th style="padding: 8px 4px; color: var(--text-primary);">Time</th>
              <th style="padding: 8px 4px; text-align: right; color: var(--text-primary);">Subtotal</th>
              <th style="padding: 8px 4px; text-align: right; color: var(--text-primary);">Tax</th>
              <th style="padding: 8px 4px; text-align: right; color: var(--text-primary);">Grand Total</th>
            </tr>
          </thead>
          <tbody>
            ${tableRows}
          </tbody>
        </table>
      </div>
    `;

    const footerHtml = `
      ${filteredOrders.length > 0 ? `
        <button class="btn btn-secondary" onclick="reportsPage.exportInvoicesToExcel()" style="display: inline-flex; align-items: center; gap: 6px;">
          Export to Excel
        </button>
      ` : ''}
      <button class="btn btn-primary" onclick="utils.hideModal()">Close List</button>
    `;

    utils.showModal(`Bills Settled (${label})`, bodyHtml, footerHtml);
  },

  exportInvoicesToExcel: () => {
    const { label, orders: filteredOrders } = reportsPage.getFilteredOrders();
    const sortedOrders = typeof window.sortOrders === 'function'
      ? window.sortOrders(filteredOrders, true)
      : [...filteredOrders].reverse();
    
    if (sortedOrders.length === 0) {
      utils.showToast('No invoices to export.', 'warning');
      return;
    }

    // Build CSV Content
    const headers = ['Bill ID', 'Table', 'Waiter', 'Date', 'Time', 'Subtotal', 'Tax', 'Grand Total', 'Payment Mode'];
    const tablesList = window.DB.get('tables', []);
    const rows = sortedOrders.map(o => {
      const currentTable = tablesList.find(t => String(t.id) === String(o.tableId));
      const tblName = currentTable ? currentTable.number : `Table ${o.tableId}`;
      const waiterName = o.waiter || (tblName.toLowerCase() === 'counter' ? 'Counter' : 'Manager');
      return [
        `#${o.id}`,
        tblName,
        waiterName,
        o.date || '',
        o.timestamp || '',
        o.subtotal,
        o.tax,
        o.total,
        o.paymentMode || ''
      ];
    });

    let csvContent = '\uFEFF'; // Add BOM for Excel UTF-8
    csvContent += headers.join(',') + '\n';
    rows.forEach(row => {
      const escapedRow = row.map(val => {
        const str = String(val).replace(/"/g, '""');
        return `"${str}"`;
      });
      csvContent += escapedRow.join(',') + '\n';
    });

    // Create a Blob and download it
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    const fileName = `Settled_Invoices_${label.replace(/[:\s]/g, '_')}.csv`;
    link.setAttribute('download', fileName);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    utils.showToast('Invoices exported successfully!', 'success');
  }
};

window.reportsPage = reportsPage;
