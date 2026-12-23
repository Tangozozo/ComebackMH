// Serveur local ComebackMH (port 2013) — 100 % autonome, mode --autofetch optionnel pour le reverse engineering
// Usage: node server.mjs [--autofetch]
import http from 'node:http';
import { createReadStream } from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import zlib from 'node:zlib';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';

const brotliCompress = promisify(zlib.brotliCompress);
const gzipCompress = promisify(zlib.gzip);
let fetchFromWaybackFn = null;

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const SITE_DIR = path.join(ROOT, 'site');
const JS_DIR = path.join(ROOT, 'js');
const MISSING_LOG = path.join(ROOT, 'missing.log');
const PROFILE_FILE = path.join(ROOT, 'data', 'profile.json');
const PORT = Number(process.env.PORT || 2013);
const AUTOFETCH = process.argv.includes('--autofetch');

const DEFAULT_PROFILE = {
  username: 'GUEST',
  schoolSpirit: 0,
  studentId: {},
  locker: {},
  dollCodes: [],
  quizResults: {},
  fearbook: { kv: {}, votes: {} },
  screamDeckReplies: [],
  scores: {},
};

let profileCache = null;

async function loadProfile() {
  if (profileCache) return profileCache;
  try {
    const raw = await fs.readFile(PROFILE_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    profileCache = {
      ...DEFAULT_PROFILE,
      ...parsed,
      fearbook: { ...DEFAULT_PROFILE.fearbook, ...(parsed.fearbook || {}) },
    };
  } catch {
    profileCache = structuredClone(DEFAULT_PROFILE);
  }
  return profileCache;
}

let saveQueue = Promise.resolve();

async function saveProfile(p) {
  profileCache = p;
  saveQueue = saveQueue.then(async () => {
    await fs.mkdir(path.dirname(PROFILE_FILE), { recursive: true });
    const tmp = `${PROFILE_FILE}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(p, null, 2), 'utf8');
    await fs.rename(tmp, PROFILE_FILE);
  });
  return saveQueue;
}

async function readBody(req, maxBytes = 65536) {
  let total = 0;
  const chunks = [];
  for await (const chunk of req) {
    total += chunk.length;
    if (total > maxBytes) throw new Error('Body too large');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString('utf8');
}

function parsePayload(raw, contentType = '') {
  if (!raw) return {};
  if (contentType.includes('application/json') || raw.trimStart().startsWith('{')) {
    return JSON.parse(raw);
  }
  return Object.fromEntries(new URLSearchParams(raw));
}

function cdata(v) {
  return String(v ?? '').replace(/]]>/g, ']]]]><![CDATA[>');
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.htm': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.swf': 'application/x-shockwave-flash',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.svg': 'image/svg+xml',
  '.mp3': 'audio/mpeg',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.ogg': 'audio/ogg',
  '.flv': 'video/x-flv',
  '.wasm': 'application/wasm',
  '.txt': 'text/plain; charset=utf-8',
};

const knownMissing = new Set();

async function fileExists(p) {
  try {
    const st = await fs.stat(p);
    return st.isFile();
  } catch {
    return false;
  }
}

const SEC_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'SAMEORIGIN',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Content-Security-Policy':
    "default-src 'self'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://i.ytimg.com; media-src 'self' blob:; connect-src 'self'; frame-src 'self' https://www.youtube-nocookie.com https://www.youtube.com; object-src 'self'; frame-ancestors 'self'; base-uri 'self'",
};

const RATE_WINDOW_MS = 60_000;
const RATE_MAX_MUTATIONS = 60;
const mutationHits = [];

function checkMutationRateLimit() {
  const now = Date.now();
  while (mutationHits.length && now - mutationHits[0] > RATE_WINDOW_MS) mutationHits.shift();
  if (mutationHits.length >= RATE_MAX_MUTATIONS) return false;
  mutationHits.push(now);
  return true;
}

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function safeDecode(s) {
  try {
    return decodeURIComponent(s);
  } catch {
    return null;
  }
}

function isAllowedOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return true;
  return /^https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?$/i.test(origin);
}

function safeAssign(target, src, maxKeys = 64) {
  if (!src || typeof src !== 'object' || Array.isArray(src)) return;
  let count = Object.keys(target).length;
  for (const [k, v] of Object.entries(src)) {
    if (FORBIDDEN_KEYS.has(k)) continue;
    if (!(k in target) && count >= maxKeys) break;
    if (typeof v === 'string') target[k] = v.slice(0, 512);
    else if (typeof v === 'number' && Number.isFinite(v)) target[k] = v;
    else if (typeof v === 'boolean') target[k] = v;
    else if (Array.isArray(v) && v.length <= 64) target[k] = v;
    count = Object.keys(target).length;
  }
}

function safeSitePath(urlPath) {
  const decoded = safeDecode(urlPath);
  if (decoded === null) return null;
  const rel = decoded.replace(/^\/+/, '');
  const full = path.resolve(SITE_DIR, rel);
  if (full !== SITE_DIR && !full.startsWith(SITE_DIR + path.sep)) return null;
  return full;
}

async function logMissing(urlPath) {
  if (knownMissing.has(urlPath)) return;
  knownMissing.add(urlPath);
  console.log(`[404] ${urlPath}`);
  await fs.appendFile(MISSING_LOG, `${urlPath}\n`).catch(() => {});
}

const COMPRESSIBLE_EXT = new Set(['.html', '.htm', '.css', '.js', '.json', '.xml', '.svg', '.wasm', '.txt']);
const STREAM_EXT = new Set(['.mp4', '.webm', '.mp3', '.ogg']);

async function listLocalVideos() {
  const baseDir = path.join(SITE_DIR, 'videos');
  const files = [];
  async function walk(dir, relPrefix, depth) {
    let entries;
    try {
      entries = await fs.readdir(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const ent of entries) {
      if (ent.name.startsWith('.')) continue;
      const full = path.join(dir, ent.name);
      const rel = relPrefix ? `${relPrefix}/${ent.name}` : ent.name;
      if (ent.isDirectory() && depth < 2) {
        await walk(full, rel, depth + 1);
      } else if (ent.isFile() && /\.(?:mp4|webm)$/i.test(ent.name)) {
        const st = await fs.stat(full).catch(() => null);
        if (!st) continue;
        const mVol = rel.match(/(?:^|\/)(vol[1-4]|specials)(?:\/|$)/i);
        const slug = ent.name.replace(/\.(?:mp4|webm)$/i, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
        files.push({
          name: ent.name,
          slug,
          volume: mVol ? mVol[1].toLowerCase() : 'local',
          url: '/videos/' + rel.split('/').map(encodeURIComponent).join('/'),
          size: st.size,
        });
      }
    }
  }
  await walk(baseDir, '', 0);
  files.sort((a, b) => a.url.localeCompare(b.url));
  return files;
}
// Cache mémoire borné (max 40 entrées) pour les réponses compressées chaudes (ex: ruffle/*.wasm, CSS, JS)
const compressedCache = new Map();
const MAX_COMPRESSED_CACHE = 40;

function cacheSet(key, buf) {
  if (compressedCache.size >= MAX_COMPRESSED_CACHE) {
    compressedCache.delete(compressedCache.keys().next().value);
  }
  compressedCache.set(key, buf);
}

function isLongCachePath(urlPath, ext) {
  if (ext === '.html' || ext === '.htm' || ext === '.xml' || ext === '.json' || urlPath.endsWith('/mh-interactive.js')) {
    return false;
  }
  // Les SWF générés dans assets/en-US/pages/ revalident via ETag (304 en ~2 ms) pour refléter immédiatement les recompilations
  if (urlPath.startsWith('/assets/en-US/pages/') && ext === '.swf') return false;
  return (
    urlPath.startsWith('/ruffle/') ||
    urlPath.startsWith('/games-swf/') ||
    urlPath.startsWith('/assets/') ||
    urlPath.startsWith('/sites/all/themes/')
  );
}

const VALID_ERAS = new Set(['2010', '2011', '2012', '2013', '2014', '2015']);
const VALID_LANGS = new Set(['en', 'fr']);

function parseEra(req, parsedUrl) {
  const qEra = parsedUrl.searchParams.get('era');
  if (qEra && VALID_ERAS.has(qEra)) return { era: qEra, setCookie: true };
  const cookieHeader = req.headers.cookie || '';
  const m = cookieHeader.match(/(?:^|;\s*)mh_era=([a-z0-9_-]+)/i);
  if (m && VALID_ERAS.has(m[1])) return { era: m[1], setCookie: false };
  return { era: '2013', setCookie: false };
}

function parseLang(req, parsedUrl) {
  const qLang = (parsedUrl.searchParams.get('lang') || '').toLowerCase();
  if (VALID_LANGS.has(qLang)) return { lang: qLang, setLangCookie: true };
  const cookieHeader = req.headers.cookie || '';
  const m = cookieHeader.match(/(?:^|;\s*)mh_lang=(en|fr)/i);
  if (m) return { lang: m[1].toLowerCase(), setLangCookie: false };
  return { lang: 'en', setLangCookie: false };
}

async function resolveFile(urlPath, era = '2013') {
  const candidates = [urlPath];
  if (!path.extname(urlPath)) candidates.push(`${urlPath}.xml`);
  // Mix FR -> US automatique pour les assets Flash manquants en VF
  if (urlPath.startsWith('/assets/fr/')) {
    candidates.push(urlPath.replace('/assets/fr/', '/assets/en-US/'));
  }

  // 1) Priorité absolue à l'overlay d'époque (site/eras/<era>/...) si ère != 2013
  if (era && era !== '2013') {
    const eraDir = path.join(SITE_DIR, 'eras', era);
    for (const cand of candidates) {
      const decoded = safeDecode(cand);
      if (decoded === null) continue;
      const rel = decoded.replace(/^\/+/, '');
      const full = path.resolve(eraDir, rel);
      if ((full === eraDir || full.startsWith(eraDir + path.sep)) && await fileExists(full)) {
        return { full, servedPath: cand, fromEra: era };
      }
    }
  }

  // Code JS interactif versionné à la racine du dépôt (js/mh-interactive.js, js/shared/*, js/modules/*)
  if (urlPath.startsWith('/js/') && urlPath.endsWith('.js')) {
    const decodedJs = safeDecode(urlPath.slice(4));
    if (decodedJs !== null) {
      const fullJs = path.resolve(JS_DIR, decodedJs);
      if (fullJs.startsWith(JS_DIR + path.sep) && await fileExists(fullJs)) {
        return { full: fullJs, servedPath: urlPath };
      }
    }
  }

  for (const cand of candidates) {
    const full = safeSitePath(cand);
    if (full && await fileExists(full)) return { full, servedPath: cand };
  }

  // Fallback pour les sous-assets racine demandés par les jeux multi-SWF (/assets/api/..., /assets/games/..., /assets/<lang>/games/...)
  if (/^\/assets\/(?:api|[a-z]{2}(?:-[a-z]{2})?\/games|games)\//i.test(urlPath)) {
    const gamesRoot = path.join(SITE_DIR, 'games-swf');
    const dirs = await fs.readdir(gamesRoot, { withFileTypes: true }).catch(() => []);
    for (const d of dirs) {
      if (!d.isDirectory()) continue;
      for (const sub of [urlPath.slice(1), path.join('play.monsterhigh.com', urlPath.slice(1))]) {
        const cand = path.join(gamesRoot, d.name, sub);
        if (await fileExists(cand)) return { full: cand, servedPath: urlPath };
      }
    }
  }

  // Fallback pour les chemins doublés Flash (ex: monster-freakout .../de-de/Content/assets/games/X/de-de/content/assets/games/X/swf/file.xml)
  const dupMatch = urlPath.match(/^(\/games-swf\/[^/]+\/play\.monsterhigh\.com)\/.*\/([a-z]{2}-[a-z]{2,3}\/content\/assets\/games\/.+)$/i);
  if (dupMatch) {
    const fixedRel = `${dupMatch[1]}/${dupMatch[2].replace(/\/content\//i, '/Content/')}`;
    const fixedFull = safeSitePath(fixedRel);
    if (fixedFull && await fileExists(fixedFull)) return { full: fixedFull, servedPath: fixedRel };
  }

  // Fallback audio Dawn of the Dance (.../swf/mp3/MH_Freaky_64k.mp3 -> .../en-ca/mp3/MH_Freaky_64k.mp3)
  if (urlPath.endsWith('/mp3/MH_Freaky_64k.mp3')) {
    const mp3Full = path.join(SITE_DIR, 'games-swf', 'dawn-of-dance-game', 'play.monsterhigh.com', 'en-ca', 'mp3', 'MH_Freaky_64k.mp3');
    if (await fileExists(mp3Full)) return { full: mp3Full, servedPath: urlPath };
  }

  // Fallback profil utilisateur (/user/xml/<uid> -> /user/xml/0) pour les mini-jeux Flash
  if (/^\/user\/xml\/\d+$/i.test(urlPath)) {
    const userXml = path.join(SITE_DIR, 'user', 'xml', '0');
    if (await fileExists(userXml)) return { full: userXml, servedPath: '/user/xml/0' };
  }

  // Miniatures officielles réelles issues de nos bundles Archive.org (quand /files/* est absent de Wayback)
  const GAME_THUMBS = {
    '/files/mh_promo_image.jpg': 'games-swf/photoshoot/00_A_thumb.jpg',
    '/files/sweet_1.jpg': 'games-swf/catacombs/00_A_thumb.jpg',
    '/files/135x85_trick-or-trance.jpg': 'games-swf/catacombs/00_B_thumb.jpg',
    '/files/driversdread.png': 'games-swf/drivers-dread/00_A_thumb.jpg',
    '/files/GhoulJuice_Thumbnail_0.jpg': 'games-swf/ghoul-juice/00_A_thumb.jpg',
    '/files/game_casketball-Queen135x85_g.jpg': 'games-swf/casketball-queen/00_A_thumb.jpg',
    '/files/promo_monsterFreakout_3.jpg': 'games-swf/monster-freakout/00_A_thumb.jpg',
  };
  if (GAME_THUMBS[urlPath]) {
    const thumbFull = path.join(SITE_DIR, GAME_THUMBS[urlPath]);
    if (await fileExists(thumbFull)) return { full: thumbFull, servedPath: urlPath };
  }

  // Fallback malin pour les doublons Drupal /files/icon_twitter_<perso>_*.png
  const avatarMatch = urlPath.match(/^\/files\/icon_twitter_([a-z]+).*\.png$/i);
  if (avatarMatch) {
    const prefix = `icon_twitter_${avatarMatch[1].toLowerCase()}`;
    const filesDir = path.join(SITE_DIR, 'files');
    const entries = await fs.readdir(filesDir).catch(() => []);
    const hit = entries.find((f) => f.toLowerCase().startsWith(prefix) && f.endsWith('.png'));
    if (hit) return { full: path.join(filesDir, hit), servedPath: `/files/${hit}` };
  }

  // Fallback audio officiel Mattel (Fright Song) pour les voicemails iCoffin Lost Media (/files/WEB*.mp3)
  if (/^\/files\/WEB\d+(?:_\d+)?\.mp3$/i.test(urlPath)) {
    const mp3Full = path.join(SITE_DIR, 'games-swf', 'dawn-of-dance-game', 'play.monsterhigh.com', 'en-ca', 'mp3', 'MH_Freaky_64k.mp3');
    if (await fileExists(mp3Full)) return { full: mp3Full, servedPath: urlPath };
  }

  if (AUTOFETCH && !knownMissing.has(urlPath)) {
    if (!fetchFromWaybackFn) {
      ({ fetchFromWayback: fetchFromWaybackFn } = await import('./tools/archive/fetch-wayback.mjs'));
    }
    for (const cand of candidates) {
      const r = await fetchFromWaybackFn(cand);
      if (r?.status === 'downloaded' || r?.status === 'cached') {
        console.log(`[AUTOFETCH OK] ${urlPath} -> ${cand}`);
        return { full: r.dest, servedPath: cand };
      }
    }
  }
  return null;
}

const server = http.createServer(async (req, res) => {
  try {
  const parsed = new URL(req.url, `http://localhost:${PORT}`);
  let urlPath = parsed.pathname;
  if (safeDecode(urlPath) === null) {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8', ...SEC_HEADERS });
    res.end('Bad Request');
    return;
  }
  const { era, setCookie } = parseEra(req, parsed);
  const { lang, setLangCookie } = parseLang(req, parsed);
  const cookies = [];
  if (setCookie) cookies.push(`mh_era=${era}; Path=/; SameSite=Lax`);
  if (setLangCookie) cookies.push(`mh_lang=${lang}; Path=/; SameSite=Lax`);
  const extraHeaders = cookies.length ? { 'Set-Cookie': cookies } : {};

  if (urlPath === '/api/lang') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-cache', ...SEC_HEADERS, ...extraHeaders });
    res.end(JSON.stringify({ lang, era }));
    return;
  }

  // Inventaire dynamique des webisodes locaux présents dans site/videos/ (Phase 21)
  if (urlPath === '/api/videos') {
    const files = await listLocalVideos();
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-cache', ...SEC_HEADERS });
    res.end(JSON.stringify({ count: files.length, files }));
    return;
  }

  // API Profil local persistant (data/profile.json — Phase 22)
  if (urlPath === '/api/profile') {
    if (req.method === 'POST' || req.method === 'PUT') {
      if (!isAllowedOrigin(req)) {
        res.writeHead(403, { 'Content-Type': 'application/json', ...SEC_HEADERS });
        res.end('{"error":"forbidden_origin"}');
        return;
      }
      if (!checkMutationRateLimit()) {
        res.writeHead(429, { 'Content-Type': 'application/json', 'Retry-After': '60', ...SEC_HEADERS });
        res.end('{"error":"rate_limited"}');
        return;
      }
    }
    const profile = await loadProfile();
    if (req.method === 'POST' || req.method === 'PUT') {
      try {
        const patch = parsePayload(await readBody(req), req.headers['content-type'] || '');
        if (!patch || typeof patch !== 'object' || Array.isArray(patch)) throw new Error('bad');
        if (typeof patch.username === 'string' && patch.username.trim()) {
          profile.username = patch.username.trim().slice(0, 32);
        }
        if (Number.isFinite(Number(patch.schoolSpirit))) {
          profile.schoolSpirit = Math.max(0, Math.min(9999, Math.trunc(Number(patch.schoolSpirit))));
        }
        if (patch.studentId && typeof patch.studentId === 'object' && !Array.isArray(patch.studentId)) {
          safeAssign(profile.studentId, patch.studentId, 16);
          if (typeof patch.studentId.name === 'string' && patch.studentId.name.trim()) {
            profile.username = patch.studentId.name.trim().slice(0, 32);
          }
        }
        if (patch.locker && typeof patch.locker === 'object' && !Array.isArray(patch.locker)) {
          safeAssign(profile.locker, patch.locker, 16);
        }
        if (patch.quizResults && typeof patch.quizResults === 'object' && !Array.isArray(patch.quizResults)) {
          safeAssign(profile.quizResults, patch.quizResults, 16);
        }
        if (patch.fearbook && typeof patch.fearbook === 'object' && !Array.isArray(patch.fearbook)) {
          if (patch.fearbook.kv && typeof patch.fearbook.kv === 'object') {
            safeAssign(profile.fearbook.kv, patch.fearbook.kv, 128);
          }
          if (patch.fearbook.votes && typeof patch.fearbook.votes === 'object') {
            safeAssign(profile.fearbook.votes, patch.fearbook.votes, 128);
          }
        }
        if (patch.scores && typeof patch.scores === 'object' && !Array.isArray(patch.scores)) {
          for (const [k, v] of Object.entries(patch.scores)) {
            if (FORBIDDEN_KEYS.has(k)) continue;
            const n = Number(v);
            if (Number.isFinite(n)) profile.scores[k] = Math.max(Number(profile.scores[k] || 0), n);
          }
        }
        await saveProfile(profile);
      } catch {
        res.writeHead(400, { 'Content-Type': 'application/json', ...SEC_HEADERS });
        res.end('{"error":"invalid_payload"}');
        return;
      }
    }
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-cache', ...SEC_HEADERS });
    res.end(JSON.stringify(profile));
    return;
  }

  // Profil XML dynamique injecté dans site_nav.swf (HELLO, <PSEUDO>!) et les mini-jeux
  if (/^\/user\/xml\/\d+$/i.test(urlPath)) {
    const profile = await loadProfile();
    const displayName = (profile.username && profile.username.trim()) || 'GUEST';
    const uid = displayName !== 'GUEST' ? '1337' : (urlPath.split('/').pop() || '0');
    const xml = `<?xml version="1.0" encoding="UTF-8" ?>\n<user>\n` +
      `    <uid><![CDATA[${cdata(uid)}]]></uid>\n` +
      `    <name><![CDATA[${cdata(displayName)}]]></name>\n` +
      `    <sessid><![CDATA[2b555b07d4e9fbf125014448a70b05f0]]></sessid>\n` +
      `    <mattel_connect_id><![CDATA[]]></mattel_connect_id>\n` +
      `    <mattel_connect_token><![CDATA[]]></mattel_connect_token>\n` +
      `    <photo><![CDATA[${cdata(profile.studentId?.avatar || '')}]]></photo>\n` +
      `    <photo_modifications><![CDATA[]]></photo_modifications>\n` +
      `    <locker_number><![CDATA[${cdata(profile.locker?.number || '')}]]></locker_number>\n` +
      `    <locker_modifications><![CDATA[]]></locker_modifications>\n` +
      `    <doll_codes><![CDATA[${cdata((profile.dollCodes || []).join(','))}]]></doll_codes>\n` +
      `    <quiz_results><![CDATA[${cdata(profile.quizResults?.match || '')}]]></quiz_results>\n` +
      `    <school_spirit_meter><![CDATA[${cdata(profile.schoolSpirit || '')}]]></school_spirit_meter>\n` +
      `    <fearbook><![CDATA[]]></fearbook>\n` +
      `</user>\n`;
    res.writeHead(200, { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'no-cache', ...extraHeaders });
    res.end(xml);
    return;
  }

  // Mocks & endpoints persistants Mattel
  if (urlPath === '/sites/all/modules/custom/monsterhigh_intl_redirect_js/intl-redir.php') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end('{"cc":"FR"}');
    return;
  }
  if (urlPath === '/Registration/GetUserDetails') {
    const profile = await loadProfile();
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ IsLoggedIn: true, UserName: profile.username || 'Ghoul', UserId: 1337 }));
    return;
  }
  if (urlPath === '/user/update/resource' || urlPath === '/scream_deck/reply' || urlPath === '/polls/xml/update') {
    if (req.method === 'POST') {
      if (!isAllowedOrigin(req)) {
        res.writeHead(403, { 'Content-Type': 'application/xml; charset=utf-8', ...SEC_HEADERS });
        res.end('<?xml version="1.0" encoding="UTF-8"?><response><status>forbidden</status></response>');
        return;
      }
      try {
        const data = parsePayload(await readBody(req), req.headers['content-type'] || '');
        const profile = await loadProfile();
        if (urlPath === '/scream_deck/reply') {
          const entry = { at: new Date().toISOString() };
          safeAssign(entry, data, 16);
          profile.screamDeckReplies.push(entry);
          if (profile.screamDeckReplies.length > 200) profile.screamDeckReplies.splice(0, profile.screamDeckReplies.length - 200);
        } else if (urlPath === '/polls/xml/update') {
          const key = String(data.poll_id || data.id || data.choice || 'vote').slice(0, 64);
          if (!FORBIDDEN_KEYS.has(key)) {
            profile.fearbook.votes[key] = (profile.fearbook.votes[key] || 0) + 1;
          }
        } else if (urlPath === '/user/update/resource') {
          if (data.school_spirit_meter !== undefined) {
            const n = Number(data.school_spirit_meter);
            if (Number.isFinite(n)) profile.schoolSpirit = Math.max(0, Math.trunc(n));
          } else {
            profile.schoolSpirit = (profile.schoolSpirit || 0) + 1;
          }
          if (data.doll_code && !profile.dollCodes.includes(data.doll_code)) {
            profile.dollCodes.push(String(data.doll_code).slice(0, 32));
          }
        }
        await saveProfile(profile);
      } catch {}
    }
    res.writeHead(200, { 'Content-Type': 'application/xml; charset=utf-8', ...SEC_HEADERS });
    res.end('<?xml version="1.0" encoding="UTF-8"?><response><status>ok</status></response>');
    return;
  }
  if (urlPath === '/mattel_cda/xml/177/feed.xml') {
    const foundFeed = await resolveFile(urlPath);
    if (!foundFeed) {
      res.writeHead(200, { 'Content-Type': 'application/xml; charset=utf-8' });
      res.end('<?xml version="1.0" encoding="UTF-8"?><feed></feed>');
      return;
    }
  }
  if (urlPath === '/boost-gzip-cookie-test.html' || urlPath === '/crossdomain.xml') {
    res.writeHead(200, { 'Content-Type': urlPath.endsWith('.xml') ? 'application/xml' : 'text/html' });
    res.end(urlPath.endsWith('.xml')
      ? '<?xml version="1.0"?><cross-domain-policy><allow-access-from domain="*" /></cross-domain-policy>'
      : '');
    return;
  }

  // Routes de navigation interne Flash (site_nav.swf appelle /home, /bios, /games, /fearbook, etc.)
  const FLASH_ROUTES = new Set([
    '/', '/home', '/bios', '/students', '/explore', '/lounge', '/registration',
    '/academics', '/athletics', '/arts', '/fearbook', '/games', '/calendar',
    '/sweet1600', '/codeentry', '/videos', '/teen_scream', '/teen_scream_volume2',
  ]);
  // Routes des vrais mini-jeux SWF officiels (cliqués depuis /games ou /home)
  if (/^\/games\/[a-z0-9_-]+$/i.test(urlPath) || urlPath === '/catacombs' || urlPath === '/catacombs/' || urlPath === '/node/5445' || urlPath === '/dawn-of-dance-game') {
    urlPath = '/play-game.html';
  } else if (FLASH_ROUTES.has(urlPath) || /^\/bios(?:\/|_)[a-z0-9_]+$/i.test(urlPath)) {
    urlPath = '/index.html';
  }

  const found = await resolveFile(urlPath, era);
  if (!found) {
    await logMissing(urlPath);
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8', ...SEC_HEADERS, ...extraHeaders });
    res.end(`Not found: ${urlPath}`);
    return;
  }

  const ext = path.extname(found.full).toLowerCase();
  const contentType = MIME[ext] || (urlPath.endsWith('/xml') || urlPath.includes('/xml/') ? 'application/xml; charset=utf-8' : 'application/octet-stream');
  const st = await fs.stat(found.full);
  const etag = `W/"${st.size.toString(16)}-${Math.trunc(st.mtimeMs).toString(16)}"`;
  const cacheControl = isLongCachePath(urlPath, ext) ? 'public, max-age=86400' : 'no-cache';

  if (req.headers['if-none-match'] === etag) {
    res.writeHead(304, {
      'ETag': etag,
      'Cache-Control': cacheControl,
      ...SEC_HEADERS,
      ...extraHeaders,
    });
    res.end();
    return;
  }

  // Streaming HTTP 206 Partial Content (Range) pour audio/vidéo (MP4, WebM, MP3, OGG)
  if (STREAM_EXT.has(ext)) {
    const range = req.headers.range;
    const baseHeaders = {
      'Content-Type': contentType,
      'Accept-Ranges': 'bytes',
      'ETag': etag,
      'Cache-Control': cacheControl,
      ...SEC_HEADERS,
      ...extraHeaders,
    };
    if (range) {
      const m = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
      if (!m || (!m[1] && !m[2])) {
        res.writeHead(416, { ...baseHeaders, 'Content-Range': `bytes */${st.size}` });
        res.end();
        return;
      }
      let start = m[1] ? Number(m[1]) : Math.max(0, st.size - Number(m[2]));
      let end = m[2] ? Math.min(st.size - 1, Number(m[2])) : st.size - 1;
      if (!m[1] && m[2]) end = st.size - 1;
      if (start < 0 || start >= st.size || end < start) {
        res.writeHead(416, { ...baseHeaders, 'Content-Range': `bytes */${st.size}` });
        res.end();
        return;
      }
      const chunkSize = end - start + 1;
      res.writeHead(206, {
        ...baseHeaders,
        'Content-Range': `bytes ${start}-${end}/${st.size}`,
        'Content-Length': chunkSize,
      });
      if (req.method === 'HEAD') { res.end(); return; }
      createReadStream(found.full, { start, end }).pipe(res);
      return;
    }
    res.writeHead(200, { ...baseHeaders, 'Content-Length': st.size });
    if (req.method === 'HEAD') { res.end(); return; }
    createReadStream(found.full).pipe(res);
    return;
  }

  const acceptEnc = String(req.headers['accept-encoding'] || '');
  const canCompress = st.size >= 1024 && (COMPRESSIBLE_EXT.has(ext) || contentType.startsWith('application/xml'));
  let enc = null;
  if (canCompress) {
    if (acceptEnc.includes('br')) enc = 'br';
    else if (acceptEnc.includes('gzip')) enc = 'gzip';
  }

  let body;
  if (enc) {
    const cacheKey = `${etag}:${enc}`;
    body = compressedCache.get(cacheKey);
    if (!body) {
      const raw = await fs.readFile(found.full);
      body = enc === 'br'
        ? await brotliCompress(raw, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 4 } })
        : await gzipCompress(raw, { level: 6 });
      cacheSet(cacheKey, body);
    }
  } else {
    body = await fs.readFile(found.full);
  }

  const headers = {
    'Content-Type': contentType,
    'Content-Length': body.length,
    'ETag': etag,
    'Cache-Control': cacheControl,
    ...SEC_HEADERS,
    ...extraHeaders,
  };
  if (enc) {
    headers['Content-Encoding'] = enc;
    headers['Vary'] = 'Accept-Encoding';
  }
  res.writeHead(200, headers);
  res.end(req.method === 'HEAD' ? undefined : body);
  } catch (err) {
    console.error('[500]', req.url, err?.message || err);
    if (!res.headersSent) {
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8', ...SEC_HEADERS });
      res.end('Internal Server Error');
    } else {
      res.end();
    }
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Monster High 2013 (ComebackMH) -> http://localhost:${PORT}/`);
  if (AUTOFETCH) console.log('Mode --autofetch actif : les assets manquants seront aspirés depuis Wayback et mis en cache dans site/.');
});

async function shutdown(signal) {
  console.log(`\nArrêt propre (${signal})…`);
  await saveQueue.catch(() => {});
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 2000).unref();
}
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
