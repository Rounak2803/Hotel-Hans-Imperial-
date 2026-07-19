/**
 * HOTELPRO SUPPLIER LEDGER MANAGEMENT
 */

const supplierPage = {
  render: (container) => {
    const suppliers = window.DB.get('suppliers', []);
    const logs = window.DB.get('supplier_logs', []);

    // State initialization for filters
    if (!window.STATE.supplierFilterName) window.STATE.supplierFilterName = 'all';
    if (!window.STATE.supplierFilterPayMode) window.STATE.supplierFilterPayMode = 'all';

    const filterName = window.STATE.supplierFilterName;
    const filterPayMode = window.STATE.supplierFilterPayMode;

    // Filter logs
    const filteredLogs = logs.filter(l => {
      const matchName = filterName === 'all' || l.supplierName === filterName;
      const matchPay = filterPayMode === 'all' || l.paymentMode === filterPayMode;
      return matchName && matchPay;
    });

    // Calculate totals
    const totalSpend = logs.reduce((sum, l) => sum + l.amount, 0);

    const html = `
      <div class="dashboard-grid">
        <div class="card stat-card">
          <div class="stat-info">
            <span class="stat-label">Registered Suppliers</span>
            <span class="stat-val">${suppliers.length} Companies</span>
          </div>
          <span class="stat-icon">🤝</span>
        </div>
        <div class="card stat-card">
          <div class="stat-info">
            <span class="stat-label">Total Outflow (Purchases)</span>
            <span class="stat-val" style="color: var(--danger);">${window.utils.formatCurrency(totalSpend)}</span>
          </div>
          <span class="stat-icon">📉</span>
        </div>
        <div class="card stat-card">
          <div class="stat-info">
            <span class="stat-label">Ledger Transactions</span>
            <span class="stat-val">${logs.length} Records</span>
          </div>
          <span class="stat-icon">📑</span>
        </div>
      </div>

      <div style="display: grid; grid-template-columns: 1.25fr 0.75fr; gap: 20px; flex-wrap: wrap;">
        <!-- Left Column: Supplier Ledger Transactions -->
        <div class="card">
          <div class="card-header" style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px;">
            <h3 class="card-title">Supplier Purchase Journal</h3>
            <div style="display: flex; align-items: center; gap: 8px;">
              <select id="sup-filter-name" class="form-input" style="width: auto; padding: 4px 8px; font-size: 0.85rem;">
                <option value="all" ${filterName === 'all' ? 'selected' : ''}>All Suppliers</option>
                ${suppliers.map(s => `<option value="${s.name}" ${filterName === s.name ? 'selected' : ''}>${s.name}</option>`).join('')}
              </select>
              <select id="sup-filter-paymode" class="form-input" style="width: auto; padding: 4px 8px; font-size: 0.85rem;">
                <option value="all" ${filterPayMode === 'all' ? 'selected' : ''}>All Pay Modes</option>
                <option value="Cash" ${filterPayMode === 'Cash' ? 'selected' : ''}>Cash</option>
                <option value="UPI" ${filterPayMode === 'UPI' ? 'selected' : ''}>UPI</option>
                <option value="Cheque" ${filterPayMode === 'Cheque' ? 'selected' : ''}>Cheque</option>
                <option value="Card" ${filterPayMode === 'Card' ? 'selected' : ''}>Card</option>
              </select>
              <button class="btn btn-sm btn-outline" onclick="supplierPage.exportToExcel()" style="padding: 4px 8px; font-size: 0.85rem; display: inline-flex; align-items: center; gap: 4px;">📊 Export Excel</button>
            </div>
          </div>
          
          <div class="table-wrap" style="max-height: 400px; overflow-y: auto;">
            <table>
              <thead>
                <tr>
                  <th>Tx ID</th>
                  <th>Date</th>
                  <th>Supplier</th>
                  <th>Item / Product</th>
                  <th>Qty</th>
                  <th>Total Amount</th>
                  <th>Invoice No</th>
                  <th>Pay Mode</th>
                  <th>Ref No</th>
                </tr>
              </thead>
              <tbody>
                ${filteredLogs.length === 0 ? `
                  <tr><td colspan="9" style="text-align: center; color: var(--text-muted);">No supplier purchase entries found.</td></tr>
                ` : filteredLogs.slice().reverse().map(l => `
                  <tr>
                    <td><strong>#${l.id}</strong></td>
                    <td>${l.date}</td>
                    <td><strong>${l.supplierName}</strong></td>
                    <td>${l.productName}</td>
                    <td>${l.qty}</td>
                    <td style="font-weight: 700; color: var(--danger);">${window.utils.formatCurrency(l.amount)}</td>
                    <td style="font-family: monospace; font-size: 0.85em;">${l.invoiceNo}</td>
                    <td>
                      <span class="badge ${l.paymentMode === 'Cash' ? 'badge-secondary' : l.paymentMode === 'UPI' ? 'badge-accent' : l.paymentMode === 'Cheque' ? 'badge-info' : 'badge-success'}">${l.paymentMode}</span>
                    </td>
                    <td style="font-family: monospace; font-size: 0.82em; color: var(--text-secondary); line-height: 1.4;">
                      ${(() => {
                        if (l.paymentMode === 'Cheque') {
                          return `
                            <strong>Chq No:</strong> ${l.referenceNo || '--'}<br>
                            <strong>Bank:</strong> ${l.bankName || '--'}<br>
                            <strong>Date:</strong> ${l.chequeDate || '--'}
                          `;
                        } else if (l.paymentMode === 'UPI') {
                          return `
                            <strong>UTR:</strong> ${l.referenceNo || '--'}<br>
                            <strong>Platform:</strong> ${l.upiPlatform || '--'}<br>
                            <strong>Date:</strong> ${l.transactionDate || '--'}
                          `;
                        } else {
                          return l.referenceNo || '--';
                        }
                      })()}
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <!-- Right Column: Registration and Suppliers List -->
        <div style="display: flex; flex-direction: column; gap: 20px;">
          <!-- Card 1: Add New Supplier Profile -->
          <div class="card">
            <div class="card-header">
              <h3 class="card-title">Register Supplier Profile</h3>
            </div>
            <form id="supplier-register-form" style="display: flex; flex-direction: column; gap: 12px; margin-top: 10px;">
              <div class="form-group">
                <label for="supplier-name">Supplier Name</label>
                <input type="text" id="supplier-name" required placeholder="e.g. United Breweries Ltd">
              </div>
              <div class="form-group">
                <label for="supplier-contact">Contact Phone</label>
                <input type="text" id="supplier-contact" required placeholder="e.g. 9890123456">
              </div>
              <div class="form-group">
                <label for="supplier-address">Office Address</label>
                <input type="text" id="supplier-address" required placeholder="e.g. Mumbai HQ Office">
              </div>
              <button type="submit" class="btn btn-primary btn-full">➕ Add Supplier Profile</button>
            </form>
          </div>

          <!-- Card 2: Registered supplier records table -->
          <div class="card">
            <div class="card-header">
              <h3 class="card-title">Registered Profiles</h3>
            </div>
            <div class="table-wrap" style="max-height: 250px; overflow-y: auto; margin-top: 10px;">
              <table style="font-size: 0.85em;">
                <thead>
                  <tr>
                    <th>Supplier Name</th>
                    <th>Contact</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  ${suppliers.length === 0 ? `
                    <tr><td colspan="3" style="text-align: center; color: var(--text-muted);">No suppliers registered.</td></tr>
                  ` : suppliers.map(s => `
                    <tr>
                      <td><strong>${s.name}</strong><br><small style="color: var(--text-muted); font-size: 0.8em;">${s.address}</small></td>
                      <td>${s.contact}</td>
                      <td>
                        <button class="btn btn-sm btn-outline text-danger" onclick="supplierPage.deleteSupplier('${s.id}')" style="padding: 2px 6px; font-size: 0.72rem; color: var(--danger);">Delete</button>
                      </td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    `;

    container.innerHTML = html;

    // Bind form submission event
    const form = document.getElementById('supplier-register-form');
    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        supplierPage.saveSupplier();
      });
    }

    // Bind filters events
    const nameSelect = document.getElementById('sup-filter-name');
    if (nameSelect) {
      nameSelect.addEventListener('change', (e) => {
        window.STATE.supplierFilterName = e.target.value;
        supplierPage.render(container);
      });
    }

    const paySelect = document.getElementById('sup-filter-paymode');
    if (paySelect) {
      paySelect.addEventListener('change', (e) => {
        window.STATE.supplierFilterPayMode = e.target.value;
        supplierPage.render(container);
      });
    }
  },

  saveSupplier: () => {
    const name = document.getElementById('supplier-name').value.trim();
    const contact = document.getElementById('supplier-contact').value.trim();
    const address = document.getElementById('supplier-address').value.trim();

    if (!name || !contact || !address) {
      utils.showToast('Please fill all fields', 'warning');
      return;
    }

    const suppliers = window.DB.get('suppliers', []);
    
    // Check duplication
    if (suppliers.some(s => s.name.toLowerCase() === name.toLowerCase())) {
      utils.showToast('Supplier with this name already registered', 'warning');
      return;
    }

    const newSupplier = {
      id: window.utils.generateId('SUP'),
      name: name,
      contact: contact,
      address: address
    };

    suppliers.push(newSupplier);
    window.DB.set('suppliers', suppliers);

    utils.showToast(`Supplier "${name}" registered successfully!`, 'success');
    supplierPage.render(document.getElementById('main-content-area'));
  },

  deleteSupplier: (id) => {
    let suppliers = window.DB.get('suppliers', []);
    const supplier = suppliers.find(s => s.id === id);
    if (!supplier) return;

    // Confirm deletion
    const confirmed = confirm(`Are you sure you want to remove supplier "${supplier.name}"?`);
    if (!confirmed) return;

    suppliers = suppliers.filter(s => s.id !== id);
    window.DB.set('suppliers', suppliers);

    utils.showToast(`Supplier profile deleted!`, 'success');
    supplierPage.render(document.getElementById('main-content-area'));
  },

  exportToExcel: () => {
    const filterName = window.STATE.supplierFilterName || 'all';
    const filterPayMode = window.STATE.supplierFilterPayMode || 'all';
    const logs = window.DB.get('supplier_logs', []);

    const filteredLogs = logs.filter(l => {
      const matchName = filterName === 'all' || l.supplierName === filterName;
      const matchPay = filterPayMode === 'all' || l.paymentMode === filterPayMode;
      return matchName && matchPay;
    });

    if (filteredLogs.length === 0) {
      utils.showToast('No supplier transactions to export.', 'warning');
      return;
    }

    const headers = [
      'Tx ID', 
      'Date', 
      'Supplier', 
      'Item / Product', 
      'Qty', 
      'Total Amount (INR)', 
      'Invoice No', 
      'Payment Mode', 
      'Reference No', 
      'Bank Name', 
      'Cheque Date', 
      'UPI Platform', 
      'Transaction Date'
    ];

    const rows = filteredLogs.slice().reverse().map(l => [
      `#${l.id}`,
      l.date || '',
      l.supplierName || '',
      l.productName || '',
      l.qty || 0,
      l.amount || 0,
      l.invoiceNo || '',
      l.paymentMode || '',
      l.referenceNo || '',
      l.bankName || '',
      l.chequeDate || '',
      l.upiPlatform || '',
      l.transactionDate || ''
    ]);

    let csvContent = '\uFEFF'; // Excel UTF-8 BOM
    csvContent += headers.join(',') + '\n';
    rows.forEach(row => {
      const escapedRow = row.map(val => {
        const str = String(val).replace(/"/g, '""');
        return `"${str}"`;
      });
      csvContent += escapedRow.join(',') + '\n';
    });

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    
    // Construct file name based on filters
    const namePart = filterName === 'all' ? 'All_Suppliers' : filterName.replace(/[\s:]/g, '_');
    const payPart = filterPayMode === 'all' ? 'All_Modes' : filterPayMode;
    const fileName = `Supplier_Ledger_${namePart}_${payPart}.csv`;
    
    link.setAttribute('download', fileName);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    utils.showToast('Supplier ledger exported successfully!', 'success');
  }
};

window.supplierPage = supplierPage;
