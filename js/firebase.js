/**
 * HOTEL HANS IMPERIAL & BAR — FIREBASE AUTH & REAL-TIME FIRESTORE SYNC ENGINE
 * Uses Firebase Web Modular SDK (v11.4.0 ESM) with zero-build Express hosting.
 */

import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-app.js';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut
} from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-auth.js';
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  getDocs,
  getDocFromServer,
  setDoc,
  updateDoc,
  deleteDoc,
  writeBatch,
  query,
  limit,
  onSnapshot,
  serverTimestamp
} from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-firestore.js';

const HOTEL_ID = 'main';
const BOOTSTRAP_ADMIN_EMAIL = 'rounaksute@gmail.com';
const ID_REGEX = /^[a-zA-Z0-9_\-]+$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const OperationType = {
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  LIST: 'list',
  GET: 'get',
  WRITE: 'write'
};

let app = null;
let auth = null;
let db = null;
let googleProvider = null;
let firebaseCfg = null;

let _initialized = false;
let _initPromise = null;
let _authReady = false;
let _currentUser = null;
let _activeRole = null;
let _hotelMemberActive = false;
let _cloudState = 'initializing'; // initializing | signed_out | pending_approval | connected | error
let _cloudMessage = 'Initializing Firebase...';
let _lastSyncAt = null;
let _lastError = null;
let _unsubscribers = [];
let _applyingRemote = false;
let _analyticsTotals = null;
let _rollupTimer = null;
let _rollupInFlight = false;
let _rollupPending = false;
let _catalogAutoSynced = false;
let _registeredUsersCache = [];
let _rawProfilesMap = new Map();
let _rawMembersMap = new Map();

const ROLLUP_KEYS = new Set([
  'orders',
  'accounting',
  'excise_closing',
  'kots',
  'tables',
  'inventory_logs',
  'supplier_logs'
]);

// Cache of last synced document payloads per collection (used for incremental diff writes)
const _remoteCache = {
  products: new Map(),
  tables: new Map(),
  active_orders: new Map(),
  orders: new Map(),
  kots: new Map(),
  inventory_logs: new Map(),
  accounting: new Map(),
  suppliers: new Map(),
  supplier_logs: new Map(),
  excise_closing: new Map()
};

// Track original immutable metadata so updates preserve createdBy & createdAt
const _immutableMeta = {
  orders: new Map(),
  kots: new Map(),
  inventory_logs: new Map(),
  accounting: new Map(),
  supplier_logs: new Map(),
  excise_closing: new Map()
};

function handleFirestoreError(error, operationType, path) {
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth?.currentUser?.uid || null,
      email: auth?.currentUser?.email || null,
      emailVerified: auth?.currentUser?.emailVerified ?? null,
      isAnonymous: auth?.currentUser?.isAnonymous ?? null,
      tenantId: auth?.currentUser?.tenantId || null,
      providerInfo:
        auth?.currentUser?.providerData?.map((p) => ({
          providerId: p.providerId,
          email: p.email
        })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  _lastError = errInfo.error;
  throw new Error(JSON.stringify(errInfo));
}

// =========================================================================
// Sanitization & Blueprint Validation Helpers
// =========================================================================
function safeId(raw, fallbackPrefix = 'ID') {
  const cleaned = String(raw ?? '')
    .trim()
    .replace(/[^a-zA-Z0-9_\-]/g, '-')
    .slice(0, 64);
  if (cleaned && ID_REGEX.test(cleaned)) return cleaned;
  return `${fallbackPrefix}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
}

function safeStr(raw, maxLen, fallback = '') {
  const s = String(raw ?? fallback).trim();
  return s.slice(0, maxLen);
}

function safeNonNegNum(raw, fallback = 0) {
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 0) return fallback;
  return Math.min(n, 1000000000);
}

function safeDate(raw) {
  const s = String(raw ?? '').trim().slice(0, 10);
  if (DATE_REGEX.test(s)) return s;
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function stripUndefined(obj) {
  const out = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) out[k] = v;
  }
  return out;
}

function sanitizeLineItems(items, maxItems = 150) {
  if (!Array.isArray(items)) return [];
  return items.slice(0, maxItems).map((item) => {
    if (!item || typeof item !== 'object') return {};
    const clean = {};
    for (const [k, v] of Object.entries(item)) {
      if (v === undefined) continue;
      if (typeof v === 'string') clean[k] = v.slice(0, 200);
      else if (typeof v === 'number' && Number.isFinite(v)) clean[k] = v;
      else if (typeof v === 'boolean' || v === null) clean[k] = v;
    }
    return clean;
  });
}

function canonicalHash(obj) {
  const clone = { ...obj };
  delete clone.createdAt;
  delete clone.updatedAt;
  delete clone.createdBy;
  return JSON.stringify(clone);
}

function sanitizeProduct(raw) {
  const id = safeId(raw?.id, 'P');
  const docData = {
    id,
    name: safeStr(raw?.name, 160, 'Unnamed Item'),
    category: safeStr(raw?.category, 80, 'General'),
    price: safeNonNegNum(raw?.price, 0),
    isBar: Boolean(raw?.isBar),
    stock: safeNonNegNum(raw?.stock, 0)
  };
  if (raw?.emoji != null) docData.emoji = safeStr(raw.emoji, 16);
  if (raw?.type != null) docData.type = safeStr(raw.type, 40);
  if (raw?.counterStock !== undefined) docData.counterStock = safeNonNegNum(raw.counterStock, 0);
  if (raw?.unit != null) docData.unit = safeStr(raw.unit, 40);
  if (raw?.bottleSizeMl !== undefined) docData.bottleSizeMl = safeNonNegNum(raw.bottleSizeMl, 750);
  if (raw?.pegPrice30ml !== undefined) docData.pegPrice30ml = safeNonNegNum(raw.pegPrice30ml, 0);
  if (raw?.pegPrice60ml !== undefined) docData.pegPrice60ml = safeNonNegNum(raw.pegPrice60ml, 0);
  if (raw?.pegPrice90ml !== undefined) docData.pegPrice90ml = safeNonNegNum(raw.pegPrice90ml, 0);
  if (raw?.pegPrice180ml !== undefined) docData.pegPrice180ml = safeNonNegNum(raw.pegPrice180ml, 0);
  return { id, data: docData };
}

function sanitizeTable(raw) {
  const id = safeId(raw?.id, 'T');
  const allowedStatuses = new Set(['available', 'occupied', 'payment_due', 'reserved']);
  const status = allowedStatuses.has(raw?.status) ? raw.status : 'available';
  return {
    id,
    data: {
      id,
      number: safeStr(raw?.number, 80, `Table ${id}`),
      capacity: safeNonNegNum(raw?.capacity, 4),
      status,
      waiter: safeStr(raw?.waiter, 80, ''),
      time: safeStr(raw?.time, 40, ''),
      amount: safeNonNegNum(raw?.amount, 0)
    }
  };
}

function sanitizeActiveOrder(tableKey, raw) {
  const tableId = safeId(tableKey, 'T');
  const docData = {
    tableId,
    items: sanitizeLineItems(raw?.items, 150)
  };
  if (raw?.waiter != null) docData.waiter = safeStr(raw.waiter, 80, '');
  if (raw?.comments != null) docData.comments = safeStr(raw.comments, 500, '');
  if (raw?.startTime != null) docData.startTime = safeStr(raw.startTime, 40, '');
  return { id: tableId, data: docData };
}

function sanitizeOrderBill(raw) {
  const id = safeId(raw?.id, 'INV');
  const docData = {
    id,
    tableId: safeStr(raw?.tableId, 64, ''),
    items: sanitizeLineItems(raw?.items, 200),
    subtotal: safeNonNegNum(raw?.subtotal, 0),
    tax: safeNonNegNum(raw?.tax, 0),
    total: safeNonNegNum(raw?.total, 0),
    paymentMode: safeStr(raw?.paymentMode, 40, 'Cash') || 'Cash',
    date: safeDate(raw?.date)
  };
  if (raw?.waiter != null) docData.waiter = safeStr(raw.waiter, 80, '');
  if (raw?.timestamp != null) docData.timestamp = safeStr(raw.timestamp, 40, '');
  return { id, data: docData };
}

function sanitizeKot(raw) {
  const id = safeId(raw?.id, 'KOT');
  const allowedStatuses = new Set(['pending', 'cooking', 'ready', 'dispatched', 'cancelled']);
  const status = allowedStatuses.has(raw?.status) ? raw.status : 'pending';
  const docData = {
    id,
    tableId: safeStr(raw?.tableId, 64, ''),
    status,
    items: sanitizeLineItems(raw?.items, 150),
    date: safeDate(raw?.date)
  };
  if (raw?.tableName != null) docData.tableName = safeStr(raw.tableName, 80, '');
  if (raw?.waiter != null) docData.waiter = safeStr(raw.waiter, 80, '');
  if (raw?.comments != null) docData.comments = safeStr(raw.comments, 500, '');
  if (raw?.timestamp != null) docData.timestamp = safeStr(raw.timestamp, 40, '');
  return { id, data: docData };
}

function sanitizeInventoryLog(raw) {
  const id = safeId(raw?.id, 'L');
  const docData = {
    id,
    date: safeDate(raw?.date),
    name: safeStr(raw?.name, 160, 'Item') || 'Item',
    qty: safeNonNegNum(raw?.qty, 0),
    type: safeStr(raw?.type, 40, 'in') || 'in'
  };
  if (raw?.price !== undefined) docData.price = safeNonNegNum(raw.price, 0);
  if (raw?.supplier != null) docData.supplier = safeStr(raw.supplier, 160, '');
  if (raw?.notes != null) docData.notes = safeStr(raw.notes, 300, '');
  return { id, data: docData };
}

function sanitizeAccountingEntry(raw) {
  const id = safeId(raw?.id, 'T');
  const type = raw?.type === 'debit' ? 'debit' : 'credit';
  return {
    id,
    data: {
      id,
      date: safeDate(raw?.date),
      description: safeStr(raw?.description, 300, 'Entry') || 'Entry',
      type,
      category: safeStr(raw?.category, 100, 'General') || 'General',
      amount: safeNonNegNum(raw?.amount, 0)
    }
  };
}

function sanitizeSupplier(raw) {
  const id = safeId(raw?.id, 'SUP');
  const docData = {
    id,
    name: safeStr(raw?.name, 160, 'Supplier') || 'Supplier'
  };
  if (raw?.contact != null) docData.contact = safeStr(raw.contact, 60, '');
  if (raw?.address != null) docData.address = safeStr(raw.address, 300, '');
  return { id, data: docData };
}

function sanitizeSupplierLog(raw) {
  const id = safeId(raw?.id, 'SL');
  const docData = {
    id,
    date: safeDate(raw?.date),
    supplierName: safeStr(raw?.supplierName, 160, 'Supplier') || 'Supplier',
    amount: safeNonNegNum(raw?.amount, 0)
  };
  if (raw?.supplierId != null) docData.supplierId = safeStr(raw.supplierId, 80, '');
  if (raw?.productName != null) docData.productName = safeStr(raw.productName, 160, '');
  if (raw?.qty !== undefined) docData.qty = safeNonNegNum(raw.qty, 0);
  if (raw?.type != null) docData.type = safeStr(raw.type, 40, '');
  if (raw?.notes != null) docData.notes = safeStr(raw.notes, 300, '');
  return { id, data: docData };
}

function sanitizeExciseEntry(raw) {
  const id = safeId(raw?.id, 'E');
  const qtySold = safeNonNegNum(raw?.qtySold, 0);
  const rate = safeNonNegNum(raw?.rate, 0);
  const docData = {
    id,
    date: safeDate(raw?.date),
    brandName: safeStr(raw?.brandName, 160, 'Brand') || 'Brand',
    qtySold,
    rate,
    totalSale: safeNonNegNum(raw?.totalSale, qtySold * rate)
  };
  if (raw?.brandId != null) docData.brandId = safeStr(raw.brandId, 80, '');
  return { id, data: docData };
}

const COLLECTION_CONFIG = {
  products: { sanitize: sanitizeProduct, hasCreated: false, deletableBy: ['admin', 'manager'] },
  tables: { sanitize: sanitizeTable, hasCreated: false, deletableBy: ['admin'] },
  orders: { sanitize: sanitizeOrderBill, hasCreated: true, deletableBy: ['admin'] },
  kots: { sanitize: sanitizeKot, hasCreated: true, deletableBy: ['admin'] },
  inventory_logs: { sanitize: sanitizeInventoryLog, hasCreated: true, deletableBy: ['admin'] },
  accounting: { sanitize: sanitizeAccountingEntry, hasCreated: true, deletableBy: ['admin'] },
  suppliers: { sanitize: sanitizeSupplier, hasCreated: false, deletableBy: ['admin', 'manager'] },
  supplier_logs: { sanitize: sanitizeSupplierLog, hasCreated: true, deletableBy: ['admin'] },
  excise_closing: { sanitize: sanitizeExciseEntry, hasCreated: true, deletableBy: ['admin'] }
};

function emitStatus() {
  window.dispatchEvent(
    new CustomEvent('hotelpro:sync-status', { detail: getStatus() })
  );
}

function getStatus() {
  return {
    backend: 'firebase',
    state: _cloudState,
    connected: _cloudState === 'connected',
    authReady: _authReady,
    projectId: firebaseCfg?.projectId || null,
    databaseId: firebaseCfg?.firestoreDatabaseId || null,
    hotelId: HOTEL_ID,
    user: _currentUser
      ? {
          uid: _currentUser.uid,
          email: _currentUser.email,
          name: _currentUser.displayName || _currentUser.email,
          role: _activeRole
        }
      : null,
    lastSyncAt: _lastSyncAt,
    analytics: _analyticsTotals,
    message: _cloudMessage,
    error: _lastError
  };
}

function isCloudReadyForWrite() {
  return Boolean(_initialized && db && _currentUser && _hotelMemberActive && _activeRole);
}

// =========================================================================
// Authenticated /api Backend Client (Vercel Serverless & Express)
// =========================================================================
async function apiFetch(path, options = {}) {
  await ensureInitialized();
  if (!_currentUser) {
    throw new Error('Sign in with Google to call the Firebase backend API.');
  }
  const idToken = await _currentUser.getIdToken();
  const headers = {
    Authorization: `Bearer ${idToken}`,
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...(options.headers || {})
  };
  const resp = await fetch(path, {
    ...options,
    headers
  });
  let payload = null;
  try {
    payload = await resp.json();
  } catch {
    payload = null;
  }
  if (!resp.ok) {
    throw new Error(payload?.error || `Backend API error (${resp.status}).`);
  }
  return payload;
}

async function getBackendAnalytics(date = null) {
  const qs = date ? `?date=${encodeURIComponent(date)}` : '';
  const result = await apiFetch(`/api/analytics${qs}`, { method: 'GET' });
  if (result?.totals) {
    _analyticsTotals = result.totals;
    emitStatus();
  }
  return result;
}

function getAnalyticsTotals() {
  return _analyticsTotals;
}

async function recomputeAnalytics(targetDate = null) {
  if (!isCloudReadyForWrite()) {
    throw new Error('Sign in with an authorized Google account to recompute totals.');
  }
  const canRollup = _activeRole === 'admin' || _activeRole === 'manager' || _activeRole === 'cashier';
  if (!canRollup) return null;

  const isFullRebuild = targetDate === 'ALL';
  const result = await apiFetch(isFullRebuild ? '/api/summary' : '/api/analytics', {
    method: 'POST',
    body: JSON.stringify(isFullRebuild ? {} : (targetDate ? { date: targetDate } : {}))
  });
  if (result?.totals) {
    _analyticsTotals = result.totals;
    _lastSyncAt = new Date().toISOString();
    emitStatus();
  }
  return result;
}

function scheduleRollupSync() {
  if (!isCloudReadyForWrite()) return;
  const canRollup = _activeRole === 'admin' || _activeRole === 'manager' || _activeRole === 'cashier';
  if (!canRollup) return;

  if (_rollupTimer) clearTimeout(_rollupTimer);
  _rollupTimer = setTimeout(async () => {
    _rollupTimer = null;
    if (_rollupInFlight) {
      _rollupPending = true;
      return;
    }
    _rollupInFlight = true;
    try {
      await recomputeAnalytics(null);
    } catch (err) {
      console.warn('Background analytics rollup skipped:', err?.message || err);
    } finally {
      _rollupInFlight = false;
      if (_rollupPending) {
        _rollupPending = false;
        scheduleRollupSync();
      }
    }
  }, 1200);
}

async function logActivity(action, entityType, entityId, summary, amount = null) {
  if (!isCloudReadyForWrite()) return null;
  const cleanDate = safeDate(window.utils?.getBusinessDate?.());
  const payload = {
    action: safeStr(action, 64, 'activity'),
    entityType: safeStr(entityType, 64, 'system'),
    entityId: safeStr(entityId, 80, ''),
    summary: safeStr(summary, 400, 'Activity recorded'),
    date: cleanDate
  };
  if (amount !== null && amount !== undefined && Number.isFinite(Number(amount)) && Number(amount) >= 0) {
    payload.amount = safeNonNegNum(amount, 0);
  }

  try {
    return await apiFetch('/api/logs', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  } catch (apiErr) {
    // Fallback direct write so immutable audit logs still persist if API route is offline
    try {
      const id = safeId(`LOG-${Date.now()}-${Math.floor(Math.random() * 10000)}`, 'LOG');
      const docData = {
        id,
        ...payload,
        actorUid: _currentUser.uid,
        actorEmail: safeStr(_currentUser.email, 200, ''),
        actorRole: safeStr(_activeRole, 40, 'staff'),
        createdAt: serverTimestamp()
      };
      await setDoc(doc(db, 'hotels', HOTEL_ID, 'audit_logs', id), docData);
      return { ok: true, log: docData };
    } catch (fallbackErr) {
      console.warn('Audit log write skipped:', fallbackErr?.message || apiErr?.message);
      return null;
    }
  }
}

async function getAuditLogs(maxLimit = 50) {
  if (!isCloudReadyForWrite()) return [];
  const safeLimit = Math.max(1, Math.min(Number(maxLimit) || 50, 200));
  const result = await apiFetch(`/api/logs?limit=${safeLimit}`, { method: 'GET' });
  return Array.isArray(result?.logs) ? result.logs : [];
}

function stopListeners() {
  if (_rollupTimer) {
    clearTimeout(_rollupTimer);
    _rollupTimer = null;
  }
  _rollupPending = false;
  _catalogAutoSynced = false;
  _registeredUsersCache = [];
  _rawProfilesMap.clear();
  _rawMembersMap.clear();
  while (_unsubscribers.length > 0) {
    const unsub = _unsubscribers.pop();
    try {
      unsub();
    } catch {
      /* ignore */
    }
  }
}

function refreshActiveUi() {
  try {
    const activeTab = window.STATE?.activeTab;
    const container = document.getElementById('main-content-area');
    if (container && activeTab) {
      if (activeTab === 'kitchen' && window.kitchenPage) window.kitchenPage.render(container);
      else if (activeTab === 'tables' && window.tablesPage) window.tablesPage.render(container);
      else if (activeTab === 'dashboard' && window.dashboardPage) window.dashboardPage.render(container);
      else if (activeTab === 'billing' && window.billingPage && window.STATE.managerBillingSubTab === 'active') {
        window.billingPage.renderActiveOrders();
      } else if (activeTab === 'reports' && window.reportsPage) window.reportsPage.render(container);
      else if (activeTab === 'accounting' && window.accountingPage) window.accountingPage.render(container);
      else if (activeTab === 'inventory' && window.inventoryPage) window.inventoryPage.render(container);
      else if (activeTab === 'excise' && window.excisePage) window.excisePage.render(container);
      else if (activeTab === 'supplier' && window.supplierPage) window.supplierPage.render(container);
      else if (activeTab === 'itemmaster' && window.itemmasterPage) window.itemmasterPage.render(container);
      else if (activeTab === 'roles' && window.rolesPage) window.rolesPage.render(container);
    }
    if (window.app && typeof window.app.renderSidebar === 'function') {
      window.app.renderSidebar();
    }
    window.dispatchEvent(new CustomEvent('hotelpro:data-synced'));
  } catch (err) {
    console.warn('UI refresh after Firebase sync failed:', err);
  }
}

function writeLocalSilently(key, value) {
  _applyingRemote = true;
  try {
    localStorage.setItem(`hotelpro_${key}`, JSON.stringify(value));
  } finally {
    _applyingRemote = false;
  }
}

// =========================================================================
// Startup Connection Check (canonical getDocFromServer pattern)
// =========================================================================
async function testConnection() {
  await ensureInitialized();
  const path = 'test/connection';
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return {
      ok: true,
      state: _cloudState === 'connected' ? 'connected' : 'reachable',
      message: 'Connected to Firebase Firestore.'
    };
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.includes('the client is offline')) {
      _cloudMessage = 'Client is offline. Please check your Firebase configuration or internet connection.';
      return { ok: false, state: 'offline', message: _cloudMessage };
    }
    if (msg.includes('Missing or insufficient permissions')) {
      // Server responded and enforced security rules (expected before sign-in)
      return {
        ok: Boolean(!_currentUser),
        state: _currentUser ? 'permission_denied' : 'signed_out',
        message: _currentUser
          ? 'Signed-in account needs staff access in Settings → Staff Cloud Access.'
          : 'Firebase is reachable. Sign in with Google to sync your hotel data.'
      };
    }
    handleFirestoreError(error, OperationType.GET, path);
  }
}

// =========================================================================
// User Profile & Hotel Membership Bootstrap
// =========================================================================
function isBootstrappedAdmin(user) {
  return Boolean(
    user &&
      user.emailVerified &&
      String(user.email || '').toLowerCase() === BOOTSTRAP_ADMIN_EMAIL
  );
}

async function resolveUserAndMembership(user) {
  const userPath = `users/${user.uid}`;
  const isBootstrap = isBootstrappedAdmin(user);

  // 1. Ensure private /users/{uid} profile exists (never self-escalates role)
  try {
    const userSnap = await getDoc(doc(db, 'users', user.uid));
    if (!userSnap.exists()) {
      await setDoc(doc(db, 'users', user.uid), {
        uid: user.uid,
        email: safeStr(user.email, 200),
        displayName: safeStr(user.displayName || user.email, 120, 'Staff User'),
        role: isBootstrap ? 'admin' : 'staff',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, userPath);
  }

  // 2. Check global admin marker or bootstrapped admin email
  let role = null;
  if (isBootstrap) {
    role = 'admin';
  } else {
    try {
      const adminSnap = await getDoc(doc(db, 'admins', user.uid));
      if (adminSnap.exists()) {
        role = 'admin';
      }
    } catch {
      /* not an admin */
    }
  }

  // 3. Check hotel membership if not global admin
  if (!role) {
    const memberDocPath = `hotels/${HOTEL_ID}/members/${user.uid}`;
    try {
      const memberSnap = await getDoc(doc(db, 'hotels', HOTEL_ID, 'members', user.uid));
      if (memberSnap.exists() && memberSnap.data().active === true) {
        role = memberSnap.data().role;
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, memberDocPath);
    }
  }

  if (!role) {
    _activeRole = null;
    _hotelMemberActive = false;
    _cloudState = 'pending_approval';
    _cloudMessage = 'Your access request is still pending. An admin must approve your account in Rights and Roles before you can access the portal.';
    // Keep portal strictly locked while pending approval
    window.STATE.currentUser = null;
    window.DB?.set('session_user', null, true);
    if (window.auth?.checkSession) window.auth.checkSession();
    emitStatus();
    return false;
  }

  _activeRole = role;
  _hotelMemberActive = true;

  // 4. Ensure root /hotels/{hotelId} document exists when admin signs in
  if (role === 'admin') {
    const hotelPath = `hotels/${HOTEL_ID}`;
    try {
      const hotelSnap = await getDoc(doc(db, 'hotels', HOTEL_ID));
      if (!hotelSnap.exists()) {
        const localSettings = window.DB?.get('hotel_settings', {}) || {};
        const bDate = window.utils?.getBusinessDate?.() || safeDate(null);
        await setDoc(doc(db, 'hotels', HOTEL_ID), {
          hotelName: safeStr(localSettings.hotelName, 160, 'Hotel Hans Imperial & Bar'),
          address: safeStr(localSettings.address, 300, 'Vadala Road, Dhangaon, Paithan'),
          gstin: safeStr(localSettings.gstin, 40, '27AGRPP4249H1ZU'),
          phone: safeStr(localSettings.phone, 30, '7057514444'),
          serviceCharge: safeNonNegNum(localSettings.serviceCharge, 5),
          businessDate: safeDate(bDate),
          ownerUid: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, hotelPath);
    }
  }

  return true;
}

// =========================================================================
// Live Real-Time Listeners (Bounded & Role-Gated)
// =========================================================================
function startLiveListeners() {
  stopListeners();
  if (!isCloudReadyForWrite()) return;

  const canManage = _activeRole === 'admin' || _activeRole === 'manager';
  const canCashier = canManage || _activeRole === 'cashier';

  // Hotel profile & business date
  const hotelRef = doc(db, 'hotels', HOTEL_ID);
  _unsubscribers.push(
    onSnapshot(
      hotelRef,
      (snap) => {
        if (!snap.exists()) return;
        const d = snap.data();
        const settings = {
          hotelName: d.hotelName || 'Hotel Hans Imperial & Bar',
          address: d.address || '',
          gstin: d.gstin || '',
          phone: d.phone || '',
          serviceCharge: Number(d.serviceCharge ?? 5)
        };
        writeLocalSilently('hotel_settings', settings);
        if (d.businessDate) writeLocalSilently('business_date', d.businessDate);
        _lastSyncAt = new Date().toISOString();
        refreshActiveUi();
      },
      (err) => handleFirestoreError(err, OperationType.GET, `hotels/${HOTEL_ID}`)
    )
  );

  // Live persisted KPI & revenue totals rollup listener
  if (canCashier) {
    const totalsRef = doc(db, 'hotels', HOTEL_ID, 'analytics', 'totals');
    _unsubscribers.push(
      onSnapshot(
        totalsRef,
        (snap) => {
          if (snap.exists()) {
            _analyticsTotals = snap.data();
            emitStatus();
          }
        },
        (err) => {
          console.warn('Analytics totals listener paused:', err?.message || err);
        }
      )
    );
  }

  // Live new sign-ups & access requests watcher for Admins
  if (_activeRole === 'admin') {
    const rebuildMergedUsers = () => {
      const merged = new Map();
      _rawProfilesMap.forEach((p, uid) => {
        const email = String(p.email || '').trim().toLowerCase();
        const isBootstrap = email === BOOTSTRAP_ADMIN_EMAIL;
        merged.set(uid, {
          uid,
          email,
          name: p.displayName || email || uid,
          profileRole: p.role || 'staff',
          memberRole: isBootstrap ? 'admin' : null,
          role: isBootstrap ? 'admin' : (p.role || 'staff'),
          active: isBootstrap,
          authorized: isBootstrap,
          isBootstrapAdmin: isBootstrap,
          hasProfile: true,
          updatedAt: p.updatedAt || p.createdAt || null
        });
      });
      _rawMembersMap.forEach((m, uid) => {
        const cur = merged.get(uid);
        const email = String(m.email || cur?.email || '').trim().toLowerCase();
        const isBootstrap = email === BOOTSTRAP_ADMIN_EMAIL;
        merged.set(uid, {
          uid,
          email,
          name: m.name || cur?.name || email || uid,
          profileRole: cur?.profileRole || m.role || 'cashier',
          memberRole: m.role || 'cashier',
          role: isBootstrap ? 'admin' : (m.role || 'cashier'),
          active: isBootstrap ? true : Boolean(m.active),
          authorized: isBootstrap ? true : Boolean(m.active),
          isBootstrapAdmin: isBootstrap,
          hasProfile: Boolean(cur?.hasProfile),
          updatedAt: m.updatedAt || cur?.updatedAt || m.createdAt || null
        });
      });
      _registeredUsersCache = Array.from(merged.values()).sort((a, b) => {
        if (a.isBootstrapAdmin !== b.isBootstrapAdmin) return a.isBootstrapAdmin ? -1 : 1;
        if (a.authorized !== b.authorized) return a.authorized ? 1 : -1;
        return String(a.name || a.email).localeCompare(String(b.name || b.email));
      });
      window.dispatchEvent(new CustomEvent('hotelpro:users-updated', { detail: _registeredUsersCache }));
    };

    _unsubscribers.push(
      onSnapshot(
        query(collection(db, 'users'), limit(300)),
        (snap) => {
          _rawProfilesMap.clear();
          snap.forEach((d) => _rawProfilesMap.set(d.id, d.data()));
          rebuildMergedUsers();
        },
        (err) => {
          console.warn('Users directory listener error:', err?.message || err);
        }
      )
    );

    _unsubscribers.push(
      onSnapshot(
        query(collection(db, 'hotels', HOTEL_ID, 'members'), limit(300)),
        (snap) => {
          _rawMembersMap.clear();
          snap.forEach((d) => _rawMembersMap.set(d.id, d.data()));
          rebuildMergedUsers();
        },
        (err) => {
          console.warn('Members directory listener error:', err?.message || err);
        }
      )
    );
  }

  // Determine which collections this role is allowed to read
  const collectionsToWatch = ['products', 'tables', 'active_orders', 'kots'];
  if (canCashier) {
    collectionsToWatch.push('orders', 'accounting', 'excise_closing');
  }
  if (canManage) {
    collectionsToWatch.push('inventory_logs', 'suppliers', 'supplier_logs');
  }

  for (const colName of collectionsToWatch) {
    const colPath = `hotels/${HOTEL_ID}/${colName}`;
    const q = query(collection(db, 'hotels', HOTEL_ID, colName), limit(500));
    _unsubscribers.push(
      onSnapshot(
        q,
        (snapshot) => {
          if (colName === 'active_orders') {
            const activeObj = {};
            _remoteCache.active_orders.clear();
            snapshot.forEach((d) => {
              const raw = d.data();
              const clean = {
                tableId: d.id,
                waiter: raw.waiter || '',
                comments: raw.comments || '',
                startTime: raw.startTime || '',
                items: Array.isArray(raw.items) ? raw.items : []
              };
              activeObj[d.id] = clean;
              _remoteCache.active_orders.set(d.id, canonicalHash(sanitizeActiveOrder(d.id, clean).data));
            });
            writeLocalSilently('active_orders', activeObj);
          } else {
            const list = [];
            _remoteCache[colName].clear();
            if (_immutableMeta[colName]) _immutableMeta[colName].clear();
            const cfg = COLLECTION_CONFIG[colName];

            snapshot.forEach((d) => {
              const raw = d.data();
              const { id, data } = cfg.sanitize({ ...raw, id: d.id });
              // Keep numeric table IDs compatible with existing billing.js / tables.js lookups,
              // and attach createdAtMs on orders for accurate chronological sorting
              let localRow =
                colName === 'tables' && /^\d+$/.test(id)
                  ? { ...data, id: Number(id) }
                  : data;
              if (colName === 'orders') {
                const createdAtMs =
                  typeof raw?.createdAt?.toMillis === 'function'
                    ? raw.createdAt.toMillis()
                    : Number.isFinite(Number(raw?.createdAt?.seconds))
                      ? Number(raw.createdAt.seconds) * 1000
                      : null;
                if (Number.isFinite(createdAtMs)) {
                  localRow = { ...localRow, createdAtMs };
                }
              }
              list.push(localRow);
              _remoteCache[colName].set(id, canonicalHash(data));
              if (cfg.hasCreated && raw.createdBy && raw.createdAt) {
                _immutableMeta[colName].set(id, {
                  createdBy: raw.createdBy,
                  createdAt: raw.createdAt
                });
              }
            });

            // Keep tables in numeric order and settled bills in chronological order (earliest -> latest)
            const orderedList = colName === 'tables' && typeof window.sortTables === 'function'
              ? window.sortTables(list)
              : colName === 'orders' && typeof window.sortOrders === 'function'
                ? window.sortOrders(list)
                : list;

            // Only replace local seed list if Firestore has docs (or for transaction logs)
            const isSeededMaster = colName === 'products' || colName === 'tables' || colName === 'suppliers';
            if (orderedList.length > 0 || !isSeededMaster) {
              writeLocalSilently(colName, orderedList);
            }

            // Always keep the universal 162-item menu present for every login & role
            if (colName === 'products' && Array.isArray(window.DEFAULT_CATALOG) && window.DEFAULT_CATALOG.length > 0) {
              const missing = window.DEFAULT_CATALOG.filter((tpl) => !_remoteCache.products.has(String(tpl.id)));
              if (missing.length > 0) {
                const merged = [...list];
                missing.forEach((tpl) => merged.push({ ...tpl }));
                writeLocalSilently('products', merged);

                // Persist missing universal items into Firestore once per admin/manager session
                if (canManage && !_catalogAutoSynced) {
                  _catalogAutoSynced = true;
                  apiFetch('/api/menu', { method: 'POST' })
                    .catch(() => syncKey('products', merged))
                    .then(() => {
                      logActivity('catalog_seeded', 'products', HOTEL_ID, `Synced ${missing.length} universal menu item(s) to Firestore`);
                    })
                    .catch((err) => {
                      _catalogAutoSynced = false;
                      console.warn('Catalog auto-sync skipped:', err?.message || err);
                    });
                }
              } else {
                _catalogAutoSynced = true;
              }
            }
          }

          _cloudState = 'connected';
          _cloudMessage = `Live Firebase sync active (${firebaseCfg?.projectId})`;
          _lastSyncAt = new Date().toISOString();
          emitStatus();
          refreshActiveUi();
        },
        (err) => handleFirestoreError(err, OperationType.LIST, colPath)
      )
    );
  }
}

// =========================================================================
// Incremental Batched Writes (Only Changed/Added/Removed Docs)
// =========================================================================
async function commitOperations(ops) {
  if (!ops.length) return 0;
  let committed = 0;
  const CHUNK_SIZE = 400;
  for (let i = 0; i < ops.length; i += CHUNK_SIZE) {
    const batch = writeBatch(db);
    const slice = ops.slice(i, i + CHUNK_SIZE);
    for (const op of slice) {
      if (op.type === 'set') batch.set(op.ref, op.data);
      else if (op.type === 'update') batch.update(op.ref, op.data);
      else if (op.type === 'delete') batch.delete(op.ref);
    }
    try {
      await batch.commit();
      committed += slice.length;
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, slice[0]?.path || `hotels/${HOTEL_ID}`);
    }
  }
  _lastSyncAt = new Date().toISOString();
  return committed;
}

async function syncKey(key, value) {
  if (_applyingRemote || !isCloudReadyForWrite()) return;

  if (key === 'hotel_settings' || key === 'business_date') {
    const canManage = _activeRole === 'admin' || _activeRole === 'manager';
    if (!canManage) return;
    const settings = key === 'hotel_settings' ? (value || {}) : (window.DB?.get('hotel_settings', {}) || {});
    const bDate = key === 'business_date' ? safeDate(value) : safeDate(window.utils?.getBusinessDate?.());
    const ref = doc(db, 'hotels', HOTEL_ID);
    try {
      await updateDoc(ref, {
        hotelName: safeStr(settings.hotelName, 160, 'Hotel Hans Imperial & Bar'),
        address: safeStr(settings.address, 300, ''),
        gstin: safeStr(settings.gstin, 40, ''),
        phone: safeStr(settings.phone, 30, ''),
        serviceCharge: safeNonNegNum(settings.serviceCharge, 5),
        businessDate: bDate,
        updatedAt: serverTimestamp()
      });
      _lastSyncAt = new Date().toISOString();
      emitStatus();
      logActivity(
        key === 'business_date' ? 'business_date_changed' : 'settings_updated',
        'settings',
        HOTEL_ID,
        key === 'business_date'
          ? `Business date updated to ${bDate}`
          : `Establishment profile updated (${safeStr(settings.hotelName, 80, 'Hotel')})`
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `hotels/${HOTEL_ID}`);
    }
    return;
  }

  if (key === 'active_orders') {
    const canCashier = _activeRole === 'admin' || _activeRole === 'manager' || _activeRole === 'cashier';
    if (!canCashier) return;
    const nextObj = value && typeof value === 'object' ? value : {};
    const ops = [];
    const seen = new Set();

    for (const [tableKey, orderObj] of Object.entries(nextObj)) {
      if (!orderObj || typeof orderObj !== 'object') continue;
      const { id, data } = sanitizeActiveOrder(tableKey, orderObj);
      seen.add(id);
      const hash = canonicalHash(data);
      if (_remoteCache.active_orders.get(id) === hash) continue;
      const ref = doc(db, 'hotels', HOTEL_ID, 'active_orders', id);
      ops.push({
        type: 'set',
        ref,
        path: `hotels/${HOTEL_ID}/active_orders/${id}`,
        data: { ...data, updatedAt: serverTimestamp() }
      });
      _remoteCache.active_orders.set(id, hash);
    }

    for (const existingId of Array.from(_remoteCache.active_orders.keys())) {
      if (!seen.has(existingId)) {
        ops.push({
          type: 'delete',
          ref: doc(db, 'hotels', HOTEL_ID, 'active_orders', existingId),
          path: `hotels/${HOTEL_ID}/active_orders/${existingId}`
        });
        _remoteCache.active_orders.delete(existingId);
      }
    }

    await commitOperations(ops);
    emitStatus();
    return;
  }

  const cfg = COLLECTION_CONFIG[key];
  if (!cfg || !Array.isArray(value)) return;

  const ops = [];
  const seen = new Set();
  const cache = _remoteCache[key];

  for (const row of value) {
    if (!row || typeof row !== 'object') continue;
    const { id, data } = cfg.sanitize(row);
    seen.add(id);
    const hash = canonicalHash(data);
    const existed = cache.has(id);
    if (existed && cache.get(id) === hash) continue;

    // Enforce role-aware minimal write ops
    if (key === 'kots' && existed && _activeRole === 'kitchen') {
      const ref = doc(db, 'hotels', HOTEL_ID, key, id);
      ops.push({
        type: 'update',
        ref,
        path: `hotels/${HOTEL_ID}/${key}/${id}`,
        data: { status: data.status, updatedAt: serverTimestamp() }
      });
    } else if (key === 'tables' && existed && _activeRole === 'cashier') {
      const ref = doc(db, 'hotels', HOTEL_ID, key, id);
      ops.push({
        type: 'update',
        ref,
        path: `hotels/${HOTEL_ID}/${key}/${id}`,
        data: {
          status: data.status,
          waiter: data.waiter,
          time: data.time,
          amount: data.amount,
          updatedAt: serverTimestamp()
        }
      });
    } else if (key === 'products' && existed && _activeRole === 'cashier') {
      const ref = doc(db, 'hotels', HOTEL_ID, key, id);
      ops.push({
        type: 'update',
        ref,
        path: `hotels/${HOTEL_ID}/${key}/${id}`,
        data: stripUndefined({
          stock: data.stock,
          counterStock: data.counterStock,
          updatedAt: serverTimestamp()
        })
      });
    } else if (existed && cfg.hasCreated) {
      // Immutable records (orders, accounting, etc.) are admin-editable only
      if (_activeRole !== 'admin' && key !== 'kots') continue;
      const ref = doc(db, 'hotels', HOTEL_ID, key, id);
      const updatePayload = { ...data, updatedAt: serverTimestamp() };
      delete updatePayload.id;
      if (key === 'kots') {
        delete updatePayload.tableId;
        delete updatePayload.date;
        if (_activeRole !== 'admin') {
          delete updatePayload.timestamp;
        }
      }
      ops.push({
        type: 'update',
        ref,
        path: `hotels/${HOTEL_ID}/${key}/${id}`,
        data: updatePayload
      });
    } else {
      // Create or master-data upsert
      const ref = doc(db, 'hotels', HOTEL_ID, key, id);
      const payload = { ...data, updatedAt: serverTimestamp() };
      if (cfg.hasCreated) {
        const priorMeta = _immutableMeta[key]?.get(id);
        payload.createdBy = priorMeta?.createdBy || _currentUser.uid;
        payload.createdAt = priorMeta?.createdAt || serverTimestamp();
      }
      ops.push({
        type: 'set',
        ref,
        path: `hotels/${HOTEL_ID}/${key}/${id}`,
        data: payload
      });
    }

    cache.set(id, hash);
  }

  // Handle deletes only for roles authorized to delete in this collection
  if (cfg.deletableBy.includes(_activeRole)) {
    for (const existingId of Array.from(cache.keys())) {
      if (!seen.has(existingId)) {
        ops.push({
          type: 'delete',
          ref: doc(db, 'hotels', HOTEL_ID, key, existingId),
          path: `hotels/${HOTEL_ID}/${key}/${existingId}`
        });
        cache.delete(existingId);
      }
    }
  }

  const committed = await commitOperations(ops);
  emitStatus();

  if (committed > 0) {
    if (ROLLUP_KEYS.has(key)) {
      scheduleRollupSync();
    }
    const loggedKeys = new Set(['orders', 'accounting', 'excise_closing', 'inventory_logs', 'supplier_logs', 'kots']);
    if (loggedKeys.has(key)) {
      logActivity(
        `${key}_synced`,
        key,
        HOTEL_ID,
        `Synced ${committed} change(s) in ${key.replace('_', ' ')}`
      );
    }
  }
}

async function syncAllNow() {
  await ensureInitialized();
  if (!isCloudReadyForWrite()) {
    throw new Error('Sign in with an authorized Google account to sync with Firebase.');
  }

  let totalOps = 0;
  const keys = [
    'hotel_settings',
    'business_date',
    'products',
    'tables',
    'active_orders',
    'orders',
    'kots',
    'inventory_logs',
    'accounting',
    'suppliers',
    'supplier_logs',
    'excise_closing'
  ];

  for (const key of keys) {
    const val = window.DB?.get(key, null);
    if (val === null || val === undefined) continue;
    try {
      await syncKey(key, val);
      totalOps += 1;
    } catch (err) {
      console.warn(`Sync skipped for ${key}:`, err.message);
    }
  }

  let rollup = null;
  const canRollup = _activeRole === 'admin' || _activeRole === 'manager' || _activeRole === 'cashier';
  if (canRollup) {
    try {
      rollup = await recomputeAnalytics('ALL');
    } catch (err) {
      console.warn('Analytics summary rebuild skipped during sync:', err?.message || err);
    }
  }

  await logActivity(
    'full_sync',
    'system',
    HOTEL_ID,
    `Full cloud sync completed (${totalOps} collections${rollup ? `, revenue ${rollup.totals?.totalRevenue?.toFixed?.(2) ?? 0}` : ''})`,
    rollup?.totals?.totalRevenue ?? null
  );

  _lastSyncAt = new Date().toISOString();
  emitStatus();
  return { ok: true, syncedKeys: totalOps, analytics: rollup?.totals || _analyticsTotals, lastSyncAt: _lastSyncAt };
}

// =========================================================================
// Admin Team Member Management
// =========================================================================
async function listMembers() {
  await ensureInitialized();
  if (!isCloudReadyForWrite() || (_activeRole !== 'admin' && _activeRole !== 'manager')) {
    return [];
  }
  const colPath = `hotels/${HOTEL_ID}/members`;
  try {
    const snap = await getDocs(query(collection(db, 'hotels', HOTEL_ID, 'members'), limit(100)));
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, colPath);
  }
}

async function addOrUpdateMember(uid, email, name, role) {
  await ensureInitialized();
  if (_activeRole !== 'admin') {
    throw new Error('Only the hotel admin can manage staff access.');
  }
  const cleanUid = safeId(uid, '');
  if (!cleanUid || !ID_REGEX.test(cleanUid)) {
    throw new Error('Please enter a valid Firebase User UID.');
  }
  const cleanRole = ['admin', 'manager', 'cashier', 'kitchen'].includes(role) ? role : 'cashier';
  const ref = doc(db, 'hotels', HOTEL_ID, 'members', cleanUid);
  const path = `hotels/${HOTEL_ID}/members/${cleanUid}`;
  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, {
        email: safeStr(email, 200),
        name: safeStr(name, 120, email),
        role: cleanRole,
        active: true,
        updatedAt: serverTimestamp()
      });
    } else {
      await setDoc(ref, {
        uid: cleanUid,
        email: safeStr(email, 200),
        name: safeStr(name, 120, email),
        role: cleanRole,
        active: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    }
    logActivity('member_updated', 'member', cleanUid, `Authorized ${email} as ${cleanRole}`);
    return { ok: true, uid: cleanUid, role: cleanRole };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

async function removeMember(uid) {
  await ensureInitialized();
  if (_activeRole !== 'admin') {
    throw new Error('Only the hotel admin can remove staff access.');
  }
  const cleanUid = safeId(uid, '');
  const path = `hotels/${HOTEL_ID}/members/${cleanUid}`;
  try {
    await deleteDoc(doc(db, 'hotels', HOTEL_ID, 'members', cleanUid));
    logActivity('member_removed', 'member', cleanUid, `Removed staff access for UID ${cleanUid}`);
    return { ok: true };
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// =========================================================================
// Initialization & Auth Lifecycle
// =========================================================================
function enterAuthorizedPortal(user, role) {
  _activeRole = role;
  _hotelMemberActive = true;
  _cloudState = 'connected';
  _cloudMessage = `Live Firebase sync active (${firebaseCfg?.projectId})`;

  window.STATE.currentUser = {
    uid: user.uid,
    username: user.email,
    email: user.email,
    role,
    name: user.displayName || user.email,
    provider: 'firebase'
  };
  window.DB?.set('session_user', window.STATE.currentUser, true);

  if (role === 'kitchen') window.STATE.activeTab = 'kitchen';
  else if (role === 'cashier') window.STATE.activeTab = 'billing';
  else if (!window.STATE.activeTab) window.STATE.activeTab = 'dashboard';

  if (window.auth?.checkSession) window.auth.checkSession();
  if (window.app?.init) window.app.init();

  emitStatus();
  startLiveListeners();
}

function watchPendingApproval(user) {
  stopListeners();
  if (!user || !db) return;
  const memberRef = doc(db, 'hotels', HOTEL_ID, 'members', user.uid);
  _unsubscribers.push(
    onSnapshot(
      memberRef,
      async (snap) => {
        if (snap.exists() && snap.data().active === true && snap.data().role) {
          const approvedRole = snap.data().role;
          if (window.utils?.showToast) {
            window.utils.showToast(`Your access has been approved as ${approvedRole.toUpperCase()}! Opening portal...`, 'success');
          }
          enterAuthorizedPortal(user, approvedRole);
        }
      },
      () => {
        /* ignore transient rule/offline errors while waiting */
      }
    )
  );
}

async function checkApprovalNow() {
  await ensureInitialized();
  if (!_currentUser) {
    return { allowed: false, state: 'signed_out', message: 'Please sign in with Google first.' };
  }
  const allowed = await resolveUserAndMembership(_currentUser);
  if (allowed) {
    enterAuthorizedPortal(_currentUser, _activeRole);
    return { allowed: true, state: 'connected', role: _activeRole, message: `Approved as ${_activeRole.toUpperCase()}!` };
  }
  watchPendingApproval(_currentUser);
  return { allowed: false, state: _cloudState, message: _cloudMessage };
}

async function ensureInitialized() {
  if (_initialized) return;
  if (_initPromise) return _initPromise;

  _initPromise = (async () => {
    const res = await fetch('/firebase-applet-config.json');
    if (!res.ok) {
      throw new Error('Could not load firebase-applet-config.json');
    }
    firebaseCfg = await res.json();
    app = initializeApp(firebaseCfg);
    // CRITICAL: Always pass firestoreDatabaseId explicitly
    db = getFirestore(app, firebaseCfg.firestoreDatabaseId);
    auth = getAuth(app);
    googleProvider = new GoogleAuthProvider();
    googleProvider.setCustomParameters({ prompt: 'select_account' });
    _initialized = true;

    onAuthStateChanged(auth, async (user) => {
      _authReady = true;
      _currentUser = user;
      stopListeners();

      if (!user) {
        _activeRole = null;
        _hotelMemberActive = false;
        _cloudState = 'signed_out';
        _cloudMessage = 'Sign in with Google to enable live Firebase multi-device sync.';
        emitStatus();
        return;
      }

      try {
        const allowed = await resolveUserAndMembership(user);
        if (!allowed) {
          watchPendingApproval(user);
          return;
        }
        enterAuthorizedPortal(user, _activeRole);
      } catch (err) {
        _cloudState = 'error';
        _cloudMessage = err.message || 'Firebase setup error.';
        emitStatus();
      }
    });

    // Startup connectivity check (non-blocking)
    testConnection().catch(() => {});
  })();

  return _initPromise;
}

async function signInWithGoogle() {
  await ensureInitialized();
  const result = await signInWithPopup(auth, googleProvider);
  const user = result.user;
  _currentUser = user;
  const allowed = await resolveUserAndMembership(user);
  if (!allowed) {
    watchPendingApproval(user);
    return {
      user,
      allowed: false,
      state: 'pending_approval',
      message: _cloudMessage
    };
  }
  enterAuthorizedPortal(user, _activeRole);
  return {
    user,
    allowed: true,
    state: 'connected',
    role: _activeRole,
    message: `Signed in as ${user.email} (${_activeRole.toUpperCase()}).`
  };
}

async function signOut() {
  stopListeners();
  if (auth) {
    await firebaseSignOut(auth);
  }
}

async function syncDefaultCatalog() {
  const localRes = window.DB?.ensureDefaultCatalog
    ? window.DB.ensureDefaultCatalog(true)
    : { total: 0, added: 0, updated: 0, products: [] };
  if (isCloudReadyForWrite() && (_activeRole === 'admin' || _activeRole === 'manager')) {
    await syncKey('products', localRes.products);
    _catalogAutoSynced = true;
    await logActivity('catalog_synced', 'products', HOTEL_ID, `Synced full ${localRes.total}-item catalog to Firestore (${localRes.added} added)`);
    return { ...localRes, cloudSynced: true };
  }
  return { ...localRes, cloudSynced: false };
}

async function listRegisteredUsers() {
  await ensureInitialized();
  if (!isCloudReadyForWrite() || _activeRole !== 'admin') {
    throw new Error('Only the hotel admin can view registered platform users.');
  }
  try {
    const res = await apiFetch('/api/users', { method: 'GET' });
    return Array.isArray(res?.users) ? res.users : [];
  } catch {
    // Direct Firestore fallback enforcing isAdmin() security rules
    const [profilesSnap, membersSnap] = await Promise.all([
      getDocs(query(collection(db, 'users'), limit(300))),
      getDocs(query(collection(db, 'hotels', HOTEL_ID, 'members'), limit(300)))
    ]);
    const map = new Map();
    profilesSnap.forEach((d) => {
      const p = d.data();
      const email = String(p.email || '').toLowerCase();
      const isBootstrap = email === BOOTSTRAP_ADMIN_EMAIL;
      map.set(d.id, {
        uid: d.id,
        email,
        name: p.displayName || email || d.id,
        role: isBootstrap ? 'admin' : (p.role || 'staff'),
        active: isBootstrap,
        authorized: isBootstrap,
        isBootstrapAdmin: isBootstrap,
        hasProfile: true
      });
    });
    membersSnap.forEach((d) => {
      const m = d.data();
      const cur = map.get(d.id);
      const email = String(m.email || cur?.email || '').toLowerCase();
      const isBootstrap = email === BOOTSTRAP_ADMIN_EMAIL;
      map.set(d.id, {
        uid: d.id,
        email,
        name: m.name || cur?.name || email || d.id,
        role: isBootstrap ? 'admin' : (m.role || 'cashier'),
        active: isBootstrap ? true : Boolean(m.active),
        authorized: isBootstrap ? true : Boolean(m.active),
        isBootstrapAdmin: isBootstrap,
        hasProfile: Boolean(cur?.hasProfile)
      });
    });
    return Array.from(map.values());
  }
}

async function assignUserRole({ action = 'assign', uid, email, name, role, active = true }) {
  await ensureInitialized();
  if (!isCloudReadyForWrite() || _activeRole !== 'admin') {
    throw new Error('Only the hotel admin can assign or modify user roles.');
  }
  try {
    return await apiFetch('/api/users', {
      method: 'POST',
      body: JSON.stringify({ action, uid, email, name, role, active })
    });
  } catch {
    if (action === 'remove') {
      return await removeMember(uid);
    }
    const res = await addOrUpdateMember(uid, email, name, role);
    try {
      const uRef = doc(db, 'users', safeId(uid, ''));
      const uSnap = await getDoc(uRef);
      if (uSnap.exists()) {
        await updateDoc(uRef, {
          role: ['admin', 'manager', 'cashier', 'kitchen', 'staff'].includes(role) ? role : 'staff',
          updatedAt: serverTimestamp()
        });
      }
    } catch {
      /* ignore optional profile mirror failure */
    }
    return res;
  }
}

function getCachedRegisteredUsers() {
  return _registeredUsersCache;
}

window.firebaseSync = {
  init: ensureInitialized,
  signInWithGoogle,
  checkApprovalNow,
  signOut,
  testConnection,
  syncKey,
  syncAllNow,
  syncDefaultCatalog,
  listRegisteredUsers,
  getCachedRegisteredUsers,
  assignUserRole,
  apiFetch,
  recomputeAnalytics,
  getBackendAnalytics,
  getAnalyticsTotals,
  getAuditLogs,
  logActivity,
  listMembers,
  addOrUpdateMember,
  removeMember,
  getStatus,
  isCloudActive: isCloudReadyForWrite,
  OperationType,
  handleFirestoreError
};

// Boot Firebase right away in browser
ensureInitialized().catch((err) => {
  _cloudState = 'error';
  _cloudMessage = err.message || 'Failed to initialize Firebase.';
  emitStatus();
});
