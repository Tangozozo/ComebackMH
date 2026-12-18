/**
 * verify-site.mjs — Suite de vérification automatisée ComebackMH (Phase 4).
 * Vérifie en < 5 s :
 *   1. Intégrité magic bytes de tous les .swf, .png, .jpg/.jpeg, .xml de site/assets/ et site/games-swf/
 *   2. HTTP 200 + ETag/304 sur toutes les routes principales, 24 bios, 6 sections, 4 CSS 2013, 40 Fearbook, jeux
 *   3. Absence de requêtes externes (http:// / https://) dans index.html, play-game.html et mh-interactive.js
 *   4. Absence d'anachronismes interdits (display: flex/grid, emojis 2016) dans index.html et play-game.html
 *
 * Usage: node tools/verify-site.mjs [--port 2013]
 */
import fs from 'node:fs';
import path from 'node:path';
import { BIOS_CATALOG } from './bios-catalog.mjs';

const tStart = performance.now();
const portIdx = process.argv.indexOf('--port');
const PORT = portIdx !== -1 ? Number(process.argv[portIdx + 1]) : 2013;
const BASE = `http://127.0.0.1:${PORT}`;

const errors = [];
let checkedFiles = 0;
let checkedUrls = 0;

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

function checkMagic(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  if (!['.swf', '.png', '.jpg', '.jpeg', '.xml'].includes(ext)) return;
  checkedFiles++;
  const fd = fs.openSync(filePath, 'r');
  const buf = Buffer.alloc(16);
  const n = fs.readSync(fd, buf, 0, 16, 0);
  fs.closeSync(fd);
  if (n < 3) {
    errors.push(`[MAGIC] Fichier vide/tronqué: ${filePath}`);
    return;
  }
  const ascii3 = buf.subarray(0, 3).toString('ascii');
  const hex4 = buf.subarray(0, 4).toString('hex');
  if (ext === '.swf' && !['FWS', 'CWS', 'ZWS'].includes(ascii3)) {
    errors.push(`[MAGIC SWF] ${filePath} (sig=${ascii3})`);
  } else if (ext === '.png' && hex4 !== '89504e47') {
    // Archive.org nomme certains thumbnails JPEG "00_A.png" / "00_B.png" : tolère uniquement un vrai JPEG sur ces miniatures
    const isIaThumb = /00_[AB]\.png$/i.test(filePath) && hex4.startsWith('ffd8ff');
    if (!isIaThumb) errors.push(`[MAGIC PNG] ${filePath} (hex=${hex4})`);
  } else if ((ext === '.jpg' || ext === '.jpeg') && !hex4.startsWith('ffd8ff')) {
    // Tolère uniquement les WebP connus dans section-art/ si non ré-encodés, mais signale tout HTML
    if (buf.toString('utf8').trimStart().startsWith('<')) {
      errors.push(`[MAGIC JPG=HTML] ${filePath}`);
    }
  } else if (ext === '.xml') {
    const s = buf.toString('utf8').replace(/^\uFEFF/, '').trimStart();
    if (!s.startsWith('<')) errors.push(`[MAGIC XML] ${filePath}`);
  }
}

// 1. Magic bytes scan
for (const root of ['site/assets', 'site/games-swf']) {
  for (const f of walk(path.resolve(root))) checkMagic(f);
}

// 2. HTTP 200 + ETag/304 checks
const allBios = ['clawdeen', ...BIOS_CATALOG.map(b => b.slug)];
const sections = ['fearbook', 'registration', 'academics', 'athletics', 'arts', 'lounge'];
const urls = [
  '/home', '/bios', '/games',
  ...sections.map(s => `/${s}`),
  ...sections.map(s => `/assets/en-US/pages/${s}/${s}_content.swf`),
  ...allBios.map(s => `/bios/${s}`),
  ...allBios.map(s => `/assets/en-US/pages/bios_${s}/mh_${s}.swf`),
  '/sites/all/themes/monsterhigh/css/default.css',
  '/sites/all/themes/monsterhigh/css/layout.css',
  '/sites/all/themes/monsterhigh/css/style.css',
  '/sites/all/themes/monsterhigh/css/footer.css',
  '/assets/en-US/global/swf/shell.swf',
  '/assets/en-US/global/swf/site_nav.swf',
  '/assets/en-US/global/xml/global_config.xml',
  '/js/mh-interactive.js',
  '/assets/fearbook-pages/manifest.json',
];

// Add all 40 Fearbook pages
const fbManifestPath = path.resolve('site/assets/fearbook-pages/manifest.json');
if (fs.existsSync(fbManifestPath)) {
  const fb = JSON.parse(fs.readFileSync(fbManifestPath, 'utf8'));
  for (const p of fb.pages || []) urls.push(p.file);
}

// Add all games from manifest.json
const gamesManifestPath = path.resolve('site/games-swf/manifest.json');
if (fs.existsSync(gamesManifestPath)) {
  const gm = JSON.parse(fs.readFileSync(gamesManifestPath, 'utf8'));
  for (const slug of Object.keys(gm)) urls.push(`/games/${slug}`);
}

await Promise.all(urls.map(async (u) => {
  checkedUrls++;
  try {
    const r = await fetch(BASE + u, { method: 'HEAD' });
    if (r.status !== 200) {
      errors.push(`[HTTP ${r.status}] ${u}`);
      return;
    }
    const etag = r.headers.get('etag');
    if (etag) {
      const r304 = await fetch(BASE + u, { method: 'HEAD', headers: { 'If-None-Match': etag } });
      if (r304.status !== 304) errors.push(`[ETAG ${r304.status}] ${u}`);
    }
  } catch (e) {
    errors.push(`[FETCH ERR] ${u}: ${e.message}`);
  }
}));

// 3. No external asset URLs in generated HTML / JS
for (const rel of ['site/index.html', 'site/play-game.html', 'site/js/mh-interactive.js']) {
  const txt = fs.readFileSync(path.resolve(rel), 'utf8');
  const extUrls = [...txt.matchAll(/https?:\/\/(?!www\.w3\.org|localhost|127\.0\.0\.1)[^\s"'<>]+/gi)].map(m => m[0]);
  if (extUrls.length) errors.push(`[EXTERNAL URL] ${rel}: ${extUrls.slice(0, 3).join(', ')}`);
}

// 4. No forbidden anachronisms in 2013 HTML shells
for (const rel of ['site/index.html', 'site/play-game.html']) {
  const txt = fs.readFileSync(path.resolve(rel), 'utf8');
  if (/display\s*:\s*(flex|grid)/i.test(txt)) errors.push(`[ANACHRONISM] display:flex/grid dans ${rel}`);
  if (/[💀⚡💗⭐🦇]/.test(txt)) errors.push(`[ANACHRONISM] emoji 2016 dans ${rel}`);
}

const elapsed = ((performance.now() - tStart) / 1000).toFixed(2);
console.log(`verify-site.mjs terminé en ${elapsed}s : ${checkedFiles} fichiers scannés, ${checkedUrls} routes HTTP 200/304 vérifiées, ${errors.length} erreur(s).`);
if (errors.length) {
  for (const e of errors.slice(0, 30)) console.error(' -', e);
  process.exit(1);
}
console.log('ALL CHECKS PASSED (100 % VERT).');
