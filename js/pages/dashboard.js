/**
 * HOTELPRO DASHBOARD OVERVIEW
 */

const dashboardPage = {
  render: (container) => {
    const orders = window.DB.get('orders', []);
    const tables = window.DB.get('tables', []);
    const kots = window.DB.get('kots', []);
    const products = window.DB.get('products', []);

    // 1. Calculations
    const todayStr = window.utils.getBusinessDate();
    const todayOrders = orders.filter(o => o.date === todayStr);
    const todayRevenue = todayOrders.reduce((acc, o) => acc + o.total, 0);

    const occupiedTables = tables.filter(t => t.status === 'occupied' || t.status === 'payment_due').length;
    const occupancyRate = ((occupiedTables / tables.length) * 100).toFixed(0);

    const pendingKots = kots.filter(k => k.status === 'pending').length;
    const lowStockCount = products.filter(p => p.stock <= 10).length;

    const html = `
      <!-- 4 Card Statistics Grid -->
      <div class="dashboard-grid">
        <!-- Revenue Card -->
        <div class="card stat-card">
          <div class="stat-info">
            <span class="stat-label">Today's Revenue</span>
            <span class="stat-val" style="color: var(--success);">${window.utils.formatCurrency(todayRevenue)}</span>
          </div>
          <span class="stat-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12V7a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-5"/><path d="M16 12h5"/><circle cx="16" cy="12" r="2"/></svg>
          </span>
        </div>

        <!-- Occupancy Card -->
        <div class="card stat-card" onclick="window.app.route('tables')" style="cursor: pointer;">
          <div class="stat-info">
            <span class="stat-label">Table Occupancy</span>
            <span class="stat-val" style="color: var(--accent);">${occupiedTables}/${tables.length} (${occupancyRate}%)</span>
          </div>
          <span class="stat-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/></svg>
          </span>
        </div>

        <!-- Pending KOT Card -->
        <div class="card stat-card" onclick="window.app.route('kitchen')" style="cursor: pointer;">
          <div class="stat-info">
            <span class="stat-label">Pending KOTs</span>
            <span class="stat-val" style="color: var(--info);">${pendingKots} Active</span>
          </div>
          <span class="stat-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 2v7c0 1.1.9 2 2 2h1v11"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3z"/></svg>
          </span>
        </div>

        <!-- Low Stock Card -->
        <div class="card stat-card" onclick="window.app.route('inventory')" style="cursor: pointer;">
          <div class="stat-info">
            <span class="stat-label">Low Stock Items</span>
            <span class="stat-val" style="${lowStockCount > 0 ? 'color: var(--danger);' : 'color: var(--text-secondary);'}">${lowStockCount} Flags</span>
          </div>
          <span class="stat-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m7.5 4.27 9 5.15"/><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/></svg>
          </span>
        </div>
      </div>

      <!-- Main Columns Grid -->
      <div class="responsive-two-col" style="margin-top: 4px; flex: 1; min-height: 350px;">
        <!-- Left Side: Recent Orders -->
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">Recent Settled Bills</h3>
            <button class="btn btn-sm btn-outline" onclick="window.app.route('reports')">View Report</button>
          </div>
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Inv ID</th>
                  <th>Table</th>
                  <th>Waiter</th>
                  <th>Total</th>
                  <th>Time</th>
                </tr>
              </thead>
              <tbody>
                ${(() => {
                  const sortedOrders = typeof window.sortOrders === 'function' ? window.sortOrders(orders) : orders;
                  const recentOrders = sortedOrders.slice(-5);
                  if (recentOrders.length === 0) {
                    return `<tr><td colspan="5" style="text-align: center; color: var(--text-muted);">No settled bills today.</td></tr>`;
                  }
                  const tablesList = window.DB.get('tables', []);
                  return recentOrders.map(o => {
                    const currentTable = tablesList.find(t => String(t.id) === String(o.tableId));
                    const tblName = currentTable ? currentTable.number : `Table ${o.tableId}`;
                    const displayTime = o.date && o.date !== todayStr ? `${o.date} · ${o.timestamp || '--'}` : (o.timestamp || '--');
                    return `
                      <tr>
                        <td><strong>${o.id}</strong></td>
                        <td>${tblName}</td>
                        <td>${o.waiter || 'None'}</td>
                        <td style="color: var(--accent); font-weight: 700;">${window.utils.formatCurrency(o.total)}</td>
                        <td>${displayTime}</td>
                      </tr>
                    `;
                  }).join('');
                })()}
              </tbody>
            </table>
          </div>
        </div>

        <!-- Right Side: Pending KOT list -->
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">Active KOT Queue</h3>
            <button class="btn btn-sm btn-outline" onclick="window.app.route('kitchen')">Go to Kitchen</button>
          </div>
          <div style="display: flex; flex-direction: column; gap: 10px; max-height: 250px; overflow-y: auto; padding-right: 4px;">
            ${kots.filter(k => k.status === 'pending').length === 0 ? `
              <div style="text-align: center; padding: 40px; color: var(--text-muted); font-size: 0.85rem;">No pending KOT tickets currently in queue.</div>
            ` : kots.filter(k => k.status === 'pending').slice(0, 5).map(k => `
              <div style="background: var(--bg-secondary); border: 1px solid var(--border); padding: 12px; border-radius: var(--radius-sm); display: flex; justify-content: space-between; align-items: center;">
                <div>
                  <div style="font-weight: 700; font-size: 0.85rem; color: var(--primary);">${k.id} &bull; ${k.tableName}</div>
                  <div style="font-size: 0.72rem; color: var(--text-muted);">Items: ${k.items.map(i => `${i.name} (${i.qty})`).join(', ')}</div>
                </div>
                <span class="badge badge-warning">${k.status}</span>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;

    container.innerHTML = html;
  }
};

window.dashboardPage = dashboardPage;
