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

            <button type="submit" class="btn btn-primary" style="margin-top: 10px;">Save Configurations</button>
          </form>
        </div>

        <!-- Right: Admin Commands & EOD -->
        <div style="display: flex; flex-direction: column; gap: 20px;">
          <!-- Diagnostics Card -->
          <div class="card" style="display: flex; flex-direction: column; gap: 12px;">
            <div class="card-header">
              <h3 class="card-title">System Diagnostics</h3>
            </div>
            <div id="cloud-diagnostics-panel" style="font-size: 0.85rem; color: var(--text-secondary); line-height: 1.5; display: flex; flex-direction: column; gap: 8px; margin-top: 10px;">
              <p><strong>Firebase Sync Status:</strong> <span id="diag-cloud-status">Checking...</span></p>
              <p><strong>Account:</strong> <span id="diag-cloud-user">Not signed in</span></p>
              <p><strong>Project ID:</strong> <span id="diag-project-id">—</span></p>
              <p><strong>Last Synced:</strong> <span id="diag-last-sync">—</span></p>
              <p><strong>Cloud Revenue Totals:</strong> <span id="diag-cloud-revenue">—</span></p>
              <p><strong>Cloud Bills &amp; Logs:</strong> <span id="diag-cloud-counts">—</span></p>
              <p id="diag-cloud-message" style="font-size: 0.78rem; color: var(--text-muted); margin: 0;"></p>
              <p><strong>Local Cache Used:</strong> ~${(JSON.stringify(localStorage).length / 1024).toFixed(2)} KB</p>
              <p><strong>Version:</strong> HotelPro Enterprise Suite v3.1 (Firebase API)</p>
            </div>

            <div style="display: flex; gap: 10px; margin-top: 4px; flex-wrap: wrap;">
              <button type="button" class="btn btn-primary" id="btn-google-signin-settings" style="flex: 1; font-weight: 600;">
                Sign in with Google
              </button>
              <button type="button" class="btn btn-outline" id="btn-test-firebase" style="flex: 1; font-weight: 600;">
                Test Connection
              </button>
              <button type="button" class="btn btn-outline" id="btn-sync-now" style="flex: 1; font-weight: 600;">
                Sync to Firebase
              </button>
              <button type="button" class="btn btn-outline" id="btn-recompute-totals" style="flex: 1; font-weight: 600;">
                Recompute Totals
              </button>
            </div>

            <div id="staff-access-section" style="display: none; margin-top: 8px; padding-top: 12px; border-top: 1px dashed var(--border);">
              <div style="font-size: 0.82rem; font-weight: 700; text-transform: uppercase; color: var(--text-secondary); margin-bottom: 6px;">Staff Cloud Access (Firebase)</div>
              <p style="font-size: 0.76rem; color: var(--text-muted); margin: 0 0 8px 0;">
                Authorize staff Google accounts using their Firebase UID to collaborate in real time.
              </p>
              <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 8px;">
                <input type="text" id="member-uid-input" placeholder="Firebase User UID">
                <input type="email" id="member-email-input" placeholder="Staff Email">
                <input type="text" id="member-name-input" placeholder="Staff Name">
                <select id="member-role-input">
                  <option value="manager">Manager</option>
                  <option value="cashier">Cashier</option>
                  <option value="kitchen">Kitchen</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
              <button type="button" class="btn btn-outline btn-full" id="btn-add-member" style="font-weight: 600; margin-bottom: 8px;">
                Authorize Staff Member
              </button>
              <div id="staff-members-list" style="display: flex; flex-direction: column; gap: 6px; font-size: 0.78rem;"></div>
            </div>
            
            <hr style="border: 0; border-top: 1px dashed var(--border); margin: 10px 0;">

            <div style="font-size: 0.82rem; font-weight: 700; text-transform: uppercase; color: var(--text-secondary);">Database Backup & Restore</div>
            <p style="font-size: 0.78rem; color: var(--text-muted); line-height: 1.4;">
              Upload your <strong>hotelpro_backup.json</strong> file to restore your entire database state.
            </p>
            <div style="display: flex; gap: 10px; align-items: center; margin-bottom: 10px;">
              <input type="file" id="backup-restore-file" accept=".json" style="display: none;">
              <button type="button" class="btn btn-outline btn-full" id="btn-trigger-restore" style="font-weight: 600; width: 100%;">
                Restore Backup File
              </button>
            </div>

            <hr style="border: 0; border-top: 1px dashed var(--border); margin: 10px 0;">

            <div style="font-size: 0.82rem; font-weight: 700; text-transform: uppercase; color: var(--text-secondary);">Administrative Maintenance</div>
            <p style="font-size: 0.78rem; color: var(--text-muted); line-height: 1.4;">
              Wipes all transactions, stock intakes, active invoices, and resets the database back to default seed records.
            </p>

            <button class="btn btn-danger btn-full" id="btn-wipe-db" style="margin-top: auto;">
              Factory Reset Database
            </button>
          </div>

          <!-- EOD Operations Card -->
          <div class="card" style="display: flex; flex-direction: column; gap: 12px;">
            <div class="card-header">
              <h3 class="card-title">End of Day (EOD) Operations</h3>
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
                <button class="btn btn-primary" id="btn-roll-eod" style="flex: 1; background: var(--warning); border: 1px solid var(--warning); font-weight: 600;">
                  Perform End of Day
                </button>
                <button class="btn btn-outline" id="btn-sync-date" style="font-weight: 600;" title="Sync with actual calendar date">
                  Sync Date
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    container.innerHTML = html;

    // Live Firebase Cloud Sync Diagnostics (textContent only — never raw HTML)
    const renderMembersList = async () => {
      const listEl = document.getElementById('staff-members-list');
      if (!listEl || !window.firebaseSync) return;
      listEl.innerHTML = '';
      try {
        const members = await window.firebaseSync.listMembers();
        if (!members.length) {
          const empty = document.createElement('div');
          empty.style.color = 'var(--text-muted)';
          empty.textContent = 'No additional staff members authorized yet.';
          listEl.appendChild(empty);
          return;
        }
        members.forEach((m) => {
          const row = document.createElement('div');
          row.style.cssText = 'display:flex;justify-content:space-between;align-items:center;padding:6px 8px;border:1px solid var(--border);border-radius:var(--radius-sm);';
          const info = document.createElement('span');
          info.textContent = `${m.name || m.email} (${m.role}) — ${m.email}`;
          const rmBtn = document.createElement('button');
          rmBtn.type = 'button';
          rmBtn.className = 'btn btn-outline btn-sm';
          rmBtn.textContent = 'Remove';
          rmBtn.addEventListener('click', async () => {
            try {
              await window.firebaseSync.removeMember(m.uid || m.id);
              utils.showToast('Staff access removed.', 'info');
              renderMembersList();
            } catch (err) {
              utils.showToast(err.message || 'Could not remove member.', 'error');
            }
          });
          row.appendChild(info);
          row.appendChild(rmBtn);
          listEl.appendChild(row);
        });
      } catch {
        /* ignore if unauthorized */
      }
    };

    const refreshCloudDiagnostics = () => {
      const statusEl = document.getElementById('diag-cloud-status');
      const userEl = document.getElementById('diag-cloud-user');
      const projEl = document.getElementById('diag-project-id');
      const lastEl = document.getElementById('diag-last-sync');
      const msgEl = document.getElementById('diag-cloud-message');
      const signInBtn = document.getElementById('btn-google-signin-settings');
      const staffSection = document.getElementById('staff-access-section');
      if (!statusEl) return;

      const status = window.firebaseSync ? window.firebaseSync.getStatus() : null;
      const appUser = window.STATE?.currentUser || null;
      const isCloudActive = Boolean(status && status.connected);
      const localTotals = window.DB && typeof window.DB.getLocalDiagnostics === 'function'
        ? (window.DB.getLocalDiagnostics() || window.DB.computeLocalDiagnostics().totals)
        : null;

      if (!status) {
        statusEl.textContent = appUser && appUser.provider === 'local'
          ? 'Demo Auto-Sync Active (Local)'
          : 'Loading Firebase SDK...';
      } else if (status.state === 'connected') {
        statusEl.textContent = 'Connected (Live Firestore Sync)';
      } else if (status.state === 'pending_approval') {
        statusEl.textContent = 'Awaiting Staff Approval';
      } else if (status.state === 'signed_out') {
        statusEl.textContent = appUser && appUser.provider === 'local'
          ? 'Demo Auto-Sync Active (Local — Sign in with Google for Cloud)'
          : 'Local Mode (Not signed in to Google)';
      } else if (status.state === 'error') {
        statusEl.textContent = 'Sync Error';
      } else {
        statusEl.textContent = status.state || 'Initializing...';
      }

      if (userEl) {
        if (status && status.user) {
          userEl.textContent = `${status.user.email} (${status.user.role || 'unassigned'} · Firebase)`;
        } else if (appUser) {
          userEl.textContent = `${appUser.name || appUser.username} (${appUser.role || 'demo'} · Demo Account)`;
        } else {
          userEl.textContent = 'Not signed in';
        }
      }
      if (projEl) projEl.textContent = status?.projectId || '—';
      if (lastEl) {
        const ts = isCloudActive
          ? (status.lastSyncAt || status.analytics?.updatedAt)
          : (localTotals?.updatedAt || status?.lastSyncAt);
        lastEl.textContent = ts ? new Date(ts).toLocaleTimeString() : '—';
      }
      if (msgEl) {
        msgEl.textContent = isCloudActive
          ? (status.message || '')
          : (appUser && appUser.provider === 'local'
            ? 'System diagnostics auto-sync locally for demo accounts across browser tabs. Sign in with Google to sync to Firebase cloud.'
            : (status?.message || ''));
      }

      const revEl = document.getElementById('diag-cloud-revenue');
      const cntEl = document.getElementById('diag-cloud-counts');
      const cloudTotals = status?.analytics || (window.firebaseSync?.getAnalyticsTotals ? window.firebaseSync.getAnalyticsTotals() : null);
      const totals = isCloudActive ? (cloudTotals || localTotals) : localTotals;
      if (revEl) {
        if (totals) {
          const rev = Number(totals.totalRevenue || 0).toFixed(2);
          const food = Number(totals.foodRevenue || 0).toFixed(2);
          const bar = Number(totals.barRevenue || 0).toFixed(2);
          const tag = isCloudActive && cloudTotals ? '' : ' [Demo Local]';
          revEl.textContent = `₹${rev} (Food ₹${food} · Bar ₹${bar})${tag}`;
        } else {
          revEl.textContent = isCloudActive ? 'Not computed yet' : '—';
        }
      }
      if (cntEl) {
        if (totals) {
          const bills = Number(totals.totalBills || 0);
          const kots = Number(totals.totalKots || 0);
          const ledger = Number(totals.totalAccountingLogs || 0);
          const inv = Number(totals.totalInventoryLogs || 0);
          const exc = Number(totals.totalExciseLogs || 0);
          cntEl.textContent = `${bills} bills · ${kots} KOTs · ${ledger} ledger · ${inv} stock · ${exc} excise`;
        } else {
          cntEl.textContent = isCloudActive ? 'Click Recompute Totals to populate' : '—';
        }
      }

      if (signInBtn) {
        signInBtn.style.display = status?.user ? 'none' : 'inline-flex';
      }
      if (staffSection) {
        const isCloudAdmin = Boolean(status?.user && status.user.role === 'admin' && status.connected);
        staffSection.style.display = isCloudAdmin ? 'block' : 'none';
        if (isCloudAdmin) renderMembersList();
      }
    };

    refreshCloudDiagnostics();
    if (window.firebaseSync && window.firebaseSync.isCloudActive && window.firebaseSync.isCloudActive()) {
      window.firebaseSync.getBackendAnalytics().then(refreshCloudDiagnostics).catch(() => {});
    }
    if (window._settingsSyncHandler) {
      window.removeEventListener('hotelpro:sync-status', window._settingsSyncHandler);
    }
    window._settingsSyncHandler = refreshCloudDiagnostics;
    window.addEventListener('hotelpro:sync-status', refreshCloudDiagnostics);

    const googleBtn = document.getElementById('btn-google-signin-settings');
    if (googleBtn) {
      googleBtn.addEventListener('click', () => {
        if (window.auth && typeof window.auth.loginWithGoogle === 'function') {
          window.auth.loginWithGoogle();
        }
      });
    }

    const testCloudBtn = document.getElementById('btn-test-firebase');
    if (testCloudBtn) {
      testCloudBtn.addEventListener('click', async () => {
        testCloudBtn.disabled = true;
        const originalText = testCloudBtn.textContent;
        testCloudBtn.textContent = 'Testing...';
        try {
          if (!window.firebaseSync) throw new Error('Firebase is still loading.');
          const result = await window.firebaseSync.testConnection();
          utils.showToast(result.message || 'Check complete.', result.ok ? 'success' : 'warning');
          refreshCloudDiagnostics();
        } catch (err) {
          utils.showToast(err.message || 'Connection test failed.', 'error');
        } finally {
          testCloudBtn.disabled = false;
          testCloudBtn.textContent = originalText;
        }
      });
    }

    const syncNowBtn = document.getElementById('btn-sync-now');
    if (syncNowBtn) {
      syncNowBtn.addEventListener('click', async () => {
        syncNowBtn.disabled = true;
        const originalText = syncNowBtn.textContent;
        syncNowBtn.textContent = 'Syncing...';
        try {
          if (window.firebaseSync && window.firebaseSync.isCloudActive && window.firebaseSync.isCloudActive()) {
            await window.firebaseSync.syncAllNow();
            utils.showToast('All hotel records synced to Firebase Firestore!', 'success');
          } else {
            const res = window.DB.syncLocalDiagnostics('manual_sync');
            utils.showToast(`Demo diagnostics synced locally (${res.totalDaysPersisted} day(s)). Sign in with Google for Firebase cloud sync.`, 'info');
          }
          refreshCloudDiagnostics();
        } catch (err) {
          utils.showToast(err.message || 'Sync failed.', 'warning');
        } finally {
          syncNowBtn.disabled = false;
          syncNowBtn.textContent = originalText;
        }
      });
    }

    const recomputeBtn = document.getElementById('btn-recompute-totals');
    if (recomputeBtn) {
      recomputeBtn.addEventListener('click', async () => {
        recomputeBtn.disabled = true;
        const originalText = recomputeBtn.textContent;
        recomputeBtn.textContent = 'Computing...';
        try {
          if (window.firebaseSync && window.firebaseSync.isCloudActive && window.firebaseSync.isCloudActive()) {
            const result = await window.firebaseSync.recomputeAnalytics('ALL');
            const days = result?.totalDaysPersisted ?? 0;
            utils.showToast(`Saved revenue totals and ${days} daily summary record(s) to Firestore!`, 'success');
          } else {
            const result = window.DB.syncLocalDiagnostics('manual_recompute');
            const days = result?.totalDaysPersisted ?? 0;
            utils.showToast(`Recomputed demo diagnostics totals and ${days} daily summary record(s)!`, 'success');
          }
          refreshCloudDiagnostics();
        } catch (err) {
          utils.showToast(err.message || 'Could not recompute analytics totals.', 'warning');
        } finally {
          recomputeBtn.disabled = false;
          recomputeBtn.textContent = originalText;
        }
      });
    }

    const addMemberBtn = document.getElementById('btn-add-member');
    if (addMemberBtn) {
      addMemberBtn.addEventListener('click', async () => {
        const uid = (document.getElementById('member-uid-input')?.value || '').trim();
        const email = (document.getElementById('member-email-input')?.value || '').trim();
        const name = (document.getElementById('member-name-input')?.value || '').trim();
        const role = document.getElementById('member-role-input')?.value || 'cashier';
        if (!uid || !email) {
          utils.showToast('Please enter both Firebase User UID and email.', 'warning');
          return;
        }
        try {
          await window.firebaseSync.addOrUpdateMember(uid, email, name || email, role);
          utils.showToast(`Authorized ${email} as ${role}!`, 'success');
          document.getElementById('member-uid-input').value = '';
          document.getElementById('member-email-input').value = '';
          document.getElementById('member-name-input').value = '';
          renderMembersList();
        } catch (err) {
          utils.showToast(err.message || 'Could not authorize staff member.', 'error');
        }
      });
    }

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
                  window.DB.triggerBackup(true);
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
