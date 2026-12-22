// Serveur local ComebackMH (port 2013) — 100 % autonome, mode --autofetch optionnel pour le reverse engineering
// Usage: node server.mjs [--autofetch]
import http from 'node:http';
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
    try { return JSON.parse(raw); } catch { return {}; }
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

function safeSitePath(urlPath) {
  const rel = decodeURIComponent(urlPath).replace(/^\/+/, '');
  const full = path.resolve(SITE_DIR, rel);
  if (!full.startsWith(SITE_DIR)) return null;
  return full;
}

async function logMissing(urlPath) {
  if (knownMissing.has(urlPath)) return;
  knownMissing.add(urlPath);
  console.log(`[404] ${urlPath}`);
  await fs.appendFile(MISSING_LOG, `${urlPath}\n`).catch(() => {});
}

const COMPRESSIBLE_EXT = new Set(['.html', '.htm', '.css', '.js', '.json', '.xml', '.svg', '.wasm', '.txt']);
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

function parseEra(req, parsedUrl) {
  const qEra = parsedUrl.searchParams.get('era');
  if (qEra && VALID_ERAS.has(qEra)) return { era: qEra, setCookie: true };
  const cookieHeader = req.headers.cookie || '';
  const m = cookieHeader.match(/(?:^|;\s*)mh_era=([a-z0-9_-]+)/i);
  if (m && VALID_ERAS.has(m[1])) return { era: m[1], setCookie: false };
  return { era: '2013', setCookie: false };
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
      const rel = decodeURIComponent(cand).replace(/^\/+/, '');
      const full = path.resolve(eraDir, rel);
      if (full.startsWith(eraDir) && await fileExists(full)) {
        return { full, servedPath: cand, fromEra: era };
      }
    }
  }

  // Code JS interactif versionné à la racine du dépôt (js/mh-interactive.js)
  if (urlPath === '/js/mh-interactive.js') {
    const repoJs = path.join(ROOT, 'js', 'mh-interactive.js');
    if (await fileExists(repoJs)) return { full: repoJs, servedPath: urlPath };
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
  const parsed = new URL(req.url, `http://localhost:${PORT}`);
  let urlPath = parsed.pathname;
  const { era, setCookie } = parseEra(req, parsed);
  const extraHeaders = setCookie ? { 'Set-Cookie': `mh_era=${era}; Path=/; SameSite=Lax` } : {};

  // API Profil local persistant (data/profile.json — Phase 22)
  if (urlPath === '/api/profile') {
    const profile = await loadProfile();
    if (req.method === 'POST' || req.method === 'PUT') {
      try {
        const patch = parsePayload(await readBody(req), req.headers['content-type'] || '');
        if (typeof patch.username === 'string' && patch.username.trim()) {
          profile.username = patch.username.trim().slice(0, 32);
        }
        if (Number.isFinite(Number(patch.schoolSpirit))) {
          profile.schoolSpirit = Math.max(0, Math.min(9999, Math.trunc(Number(patch.schoolSpirit))));
        }
        if (patch.studentId && typeof patch.studentId === 'object') {
          profile.studentId = { ...profile.studentId, ...patch.studentId };
          if (typeof patch.studentId.name === 'string' && patch.studentId.name.trim()) {
            profile.username = patch.studentId.name.trim().slice(0, 32);
          }
        }
        if (patch.locker && typeof patch.locker === 'object') {
          profile.locker = { ...profile.locker, ...patch.locker };
        }
        if (patch.quizResults && typeof patch.quizResults === 'object') {
          profile.quizResults = { ...profile.quizResults, ...patch.quizResults };
        }
        if (patch.fearbook && typeof patch.fearbook === 'object') {
          if (patch.fearbook.kv && typeof patch.fearbook.kv === 'object') {
            profile.fearbook.kv = { ...profile.fearbook.kv, ...patch.fearbook.kv };
          }
          if (patch.fearbook.votes && typeof patch.fearbook.votes === 'object') {
            profile.fearbook.votes = { ...profile.fearbook.votes, ...patch.fearbook.votes };
          }
        }
        if (patch.scores && typeof patch.scores === 'object') {
          for (const [k, v] of Object.entries(patch.scores)) {
            const n = Number(v);
            if (Number.isFinite(n)) profile.scores[k] = Math.max(Number(profile.scores[k] || 0), n);
          }
        }
        await saveProfile(profile);
      } catch {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end('{"error":"invalid_payload"}');
        return;
      }
    }
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-cache' });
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
      try {
        const data = parsePayload(await readBody(req), req.headers['content-type'] || '');
        const profile = await loadProfile();
        if (urlPath === '/scream_deck/reply') {
          profile.screamDeckReplies.push({ at: new Date().toISOString(), ...data });
          if (profile.screamDeckReplies.length > 200) profile.screamDeckReplies.splice(0, profile.screamDeckReplies.length - 200);
        } else if (urlPath === '/polls/xml/update') {
          const key = String(data.poll_id || data.id || data.choice || 'vote').slice(0, 64);
          profile.fearbook.votes[key] = (profile.fearbook.votes[key] || 0) + 1;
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
    res.writeHead(200, { 'Content-Type': 'application/xml; charset=utf-8' });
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
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8', ...extraHeaders });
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
      'Access-Control-Allow-Origin': '*',
      ...extraHeaders,
    });
    res.end();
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
    'Access-Control-Allow-Origin': '*',
    ...extraHeaders,
  };
  if (enc) {
    headers['Content-Encoding'] = enc;
    headers['Vary'] = 'Accept-Encoding';
  }
  res.writeHead(200, headers);
  res.end(req.method === 'HEAD' ? undefined : body);
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Monster High 2013 (ComebackMH) -> http://localhost:${PORT}/`);
  if (AUTOFETCH) console.log('Mode --autofetch actif : les assets manquants seront aspirés depuis Wayback et mis en cache dans site/.');
});
