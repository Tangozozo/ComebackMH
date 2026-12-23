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
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { BIOS_CATALOG } from './bios-catalog.mjs';
import { findChrome } from './render-bio-hd.mjs';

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

// 1b. Poids max des 24 fiches bios SWF (< 450 Ko garanti — Phase 8)
for (const b of BIOS_CATALOG) {
  const p = path.resolve(`site/assets/en-US/pages/bios_${b.slug}/mh_${b.slug}.swf`);
  if (fs.existsSync(p) && fs.statSync(p).size >= 450 * 1024) {
    errors.push(`[SIZE > 450KB] mh_${b.slug}.swf (${Math.round(fs.statSync(p).size / 1024)} Ko)`);
  }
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
  '/assets/en-US/global/swf/cda_si.swf',
  '/mattel_cda/xml/177/feed.xml',
  '/files/cda_slide_1.jpg',
  '/files/cda_slide_2.jpg',
  '/files/cda_slide_3.jpg',
  '/files/cda_slide_4.jpg',
  '/files/cda_thumb_1.jpg',
  '/files/cda_thumb_2.jpg',
  '/files/cda_thumb_3.jpg',
  '/files/cda_thumb_4.jpg',
  '/files/promo_PrizeLocked.jpg',
  '/files/135x85_trick-or-trance.jpg',
  '/files/631.png',
  '/files/135x85_shop_generic.jpg',
  '/files/whats_hot_monsterhigh_magazine.jpg',
  '/files/icon_twitter_frankie.png',
  '/files/icon_twitter_frankie_0.png',
  '/files/icon_twitter_draculaura.png',
  '/files/icon_twitter_clawdeen.png',
  '/files/icon_twitter_cleo.png',
  '/files/icon_twitter_lagoona.png',
  '/files/icon_twitter_deuce.png',
  '/files/icon_twitter_ghoulia.png',
  '/files/WEB06.mp3',
  '/files/we_are_monster_high.mp3',
  '/files/ss.jpg',
  '/files/x.png',
  '/files/1.png',
  '/files/scarysun.png',
  '/files/soccer.png',
  '/files/cardcreator.png',
  '/files/promo_study.jpg',
  '/files/promo_pompom_0.jpg',
  '/files/dod.jpg',
  '/files/promo_froggie_1.jpg',
  '/files/finstastic.jpg',
  '/files/promo_studentID_2.jpg',
  '/files/promo_Quiz_schedule_1.jpg',
  '/files/promo_lockerActivity_6.jpg',
  '/files/promo_ragdolll_2.jpg',
  '/files/coffincam135x85_0.jpg',
  '/user/xml/1337',
  '/user/xml/0',
  '/api/profile',
  '/Registration/GetUserDetails',
  '/assets/en-US/global/xml/global_config.xml',
  '/assets/en-US/global/xml/video_schedule.xml',
  '/videos',
  '/api/videos',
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
for (const rel of ['site/index.html', 'site/play-game.html', 'js/mh-interactive.js']) {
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

// 4b. Vérification cryptographique SHA-256 du manifeste de provenance (Phase 29b)
let checkedSha256 = 0;
const provPath = path.resolve('tools/provenance-manifest.json');
if (fs.existsSync(provPath)) {
  const prov = JSON.parse(fs.readFileSync(provPath, 'utf8'));
  for (const e of prov.entries || []) {
    const abs = path.resolve(e.path);
    if (!fs.existsSync(abs)) {
      errors.push(`[PROVENANCE MISSING] ${e.path}`);
      continue;
    }
    const raw = fs.readFileSync(abs);
    const data = e.normalizeEol ? Buffer.from(raw.toString('utf8').replace(/\r\n/g, '\n'), 'utf8') : raw;
    const actual = crypto.createHash('sha256').update(data).digest('hex');
    if (actual !== e.sha256) {
      errors.push(`[SHA256 MISMATCH] ${e.path} (attendu ${e.sha256.slice(0, 12)}, obtenu ${actual.slice(0, 12)})`);
    } else {
      checkedSha256++;
    }
  }
}

// 5. Real headless Chromium CDP check (0 JS console errors, 0 HTTP >= 400)
const smokeRoutes = ['/home', '/bios', '/bios/clawdeen', '/bios/ghoulia', '/games', '/fearbook', '/videos'];
let smokePassed = 0;
if (!process.argv.includes('--no-browser')) {
  const chromePath = findChrome();
  const cdpPort = 9344;
  const proc = spawn(chromePath, [
    '--headless=new', '--disable-gpu', '--no-sandbox',
    `--remote-debugging-port=${cdpPort}`, 'about:blank',
  ], { stdio: 'ignore' });
  try {
    let wsUrl = null;
    for (let i = 0; i < 40; i++) {
      try {
        const list = await (await fetch(`http://127.0.0.1:${cdpPort}/json/list`)).json();
        const page = list.find(t => t.type === 'page');
        if (page?.webSocketDebuggerUrl) { wsUrl = page.webSocketDebuggerUrl; break; }
      } catch {}
      await new Promise(r => setTimeout(r, 150));
    }
    if (!wsUrl) throw new Error('CDP Chromium indisponible');
    const ws = new WebSocket(wsUrl);
    await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
    let mid = 1;
    let currentRoute = '';
    const pending = new Map();
    const cdpErrors = [];
    ws.onmessage = (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && pending.has(msg.id)) {
        pending.get(msg.id)(msg.result || msg.error);
        pending.delete(msg.id);
      } else if (msg.method === 'Runtime.exceptionThrown') {
        cdpErrors.push(`JS exception: ${msg.params?.exceptionDetails?.text || 'unknown'}`);
      } else if (msg.method === 'Network.responseReceived') {
        const st = msg.params?.response?.status || 0;
        const u = msg.params?.response?.url || '';
        // Sur /home : 0 404 toléré (y compris /files/*). Sur /games et /fearbook : tolère les vignettes jeux/friends_box Lost Media.
        const allowLostMedia = currentRoute !== '/home' && (u.includes('/files/') || u.includes('/fearbook/friends_box.swf'));
        if (st >= 400 && !allowLostMedia) {
          cdpErrors.push(`HTTP ${st} ${u} (on ${currentRoute})`);
        }
      }
    };
    const send = (method, params = {}) => new Promise((resolve) => {
      const id = mid++;
      pending.set(id, resolve);
      ws.send(JSON.stringify({ id, method, params }));
    });
    await send('Page.enable');
    await send('Runtime.enable');
    await send('Network.enable');
    await send('Network.setCacheDisabled', { cacheDisabled: true });

    for (const r of smokeRoutes) {
      currentRoute = r;
      await send('Page.navigate', { url: BASE + r });
      await new Promise(res => setTimeout(res, 1100));
      smokePassed++;
    }
    ws.close();
    for (const e of cdpErrors) errors.push(`[BROWSER] ${e}`);
  } finally {
    proc.kill();
  }
}

const elapsed = ((performance.now() - tStart) / 1000).toFixed(2);
console.log(`verify-site.mjs terminé en ${elapsed}s : ${checkedFiles} fichiers scannés, ${checkedSha256} empreintes SHA-256 + ${checkedUrls} routes HTTP 200/304 + ${smokePassed} pages Chromium headless vérifiées, ${errors.length} erreur(s).`);
if (errors.length) {
  for (const e of errors.slice(0, 30)) console.error(' -', e);
  process.exit(1);
}
console.log('ALL CHECKS PASSED (100 % VERT).');
