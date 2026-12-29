import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';
const HOTEL_ID = (process.env.HOTEL_ID || 'main').trim() || 'main';

// Read public Firebase web configuration (no secrets)
let firebasePublicConfig = {
  projectId: '',
  firestoreDatabaseId: '',
};
try {
  const cfgPath = path.join(__dirname, 'firebase-applet-config.json');
  if (fs.existsSync(cfgPath)) {
    const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf-8'));
    firebasePublicConfig = parsed;
  }
} catch (err) {
  console.warn('Could not read firebase-applet-config.json:', err.message);
}

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '2mb' }));

// Prevent stale asset caching across devices
app.use((req, res, next) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  next();
});

// Public Firebase config endpoint (contains only browser-safe Firebase web SDK keys)
app.get('/firebase-applet-config.json', (req, res) => {
  res.status(200).json(firebasePublicConfig);
});

// Safe health endpoint (metadata only)
app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    backend: 'firebase',
    hotelId: HOTEL_ID,
    firebase: {
      configured: Boolean(firebasePublicConfig.projectId && firebasePublicConfig.firestoreDatabaseId),
      projectId: firebasePublicConfig.projectId || null,
      databaseId: firebasePublicConfig.firestoreDatabaseId || null,
    },
  });
});

// Serve only public frontend directories (never expose server.js, .env, rules, or blueprint)
app.use('/css', express.static(path.join(__dirname, 'css')));
app.use('/js', express.static(path.join(__dirname, 'js')));
app.use('/images', express.static(path.join(__dirname, 'images')));

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.get('/index.html', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.use('/api', (req, res) => {
  res.status(404).json({ error: 'API route not found' });
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, HOST, () => {
  console.log(`Hotel Hans Imperial server running at http://${HOST}:${PORT} (Firebase backend)`);
  if (firebasePublicConfig.projectId) {
    console.log(`Firebase project: ${firebasePublicConfig.projectId} | DB: ${firebasePublicConfig.firestoreDatabaseId}`);
  }
});
