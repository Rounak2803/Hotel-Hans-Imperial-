import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT, 'public');

// Only copy public browser-facing files into public/ (never server.js, rules, blueprints, or .env)
const PUBLIC_FILES = ['index.html', 'firebase-applet-config.json'];
const PUBLIC_DIRS = ['css', 'js', 'images', 'data'];

// Reset output directory cleanly
fs.rmSync(OUT_DIR, { recursive: true, force: true });
fs.mkdirSync(OUT_DIR, { recursive: true });

for (const file of PUBLIC_FILES) {
  const src = path.join(ROOT, file);
  if (!fs.existsSync(src)) {
    throw new Error(`Missing required public file: ${file}`);
  }
  fs.copyFileSync(src, path.join(OUT_DIR, file));
}

for (const dir of PUBLIC_DIRS) {
  const src = path.join(ROOT, dir);
  if (!fs.existsSync(src)) continue;
  fs.cpSync(src, path.join(OUT_DIR, dir), { recursive: true });
}

console.log('Vercel build complete: public/ directory generated with static app assets.');
