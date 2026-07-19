/**
 * HOTELPRO SYSTEM SETTINGS
 */

const settingsPage = {
  render: (container) => {
    // Read or default setting variables
    const settings = window.DB.get('hotel_settings', {
      hotelName: 'Hotel Hans Imperial & Bar',
      address: 'Vadala Road, Dhangaon, Paithan',
      gstin: '27AGRPP4249H1ZU',
      serviceCharge: 5
    });
    const currentBusinessDate = window.utils.getBusinessDate();

    const html = `
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px; flex-wrap: wrap;">
        <!-- Left: Hotel Profile configuration -->
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">Establishment Profile</h3>
          </div>
          <form id="settings-profile-form" style="display: flex; flex-direction: column; gap: 12px; margin-top: 10px;">
            <div class="form-group">
              <label for="set-name">Hotel/Bar Name</label>
              <input type="text" id="set-name" required value="${settings.hotelName}">
            </div>

            <div class="form-group">
              <label for="set-address">Address</label>
              <input type="text" id="set-address" required value="${settings.address}">
            </div>

            <div class="form-row">
              <div class="form-group">
                <label for="set-gstin">GSTIN (Registration No)</label>
                <input type="text" id="set-gstin" required value="${settings.gstin}">
              </div>
              <div class="form-group">
                <label for="set-sc">Service Charge (%)</label>
                <input type="number" id="set-sc" min="0" max="25" required value="${settings.serviceCharge}">
              </div>
            </div>

            <div class="form-group">
              <label for="set-backup-path">Backup Folder Path (Absolute Directory)</label>
              <input type="text" id="set-backup-path" placeholder="e.g. C:\MyBackups (Defaults to Desktop if empty or invalid)" value="${settings.backupPath || ''}">
            </div>

            <button type="submit" class="btn btn-primary" style="margin-top: 10px;">💾 Save Configurations</button>
          </form>
        </div>

        <!-- Right: Admin Commands & EOD -->
        <div style="display: flex; flex-direction: column; gap: 20px;">
          <!-- Diagnostics Card -->
          <div class="card" style="display: flex; flex-direction: column; gap: 12px;">
            <div class="card-header">
              <h3 class="card-title">System Diagnostics</h3>
            </div>
            <div style="font-size: 0.85rem; color: var(--text-secondary); line-height: 1.5; display: flex; flex-direction: column; gap: 8px; margin-top: 10px;">
              <p><strong>Database Status:</strong> Connected (Local Storage Mode)</p>
              <p><strong>Storage Utilized:</strong> ~${(JSON.stringify(localStorage).length / 1024).toFixed(2)} KB</p>
              <p><strong>Version:</strong> HotelPro Enterprise Suite v2.4.1</p>
            </div>
            
            <hr style="border: 0; border-top: 1px dashed var(--border); margin: 10px 0;">

            <div style="font-size: 0.82rem; font-weight: 700; text-transform: uppercase; color: var(--text-secondary);">Database Backup & Restore</div>
            <p style="font-size: 0.78rem; color: var(--text-muted); line-height: 1.4;">
              Upload your <strong>hotelpro_backup.json</strong> file to restore your entire database state.
            </p>
            <div style="display: flex; gap: 10px; align-items: center; margin-bottom: 10px;">
              <input type="file" id="backup-restore-file" accept=".json" style="display: none;">
              <button type="button" class="btn btn-outline btn-full" id="btn-trigger-restore" style="font-weight: 600; width: 100%;">
                📥 Restore Backup File
              </button>
            </div>

            <hr style="border: 0; border-top: 1px dashed var(--border); margin: 10px 0;">

            <div style="font-size: 0.82rem; font-weight: 700; text-transform: uppercase; color: var(--text-secondary);">Administrative Maintenance</div>
            <p style="font-size: 0.78rem; color: var(--text-muted); line-height: 1.4;">
              Wipes all transactions, stock intakes, active invoices, and resets the database back to default seed records.
            </p>

            <button class="btn btn-danger btn-full" id="btn-wipe-db" style="margin-top: auto;">
              🗑️ Factory Reset Database
            </button>
          </div>

          <!-- EOD Operations Card -->
          <div class="card" style="display: flex; flex-direction: column; gap: 12px;">
            <div class="card-header">
              <h3 class="card-title">☀️ End of Day (EOD) Operations</h3>
            </div>
            <div style="margin-top: 10px; display: flex; flex-direction: column; gap: 12px;">
              <div style="background: var(--bg-secondary); border: 1px solid var(--border); padding: 12px; border-radius: var(--radius-sm); display: flex; justify-content: space-between; align-items: center;">
                <div>
                  <div style="font-size: 0.78rem; text-transform: uppercase; color: var(--text-muted); font-weight: 700; letter-spacing: 0.05em;">Current Business Date</div>
                  <div id="display-business-date" style="font-size: 1.25rem; font-weight: 800; color: var(--primary); margin-top: 4px;">${currentBusinessDate}</div>
                </div>
                <span class="badge badge-success" style="padding: 6px 12px; font-weight: 600;">ACTIVE</span>
              </div>
              
              <p style="font-size: 0.78rem; color: var(--text-muted); line-height: 1.4; margin: 0;">
                Performing EOD closes all sales for the current business date and rolls the system to the next calendar day.
              </p>

              <div style="display: flex; gap: 10px; margin-top: 8px;">
                <button class="btn btn-primary" id="btn-roll-eod" style="flex: 1; background: linear-gradient(135deg, #f59e0b, #d97706); border: none; font-weight: 600;">
                  ☀️ Perform End of Day
                </button>
                <button class="btn btn-outline" id="btn-sync-date" style="font-weight: 600;" title="Sync with actual calendar date">
                  🔄 Sync Date
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    container.innerHTML = html;

    // Save settings handler
    const form = document.getElementById('settings-profile-form');
    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const hotelName = document.getElementById('set-name').value;
        const address = document.getElementById('set-address').value;
        const gstin = document.getElementById('set-gstin').value;
        const serviceCharge = parseInt(document.getElementById('set-sc').value);
        const backupPath = document.getElementById('set-backup-path').value.trim();

        window.DB.set('hotel_settings', { hotelName, address, gstin, serviceCharge, backupPath });
        utils.showToast('Establishment settings updated successfully!', 'success');
        if (window.app && typeof window.app.renderSidebar === 'function') {
          window.app.renderSidebar();
        }
      });
    }

    // Factory reset database
    document.getElementById('btn-wipe-db').addEventListener('click', () => {
      utils.confirm(
        'FACTORY RESET DATABASE?',
        'This will erase all custom transactions, stock intakes, active KOT tickets, and reset everything back to the default seed. This action cannot be undone!',
        () => {
          // Clear localStorage keys
          localStorage.removeItem('hotelpro_seeded');
          localStorage.removeItem('hotelpro_seeded_v3');
          localStorage.removeItem('hotelpro_seeded_v4');
          localStorage.removeItem('hotelpro_users');
          localStorage.removeItem('hotelpro_products');
          localStorage.removeItem('hotelpro_tables');
          localStorage.removeItem('hotelpro_orders');
          localStorage.removeItem('hotelpro_active_orders');
          localStorage.removeItem('hotelpro_kots');
          localStorage.removeItem('hotelpro_inventory_logs');
          localStorage.removeItem('hotelpro_accounting');
          localStorage.removeItem('hotelpro_excise_closing');
          localStorage.removeItem('hotelpro_hotel_settings');
          localStorage.removeItem('hotelpro_session_user');
          localStorage.removeItem('hotelpro_business_date');

          utils.showToast('Database wiped. Re-initializing...', 'info');

          // Hard reload page to reseed
          setTimeout(() => {
            window.location.reload();
          }, 1000);
        }
      );
    });

    // Roll EOD handler
    const rollBtn = document.getElementById('btn-roll-eod');
    if (rollBtn) {
      rollBtn.addEventListener('click', () => {
        const currentBDate = window.utils.getBusinessDate();
        utils.confirm(
          'Perform End of Day (EOD)?',
          `Are you sure you want to close the current business day (${currentBDate}) and roll the system to the next day? All subsequent sales will be logged under the next business day.`,
          () => {
            const current = new Date(currentBDate);
            current.setDate(current.getDate() + 1);
            const nextDayStr = window.utils.getLocalDateStr(current);
            
            window.DB.set('business_date', nextDayStr);
            utils.showToast(`End of Day performed! New Business Date: ${nextDayStr}`, 'success');
            
            // Re-render settings page
            settingsPage.render(container);
          }
        );
      });
    }

    // Sync Date handler
    const syncBtn = document.getElementById('btn-sync-date');
    if (syncBtn) {
      syncBtn.addEventListener('click', () => {
        const todayStr = window.utils.getLocalDateStr();
        utils.confirm(
          'Sync with Calendar Date?',
          `Are you sure you want to reset the business date back to today's physical calendar date (${todayStr})?`,
          () => {
            window.DB.set('business_date', todayStr);
            utils.showToast(`Business date synchronized to calendar date: ${todayStr}`, 'success');
            
            // Re-render settings page
            settingsPage.render(container);
          }
        );
      });
    }

    // Restore Backup handlers
    const triggerRestoreBtn = document.getElementById('btn-trigger-restore');
    const restoreFileInput = document.getElementById('backup-restore-file');
    
    if (triggerRestoreBtn && restoreFileInput) {
      triggerRestoreBtn.addEventListener('click', () => {
        restoreFileInput.click();
      });

      restoreFileInput.addEventListener('change', (event) => {
        const file = event.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
          try {
            const data = JSON.parse(e.target.result);
            if (!data || typeof data !== 'object' || Array.isArray(data)) {
              throw new Error('Invalid backup file format. Must be a JSON object.');
            }

            // A quick check to see if it looks like our backup
            if (!data.users && !data.products && !data.seeded) {
              throw new Error('Invalid backup file content. No database keys found.');
            }

            utils.confirm(
              'RESTORE DATABASE BACKUP?',
              'This will overwrite your entire database with the contents of the backup file. The page will reload after restoration.',
              () => {
                console.log('Restoration confirmed. Starting backup restoration...');
                // Clear all existing hotelpro_ keys
                const keysToRemove = [];
                for (let i = 0; i < localStorage.length; i++) {
                  const key = localStorage.key(i);
                  if (key && key.startsWith('hotelpro_')) {
                    keysToRemove.push(key);
                  }
                }
                console.log('Keys to remove:', keysToRemove);
                keysToRemove.forEach(k => localStorage.removeItem(k));

                // Write the new keys
                Object.keys(data).forEach(cleanKey => {
                  const storageKey = `hotelpro_${cleanKey}`;
                  const valueStr = JSON.stringify(data[cleanKey]);
                  console.log('Writing key:', storageKey, 'Value length:', valueStr.length);
                  localStorage.setItem(storageKey, valueStr);
                });

                // Clear the input value so the same file can be uploaded again if needed
                restoreFileInput.value = '';

                utils.showToast('Database restored successfully! Reloading...', 'success');

                // Trigger a backup call to the backend server to make sure server.py matches the restored state
                if (window.DB && typeof window.DB.triggerBackup === 'function') {
                  window.DB.triggerBackup();
                }

                console.log('Restoration complete. Scheduling page reload in 1s.');
                setTimeout(() => {
                  window.location.reload();
                }, 1000);
              }
            );
          } catch (err) {
            utils.showToast(err.message || 'Failed to parse backup file.', 'error');
            restoreFileInput.value = '';
          }
        };
        reader.readAsText(file);
      });
    }
  }
};

window.settingsPage = settingsPage;
