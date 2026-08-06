/**
 * HOTELPRO INVENTORY & STOCK MANAGEMENT
 */

const inventoryPage = {
  render: (container) => {
    const products = window.DB.get('products', []).filter(p => window.isStockItem(p));
    const stockProductNames = new Set(products.map(p => p.name));
    const logs = window.DB.get('inventory_logs', []).filter(l => stockProductNames.has(l.name));
    const lowStockItems = products.filter(p => p.stock <= 10);
    const registeredSuppliers = window.DB.get('suppliers', []);

    const html = `
      <div class="dashboard-grid">
        <div class="card stat-card">
          <div class="stat-info">
            <span class="stat-label">Total Stock Items</span>
            <span class="stat-val">${products.length} Items</span>
          </div>
          <span class="stat-icon">📦</span>
        </div>
        <div class="card stat-card" onclick="inventoryPage.showLowStockModal()" style="cursor: pointer; transition: transform 0.2s, box-shadow 0.2s;" onmouseover="this.style.transform='translateY(-2px)'; this.style.boxShadow='var(--shadow-md)';" onmouseout="this.style.transform='none'; this.style.boxShadow='var(--shadow-sm)';">
          <div class="stat-info">
            <span class="stat-label">Low Stock Flags</span>
            <span class="stat-val" style="color: ${lowStockItems.length > 0 ? 'var(--danger)' : 'var(--success)'};">${lowStockItems.length} items</span>
          </div>
          <span class="stat-icon">⚠️</span>
        </div>
        <div class="card stat-card">
          <div class="stat-info">
            <span class="stat-label">Stock Logs Entries</span>
            <span class="stat-val">${logs.length} records</span>
          </div>
          <span class="stat-icon">📄</span>
        </div>
      </div>

      <div style="display: grid; grid-template-columns: 1.2fr 0.8fr; gap: 20px; flex-wrap: wrap;">
        <!-- Left Column: Product Stock Table -->
        <div class="card">
          <div class="card-header" style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px;">
            <h3 class="card-title">Stock Ledger</h3>
            ${window.STATE.currentUser && window.STATE.currentUser.role === 'admin'
              ? `<button class="btn btn-primary" onclick="inventoryPage.openBulkTransferModal()" style="display: inline-flex; align-items: center; gap: 6px;">📤 Transfer Stock to Counter [Ctrl+Enter]</button>`
              : `<button class="btn btn-outline" disabled title="Admin privilege required" style="display: inline-flex; align-items: center; gap: 6px; opacity: 0.5; cursor: not-allowed;">📤 Transfer Stock to Counter</button>`
            }
          </div>
          <div class="table-wrap" style="max-height: 400px; overflow-y: auto;">
            <table>
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Item Name</th>
                  <th>Category</th>
                  <th>Warehouse Stock</th>
                  <th>Bar Counter Stock</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                ${products.map(p => {
                  const isLowWarehouse = p.stock <= 10;
                  const warehouseStockStyle = isLowWarehouse ? 'color: var(--danger); font-weight:700;' : 'color: var(--success); font-weight:700;';
                  
                  const isLowCounter = (p.counterStock || 0) <= 10;
                  const counterStockStyle = isLowCounter ? 'color: var(--danger); font-weight:700;' : 'color: var(--success); font-weight:700;';

                  return `
                    <tr>
                      <td>#${p.id}</td>
                      <td><strong>${p.name}</strong></td>
                      <td>${p.category}</td>
                      <td style="${warehouseStockStyle}">${p.stock} ${p.unit || 'Bottle'}(s)</td>
                      <td style="${counterStockStyle}">${p.counterStock || 0} ${p.unit || 'Bottle'}(s)</td>
                      <td>
                        <button class="btn btn-sm btn-outline" onclick="inventoryPage.openQuickTopup('${p.id}')">Topup</button>
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <!-- Right Column: Forms Wrapper -->
        <div style="display: flex; flex-direction: column; gap: 20px;">
          <!-- Card 1: Add Purchase Stock Intake -->
          <div class="card">
            <div class="card-header" style="justify-content: center;">
              <h3 class="card-title" style="color: var(--accent); font-weight: 800; text-transform: uppercase; letter-spacing: 0.5px;">Purchase</h3>
            </div>
            <form id="inventory-intake-form" style="display: flex; flex-direction: column; gap: 12px; margin-top: 10px;">
              <div class="form-group">
                <label for="intake-product">Select Product</label>
                <select id="intake-product" required>
                  <option value="">-- Choose Product --</option>
                  ${products.map(p => `<option value="${p.id}">${p.name} (#${p.id})</option>`).join('')}
                </select>
              </div>
              
              <div class="form-row">
                <div class="form-group">
                  <label for="intake-qty">Quantity To Add</label>
                  <input type="number" id="intake-qty" min="1" required placeholder="Qty">
                </div>
                <div class="form-group">
                  <label for="intake-price">Cost Price (Per Unit)</label>
                  <input type="number" id="intake-price" min="1" required placeholder="₹ Rate">
                </div>
              </div>

              <div class="form-group">
                <label for="intake-supplier">Select Supplier</label>
                <select id="intake-supplier" required style="width: 100%; box-sizing: border-box; padding: 6px 10px; border-radius: var(--radius-sm); border: 1px solid var(--border); background: var(--bg-primary); color: var(--text-primary);">
                  <option value="">-- Choose Supplier --</option>
                  ${registeredSuppliers.map(s => `<option value="${s.name}">${s.name}</option>`).join('')}
                </select>
              </div>

              <div class="form-group">
                <label for="intake-invoice">Invoice Number</label>
                <input type="text" id="intake-invoice" required placeholder="e.g. INV-2026-001" style="width: 100%; box-sizing: border-box; padding: 6px 10px;">
              </div>

              <div class="form-row">
                <div class="form-group" style="flex: 1;">
                  <label for="intake-paymode">Payment Mode</label>
                  <select id="intake-paymode" required style="width: 100%; box-sizing: border-box; padding: 6px 10px; border-radius: var(--radius-sm); border: 1px solid var(--border); background: var(--bg-primary); color: var(--text-primary);">
                    <option value="Cash">Cash</option>
                    <option value="UPI">UPI</option>
                    <option value="Cheque">Cheque</option>
                    <option value="Card">Card</option>
                  </select>
                </div>
                <div class="form-group" id="intake-ref-group" style="flex: 1; display: none;">
                  <label id="intake-ref-label" for="intake-ref">Reference No.</label>
                  <input type="text" id="intake-ref" placeholder="Cheque or UTR Number" style="width: 100%; box-sizing: border-box; padding: 6px 10px;">
                </div>
              </div>

              <!-- Cheque extra details -->
              <div id="intake-cheque-details" style="display: none;">
                <div class="form-group" style="margin-bottom: 12px;">
                  <label for="intake-bank-name">Bank Name</label>
                  <input type="text" id="intake-bank-name" placeholder="e.g. State Bank of India" style="width: 100%; box-sizing: border-box; padding: 6px 10px;">
                </div>
                <div class="form-group" style="margin-bottom: 12px;">
                  <label for="intake-cheque-date">Cheque Date</label>
                  <input type="date" id="intake-cheque-date" style="width: 100%; box-sizing: border-box; padding: 6px 10px;">
                </div>
              </div>

              <!-- UPI extra details -->
              <div id="intake-upi-details" style="display: none;">
                <div class="form-group" style="margin-bottom: 12px;">
                  <label for="intake-tx-date">Transaction Date</label>
                  <input type="date" id="intake-tx-date" style="width: 100%; box-sizing: border-box; padding: 6px 10px;">
                </div>
                <div class="form-group" style="margin-bottom: 12px;">
                  <label for="intake-upi-platform">UPI Platform Name</label>
                  <select id="intake-upi-platform" style="width: 100%; box-sizing: border-box; padding: 6px 10px; border-radius: var(--radius-sm); border: 1px solid var(--border); background: var(--bg-primary); color: var(--text-primary);">
                    <option value="Google Pay">Google Pay</option>
                    <option value="PhonePe">PhonePe</option>
                    <option value="Paytm">Paytm</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>

              <button type="submit" class="btn btn-primary btn-full">📥 Log Intake Batch</button>
            </form>
          </div>

          <!-- Card 2: Register New Product Profile -->
          <div class="card">
            <div class="card-header">
              <h3 class="card-title">Register New Product Profile</h3>
            </div>
            <form id="inventory-new-product-form" style="display: flex; flex-direction: column; gap: 12px; margin-top: 10px;">
              <div class="form-group">
                <label for="prod-name">Product Name</label>
                <input type="text" id="prod-name" required placeholder="e.g. Corona Extra Premium" style="width: 100%; box-sizing: border-box; padding: 6px 10px;">
              </div>

              <div class="form-row">
                <div class="form-group" style="flex: 1;">
                  <label for="prod-type">Product Type</label>
                  <select id="prod-type" required style="width: 100%; box-sizing: border-box; padding: 6px 10px; border-radius: var(--radius-sm); border: 1px solid var(--border); background: var(--bg-primary); color: var(--text-primary);">
                    <option value="bar">Bar Product</option>
                    <option value="food">Food Product</option>
                    <option value="snacks">Snacks</option>
                    <option value="dessert">Dessert</option>
                    <option value="cold drinks">Cold drinks</option>
                    <option value="tobacco">Tobacco</option>
                  </select>
                </div>
                <div class="form-group" style="flex: 1;">
                  <label for="prod-unit">Measurement Unit</label>
                  <select id="prod-unit" required style="width: 100%; box-sizing: border-box; padding: 6px 10px; border-radius: var(--radius-sm); border: 1px solid var(--border); background: var(--bg-primary); color: var(--text-primary);">
                    <option value="Bottle">Bottle</option>
                    <option value="Portion">Portion</option>
                    <option value="Piece">Piece</option>
                    <option value="Peg">Peg</option>
                    <option value="Glass">Glass</option>
                    <option value="Plate">Plate</option>
                    <option value="Qty">Qty</option>
                  </select>
                </div>
              </div>

              <!-- Bottle Size Selector for Bottle / Bar Items -->
              <div class="form-group" id="prod-bottle-size-group">
                <label for="prod-bottle-size">Bottle Size / Measure Capacity</label>
                <select id="prod-bottle-size" style="width: 100%; box-sizing: border-box; padding: 6px 10px; border-radius: var(--radius-sm); border: 1px solid var(--border); background: var(--bg-primary); color: var(--text-primary);">
                  <option value="90">90 ml</option>
                  <option value="180">180 ml (Quarter / Nip)</option>
                  <option value="375">375 ml (Half Bottle)</option>
                  <option value="650">650 ml (Beer Bottle)</option>
                  <option value="750" selected>750 ml (Full Bottle)</option>
                  <option value="1000">1000 ml (1 Liter)</option>
                  <option value="custom">Custom Size (ml)...</option>
                </select>
                <input type="number" id="prod-bottle-size-custom" placeholder="Enter size in ml (e.g. 500)" style="display: none; margin-top: 6px; width: 100%; box-sizing: border-box; padding: 6px 10px;">
              </div>

              <div class="form-group">
                <label for="prod-category-select">Category</label>
                <select id="prod-category-select" required style="width: 100%; box-sizing: border-box; padding: 6px 10px; border-radius: var(--radius-sm); border: 1px solid var(--border); background: var(--bg-primary); color: var(--text-primary);">
                  <!-- Loaded dynamically -->
                </select>
              </div>

              <div class="form-group" id="prod-custom-category-group" style="display: none;">
                <label for="prod-custom-category">Custom Category Name</label>
                <input type="text" id="prod-custom-category" placeholder="Enter custom category name" style="width: 100%; box-sizing: border-box; padding: 6px 10px;">
              </div>

              <div class="form-row">
                <div class="form-group" style="flex: 1;">
                  <label for="prod-price">Selling Price (₹)</label>
                  <input type="number" id="prod-price" min="0" required placeholder="Menu Price" style="width: 100%; box-sizing: border-box; padding: 6px 10px;">
                </div>
                <div class="form-group" style="flex: 1;">
                  <label for="prod-emoji">Emoji Symbol</label>
                  <input type="text" id="prod-emoji" placeholder="e.g. 🍺 (defaults to 🍺 or 🍲)" style="width: 100%; box-sizing: border-box; padding: 6px 10px;">
                </div>
              </div>

              <button type="submit" class="btn btn-primary btn-full">➕ Register Product & Add to Menu</button>
            </form>
          </div>
        </div>
      </div>

      <!-- Bottom Column: Purchase log logs history -->
      <div class="card" style="margin-top: 20px;">
        <div class="card-header">
          <h3 class="card-title">Recent Stock Transactions History</h3>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Log ID</th>
                <th>Date</th>
                <th>Product Name</th>
                <th>Qty Logged</th>
                <th>Supplier</th>
                <th>Cost Cost</th>
              </tr>
            </thead>
            <tbody>
              ${logs.length === 0 ? `
                <tr><td colspan="6" style="text-align: center; color: var(--text-muted);">No stock log entries found.</td></tr>
              ` : logs.slice(-6).reverse().map(l => {
                const qtyStyle = l.type === 'transfer' ? 'color: var(--warning); font-weight: 700;' : 'color: var(--info); font-weight: 700;';
                const qtyText = l.type === 'transfer' ? `→ ${l.qty}` : `+${l.qty}`;
                const costStyle = l.type === 'transfer' ? 'color: var(--text-muted); font-weight: normal;' : 'color: var(--danger); font-weight: 700;';
                const costText = l.type === 'transfer' ? '--' : window.utils.formatCurrency(l.price * l.qty);
                return `
                  <tr>
                    <td><strong>${l.id}</strong></td>
                    <td>${l.date}</td>
                    <td>${l.name}</td>
                    <td style="${qtyStyle}">${qtyText}</td>
                    <td>${l.supplier}</td>
                    <td style="${costStyle}">${costText}</td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    container.innerHTML = html;

    // Bind submit event
    const form = document.getElementById('inventory-intake-form');
    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        inventoryPage.saveStockIntake();
      });
    }

    // Bind new product registration submit event
    const newProductForm = document.getElementById('inventory-new-product-form');
    if (newProductForm) {
      newProductForm.addEventListener('submit', (e) => {
        e.preventDefault();
        inventoryPage.saveNewProduct();
      });
    }

    // Bind new product type change listener
    const newProductTypeSelect = document.getElementById('prod-type');
    if (newProductTypeSelect) {
      newProductTypeSelect.addEventListener('change', () => {
        inventoryPage.updateNewProductCategories();
      });
    }

    // Bind new product category change listener
    const newProductCatSelect = document.getElementById('prod-category-select');
    if (newProductCatSelect) {
      newProductCatSelect.addEventListener('change', () => {
        inventoryPage.toggleCustomCategoryField();
      });
    }

    // Bind new product unit & bottle size listeners
    const newProductUnitSelect = document.getElementById('prod-unit');
    if (newProductUnitSelect) {
      newProductUnitSelect.addEventListener('change', () => {
        inventoryPage.toggleBottleSizeField();
      });
    }

    const newProductBottleSizeSelect = document.getElementById('prod-bottle-size');
    if (newProductBottleSizeSelect) {
      newProductBottleSizeSelect.addEventListener('change', () => {
        inventoryPage.toggleBottleSizeField();
      });
    }

    // Initialize categories list & dynamic values on render
    inventoryPage.updateNewProductCategories();

    const paymodeSelect = document.getElementById('intake-paymode');
    const refGroup = document.getElementById('intake-ref-group');
    const refLabel = document.getElementById('intake-ref-label');
    const refInput = document.getElementById('intake-ref');

    if (paymodeSelect && refGroup && refLabel && refInput) {
      const toggleRefField = () => {
        const val = paymodeSelect.value;
        const chequeDetails = document.getElementById('intake-cheque-details');
        const upiDetails = document.getElementById('intake-upi-details');
        const bankInput = document.getElementById('intake-bank-name');
        const chequeDateInput = document.getElementById('intake-cheque-date');
        const txDateInput = document.getElementById('intake-tx-date');
        const upiPlatformSelect = document.getElementById('intake-upi-platform');

        // Reset
        if (chequeDetails) chequeDetails.style.display = 'none';
        if (upiDetails) upiDetails.style.display = 'none';
        if (bankInput) bankInput.required = false;
        if (chequeDateInput) chequeDateInput.required = false;
        if (txDateInput) txDateInput.required = false;
        if (upiPlatformSelect) upiPlatformSelect.required = false;

        if (val === 'UPI') {
          refGroup.style.display = 'block';
          refLabel.innerText = 'UTR Number';
          refInput.placeholder = 'Enter UTR number';
          refInput.required = true;
          if (upiDetails) upiDetails.style.display = 'block';
          if (txDateInput) {
            txDateInput.required = true;
            txDateInput.value = window.utils.getBusinessDate();
          }
          if (upiPlatformSelect) upiPlatformSelect.required = true;
        } else if (val === 'Cheque') {
          refGroup.style.display = 'block';
          refLabel.innerText = 'Cheque Number';
          refInput.placeholder = 'Enter Cheque number';
          refInput.required = true;
          if (chequeDetails) chequeDetails.style.display = 'block';
          if (bankInput) bankInput.required = true;
          if (chequeDateInput) {
            chequeDateInput.required = true;
            chequeDateInput.value = window.utils.getBusinessDate();
          }
        } else if (val === 'Cash') {
          refGroup.style.display = 'block';
          refLabel.innerText = 'Receipt Number';
          refInput.placeholder = 'Enter Receipt number';
          refInput.required = true;
        } else {
          refGroup.style.display = 'none';
          refInput.required = false;
          refInput.value = '';
        }
      };
      paymodeSelect.addEventListener('change', toggleRefField);
      // Run once on render to initialize
      toggleRefField();
    }
  },

  showLowStockModal: () => {
    const products = window.DB.get('products', []).filter(p => window.isStockItem(p));
    const lowStockItems = products.filter(p => p.stock <= 10);

    let bodyHtml = '';
    if (lowStockItems.length === 0) {
      bodyHtml = `
        <div style="text-align: center; padding: 30px 10px;">
          <span style="font-size: 3rem; display: block; margin-bottom: 10px;">✅</span>
          <p style="font-size: 1.1rem; font-weight: 600; color: var(--success); margin: 0;">All stock items are sufficiently stocked (above 10 units)!</p>
        </div>
      `;
    } else {
      bodyHtml = `
        <div style="display: flex; flex-direction: column; gap: 10px;">
          <p style="margin: 0 0 10px 0; color: var(--text-secondary); font-size: 0.9rem;">The following products have low stock levels (10 units or less) in the main warehouse:</p>
          <div class="table-wrap" style="max-height: 350px; overflow-y: auto;">
            <table style="width: 100%;">
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Product Name</th>
                  <th>Category</th>
                  <th style="text-align: right;">Warehouse Stock</th>
                  <th style="text-align: right;">Counter Stock</th>
                </tr>
              </thead>
              <tbody>
                ${lowStockItems.map(p => {
                  const isLowCounter = (p.counterStock || 0) <= 10;
                  const counterColor = isLowCounter ? 'var(--danger)' : 'var(--success)';
                  return `
                    <tr>
                      <td>#${p.id}</td>
                      <td><strong>${p.name}</strong></td>
                      <td>${p.category}</td>
                      <td style="text-align: right; color: var(--danger); font-weight: 700;">${p.stock} ${p.unit || 'Bottle'}(s)</td>
                      <td style="text-align: right; color: ${counterColor}; font-weight: 700;">${p.counterStock || 0} ${p.unit || 'Bottle'}(s)</td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
    }

    const footerHtml = `
      <button class="btn btn-primary" onclick="utils.hideModal()">Close</button>
    `;

    utils.showModal('Low Stock Items Alert', bodyHtml, footerHtml);
  },

  openQuickTopup: (pid) => {
    const products = window.DB.get('products', []);
    const product = products.find(p => p.id === pid);
    if (!product) return;

    const registeredSuppliers = window.DB.get('suppliers', []);

    const bodyHtml = `
      <div style="display: flex; flex-direction: column; gap: 14px;">
        <div style="display: flex; align-items: center; gap: 12px; background: var(--bg-secondary); padding: 12px; border-radius: var(--radius-sm); border: 1px solid var(--border);">
          <span style="font-size: 2.2rem;">${product.emoji || '📦'}</span>
          <div>
            <h4 style="margin: 0; font-size: 1.15rem; font-weight: 700;">${product.name}</h4>
            <span style="font-size: 0.82rem; color: var(--primary); font-family: monospace; font-weight: 700;">Item Code: #${product.id}</span>
            <div style="font-size: 0.8rem; color: var(--text-secondary); margin-top: 2px;">
              Warehouse Stock: <strong style="color: var(--success);">${window.utils.formatStockDisplay(product.stock, product.unit || 'Bottle', product.bottleSizeMl || 750)}</strong>
            </div>
          </div>
        </div>

        <form id="quick-topup-form" style="display: flex; flex-direction: column; gap: 12px;">
          <div class="form-row">
            <div class="form-group" style="flex: 1;">
              <label for="topup-qty" style="font-weight: 700;">Quantity to Add (${product.unit || 'Bottle'})</label>
              <input type="number" id="topup-qty" min="1" value="10" required style="width: 100%; box-sizing: border-box; padding: 6px 10px; font-weight: 700; font-size: 1.05rem;">
            </div>
            <div class="form-group" style="flex: 1;">
              <label for="topup-price" style="font-weight: 700;">Cost Rate per Unit (₹)</label>
              <input type="number" id="topup-price" min="0" step="1" placeholder="₹ Purchase Price" style="width: 100%; box-sizing: border-box; padding: 6px 10px; font-weight: 700; font-size: 1.05rem;">
            </div>
          </div>

          <div class="form-group">
            <label for="topup-supplier" style="font-weight: 700;">Supplier Details</label>
            <select id="topup-supplier" required style="width: 100%; box-sizing: border-box; padding: 8px 10px; border-radius: var(--radius-sm); border: 1px solid var(--border); background: var(--bg-primary); color: var(--text-primary); font-weight: 600;">
              <option value="">-- Select Registered Supplier --</option>
              ${registeredSuppliers.map(s => `<option value="${s.name}">${s.name} (${s.contact || 'Registered Supplier'})</option>`).join('')}
              <option value="custom">[Add New Supplier...]</option>
            </select>
            <input type="text" id="topup-custom-supplier" placeholder="Enter New Supplier Name" style="display: none; margin-top: 6px; width: 100%; box-sizing: border-box; padding: 6px 10px;">
          </div>

          <div class="form-row">
            <div class="form-group" style="flex: 1;">
              <label for="topup-invoice" style="font-weight: 700;">Invoice / Bill Number</label>
              <input type="text" id="topup-invoice" required placeholder="e.g. INV-${Math.floor(1000 + Math.random() * 9000)}" style="width: 100%; box-sizing: border-box; padding: 6px 10px;">
            </div>
            <div class="form-group" style="flex: 1;">
              <label for="topup-paymode" style="font-weight: 700;">Payment Mode</label>
              <select id="topup-paymode" style="width: 100%; box-sizing: border-box; padding: 6px 10px; border-radius: var(--radius-sm); border: 1px solid var(--border); background: var(--bg-primary); color: var(--text-primary); font-weight: 600;">
                <option value="Cash">Cash</option>
                <option value="UPI">UPI</option>
                <option value="Cheque">Cheque</option>
                <option value="Credit">Credit / Pending</option>
              </select>
            </div>
          </div>

          <div class="form-group" id="topup-ref-group" style="display: none;">
            <label id="topup-ref-label" for="topup-ref" style="font-weight: 700;">Reference Number</label>
            <input type="text" id="topup-ref" placeholder="Cheque / UTR number" style="width: 100%; box-sizing: border-box; padding: 6px 10px;">
          </div>
        </form>
      </div>
    `;

    const footerHtml = `
      <button class="btn btn-secondary" onclick="utils.hideModal()">Cancel</button>
      <button class="btn btn-primary" id="quick-topup-save-btn" style="background: linear-gradient(135deg, var(--primary), var(--primary-hover)); font-weight: 600;">📥 Log Topup & Update Stock</button>
    `;

    utils.showModal(`Stock Topup Intake - #${product.id}`, bodyHtml, footerHtml);

    // Toggle custom supplier field
    const supplierSelect = document.getElementById('topup-supplier');
    const customSupplierInput = document.getElementById('topup-custom-supplier');
    if (supplierSelect && customSupplierInput) {
      supplierSelect.addEventListener('change', () => {
        if (supplierSelect.value === 'custom') {
          customSupplierInput.style.display = 'block';
          customSupplierInput.required = true;
          customSupplierInput.focus();
        } else {
          customSupplierInput.style.display = 'none';
          customSupplierInput.required = false;
        }
      });
    }

    // Toggle payment ref field
    const paymodeSelect = document.getElementById('topup-paymode');
    const refGroup = document.getElementById('topup-ref-group');
    const refLabel = document.getElementById('topup-ref-label');
    if (paymodeSelect && refGroup && refLabel) {
      paymodeSelect.addEventListener('change', () => {
        const val = paymodeSelect.value;
        if (val === 'UPI' || val === 'Cheque') {
          refGroup.style.display = 'block';
          refLabel.innerText = val === 'UPI' ? 'UTR Number' : 'Cheque Number';
        } else {
          refGroup.style.display = 'none';
        }
      });
    }

    document.getElementById('quick-topup-save-btn').addEventListener('click', () => {
      const qty = parseInt(document.getElementById('topup-qty').value);
      const price = parseFloat(document.getElementById('topup-price').value || 0);
      let supplierName = supplierSelect.value;
      if (supplierName === 'custom') {
        supplierName = customSupplierInput.value.trim();
      }
      const invoiceNo = document.getElementById('topup-invoice').value.trim();
      const paymentMode = paymodeSelect.value;
      const referenceNo = document.getElementById('topup-ref').value.trim();

      if (isNaN(qty) || qty <= 0) {
        utils.showToast('Please enter a valid quantity to add.', 'warning');
        return;
      }

      if (!supplierName) {
        utils.showToast('Please select or specify a supplier name.', 'warning');
        return;
      }

      if (!invoiceNo) {
        utils.showToast('Please enter an invoice/bill number for stock logging.', 'warning');
        return;
      }

      // 1. Update product stock
      product.stock += qty;
      window.DB.set('products', products);

      const logDate = window.utils.getBusinessDate();
      const logId = window.utils.generateId('L');
      const totalCost = price * qty;

      // 2. Log in inventory_logs
      const logs = window.DB.get('inventory_logs', []);
      logs.push({
        id: logId,
        date: logDate,
        name: product.name,
        qty: qty,
        price: price,
        supplier: supplierName,
        type: 'in',
        invoiceNo: invoiceNo,
        paymentMode: paymentMode,
        referenceNo: referenceNo
      });
      window.DB.set('inventory_logs', logs);

      // 3. If cost > 0, log debit transaction in accounting ledger
      if (totalCost > 0) {
        const ledger = window.DB.get('accounting', []);
        ledger.push({
          id: window.utils.generateId('T'),
          date: logDate,
          description: `Stock Topup: ${product.name} x${qty} (Supp: ${supplierName}, Inv: ${invoiceNo})`,
          type: 'debit',
          category: 'Inventory Cost',
          amount: totalCost
        });
        window.DB.set('accounting', ledger);
      }

      // 4. Log in supplier_logs
      const supplierLogs = window.DB.get('supplier_logs', []);
      supplierLogs.push({
        id: window.utils.generateId('S'),
        date: logDate,
        supplierName: supplierName,
        productName: product.name,
        qty: qty,
        amount: totalCost,
        invoiceNo: invoiceNo,
        paymentMode: paymentMode,
        referenceNo: referenceNo
      });
      window.DB.set('supplier_logs', supplierLogs);

      // 5. Save custom supplier to supplier list if newly added
      if (supplierSelect.value === 'custom' && supplierName) {
        const currentSups = window.DB.get('suppliers', []);
        if (!currentSups.some(s => s.name.toLowerCase() === supplierName.toLowerCase())) {
          currentSups.push({
            id: window.utils.generateId('SUP-'),
            name: supplierName,
            contact: '',
            address: ''
          });
          window.DB.set('suppliers', currentSups);
        }
      }

      utils.hideModal();
      utils.showToast(`Stock topup logged! ${product.name} (+${qty} ${product.unit || 'Bottle'}) from ${supplierName}`, 'success');

      // Refresh inventory page view
      const mainArea = document.getElementById('main-content-area');
      if (mainArea && window.STATE.activeTab === 'inventory') {
        inventoryPage.render(mainArea);
      }
      
      // Update sidebar notification badges
      if (window.app && typeof window.app.renderSidebar === 'function') {
        window.app.renderSidebar();
      }
    });
  },

  saveStockIntake: () => {
    const pid = document.getElementById('intake-product').value;
    const qty = parseInt(document.getElementById('intake-qty').value);
    const price = parseFloat(document.getElementById('intake-price').value);
    const supplier = document.getElementById('intake-supplier').value;
    const invoiceNo = document.getElementById('intake-invoice').value;
    const paymentMode = document.getElementById('intake-paymode').value;
    const referenceNo = document.getElementById('intake-ref').value || '';

    // Extract dynamic fields based on payment mode
    const bankName = paymentMode === 'Cheque' ? document.getElementById('intake-bank-name').value : '';
    const chequeDate = paymentMode === 'Cheque' ? document.getElementById('intake-cheque-date').value : '';
    const transactionDate = paymentMode === 'UPI' ? document.getElementById('intake-tx-date').value : '';
    const upiPlatform = paymentMode === 'UPI' ? document.getElementById('intake-upi-platform').value : '';

    const products = window.DB.get('products', []);
    const product = products.find(p => p.id === pid);
    if (!product) return;

    // Update stock levels
    product.stock += qty;
    window.DB.set('products', products);

    // Create Intake log
    const logs = window.DB.get('inventory_logs', []);
    const logId = window.utils.generateId('L');
    logs.push({
      id: logId,
      date: window.utils.getBusinessDate(),
      name: product.name,
      qty: qty,
      price: price,
      supplier: supplier,
      type: 'in',
      invoiceNo: invoiceNo,
      paymentMode: paymentMode,
      referenceNo: referenceNo,
      bankName: bankName,
      chequeDate: chequeDate,
      transactionDate: transactionDate,
      upiPlatform: upiPlatform
    });
    window.DB.set('inventory_logs', logs);

    // Log double-entry accounting debit transaction
    const totalCost = price * qty;
    const ledger = window.DB.get('accounting', []);
    ledger.push({
      id: window.utils.generateId('T'),
      date: window.utils.getBusinessDate(),
      description: `Purchase: ${product.name} x${qty} (Supp. ${supplier}, Inv: ${invoiceNo})`,
      type: 'debit',
      category: 'Inventory Cost',
      amount: totalCost
    });
    window.DB.set('accounting', ledger);

    // Log to Supplier Ledger
    const supplierLogs = window.DB.get('supplier_logs', []);
    supplierLogs.push({
      id: window.utils.generateId('S'),
      date: window.utils.getBusinessDate(),
      supplierName: supplier,
      productName: product.name,
      qty: qty,
      amount: totalCost,
      invoiceNo: invoiceNo,
      paymentMode: paymentMode,
      referenceNo: referenceNo,
      bankName: bankName,
      chequeDate: chequeDate,
      transactionDate: transactionDate,
      upiPlatform: upiPlatform
    });
    window.DB.set('supplier_logs', supplierLogs);

    utils.showToast(`Batch added to stock and accounting logged successfully!`, 'success');

    // Reset view
    inventoryPage.render(document.getElementById('main-content-area'));

    // Update sidebar notification badges
    if (window.app && typeof window.app.renderSidebar === 'function') {
      window.app.renderSidebar();
    }
  },

  updateNewProductCategories: () => {
    const typeSelect = document.getElementById('prod-type');
    const catSelect = document.getElementById('prod-category-select');
    const unitSelect = document.getElementById('prod-unit');
    if (!typeSelect || !catSelect) return;

    const type = typeSelect.value;
    const isBar = type === 'bar';
    
    // Update default unit
    if (unitSelect) {
      if (type === 'bar' || type === 'cold drinks') {
        unitSelect.value = 'Bottle';
      } else if (type === 'tobacco') {
        unitSelect.value = 'Qty';
      } else {
        unitSelect.value = 'Portion';
      }
    }

    // Update emoji placeholder dynamically
    const emojiInput = document.getElementById('prod-emoji');
    if (emojiInput) {
      let placeholderEmoji = '🍲';
      if (type === 'bar') placeholderEmoji = '🍺';
      else if (type === 'snacks') placeholderEmoji = '🍿';
      else if (type === 'dessert') placeholderEmoji = '🍰';
      else if (type === 'cold drinks') placeholderEmoji = '🥤';
      else if (type === 'tobacco') placeholderEmoji = '🚬';
      emojiInput.placeholder = `e.g. ${placeholderEmoji} (default)`;
    }


    const products = window.DB.get('products', []);
    const categories = Array.from(new Set(products.filter(p => !!p.isBar === isBar).map(p => p.category))).sort();

    let optionsHtml = categories.map(cat => `<option value="${cat}">${cat}</option>`).join('');
    optionsHtml += `<option value="custom">[Add Custom Category...]</option>`;
    catSelect.innerHTML = optionsHtml;

    // Trigger custom category & bottle size field checks
    inventoryPage.toggleCustomCategoryField();
    inventoryPage.toggleBottleSizeField();
  },

  toggleCustomCategoryField: () => {
    const catSelect = document.getElementById('prod-category-select');
    const customGroup = document.getElementById('prod-custom-category-group');
    const customInput = document.getElementById('prod-custom-category');
    if (!catSelect || !customGroup || !customInput) return;

    if (catSelect.value === 'custom') {
      customGroup.style.display = 'block';
      customInput.required = true;
    } else {
      customGroup.style.display = 'none';
      customInput.required = false;
      customInput.value = '';
    }
  },

  toggleBottleSizeField: () => {
    const typeSelect = document.getElementById('prod-type');
    const unitSelect = document.getElementById('prod-unit');
    const sizeGroup = document.getElementById('prod-bottle-size-group');
    const sizeSelect = document.getElementById('prod-bottle-size');
    const customSizeInput = document.getElementById('prod-bottle-size-custom');

    if (!typeSelect || !unitSelect || !sizeGroup) return;

    const type = typeSelect.value;
    const unit = unitSelect.value;

    if (type === 'bar' || unit === 'Bottle' || unit === 'Peg') {
      sizeGroup.style.display = 'block';
    } else {
      sizeGroup.style.display = 'none';
    }

    if (sizeSelect && customSizeInput) {
      if (sizeSelect.value === 'custom') {
        customSizeInput.style.display = 'block';
      } else {
        customSizeInput.style.display = 'none';
      }
    }
  },

  saveNewProduct: () => {
    const name = document.getElementById('prod-name').value.trim();
    const type = document.getElementById('prod-type').value;
    const unit = document.getElementById('prod-unit').value;
    const catSelect = document.getElementById('prod-category-select').value;
    const customCat = document.getElementById('prod-custom-category').value.trim();
    const price = parseFloat(document.getElementById('prod-price').value);
    const stock = 0;
    const emoji = document.getElementById('prod-emoji').value.trim();

    if (!name || isNaN(price)) {
      utils.showToast('Please fill out all required fields.', 'warning');
      return;
    }

    const isBar = type === 'bar';
    const category = catSelect === 'custom' ? customCat : catSelect;

    if (!category) {
      utils.showToast('Please specify a category.', 'warning');
      return;
    }

    // Extract bottle size
    let bottleSizeMl = 750;
    const sizeGroup = document.getElementById('prod-bottle-size-group');
    const sizeSelect = document.getElementById('prod-bottle-size');
    const customSizeInput = document.getElementById('prod-bottle-size-custom');

    if (isBar || unit === 'Bottle' || unit === 'Peg') {
      if (sizeSelect && sizeSelect.value === 'custom') {
        bottleSizeMl = parseInt(customSizeInput.value) || 750;
      } else if (sizeSelect) {
        bottleSizeMl = parseInt(sizeSelect.value) || 750;
      }
    }

    const products = window.DB.get('products', []);
    
    // Check for duplicate name
    if (products.some(p => p.name.toLowerCase() === name.toLowerCase())) {
      utils.showToast('A product with this name already exists.', 'warning');
      return;
    }

    // Generate unique ID
    const typeProds = products.filter(p => !!p.isBar === isBar);
    const ids = typeProds.map(p => parseInt(p.id)).filter(id => !isNaN(id));
    let nextId;
    if (ids.length === 0) {
      nextId = isBar ? '201' : '1001';
    } else {
      nextId = (Math.max(...ids) + 1).toString();
    }

    let defaultEmoji = '🍲';
    if (type === 'bar') defaultEmoji = '🍺';
    else if (type === 'snacks') defaultEmoji = '🍿';
    else if (type === 'dessert') defaultEmoji = '🍰';
    else if (type === 'cold drinks') defaultEmoji = '🥤';
    else if (type === 'tobacco') defaultEmoji = '🚬';

    const newProd = {
      id: nextId,
      name: name,
      category: category,
      price: price,
      emoji: emoji || defaultEmoji,
      isBar: isBar,
      stock: stock,
      unit: unit,
      type: type,
      bottleSizeMl: (isBar || unit === 'Bottle' || unit === 'Peg') ? bottleSizeMl : undefined
    };

    if (window.isStockItem(newProd)) {
      newProd.counterStock = 0;
    }

    products.push(newProd);
    window.DB.set('products', products);

    utils.showToast(`Product "${name}" registered with Item Code #${nextId}!`, 'success');

    // Reset view
    inventoryPage.render(document.getElementById('main-content-area'));

    // Update sidebar badges in case stock is low
    if (window.app && typeof window.app.renderSidebar === 'function') {
      window.app.renderSidebar();
    }
  },

  openBulkTransferModal: (keepState = false) => {
    // Reset temp items
    if (!keepState) {
      window.STATE.tempTransferItems = [];
    }

    const products = window.DB.get('products', []).filter(p => window.isStockItem(p));

    const bodyHtml = `
      <div style="display: flex; flex-direction: column; gap: 12px;">
        <p style="margin: 0; font-size: 0.9rem; color: var(--text-secondary);">Add products and quantities to transfer from main warehouse stock to bar counter stock.</p>
        
        <!-- Search and Product Selection -->
        <div style="display: flex; flex-direction: column; gap: 8px; border: 1px solid var(--border); padding: 12px; border-radius: var(--radius-sm); background: var(--border-light);">
          <div class="form-group" style="margin: 0;">
            <label style="font-size: 0.78rem; font-weight: 700; text-transform: uppercase;">Search by name or code</label>
            <input type="text" id="bulk-transfer-search" placeholder="Type name or code (e.g. 201)..." style="width: 100%; box-sizing: border-box; padding: 6px 10px;">
          </div>
          
          <div class="form-group" style="margin: 0;">
            <label style="font-size: 0.78rem; font-weight: 700; text-transform: uppercase;">Select Product</label>
            <select id="bulk-transfer-product" style="width: 100%; box-sizing: border-box; padding: 6px 10px;">
              ${products.map(p => `<option value="${p.id}">${p.name} (#${p.id}) [Avail: ${p.stock} Bottle(s)]</option>`).join('')}
            </select>
          </div>

          <div style="display: flex; align-items: flex-end; gap: 10px;">
            <div class="form-group" style="margin: 0; flex: 1;">
              <label style="font-size: 0.78rem; font-weight: 700; text-transform: uppercase;">Quantity</label>
              <input type="number" id="bulk-transfer-qty" min="1" value="1" style="width: 100%; box-sizing: border-box; padding: 6px 10px;">
            </div>
            <button class="btn btn-primary" id="bulk-transfer-add-btn" style="padding: 7px 16px; font-weight: 700;">➕ Add to List</button>
          </div>
        </div>

        <!-- Scratchpad List -->
        <div style="font-size: 0.8rem; font-weight: 700; color: var(--text-secondary); margin-top: 8px;">TRANSFER LIST</div>
        <div id="bulk-transfer-list-container" style="max-height: 200px; overflow-y: auto; border: 1px solid var(--border); border-radius: var(--radius-sm); padding: 6px; background: var(--bg-secondary);">
          <div style="text-align: center; padding: 15px; color: var(--text-muted); font-size: 0.8rem;">No items added to transfer list.</div>
        </div>
      </div>
    `;

    const footerHtml = `
      <button class="btn btn-secondary" onclick="utils.hideModal()">Cancel [Esc]</button>
      <button class="btn btn-primary" id="bulk-transfer-confirm-btn" style="font-weight: 700;">📤 Confirm Bulk Transfer [F12]</button>
    `;

    utils.showModal('Bulk Stock Transfer to Bar Counter', bodyHtml, footerHtml);

    if (keepState) {
      inventoryPage.renderBulkTransferList();
    }

    // Setup filter dropdown listener
    const searchInput = document.getElementById('bulk-transfer-search');
    const productSelect = document.getElementById('bulk-transfer-product');
    const qtyInput = document.getElementById('bulk-transfer-qty');
    const addBtn = document.getElementById('bulk-transfer-add-btn');
    const confirmBtn = document.getElementById('bulk-transfer-confirm-btn');

    if (searchInput) {
      searchInput.focus();
      searchInput.select();

      searchInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          e.stopPropagation();
          if (qtyInput) {
            qtyInput.focus();
            qtyInput.select();
          }
        } else if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          window.utils.hideModal();
        }
      });
    }

    if (qtyInput) {
      qtyInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          e.stopPropagation();
          if (addBtn) {
            addBtn.click();
          }
        } else if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          window.utils.hideModal();
        }
      });
    }

    if (searchInput && productSelect) {
      searchInput.addEventListener('input', (e) => {
        const query = e.target.value.toLowerCase();
        const matches = products.filter(p => 
          p.name.toLowerCase().includes(query) || 
          p.id.toLowerCase().includes(query)
        );
        productSelect.innerHTML = matches.map(p => 
          `<option value="${p.id}">${p.name} (#${p.id}) [Avail: ${p.stock} Bottle(s)]</option>`
        ).join('');
        if (matches.length === 0) {
          productSelect.innerHTML = '<option value="">-- No matches --</option>';
        }
      });
    }

    // Add item listener
    if (addBtn && productSelect && qtyInput) {
      addBtn.addEventListener('click', () => {
        const pid = productSelect.value;
        if (!pid) {
          utils.showToast('Please select a valid product', 'warning');
          return;
        }

        const qty = parseInt(qtyInput.value);
        if (isNaN(qty) || qty <= 0) {
          utils.showToast('Please enter a valid transfer quantity', 'warning');
          return;
        }

        const product = products.find(p => p.id === pid);
        if (!product) return;

        // Check if quantity exceeds stock
        const existingItem = window.STATE.tempTransferItems.find(it => it.id === pid);
        const currentTotalQty = (existingItem ? existingItem.qty : 0) + qty;
        
        if (currentTotalQty > product.stock) {
          const bodyHtml = `
            <div style="text-align: center; padding: 20px 10px;">
              <span style="font-size: 3.5rem; display: block; margin-bottom: 15px;">🚫</span>
              <h3 style="color: var(--danger); font-size: 1.8rem; margin: 0 0 10px 0; font-weight: 800; letter-spacing: 0.5px;">INSUFFICIENT WAREHOUSE STOCK</h3>
              <p style="font-size: 1.2rem; line-height: 1.5; color: var(--text-primary); margin: 0 0 10px 0; font-weight: 600;">
                Cannot transfer <span style="color: var(--danger); font-size: 1.35rem;">${currentTotalQty} units</span> of <strong style="color: var(--accent);">${product.name}</strong>
              </p>
              <p style="font-size: 1.1rem; color: var(--text-secondary); margin: 0;">
                Only <strong style="color: var(--success); font-size: 1.25rem;">${product.stock}</strong> units are available in <strong>Warehouse Stock</strong>.
              </p>
            </div>
          `;
          const footerHtml = `
            <button class="btn btn-primary btn-full" id="btn-understand-close" onclick="inventoryPage.openBulkTransferModal(true)" style="padding: 10px; font-weight: 700; font-size: 0.95rem;">Understand & Close</button>
          `;
          utils.showModal('Transfer Denied', bodyHtml, footerHtml);
          return;
        }

        if (existingItem) {
          existingItem.qty = currentTotalQty;
        } else {
          window.STATE.tempTransferItems.push({
            id: product.id,
            name: product.name,
            unit: product.unit,
            qty: qty,
            warehouseStock: product.stock
          });
        }

        // Reset inputs
        if (searchInput) searchInput.value = '';
        productSelect.innerHTML = products.map(p => `<option value="${p.id}">${p.name} (#${p.id}) [Avail: ${p.stock} Bottle(s)]</option>`).join('');
        qtyInput.value = 1;

        inventoryPage.renderBulkTransferList();

        if (searchInput) {
          searchInput.focus();
          searchInput.select();
        }
      });
    }

    // Confirm transfer listener
    if (confirmBtn) {
      confirmBtn.addEventListener('click', () => {
        const items = window.STATE.tempTransferItems || [];
        if (items.length === 0) {
          utils.showToast('Transfer list is empty', 'warning');
          return;
        }

        const dbProducts = window.DB.get('products', []);
        const logs = window.DB.get('inventory_logs', []);
        const dateStr = window.utils.getBusinessDate();

        items.forEach(item => {
          const prod = dbProducts.find(p => p.id === item.id);
          if (prod) {
            prod.stock -= item.qty;
            prod.counterStock = (prod.counterStock || 0) + item.qty;
            
            // Log transaction
            logs.push({
              id: window.utils.generateId('L'),
              date: dateStr,
              name: prod.name,
              qty: item.qty,
              price: 0,
              supplier: 'Bar Counter Transfer',
              type: 'transfer'
            });
          }
        });

        window.DB.set('products', dbProducts);
        window.DB.set('inventory_logs', logs);

        utils.hideModal();
        utils.showToast(`Successfully transferred ${items.length} product(s) to Counter!`, 'success');
        inventoryPage.render(document.getElementById('main-content-area'));

        // Update sidebar notifications
        if (window.app && typeof window.app.renderSidebar === 'function') {
          window.app.renderSidebar();
        }
      });
    }
  },

  renderBulkTransferList: () => {
    const container = document.getElementById('bulk-transfer-list-container');
    if (!container) return;

    const items = window.STATE.tempTransferItems || [];
    if (items.length === 0) {
      container.innerHTML = `<div style="text-align: center; padding: 15px; color: var(--text-muted); font-size: 0.8rem;">No items added to transfer list.</div>`;
      return;
    }

    const html = `
      <table style="width: 100%; border-collapse: collapse; font-size: 0.78rem; text-align: left;">
        <thead>
          <tr style="border-bottom: 1px solid var(--border); color: var(--text-secondary);">
            <th style="padding: 4px;">Code</th>
            <th style="padding: 4px;">Product</th>
            <th style="padding: 4px;">Qty to Move</th>
            <th style="padding: 4px; text-align: right;">Action</th>
          </tr>
        </thead>
        <tbody>
          ${items.map((it, idx) => `
            <tr style="border-bottom: 1px solid var(--border-light);">
              <td style="padding: 6px 4px; font-weight: 700;">#${it.id}</td>
              <td style="padding: 6px 4px;">${it.name}</td>
              <td style="padding: 6px 4px; font-weight: 700; color: var(--accent);">${it.qty} Bottle(s)</td>
              <td style="padding: 6px 4px; text-align: right;">
                <button class="btn btn-sm btn-outline text-danger" onclick="inventoryPage.removeBulkTransferItem(${idx})" style="padding: 2px 6px; font-size: 0.72rem; color: var(--danger);">Remove</button>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
    container.innerHTML = html;
  },

  removeBulkTransferItem: (idx) => {
    if (window.STATE.tempTransferItems) {
      window.STATE.tempTransferItems.splice(idx, 1);
      inventoryPage.renderBulkTransferList();
    }
  }
};

window.inventoryPage = inventoryPage;
