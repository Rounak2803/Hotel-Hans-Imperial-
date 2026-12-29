/**
 * HOTELPRO UNIFIED ITEM MASTER MODULE
 */

const itemmasterPage = {
  render: (container) => {
    const products = window.DB.get('products', []);
    
    if (!window.STATE.itemMasterDeptFilter) window.STATE.itemMasterDeptFilter = 'all';
    if (!window.STATE.itemMasterSearchQuery) window.STATE.itemMasterSearchQuery = '';
    if (!window.STATE.itemMasterCatFilter) window.STATE.itemMasterCatFilter = 'all';

    const deptFilter = window.STATE.itemMasterDeptFilter;
    const searchQuery = window.STATE.itemMasterSearchQuery.toLowerCase().trim();
    const catFilter = window.STATE.itemMasterCatFilter;

    // Filter products
    const filtered = products.filter(p => {
      // Dept filter
      if (deptFilter === 'food' && p.isBar) return false;
      if (deptFilter === 'bar' && !p.isBar) return false;

      // Category filter
      if (catFilter !== 'all' && p.category !== catFilter) return false;

      // Search query
      if (searchQuery) {
        const idMatch = String(p.id).toLowerCase().includes(searchQuery);
        const nameMatch = (p.name || '').toLowerCase().includes(searchQuery);
        const catMatch = (p.category || '').toLowerCase().includes(searchQuery);
        return idMatch || nameMatch || catMatch;
      }

      return true;
    });

    const totalCount = products.length;
    const foodCount = products.filter(p => !p.isBar).length;
    const barCount = products.filter(p => p.isBar).length;
    const categories = Array.from(new Set(products.map(p => p.category))).sort();

    const isAdmin = window.STATE.currentUser && window.STATE.currentUser.role === 'admin';

    const html = `
      <!-- Summary Metrics Grid -->
      <div class="dashboard-grid">
        <div class="card stat-card">
          <div class="stat-info">
            <span class="stat-label">Total Catalog Items</span>
            <span class="stat-val">${totalCount} Items</span>
          </div>
          
        </div>
        <div class="card stat-card">
          <div class="stat-info">
            <span class="stat-label">Food & Beverage Items</span>
            <span class="stat-val" style="color: var(--accent);">${foodCount} Items</span>
          </div>
          
        </div>
        <div class="card stat-card">
          <div class="stat-info">
            <span class="stat-label">Bar Items</span>
            <span class="stat-val" style="color: var(--primary);">${barCount} Items</span>
          </div>
          
        </div>
        <div class="card stat-card">
          <div class="stat-info">
            <span class="stat-label">Active Categories</span>
            <span class="stat-val">${categories.length} Categories</span>
          </div>
          
        </div>
      </div>

      <!-- Controls & Filter Toolbar -->
      <div class="card" style="margin-bottom: 20px; padding: 16px 20px;">
        <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 14px;">
          <div>
            <h3 class="card-title" style="margin: 0; font-size: 1.15rem;">Unified Item Master Directory</h3>
            <p style="margin: 4px 0 0 0; font-size: 0.8rem; color: var(--text-secondary);">
              Complete catalog view of all food and bar menu items. Admin users can edit selling prices directly.
            </p>
          </div>

          <div style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap;">
            ${(window.STATE.currentUser && (window.STATE.currentUser.role === 'admin' || window.STATE.currentUser.role === 'manager'))
              ? `<button class="btn btn-outline" onclick="itemmasterPage.syncCatalog()" style="display: inline-flex; align-items: center; gap: 6px; font-weight: 600;">
                  Sync Catalog (162)
                </button>`
              : ''}
            <button class="btn btn-primary" onclick="itemmasterPage.openNewItemModal()" style="display: inline-flex; align-items: center; gap: 6px; font-weight: 600;">
              Register New Item
            </button>
          </div>
        </div>

        <hr style="border: 0; border-top: 1px solid var(--border); margin: 14px 0;">

        <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 12px;">
          <!-- Department Filter -->
          <div style="display: flex; align-items: center; gap: 8px;">
            <label style="font-size: 0.82rem; font-weight: 700; color: var(--text-secondary); text-transform: uppercase;">Department:</label>
            <div style="display: flex; background: var(--bg-secondary); border: 1px solid var(--border); border-radius: var(--radius-sm); padding: 3px; gap: 3px;">
              <button class="itemmaster-dept-btn ${deptFilter === 'all' ? 'active' : ''}" data-dept="all" style="padding: 5px 12px; font-size: 0.8rem; font-weight: 700; border: none; background: ${deptFilter === 'all' ? 'var(--primary)' : 'transparent'}; color: ${deptFilter === 'all' ? '#fff' : 'var(--text-secondary)'}; border-radius: var(--radius-sm); cursor: pointer; transition: all 0.2s;">All (${totalCount})</button>
              <button class="itemmaster-dept-btn ${deptFilter === 'food' ? 'active' : ''}" data-dept="food" style="padding: 5px 12px; font-size: 0.8rem; font-weight: 700; border: none; background: ${deptFilter === 'food' ? 'var(--accent)' : 'transparent'}; color: ${deptFilter === 'food' ? '#fff' : 'var(--text-secondary)'}; border-radius: var(--radius-sm); cursor: pointer; transition: all 0.2s;">Food (${foodCount})</button>
              <button class="itemmaster-dept-btn ${deptFilter === 'bar' ? 'active' : ''}" data-dept="bar" style="padding: 5px 12px; font-size: 0.8rem; font-weight: 700; border: none; background: ${deptFilter === 'bar' ? 'var(--primary)' : 'transparent'}; color: ${deptFilter === 'bar' ? '#fff' : 'var(--text-secondary)'}; border-radius: var(--radius-sm); cursor: pointer; transition: all 0.2s;">Bar (${barCount})</button>
            </div>
          </div>

          <!-- Category Dropdown Filter -->
          <div style="display: flex; align-items: center; gap: 8px;">
            <label for="itemmaster-cat-select" style="font-size: 0.82rem; font-weight: 700; color: var(--text-secondary); text-transform: uppercase;">Category:</label>
            <select id="itemmaster-cat-select" style="padding: 6px 12px; border-radius: var(--radius-sm); border: 1px solid var(--border); background: var(--bg-secondary); color: var(--text-primary); font-size: 0.85rem; font-weight: 600;">
              <option value="all" ${catFilter === 'all' ? 'selected' : ''}>-- All Categories --</option>
              ${categories.map(c => `<option value="${c}" ${c === catFilter ? 'selected' : ''}>${c}</option>`).join('')}
            </select>
          </div>

          <!-- Search Bar -->
          <div class="search-bar" style="max-width: 280px; width: 100%;">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
            <input type="text" id="itemmaster-search-input" value="${window.STATE.itemMasterSearchQuery}" placeholder="Search code or item name...">
          </div>
        </div>
      </div>

      <!-- Main Item Master Table -->
      <div class="card">
        <div class="card-header" style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px;">
          <h3 class="card-title">All Catalog Items (${filtered.length} visible)</h3>
          <span style="font-size: 0.78rem; color: var(--text-muted);">
            Showing ${filtered.length} of ${totalCount} total items
          </span>
        </div>

        <div class="table-wrap" style="max-height: 600px; overflow-y: auto;">
          <table style="width: 100%;">
            <thead>
              <tr>
                <th>Code</th>
                <th>Item Name</th>
                <th>Department</th>
                <th>Category</th>
                <th>Measure / Size</th>
                <th>Selling Price (₹)</th>
                <th>Warehouse Stock</th>
                <th>Bar Counter Stock</th>
                <th style="text-align: center;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.length === 0 ? `
                <tr>
                  <td colspan="9" style="text-align: center; color: var(--text-muted); padding: 30px;">
                    No items found matching your filters.
                  </td>
                </tr>
              ` : filtered.map(p => {
                const measureText = p.bottleSizeMl ? `${p.unit || 'Bottle'} (${p.bottleSizeMl} ml)` : (p.unit || 'Portion');
                const isLowWh = (p.stock || 0) <= 10;
                const isLowBc = (p.counterStock || 0) <= 10;

                const whStockDisplay = window.isStockItem(p)
                  ? `<span style="color: ${isLowWh ? 'var(--danger)' : 'var(--success)'}; font-weight: 700;">${window.utils.formatStockDisplay(p.stock, p.unit || 'Bottle', p.bottleSizeMl || 750)}</span>`
                  : `<span style="color: var(--text-muted);">N/A</span>`;

                const bcStockDisplay = window.isStockItem(p)
                  ? `<span style="color: ${isLowBc ? 'var(--danger)' : 'var(--success)'}; font-weight: 700;">${window.utils.formatStockDisplay(p.counterStock || 0, p.unit || 'Bottle', p.bottleSizeMl || 750)}</span>`
                  : `<span style="color: var(--text-muted);">N/A</span>`;

                return `
                  <tr>
                    <td><strong style="color: var(--primary); font-family: monospace; font-size: 0.95rem;">#${p.id}</strong></td>
                    <td>
                      <div style="display: flex; align-items: center; gap: 8px;">
                        <span class="pc-emoji" style="width: 28px; height: 28px; font-size: 0.72rem;">${window.utils.getInitial(p.name)}</span>
                        <div style="display: flex; flex-direction: column;">
                          <strong style="font-size: 0.95rem; color: var(--text-primary);">${p.name}</strong>
                          <span style="font-size: 0.72rem; color: var(--text-muted);">${window.utils.getMarathiName(p.name)}</span>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span class="badge ${p.isBar ? 'badge-primary' : 'badge-warning'}">
                        ${p.isBar ? 'Bar' : 'Food'}
                      </span>
                    </td>
                    <td><span style="font-weight: 600;">${p.category}</span></td>
                    <td><span style="color: var(--text-secondary); font-size: 0.85rem;">${measureText}</span></td>
                    <td>
                      <strong style="color: var(--accent); font-size: 1.05rem;">
                        ${window.utils.formatCurrency(p.price)}
                      </strong>
                    </td>
                    <td>${whStockDisplay}</td>
                    <td>${bcStockDisplay}</td>
                    <td style="text-align: center;">
                      ${isAdmin ? `
                        <button class="btn btn-sm btn-outline" onclick="itemmasterPage.openEditItemModal('${p.id}')" style="display: inline-flex; align-items: center; gap: 4px; font-weight: 600; padding: 4px 10px;">
                          Edit Price
                        </button>
                      ` : `
                        <button class="btn btn-sm btn-outline" disabled title="Admin privilege required to edit price" style="opacity: 0.5; cursor: not-allowed;">
                          Edit Price
                        </button>
                      `}
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    container.innerHTML = html;
    itemmasterPage.bindEvents(container);
  },

  bindEvents: (container) => {
    if (!container || typeof container.querySelectorAll !== 'function') return;
    // Dept buttons
    const deptBtns = container.querySelectorAll('.itemmaster-dept-btn');
    deptBtns.forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        window.STATE.itemMasterDeptFilter = btn.getAttribute('data-dept');
        itemmasterPage.render(container);
      });
    });

    // Category select
    const catSelect = document.getElementById('itemmaster-cat-select');
    if (catSelect) {
      catSelect.addEventListener('change', (e) => {
        window.STATE.itemMasterCatFilter = e.target.value;
        itemmasterPage.render(container);
      });
    }

    // Search input
    const searchInput = document.getElementById('itemmaster-search-input');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        window.STATE.itemMasterSearchQuery = e.target.value;
        itemmasterPage.render(container);
      });
    }
  },

  // Modal to edit price and product profile
  openEditItemModal: (pid) => {
    const products = window.DB.get('products', []);
    const product = products.find(p => p.id === pid);
    if (!product) return;

    const isBottleItem = product.isBar || product.unit === 'Bottle' || product.unit === 'Peg';

    const bodyHtml = `
      <form id="edit-item-price-form" style="display: flex; flex-direction: column; gap: 14px; padding: 6px 0;">
        <div style="display: flex; align-items: center; gap: 12px; background: var(--surface-hover); padding: 12px; border-radius: var(--radius-sm); border: 1px solid var(--border);">
          <span class="pc-emoji" style="width: 48px; height: 48px; font-size: 1.2rem;">${window.utils.getInitial(product.name)}</span>
          <div>
            <h4 style="margin: 0; font-size: 1.2rem; font-weight: 700;">${product.name}</h4>
            <span style="font-size: 0.85rem; color: var(--primary); font-family: monospace; font-weight: 700;">Item Code: #${product.id}</span>
            <span class="badge ${product.isBar ? 'badge-primary' : 'badge-warning'}" style="margin-left: 6px;">${product.isBar ? 'Bar Item' : 'Food Item'}</span>
          </div>
        </div>

        <div class="form-group">
          <label for="edit-item-name" style="font-weight: 700;">Item Name</label>
          <input type="text" id="edit-item-name" value="${product.name}" required style="width: 100%; box-sizing: border-box; padding: 8px 12px;">
        </div>

        <div class="form-row">
          <div class="form-group" style="flex: 1;">
            <label for="edit-item-price" style="font-weight: 600; color: var(--accent);">Selling Price (₹)</label>
            <input type="number" id="edit-item-price" step="1" min="0" value="${product.price}" required style="width: 100%; box-sizing: border-box; padding: 8px 12px; font-size: 1.1rem; font-weight: 700; color: var(--accent);">
          </div>
          <div class="form-group" style="flex: 1;">
            <label for="edit-item-category" style="font-weight: 700;">Category</label>
            <input type="text" id="edit-item-category" value="${product.category}" required style="width: 100%; box-sizing: border-box; padding: 8px 12px;">
          </div>
        </div>

        <div class="form-group">
          <label for="edit-item-unit" style="font-weight: 600;">Unit</label>
          <select id="edit-item-unit" style="width: 100%; box-sizing: border-box; padding: 8px 12px; border-radius: var(--radius-sm); border: 1px solid var(--border); background: var(--surface); color: var(--text-primary);">
            <option value="Bottle" ${product.unit === 'Bottle' ? 'selected' : ''}>Bottle</option>
            <option value="Portion" ${product.unit === 'Portion' ? 'selected' : ''}>Portion</option>
            <option value="Piece" ${product.unit === 'Piece' ? 'selected' : ''}>Piece</option>
            <option value="Peg" ${product.unit === 'Peg' ? 'selected' : ''}>Peg</option>
            <option value="Glass" ${product.unit === 'Glass' ? 'selected' : ''}>Glass</option>
            <option value="Plate" ${product.unit === 'Plate' ? 'selected' : ''}>Plate</option>
            <option value="Qty" ${product.unit === 'Qty' ? 'selected' : ''}>Qty</option>
          </select>
        </div>

        <div class="form-group" id="edit-item-bottle-size-group" style="${isBottleItem ? 'display: block;' : 'display: none;'}">
          <label for="edit-item-bottle-size" style="font-weight: 700;">Bottle Size / Capacity (ml)</label>
          <select id="edit-item-bottle-size" style="width: 100%; box-sizing: border-box; padding: 8px 12px; border-radius: var(--radius-sm); border: 1px solid var(--border); background: var(--bg-primary); color: var(--text-primary);">
            <option value="90" ${product.bottleSizeMl === 90 ? 'selected' : ''}>90 ml</option>
            <option value="180" ${product.bottleSizeMl === 180 ? 'selected' : ''}>180 ml (Quarter / Nip)</option>
            <option value="375" ${product.bottleSizeMl === 375 ? 'selected' : ''}>375 ml (Half Bottle)</option>
            <option value="650" ${product.bottleSizeMl === 650 ? 'selected' : ''}>650 ml (Beer Bottle)</option>
            <option value="750" ${!product.bottleSizeMl || product.bottleSizeMl === 750 ? 'selected' : ''}>750 ml (Full Bottle)</option>
            <option value="1000" ${product.bottleSizeMl === 1000 ? 'selected' : ''}>1000 ml (1 Liter)</option>
            <option value="custom" ${[90,180,375,650,750,1000].includes(product.bottleSizeMl) ? '' : 'selected'}>Custom Size (ml)...</option>
          </select>
          <input type="number" id="edit-item-bottle-size-custom" placeholder="Enter size in ml" value="${product.bottleSizeMl || 750}" style="margin-top: 6px; width: 100%; box-sizing: border-box; padding: 6px 10px; display: ${[90,180,375,650,750,1000].includes(product.bottleSizeMl) ? 'none' : 'block'};">
        </div>
      </form>
    `;

    const footerHtml = `
      <button class="btn btn-secondary" onclick="utils.hideModal()">Cancel</button>
      <button class="btn btn-primary" id="edit-item-save-btn">Save Product &amp; Update Price</button>
    `;

    window.utils.showModal(`Edit Item Profile & Price - #${product.id}`, bodyHtml, footerHtml);

    // Toggle custom bottle size input
    const bSizeSelect = document.getElementById('edit-item-bottle-size');
    const customBInput = document.getElementById('edit-item-bottle-size-custom');
    if (bSizeSelect && customBInput) {
      bSizeSelect.addEventListener('change', () => {
        if (bSizeSelect.value === 'custom') {
          customBInput.style.display = 'block';
          customBInput.focus();
        } else {
          customBInput.style.display = 'none';
        }
      });
    }

    // Toggle bottle size group when unit changes
    const unitSelect = document.getElementById('edit-item-unit');
    const bSizeGroup = document.getElementById('edit-item-bottle-size-group');
    if (unitSelect && bSizeGroup) {
      unitSelect.addEventListener('change', () => {
        if (unitSelect.value === 'Bottle' || unitSelect.value === 'Peg' || product.isBar) {
          bSizeGroup.style.display = 'block';
        } else {
          bSizeGroup.style.display = 'none';
        }
      });
    }

    // Save button event
    document.getElementById('edit-item-save-btn').addEventListener('click', () => {
      const newName = document.getElementById('edit-item-name').value.trim();
      const newPrice = parseFloat(document.getElementById('edit-item-price').value);
      const newCat = document.getElementById('edit-item-category').value.trim();
      const newUnit = document.getElementById('edit-item-unit').value;

      if (!newName || isNaN(newPrice) || newPrice < 0 || !newCat) {
        window.utils.showToast('Please enter a valid item name, price, and category.', 'warning');
        return;
      }

      let newBottleSize = product.bottleSizeMl;
      if (bSizeSelect && bSizeSelect.offsetParent !== null) {
        if (bSizeSelect.value === 'custom') {
          newBottleSize = parseInt(customBInput.value) || 750;
        } else {
          newBottleSize = parseInt(bSizeSelect.value) || 750;
        }
      }

      const oldPrice = product.price;
      product.name = newName;
      product.price = newPrice;
      product.category = newCat;
      product.unit = newUnit;
      if (product.isBar || newUnit === 'Bottle' || newUnit === 'Peg') {
        product.bottleSizeMl = newBottleSize;
      }

      window.DB.set('products', products);
      window.utils.hideModal();
      window.utils.showToast(`Item #${product.id} updated! Price: ₹${oldPrice} → ${window.utils.formatCurrency(newPrice)}`, 'success');

      // Refresh Item Master
      const mainArea = document.getElementById('main-content-area');
      if (mainArea && window.STATE.activeTab === 'itemmaster') {
        itemmasterPage.render(mainArea);
      }
    });
  },

  // Modal to register new item
  openNewItemModal: () => {
    window.app.route('inventory');
    window.utils.showToast('Use "Register New Product Profile" form in Inventory Stock.', 'info');
  },

  // Merge missing default 162-item catalog into local storage and Firebase Firestore
  syncCatalog: async () => {
    try {
      let res;
      if (window.firebaseSync && typeof window.firebaseSync.syncDefaultCatalog === 'function') {
        res = await window.firebaseSync.syncDefaultCatalog();
      } else {
        res = window.DB.ensureDefaultCatalog(true);
      }
      const mainArea = document.getElementById('main-content-area');
      if (mainArea && window.STATE.activeTab === 'itemmaster') {
        itemmasterPage.render(mainArea);
      }
      const scope = res.cloudSynced ? 'and synced to Firebase Firestore' : '(saved locally — sign in with Google to sync to cloud)';
      window.utils.showToast(`Catalog ready: ${res.total} items (${res.added} added) ${scope}.`, 'success');
    } catch (err) {
      window.utils.showToast(err.message || 'Could not sync menu catalog.', 'error');
    }
  }
};

window.itemmasterPage = itemmasterPage;
