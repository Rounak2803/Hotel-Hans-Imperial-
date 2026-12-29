/**
 * Shared Firebase ID Token verification & Firestore v1 REST API helper.
 * Compatible with both Vercel Serverless Functions (/api/*.js) and Express (server.js).
 * Zero firebase-admin or private service-account secrets: forwards the caller's
 * verified Firebase ID token so firestore.rules is enforced on every backend request.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ID_REGEX = /^[a-zA-Z0-9_\-]+$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const BOOTSTRAP_ADMIN_EMAIL = 'rounaksute@gmail.com';
const MAX_NUM = 1000000000;
const MIN_SIGNED_NUM = -1000000000;

let _cachedConfig = null;

export function getFirebaseConfig() {
  if (_cachedConfig) return _cachedConfig;
  const candidates = [
    path.resolve(__dirname, '..', '..', 'firebase-applet-config.json'),
    path.resolve(process.cwd(), 'firebase-applet-config.json')
  ];
  for (const cfgPath of candidates) {
    try {
      if (fs.existsSync(cfgPath)) {
        const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf-8'));
        _cachedConfig = {
          apiKey: String(parsed.apiKey || '').trim(),
          projectId: String(parsed.projectId || '').trim(),
          firestoreDatabaseId: String(parsed.firestoreDatabaseId || '(default)').trim(),
          authDomain: String(parsed.authDomain || '').trim()
        };
        return _cachedConfig;
      }
    } catch {
      /* try next candidate */
    }
  }
  _cachedConfig = {
    apiKey: String(process.env.FIREBASE_API_KEY || '').trim(),
    projectId: String(process.env.FIREBASE_PROJECT_ID || '').trim(),
    firestoreDatabaseId: String(process.env.FIREBASE_DATABASE_ID || '(default)').trim(),
    authDomain: String(process.env.FIREBASE_AUTH_DOMAIN || '').trim()
  };
  return _cachedConfig;
}

export function getDefaultHotelId() {
  const raw = String(process.env.HOTEL_ID || 'main').trim();
  return isValidId(raw) ? raw : 'main';
}

export function isValidId(val) {
  return typeof val === 'string' && val.length >= 1 && val.length <= 128 && ID_REGEX.test(val);
}

export function isValidDate(val) {
  return typeof val === 'string' && val.length === 10 && DATE_REGEX.test(val);
}

export function safeId(raw, fallbackPrefix = 'ID') {
  const cleaned = String(raw ?? '')
    .trim()
    .replace(/[^a-zA-Z0-9_\-]/g, '-')
    .slice(0, 64);
  if (cleaned && isValidId(cleaned)) return cleaned;
  return `${fallbackPrefix}-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
}

export function safeStr(raw, maxLen, fallback = '') {
  return String(raw ?? fallback).trim().slice(0, maxLen);
}

export function safeNonNegNum(raw, fallback = 0) {
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 0) return fallback;
  return Math.min(Math.round(n * 100) / 100, MAX_NUM);
}

export function safeSignedNum(raw, fallback = 0) {
  const n = Number(raw);
  if (!Number.isFinite(n)) return fallback;
  const rounded = Math.round(n * 100) / 100;
  return Math.max(MIN_SIGNED_NUM, Math.min(MAX_NUM, rounded));
}

export function safeDate(raw) {
  const s = String(raw ?? '').trim().slice(0, 10);
  if (isValidDate(s)) return s;
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function sanitizeLineItems(items, maxItems = 150) {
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

// =========================================================================
// HTTP Request/Response Helpers
// =========================================================================
export function sendJson(res, statusCode, payload) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.end(JSON.stringify(payload));
}

export function getQueryParams(req) {
  if (req.query && typeof req.query === 'object') {
    return req.query;
  }
  try {
    const url = new URL(req.url || '/', 'http://localhost');
    const out = {};
    for (const [k, v] of url.searchParams.entries()) {
      out[k] = v;
    }
    return out;
  } catch {
    return {};
  }
}

export async function readJsonBody(req, maxBytes = 1024 * 1024) {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
    return req.body;
  }
  if (typeof req.body === 'string') {
    return req.body.trim() ? JSON.parse(req.body) : {};
  }
  return await new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(Object.assign(new Error('Request payload too large.'), { statusCode: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf-8').trim();
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(Object.assign(new Error('Invalid JSON body.'), { statusCode: 400 }));
      }
    });
    req.on('error', reject);
  });
}

export function extractBearerToken(req) {
  const header = String(req.headers?.authorization || req.headers?.Authorization || '').trim();
  if (!header.toLowerCase().startsWith('bearer ')) return null;
  const token = header.slice(7).trim();
  return token && token.length <= 4096 ? token : null;
}

export function resolveHotelId(req) {
  const query = getQueryParams(req);
  const candidate = String(query.hotelId || req.headers?.['x-hotel-id'] || getDefaultHotelId()).trim();
  return isValidId(candidate) ? candidate : getDefaultHotelId();
}

export function handleApiError(res, err, fallbackMessage = 'Backend request failed.') {
  const status = Number(err?.statusCode) || 500;
  const message = status < 500
    ? (err?.message || fallbackMessage)
    : (err?.publicMessage || fallbackMessage);
  if (status >= 500) {
    console.error('[api-error]', err?.message || err);
  }
  sendJson(res, status, { error: message });
}

// =========================================================================
// Firebase ID Token Verification (via Identity Toolkit REST API)
// =========================================================================
export async function requireVerifiedUser(req) {
  const idToken = extractBearerToken(req);
  if (!idToken) {
    throw Object.assign(new Error('Missing Authorization Bearer token.'), { statusCode: 401 });
  }

  const cfg = getFirebaseConfig();
  if (!cfg.apiKey || !cfg.projectId) {
    throw Object.assign(new Error('Firebase configuration is missing on the server.'), { statusCode: 500 });
  }

  const resp = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(cfg.apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken })
    }
  );

  if (!resp.ok) {
    throw Object.assign(new Error('Invalid or expired Firebase ID token.'), { statusCode: 401 });
  }

  const data = await resp.json();
  const user = Array.isArray(data?.users) ? data.users[0] : null;
  if (!user || !user.localId) {
    throw Object.assign(new Error('Could not verify Firebase user session.'), { statusCode: 401 });
  }
  if (!user.emailVerified) {
    throw Object.assign(new Error('Verified email address is required.'), { statusCode: 403 });
  }

  return {
    idToken,
    uid: String(user.localId),
    email: String(user.email || '').trim().toLowerCase(),
    displayName: String(user.displayName || user.email || 'Staff User').trim(),
    emailVerified: Boolean(user.emailVerified)
  };
}

export async function resolveUserRole(user, hotelId) {
  if (user.emailVerified && user.email === BOOTSTRAP_ADMIN_EMAIL) {
    return 'admin';
  }
  const adminDoc = await getDocument(`admins/${user.uid}`, user.idToken);
  if (adminDoc) return 'admin';

  const memberDoc = await getDocument(`hotels/${hotelId}/members/${user.uid}`, user.idToken);
  if (memberDoc && memberDoc.active === true && typeof memberDoc.role === 'string') {
    return memberDoc.role;
  }
  return 'staff';
}

// =========================================================================
// Firestore v1 REST API Encoding / Decoding
// =========================================================================
function dbBasePath() {
  const cfg = getFirebaseConfig();
  return `projects/${encodeURIComponent(cfg.projectId)}/databases/${encodeURIComponent(cfg.firestoreDatabaseId)}/documents`;
}

function rawDbBasePath() {
  const cfg = getFirebaseConfig();
  return `projects/${cfg.projectId}/databases/${cfg.firestoreDatabaseId}/documents`;
}

function encodeDocPath(docPath) {
  return String(docPath)
    .split('/')
    .filter(Boolean)
    .map((seg) => encodeURIComponent(seg))
    .join('/');
}

export function toFsValue(value) {
  if (value === null || value === undefined) return { nullValue: null };
  if (typeof value === 'boolean') return { booleanValue: value };
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return { doubleValue: 0 };
    if (Number.isInteger(value) && Math.abs(value) <= Number.MAX_SAFE_INTEGER) {
      return { integerValue: String(value) };
    }
    return { doubleValue: value };
  }
  if (typeof value === 'string') return { stringValue: value };
  if (value instanceof Date) return { timestampValue: value.toISOString() };
  if (Array.isArray(value)) {
    return { arrayValue: { values: value.map((item) => toFsValue(item)) } };
  }
  if (typeof value === 'object') {
    const fields = {};
    for (const [k, v] of Object.entries(value)) {
      if (v !== undefined) fields[k] = toFsValue(v);
    }
    return { mapValue: { fields } };
  }
  return { stringValue: String(value) };
}

export function encodeFields(obj) {
  const fields = {};
  for (const [k, v] of Object.entries(obj || {})) {
    if (v !== undefined) {
      fields[k] = toFsValue(v);
    }
  }
  return fields;
}

export function fromFsValue(fsVal) {
  if (!fsVal || typeof fsVal !== 'object') return null;
  if ('nullValue' in fsVal) return null;
  if ('booleanValue' in fsVal) return Boolean(fsVal.booleanValue);
  if ('integerValue' in fsVal) return Number(fsVal.integerValue);
  if ('doubleValue' in fsVal) return Number(fsVal.doubleValue);
  if ('stringValue' in fsVal) return fsVal.stringValue;
  if ('timestampValue' in fsVal) return fsVal.timestampValue;
  if ('referenceValue' in fsVal) return fsVal.referenceValue;
  if ('arrayValue' in fsVal) {
    const vals = fsVal.arrayValue?.values;
    return Array.isArray(vals) ? vals.map((item) => fromFsValue(item)) : [];
  }
  if ('mapValue' in fsVal) {
    const out = {};
    const fields = fsVal.mapValue?.fields || {};
    for (const [k, v] of Object.entries(fields)) {
      out[k] = fromFsValue(v);
    }
    return out;
  }
  return null;
}

export function decodeDoc(doc) {
  if (!doc || !doc.name) return null;
  const parts = doc.name.split('/');
  const id = parts[parts.length - 1];
  const out = { _docId: id };
  const fields = doc.fields || {};
  for (const [k, v] of Object.entries(fields)) {
    out[k] = fromFsValue(v);
  }
  if (!out.id) out.id = id;
  return out;
}

function mapFirestoreHttpError(status, bodyText) {
  let msg = 'Firestore request failed.';
  try {
    const parsed = JSON.parse(bodyText);
    if (parsed?.error?.message) msg = parsed.error.message;
  } catch {
    /* ignore */
  }
  if (status === 401) return Object.assign(new Error(msg), { statusCode: 401 });
  if (status === 403) return Object.assign(new Error('Permission denied by Firestore security rules.'), { statusCode: 403 });
  if (status === 404) return Object.assign(new Error('Requested Firestore document was not found.'), { statusCode: 404 });
  if (status === 400) return Object.assign(new Error(msg), { statusCode: 400 });
  return Object.assign(new Error(msg), { statusCode: status || 500, publicMessage: 'Firestore service temporarily unavailable.' });
}

export async function getDocument(docPath, idToken) {
  const url = `https://firestore.googleapis.com/v1/${dbBasePath()}/${encodeDocPath(docPath)}`;
  const resp = await fetch(url, {
    method: 'GET',
    headers: { Authorization: `Bearer ${idToken}` }
  });
  if (resp.status === 404) return null;
  if (!resp.ok) {
    throw mapFirestoreHttpError(resp.status, await resp.text());
  }
  return decodeDoc(await resp.json());
}

export async function listDocuments(colPath, idToken, { pageSize = 300, maxDocs = 1000 } = {}) {
  const docs = [];
  let pageToken = '';
  const safePageSize = Math.max(1, Math.min(pageSize, 300));
  const encodedCol = encodeDocPath(colPath);

  while (docs.length < maxDocs) {
    const params = new URLSearchParams({ pageSize: String(safePageSize) });
    if (pageToken) params.set('pageToken', pageToken);
    const url = `https://firestore.googleapis.com/v1/${dbBasePath()}/${encodedCol}?${params.toString()}`;
    const resp = await fetch(url, {
      method: 'GET',
      headers: { Authorization: `Bearer ${idToken}` }
    });
    if (resp.status === 404) return [];
    if (!resp.ok) {
      throw mapFirestoreHttpError(resp.status, await resp.text());
    }
    const payload = await resp.json();
    const list = Array.isArray(payload.documents) ? payload.documents : [];
    for (const d of list) {
      const decoded = decodeDoc(d);
      if (decoded) docs.push(decoded);
      if (docs.length >= maxDocs) break;
    }
    if (!payload.nextPageToken || list.length === 0) break;
    pageToken = payload.nextPageToken;
  }

  return docs;
}

export function buildSetWrite(docPath, data, requestTimeFields = []) {
  const write = {
    update: {
      name: `${rawDbBasePath()}/${docPath}`,
      fields: encodeFields(data)
    }
  };
  if (requestTimeFields.length > 0) {
    write.updateTransforms = requestTimeFields.map((fieldPath) => ({
      fieldPath,
      setToServerValue: 'REQUEST_TIME'
    }));
  }
  return write;
}

export function buildUpdateWrite(docPath, data, requestTimeFields = []) {
  const fieldPaths = Object.keys(data || {});
  const write = {
    update: {
      name: `${rawDbBasePath()}/${docPath}`,
      fields: encodeFields(data)
    },
    updateMask: {
      fieldPaths
    }
  };
  if (requestTimeFields.length > 0) {
    write.updateTransforms = requestTimeFields.map((fieldPath) => ({
      fieldPath,
      setToServerValue: 'REQUEST_TIME'
    }));
  }
  return write;
}

export function buildDeleteWrite(docPath) {
  return {
    delete: `${rawDbBasePath()}/${docPath}`
  };
}

export async function commitWrites(writes, idToken) {
  if (!Array.isArray(writes) || writes.length === 0) return { writeCount: 0 };
  const url = `https://firestore.googleapis.com/v1/${dbBasePath()}:commit`;
  const CHUNK_SIZE = 400;
  let committed = 0;

  for (let i = 0; i < writes.length; i += CHUNK_SIZE) {
    const chunk = writes.slice(i, i + CHUNK_SIZE);
    const resp = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${idToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ writes: chunk })
    });
    if (!resp.ok) {
      throw mapFirestoreHttpError(resp.status, await resp.text());
    }
    committed += chunk.length;
  }

  return { writeCount: committed };
}

// =========================================================================
// Revenue, Billing, Ledger & Daily Summary Rollup Engine
// =========================================================================
function emptyDayBucket(dateStr) {
  return {
    date: dateStr,
    totalRevenue: 0,
    foodRevenue: 0,
    barRevenue: 0,
    totalSubtotal: 0,
    totalTax: 0,
    billCount: 0,
    avgBillValue: 0,
    cashTotal: 0,
    upiTotal: 0,
    cardTotal: 0,
    otherTotal: 0,
    expenseTotal: 0,
    creditTotal: 0,
    netCashFlow: 0,
    exciseTotal: 0,
    kotCount: 0
  };
}

function splitFoodAndBarRevenue(order) {
  const total = safeNonNegNum(order?.total, 0);
  const items = Array.isArray(order?.items) ? order.items : [];
  if (!items.length) {
    return { food: total, bar: 0 };
  }

  let rawFood = 0;
  let rawBar = 0;
  for (const item of items) {
    if (!item || typeof item !== 'object') continue;
    const lineAmount = safeNonNegNum(item.price, 0) * safeNonNegNum(item.qty ?? 1, 0);
    if (item.isBar) rawBar += lineAmount;
    else rawFood += lineAmount;
  }

  const rawSum = rawFood + rawBar;
  if (rawSum <= 0) {
    return { food: total, bar: 0 };
  }

  // Scale proportionally so foodRevenue + barRevenue matches order.total including tax/charges
  const barShare = total * (rawBar / rawSum);
  const bar = safeNonNegNum(barShare, 0);
  const food = safeNonNegNum(Math.max(0, total - bar), 0);
  return { food, bar };
}

function classifyPaymentMode(mode) {
  const m = String(mode || '').toLowerCase();
  if (m.includes('cash')) return 'cash';
  if (m.includes('upi') || m.includes('gpay') || m.includes('phonepe') || m.includes('paytm') || m.includes('qr')) return 'upi';
  if (m.includes('card') || m.includes('pos') || m.includes('credit') || m.includes('debit')) return 'card';
  return 'other';
}

export function computeAllAnalytics({
  orders = [],
  accounting = [],
  excise = [],
  kots = [],
  tables = [],
  inventoryLogs = [],
  supplierLogs = [],
  updatedBy = 'system'
}) {
  const dayMap = new Map();
  const ensureDay = (rawDate) => {
    const d = safeDate(rawDate);
    if (!dayMap.has(d)) dayMap.set(d, emptyDayBucket(d));
    return dayMap.get(d);
  };

  let totalRevenue = 0;
  let foodRevenue = 0;
  let barRevenue = 0;
  let totalSubtotal = 0;
  let totalTax = 0;
  let cashTotal = 0;
  let upiTotal = 0;
  let cardTotal = 0;
  let otherTotal = 0;
  let lastBillId = '';
  let lastBusinessDate = '';

  for (const order of orders) {
    const d = ensureDay(order?.date);
    const total = safeNonNegNum(order?.total, 0);
    const subtotal = safeNonNegNum(order?.subtotal, total);
    const tax = safeNonNegNum(order?.tax, 0);
    const { food, bar } = splitFoodAndBarRevenue(order);
    const bucket = classifyPaymentMode(order?.paymentMode);

    totalRevenue += total;
    foodRevenue += food;
    barRevenue += bar;
    totalSubtotal += subtotal;
    totalTax += tax;

    d.totalRevenue += total;
    d.foodRevenue += food;
    d.barRevenue += bar;
    d.totalSubtotal += subtotal;
    d.totalTax += tax;
    d.billCount += 1;

    if (bucket === 'cash') { cashTotal += total; d.cashTotal += total; }
    else if (bucket === 'upi') { upiTotal += total; d.upiTotal += total; }
    else if (bucket === 'card') { cardTotal += total; d.cardTotal += total; }
    else { otherTotal += total; d.otherTotal += total; }

    const bDate = safeDate(order?.date);
    if (!lastBusinessDate || bDate >= lastBusinessDate) {
      lastBusinessDate = bDate;
      lastBillId = safeStr(order?.id || order?._docId, 80, lastBillId);
    }
  }

  let totalExpenses = 0;
  let totalCredits = 0;
  for (const entry of accounting) {
    const d = ensureDay(entry?.date);
    const amount = safeNonNegNum(entry?.amount, 0);
    if (entry?.type === 'debit') {
      totalExpenses += amount;
      d.expenseTotal += amount;
    } else {
      totalCredits += amount;
      d.creditTotal += amount;
    }
  }

  let totalExciseSale = 0;
  for (const entry of excise) {
    const d = ensureDay(entry?.date);
    const sale = safeNonNegNum(entry?.totalSale, 0);
    totalExciseSale += sale;
    d.exciseTotal += sale;
  }

  let pendingKotCount = 0;
  for (const kot of kots) {
    const d = ensureDay(kot?.date);
    d.kotCount += 1;
    if (kot?.status === 'pending' || kot?.status === 'cooking' || kot?.status === 'ready') {
      pendingKotCount += 1;
    }
  }

  const occupiedTableCount = tables.filter((t) => t?.status === 'occupied' || t?.status === 'payment_due').length;

  const totalBills = orders.length;
  const avgBillValue = totalBills > 0 ? totalRevenue / totalBills : 0;
  const netBalance = totalCredits - totalExpenses;

  const totals = {
    totalRevenue: safeNonNegNum(totalRevenue),
    foodRevenue: safeNonNegNum(foodRevenue),
    barRevenue: safeNonNegNum(barRevenue),
    totalSubtotal: safeNonNegNum(totalSubtotal),
    totalTax: safeNonNegNum(totalTax),
    totalBills: safeNonNegNum(totalBills),
    avgBillValue: safeNonNegNum(avgBillValue),
    cashTotal: safeNonNegNum(cashTotal),
    upiTotal: safeNonNegNum(upiTotal),
    cardTotal: safeNonNegNum(cardTotal),
    otherTotal: safeNonNegNum(otherTotal),
    totalExpenses: safeNonNegNum(totalExpenses),
    totalCredits: safeNonNegNum(totalCredits),
    netBalance: safeSignedNum(netBalance),
    totalExciseSale: safeNonNegNum(totalExciseSale),
    totalKots: safeNonNegNum(kots.length),
    pendingKotCount: safeNonNegNum(pendingKotCount),
    occupiedTableCount: safeNonNegNum(occupiedTableCount),
    totalInventoryLogs: safeNonNegNum(inventoryLogs.length),
    totalSupplierLogs: safeNonNegNum(supplierLogs.length),
    totalAccountingLogs: safeNonNegNum(accounting.length),
    totalExciseLogs: safeNonNegNum(excise.length),
    lastBillId: safeStr(lastBillId, 80, ''),
    lastBusinessDate: lastBusinessDate && isValidDate(lastBusinessDate) ? lastBusinessDate : safeDate(null),
    updatedBy: safeId(updatedBy, 'system')
  };

  const dailySummaries = Array.from(dayMap.values())
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((day) => ({
      date: day.date,
      totalRevenue: safeNonNegNum(day.totalRevenue),
      foodRevenue: safeNonNegNum(day.foodRevenue),
      barRevenue: safeNonNegNum(day.barRevenue),
      totalSubtotal: safeNonNegNum(day.totalSubtotal),
      totalTax: safeNonNegNum(day.totalTax),
      billCount: safeNonNegNum(day.billCount),
      avgBillValue: safeNonNegNum(day.billCount > 0 ? day.totalRevenue / day.billCount : 0),
      cashTotal: safeNonNegNum(day.cashTotal),
      upiTotal: safeNonNegNum(day.upiTotal),
      cardTotal: safeNonNegNum(day.cardTotal),
      otherTotal: safeNonNegNum(day.otherTotal),
      expenseTotal: safeNonNegNum(day.expenseTotal),
      creditTotal: safeNonNegNum(day.creditTotal),
      netCashFlow: safeSignedNum(day.creditTotal - day.expenseTotal),
      exciseTotal: safeNonNegNum(day.exciseTotal),
      kotCount: safeNonNegNum(day.kotCount),
      updatedBy: safeId(updatedBy, 'system')
    }));

  return { totals, dailySummaries };
}

export async function recomputeAndPersistAnalytics({ hotelId, user, role, targetDate = null }) {
  const canReadManageCollections = role === 'admin' || role === 'manager';

  const [orders, accounting, excise, kots, tables, inventoryLogs, supplierLogs] = await Promise.all([
    listDocuments(`hotels/${hotelId}/orders`, user.idToken, { maxDocs: 1000 }),
    listDocuments(`hotels/${hotelId}/accounting`, user.idToken, { maxDocs: 1000 }),
    listDocuments(`hotels/${hotelId}/excise_closing`, user.idToken, { maxDocs: 1000 }),
    listDocuments(`hotels/${hotelId}/kots`, user.idToken, { maxDocs: 1000 }),
    listDocuments(`hotels/${hotelId}/tables`, user.idToken, { maxDocs: 300 }),
    canReadManageCollections
      ? listDocuments(`hotels/${hotelId}/inventory_logs`, user.idToken, { maxDocs: 1000 }).catch(() => [])
      : Promise.resolve([]),
    canReadManageCollections
      ? listDocuments(`hotels/${hotelId}/supplier_logs`, user.idToken, { maxDocs: 1000 }).catch(() => [])
      : Promise.resolve([])
  ]);

  const { totals, dailySummaries } = computeAllAnalytics({
    orders,
    accounting,
    excise,
    kots,
    tables,
    inventoryLogs,
    supplierLogs,
    updatedBy: user.uid
  });

  const writes = [
    buildSetWrite(`hotels/${hotelId}/analytics/totals`, totals, ['updatedAt'])
  ];

  const summariesToPersist = targetDate && isValidDate(targetDate)
    ? dailySummaries.filter((d) => d.date === targetDate)
    : dailySummaries.slice(-90);

  for (const summary of summariesToPersist) {
    writes.push(
      buildSetWrite(`hotels/${hotelId}/daily_summaries/${summary.date}`, summary, ['updatedAt'])
    );
  }

  await commitWrites(writes, user.idToken);

  return {
    totals,
    dailySummaries: summariesToPersist,
    totalDaysPersisted: summariesToPersist.length,
    counts: {
      orders: orders.length,
      accounting: accounting.length,
      excise: excise.length,
      kots: kots.length,
      tables: tables.length,
      inventoryLogs: inventoryLogs.length,
      supplierLogs: supplierLogs.length
    }
  };
}

export function buildAuditLogWrite({
  hotelId,
  user,
  role,
  action,
  entityType,
  entityId = '',
  summary,
  amount = null,
  date = null
}) {
  const id = safeId(`LOG-${Date.now()}-${Math.floor(Math.random() * 10000)}`, 'LOG');
  const docData = {
    id,
    action: safeStr(action, 64, 'activity') || 'activity',
    entityType: safeStr(entityType, 64, 'system') || 'system',
    entityId: safeStr(entityId, 80, ''),
    summary: safeStr(summary, 400, 'System activity recorded') || 'System activity recorded',
    date: safeDate(date),
    actorUid: safeId(user.uid, 'user'),
    actorEmail: safeStr(user.email, 200, ''),
    actorRole: safeStr(role || 'staff', 40, 'staff') || 'staff'
  };
  if (amount !== null && amount !== undefined && Number.isFinite(Number(amount)) && Number(amount) >= 0) {
    docData.amount = safeNonNegNum(amount, 0);
  }
  return {
    id,
    data: docData,
    write: buildSetWrite(`hotels/${hotelId}/audit_logs/${id}`, docData, ['createdAt'])
  };
}
