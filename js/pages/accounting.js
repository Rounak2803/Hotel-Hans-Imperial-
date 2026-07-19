/**
 * HOTELPRO ACCOUNTING LEDGER
 */

const accountingPage = {
  render: (container) => {
    const allLedger = window.DB.get('accounting', []);
    const todayStr = window.utils.getBusinessDate();
    
    if (!window.STATE.accountingPeriodMode) window.STATE.accountingPeriodMode = 'daily';
    if (!window.STATE.accountingSelectedDate) window.STATE.accountingSelectedDate = todayStr;
    if (!window.STATE.accountingSelectedMonth) window.STATE.accountingSelectedMonth = todayStr.substring(0, 7);
    if (!window.STATE.accountingSelectedQuarterYear) window.STATE.accountingSelectedQuarterYear = todayStr.substring(0, 4);
    if (!window.STATE.accountingSelectedQuarter) {
      const m = parseInt(todayStr.substring(5, 7));
      window.STATE.accountingSelectedQuarter = m <= 3 ? 'Q1' : m <= 6 ? 'Q2' : m <= 9 ? 'Q3' : 'Q4';
    }

    const pMode = window.STATE.accountingPeriodMode;
    const selectedDate = window.STATE.accountingSelectedDate;
    const selectedMonth = window.STATE.accountingSelectedMonth;
    const selQ = window.STATE.accountingSelectedQuarter;
    const selQY = window.STATE.accountingSelectedQuarterYear;

    if (!window.STATE.accountingTypeFilter) window.STATE.accountingTypeFilter = 'all';
    const typeFilter = window.STATE.accountingTypeFilter;

    const ledger = allLedger.filter(l => {
      if (pMode === 'daily') return l.date === selectedDate;
      if (pMode === 'monthly') return l.date.startsWith(selectedMonth);
      if (pMode === 'quarterly') {
        if (!l.date.startsWith(selQY)) return false;
        const m = parseInt(l.date.substring(5, 7));
        const q = m <= 3 ? 'Q1' : m <= 6 ? 'Q2' : m <= 9 ? 'Q3' : 'Q4';
        return q === selQ;
      }
      return true;
    });

    const displayLedger = ledger.filter(l => typeFilter === 'all' || l.type === typeFilter);

    // Calculate totals for the entire period
    const credits = ledger.filter(l => l.type === 'credit').reduce((acc, l) => acc + l.amount, 0);
    const debits = ledger.filter(l => l.type === 'debit').reduce((acc, l) => acc + l.amount, 0);
    const netBalance = credits - debits;

    const html = `
      <div class="dashboard-grid">
        <div class="card stat-card">
          <div class="stat-info">
            <span class="stat-label">Total Inflow (Credits)</span>
            <span class="stat-val" style="color: var(--success);">${window.utils.formatCurrency(credits)}</span>
          </div>
          <span class="stat-icon">📈</span>
        </div>
        <div class="card stat-card">
          <div class="stat-info">
            <span class="stat-label">Total Outflow (Debits)</span>
            <span class="stat-val" style="color: var(--danger);">${window.utils.formatCurrency(debits)}</span>
          </div>
          <span class="stat-icon">📉</span>
        </div>
        <div class="card stat-card">
          <div class="stat-info">
            <span class="stat-label">Net Ledger Balance</span>
            <span class="stat-val" style="color: ${netBalance >= 0 ? 'var(--accent)' : 'var(--danger)'};">${window.utils.formatCurrency(netBalance)}</span>
          </div>
          <span class="stat-icon">⚖️</span>
        </div>
      </div>

      <div style="display: grid; grid-template-columns: 1.25fr 0.75fr; gap: 20px; flex-wrap: wrap;">
        <!-- Left Column: Transaction Ledger -->
        <div class="card">
          <div class="card-header" style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px;">
            <h3 class="card-title">${pMode === 'daily' ? 'Daily' : pMode === 'monthly' ? 'Monthly' : 'Quarterly'} Transaction Journal</h3>
            <div style="display: flex; align-items: center; gap: 8px;">
              <select id="acc-type-filter" class="form-input" style="width: auto; padding: 4px 8px; font-size: 0.85rem;">
                <option value="all" ${typeFilter === 'all' ? 'selected' : ''}>All Entries</option>
                <option value="credit" ${typeFilter === 'credit' ? 'selected' : ''}>Credits (Inflow)</option>
                <option value="debit" ${typeFilter === 'debit' ? 'selected' : ''}>Debits (Outflow)</option>
              </select>
              <select id="acc-period-select" class="form-input" style="width: auto; padding: 4px 8px; font-size: 0.85rem;">
                <option value="daily" ${pMode === 'daily' ? 'selected' : ''}>Daily</option>
                <option value="monthly" ${pMode === 'monthly' ? 'selected' : ''}>Monthly</option>
                <option value="quarterly" ${pMode === 'quarterly' ? 'selected' : ''}>Quarterly</option>
              </select>
              
              ${pMode === 'daily' ? `
                <input type="date" id="acc-date-filter" class="form-input" style="width: auto; padding: 4px 8px; font-size: 0.85rem;" value="${selectedDate}">
              ` : pMode === 'monthly' ? `
                <input type="month" id="acc-month-filter" class="form-input" style="width: auto; padding: 4px 8px; font-size: 0.85rem;" value="${selectedMonth}">
              ` : `
                <select id="acc-quarter-filter" class="form-input" style="width: auto; padding: 4px 8px; font-size: 0.85rem;">
                  <option value="Q1" ${selQ === 'Q1' ? 'selected' : ''}>Q1 (Jan-Mar)</option>
                  <option value="Q2" ${selQ === 'Q2' ? 'selected' : ''}>Q2 (Apr-Jun)</option>
                  <option value="Q3" ${selQ === 'Q3' ? 'selected' : ''}>Q3 (Jul-Sep)</option>
                  <option value="Q4" ${selQ === 'Q4' ? 'selected' : ''}>Q4 (Oct-Dec)</option>
                </select>
                <input type="number" id="acc-qyear-filter" class="form-input" style="width: 80px; padding: 4px 8px; font-size: 0.85rem;" value="${selQY}">
              `}
            </div>
          </div>
          <div class="table-wrap" style="max-height: 400px; overflow-y: auto;">
            <table>
              <thead>
                <tr>
                  <th>Tx ID</th>
                  <th>Date</th>
                  <th>Description</th>
                  <th>Category</th>
                  <th>Type</th>
                  <th>Amount</th>
                </tr>
              </thead>
              <tbody>
                ${displayLedger.length === 0 ? `
                  <tr><td colspan="6" style="text-align: center; color: var(--text-muted);">No entries recorded for ${pMode === 'daily' ? selectedDate : pMode === 'monthly' ? selectedMonth : `${selQ} ${selQY}`}.</td></tr>
                ` : displayLedger.slice().reverse().map(l => `
                  <tr>
                    <td>#${l.id}</td>
                    <td>${l.date}</td>
                    <td><strong>${l.description}</strong></td>
                    <td>${l.category}</td>
                    <td>
                      <span class="badge ${l.type === 'credit' ? 'badge-success' : 'badge-danger'}">${l.type.toUpperCase()}</span>
                    </td>
                    <td style="font-weight: 700; ${l.type === 'credit' ? 'color: var(--success);' : 'color: var(--danger);'}">
                      ${l.type === 'credit' ? '+' : '-'}${window.utils.formatCurrency(l.amount)}
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <!-- Right Column: Log New Cash Entry -->
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">Record Entry</h3>
          </div>
          <form id="ledger-entry-form" style="display: flex; flex-direction: column; gap: 12px; margin-top: 10px;">
            <div class="form-group">
              <label for="ledger-desc">Description</label>
              <input type="text" id="ledger-desc" required placeholder="e.g. Electricity Bill, Petty Cash">
            </div>

            <div class="form-row">
              <div class="form-group">
                <label for="ledger-type">Flow Type</label>
                <select id="ledger-type" required>
                  <option value="debit">Debit (Outflow)</option>
                  <option value="credit">Credit (Inflow)</option>
                </select>
              </div>
              <div class="form-group">
                <label for="ledger-amount">Amount</label>
                <input type="number" id="ledger-amount" min="1" required placeholder="₹ amount">
              </div>
            </div>

            <div class="form-group">
              <label for="ledger-category">Category</label>
              <select id="ledger-category" required>
                <option value="Utility Bill">Utility Bill</option>
                <option value="Staff Salary">Staff Salary</option>
                <option value="Kitchen Expense">Kitchen Expense</option>
                <option value="Excise Duty">Excise Duty</option>
                <option value="Capital Input">Capital Input</option>
                <option value="Sales Revenue">Sales Revenue</option>
                <option value="Other Expense">Other Expense</option>
              </select>
            </div>

            <button type="submit" class="btn btn-primary btn-full">📝 Log Ledger Entry</button>
          </form>
        </div>
      </div>
    `;

    container.innerHTML = html;

    const form = document.getElementById('ledger-entry-form');
    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        accountingPage.saveLedgerEntry();
      });
    }

    const typeSelect = document.getElementById('acc-type-filter');
    if (typeSelect) {
      typeSelect.addEventListener('change', (e) => {
        window.STATE.accountingTypeFilter = e.target.value;
        accountingPage.render(container);
      });
    }

    const periodSelect = document.getElementById('acc-period-select');
    if (periodSelect) {
      periodSelect.addEventListener('change', (e) => {
        window.STATE.accountingPeriodMode = e.target.value;
        accountingPage.render(container);
      });
    }

    const dateFilter = document.getElementById('acc-date-filter');
    if (dateFilter) {
      dateFilter.addEventListener('change', (e) => {
        window.STATE.accountingSelectedDate = e.target.value;
        accountingPage.render(container);
      });
    }

    const monthFilter = document.getElementById('acc-month-filter');
    if (monthFilter) {
      monthFilter.addEventListener('change', (e) => {
        window.STATE.accountingSelectedMonth = e.target.value;
        accountingPage.render(container);
      });
    }

    const qFilter = document.getElementById('acc-quarter-filter');
    if (qFilter) {
      qFilter.addEventListener('change', (e) => {
        window.STATE.accountingSelectedQuarter = e.target.value;
        accountingPage.render(container);
      });
    }

    const qYearFilter = document.getElementById('acc-qyear-filter');
    if (qYearFilter) {
      qYearFilter.addEventListener('change', (e) => {
        window.STATE.accountingSelectedQuarterYear = e.target.value;
        accountingPage.render(container);
      });
    }
  },

  saveLedgerEntry: () => {
    const desc = document.getElementById('ledger-desc').value;
    const type = document.getElementById('ledger-type').value;
    const amount = parseFloat(document.getElementById('ledger-amount').value);
    const category = document.getElementById('ledger-category').value;

    const ledger = window.DB.get('accounting', []);
    ledger.push({
      id: window.utils.generateId('T'),
      date: window.utils.getBusinessDate(),
      description: desc,
      type: type,
      category: category,
      amount: amount
    });
    window.DB.set('accounting', ledger);

    utils.showToast('Ledger entry recorded successfully!', 'success');
    accountingPage.render(document.getElementById('main-content-area'));
  }
};

window.accountingPage = accountingPage;
