/**
 * datamine-g1.mjs — Phase 9 bis : Datamining exhaustif des archives Monster High G1 (2010–2015)
 * Zéro dépendance (Node 24 + curl.exe + node:sqlite).
 *
 * 5 sources couvertes :
 *   1. Wayback Machine CDX (2010–2015, 18 sous-domaines/miroirs .monsterhigh.com)
 *   2. Common Crawl (index 2013–2015)
 *   3. Internet Archive (advancedsearch.php — packs SWF/WARC/images/MP3)
 *   4. Flashpoint local (C:\Flashpoint\Data\flashpoint.sqlite)
 *   5. Monster High Wiki API (monsterhigh.fandom.com/api.php — 7 catégories)
 *
 * Sorties (gitignored dans data/) :
 *   - data/datamine/<sha256>.<ext>  (fichiers téléchargés validés par magic bytes)
 *   - data/datamine-index.json      (inventaire dédupliqué multi-sources)
 *   - data/datamine-report.md       (rapport par ère, langue, type, diff site/, pépites)
 *
 * Usage :
 *   node tools/datamine-g1.mjs [--sources wayback,cc,ia,flashpoint,wiki] [--max-downloads 60]
 *   node tools/datamine-g1.mjs --self-test
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import zlib from 'node:zlib';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

const execFileAsync = promisify(execFile);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE_DIR = path.join(ROOT, 'site');
const DATA_DIR = path.join(ROOT, 'data', 'datamine');
const LEGACY_INDEX = path.join(DATA_DIR, 'index.json');
const OUT_INDEX = path.join(ROOT, 'data', 'datamine-index.json');
const OUT_REPORT = path.join(ROOT, 'data', 'datamine-report.md');
const FLASHPOINT_DB = 'C:\\Flashpoint\\Data\\flashpoint.sqlite';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

const WAYBACK_DOMAINS = [
  'www.monsterhigh.com', 'play.monsterhigh.com', 'fr.monsterhigh.com', 'uk.monsterhigh.com',
  'de.monsterhigh.com', 'es.monsterhigh.com', 'it.monsterhigh.com', 'br.monsterhigh.com',
  'mx.monsterhigh.com', 'au.monsterhigh.com', 'ca.monsterhigh.com', 'nl.monsterhigh.com',
  'pl.monsterhigh.com', 'ru.monsterhigh.com', 'jp.monsterhigh.com', 'm.monsterhigh.com',
  'cdn.monsterhigh.com', 'assets.monsterhigh.com',
];

const CC_INDEXES = ['CC-MAIN-2013-20', 'CC-MAIN-2014-41', 'CC-MAIN-2015-18'];

const WIKI_CATEGORIES = [
  'Monster High website images',
  'Website images',
  'Web game images',
  'Freaky Fab 13 images',
  'Countdown calendar images',
  'Teen Scream images',
  'Profiles',
];

const INTERESTING_EXTS = new Set([
  '.swf', '.xml', '.mp3', '.flv', '.mp4', '.html', '.htm', '.css', '.js',
  '.png', '.jpg', '.jpeg', '.gif', '.ttf', '.woff', '.svg', '.pdf',
]);

const HIGH_PRIORITY_EXTS = new Set(['.swf', '.xml', '.mp3', '.flv', '.ttf', '.woff', '.css']);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export function extOf(u) {
  const clean = String(u || '').split(/[?#]/)[0];
  const m = clean.match(/\.([a-z0-9]{1,8})$/i);
  return m ? '.' + m[1].toLowerCase() : '';
}

export function validMagic(buf, ext) {
  if (!buf || buf.length < 8) return false;
  if (ext === '.swf') return /^(FWS|CWS|ZWS)/.test(buf.subarray(0, 3).toString('ascii'));
  if (ext === '.png') return buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  if (ext === '.jpg' || ext === '.jpeg') return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  if (ext === '.gif') return buf.subarray(0, 4).toString('ascii') === 'GIF8';
  if (ext === '.mp3') return buf.subarray(0, 3).toString('ascii') === 'ID3' || (buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0);
  if (ext === '.flv') return buf.subarray(0, 3).toString('ascii') === 'FLV';
  if (ext === '.pdf') return buf.subarray(0, 4).toString('ascii') === '%PDF';
  if (ext === '.ttf') return (buf[0] === 0 && buf[1] === 1 && buf[2] === 0 && buf[3] === 0) || buf.subarray(0, 4).toString('ascii') === 'OTTO';
  if (ext === '.woff') return buf.subarray(0, 4).toString('ascii') === 'wOFF';
  if (ext === '.xml') {
    const s = buf.toString('utf8', 0, Math.min(256, buf.length)).replace(/^\uFEFF/, '').trimStart();
    return s.startsWith('<') && !/^<!DOCTYPE\s+html/i.test(s) && !/^<html/i.test(s);
  }
  const head = buf.toString('utf8', 0, Math.min(2048, buf.length));
  if (head.includes('kids.mattel.com') || head.includes('Internet Archive: Temporarily Offline')) return false;
  return true;
}

export function eraOf(ts) {
  const m = String(ts || '').match(/(201[0-5])/);
  return m ? m[1] : 'unknown';
}

export function langOf(u) {
  const l = String(u || '').toLowerCase();
  if (/(\/fr[-/]|^https?:\/\/fr\.)/.test(l)) return 'fr-FR';
  if (/(\/en-gb\/|\/uk\/|^https?:\/\/uk\.)/.test(l)) return 'en-GB';
  if (/(\/de[-/]|^https?:\/\/de\.)/.test(l)) return 'de-DE';
  if (/(\/es-mx\/|\/mx\/|^https?:\/\/mx\.)/.test(l)) return 'es-MX';
  if (/(\/es[-/]|^https?:\/\/es\.)/.test(l)) return 'es-ES';
  if (/(\/it[-/]|^https?:\/\/it\.)/.test(l)) return 'it-IT';
  if (/(\/pt-br\/|\/br\/|^https?:\/\/br\.)/.test(l)) return 'pt-BR';
  if (/(\/nl[-/]|^https?:\/\/nl\.)/.test(l)) return 'nl-NL';
  if (/(\/pl[-/]|^https?:\/\/pl\.)/.test(l)) return 'pl-PL';
  if (/(\/ru[-/]|^https?:\/\/ru\.)/.test(l)) return 'ru-RU';
  if (/(\/ja[-/]|\/jp\/|^https?:\/\/jp\.)/.test(l)) return 'ja-JP';
  if (/(\/en-au\/|\/au\/|^https?:\/\/au\.)/.test(l)) return 'en-AU';
  if (/(\/en-ca\/|\/ca\/|^https?:\/\/ca\.)/.test(l)) return 'en-CA';
  return 'en-US';
}

export function extractSwfRoutes(buf) {
  try {
    let raw = buf.subarray(8);
    const sig = buf.subarray(0, 3).toString('ascii');
    if (sig === 'CWS') raw = zlib.inflateSync(raw);
    else if (sig !== 'FWS') return [];
    const s = raw.toString('latin1');
    const out = new Set();
    for (const m of s.matchAll(/\/[a-z0-9_.-]+(?:\/[a-z0-9_.-]+)+\.(?:swf|xml|mp3|flv|png|jpg|jpeg|pdf)/gi)) {
      if (m[0].length <= 120) out.add(m[0]);
    }
    return [...out].slice(0, 50);
  } catch {
    return [];
  }
}

function inSite(u) {
  try {
    const pathname = u.startsWith('http') ? new URL(u).pathname : u;
    const rel = decodeURIComponent(pathname).replace(/^\/+/, '');
    if (!rel) return false;
    return fs.existsSync(path.join(SITE_DIR, rel)) || fs.existsSync(path.join(SITE_DIR, `${rel}.xml`));
  } catch {
    return false;
  }
}

async function curlGet(url, timeoutSec = 25, retries = 3) {
  for (let k = 0; k < retries; k++) {
    try {
      const { stdout } = await execFileAsync(
        'curl.exe',
        ['-sS', '-L', '--max-time', String(timeoutSec), '-A', UA, url],
        { encoding: 'buffer', maxBuffer: 32 * 1024 * 1024 }
      );
      const head = stdout.toString('utf8', 0, Math.min(512, stdout.length));
      if (head.includes('Temporarily Offline') || head.includes('429 Too Many Requests')) {
        await sleep(1500 * (k + 1));
        continue;
      }
      return stdout;
    } catch {
      if (k < retries - 1) await sleep(1200 * (k + 1));
    }
  }
  return null;
}

// 1. Wayback Machine CDX (18 sous-domaines, 2010-2015, statuscode:200)
async function mineWayback(records, maxDownloads) {
  let cdxHits = 0;
  let downloaded = 0;
  const toDownload = [];

  for (const domain of WAYBACK_DOMAINS) {
    const url = `https://web.archive.org/cdx/search/cdx?url=${domain}/*&from=20100101&to=20151231&filter=statuscode:200&collapse=urlkey&fl=timestamp,original,mimetype,length&output=json&limit=2000`;
    const buf = await curlGet(url, 30, 2);
    if (!buf) {
      console.log(`  [Wayback] ${domain}: timeout/503`);
      await sleep(500);
      continue;
    }
    let rows = [];
    try {
      const parsed = JSON.parse(buf.toString('utf8'));
      if (Array.isArray(parsed) && parsed.length > 1) {
        const hdr = parsed[0];
        for (let i = 1; i < parsed.length; i++) {
          const o = {};
          for (let j = 0; j < hdr.length; j++) o[hdr[j]] = parsed[i][j];
          rows.push(o);
        }
      }
    } catch {}
    console.log(`  [Wayback] ${domain}: ${rows.length} URLs`);
    for (const r of rows) {
      const u = r.original;
      if (!u || u.includes('kids.mattel.com')) continue;
      const ext = extOf(u);
      if (ext && !INTERESTING_EXTS.has(ext)) continue;
      cdxHits++;
      const key = `wayback:${u.toLowerCase()}`;
      const existing = records.get(key);
      const item = existing || {
        url: u,
        source: 'wayback',
        timestamp: r.timestamp,
        era: eraOf(r.timestamp),
        lang: langOf(u),
        type: ext ? ext.slice(1) : 'html',
        size: Number(r.length) || 0,
        alreadyInSite: inSite(u),
        downloaded: false,
      };
      records.set(key, item);
      if (!item.downloaded && !item.alreadyInSite && ext && (HIGH_PRIORITY_EXTS.has(ext) || /\/files\/|\/assets\//i.test(u))) {
        toDownload.push(item);
      }
    }
    await sleep(400);
  }

  // Priorité absolue : .swf, .xml, .mp3, .ttf, .woff puis images /files/
  toDownload.sort((a, b) => {
    const score = (x) => (x.type === 'swf' ? 0 : x.type === 'xml' ? 1 : x.type === 'mp3' ? 2 : x.type === 'ttf' || x.type === 'woff' ? 3 : 4);
    return score(a) - score(b);
  });

  for (const item of toDownload.slice(0, maxDownloads)) {
    const ext = '.' + item.type;
    const rawUrl = `https://web.archive.org/web/${item.timestamp}id_/${item.url}`;
    const buf = await curlGet(rawUrl, 20, 2);
    if (!buf || !validMagic(buf, ext)) continue;
    const sha = crypto.createHash('sha256').update(buf).digest('hex');
    const fname = `${sha}${ext}`;
    fs.writeFileSync(path.join(DATA_DIR, fname), buf);
    item.downloaded = true;
    item.file = fname;
    item.sha256 = sha;
    item.size = buf.length;
    item.magicValid = true;
    if (ext === '.swf') {
      const routes = extractSwfRoutes(buf);
      if (routes.length) item.swfRoutes = routes;
    }
    downloaded++;
    await sleep(300);
  }
  return { cdxHits, downloaded };
}

// 2. Common Crawl (index 2013–2015)
async function mineCommonCrawl(records) {
  let hits = 0;
  for (const idx of CC_INDEXES) {
    const url = `https://index.commoncrawl.org/${idx}-index?url=*.monsterhigh.com/*&output=json&limit=400&filter=status:200`;
    const buf = await curlGet(url, 25, 2);
    if (!buf) {
      console.log(`  [CommonCrawl] ${idx}: indisponible`);
      continue;
    }
    const lines = buf.toString('utf8').split(/\r?\n/).filter((l) => l.startsWith('{'));
    console.log(`  [CommonCrawl] ${idx}: ${lines.length} entrées`);
    for (const line of lines) {
      try {
        const o = JSON.parse(line);
        if (!o.url || o.url.includes('kids.mattel.com')) continue;
        const ext = extOf(o.url);
        const key = `cc:${o.url.toLowerCase()}`;
        if (!records.has(key)) {
          records.set(key, {
            url: o.url,
            source: 'common-crawl',
            ccIndex: idx,
            timestamp: o.timestamp || idx.slice(8, 12),
            era: eraOf(o.timestamp || idx),
            lang: langOf(o.url),
            type: ext ? ext.slice(1) : 'html',
            size: Number(o.length) || 0,
            alreadyInSite: inSite(o.url),
            downloaded: false,
          });
          hits++;
        }
      } catch {}
    }
    await sleep(400);
  }
  return hits;
}

// 3. Internet Archive (advancedsearch.php)
async function mineInternetArchive(records) {
  const q = encodeURIComponent('(monsterhigh OR "monster high") AND (mediatype:software OR mediatype:web OR mediatype:image OR mediatype:audio OR mediatype:data)');
  const url = `https://archive.org/advancedsearch.php?q=${q}&fl[]=identifier,title,date,mediatype,downloads&rows=200&output=json`;
  const buf = await curlGet(url, 25, 2);
  if (!buf) {
    console.log('  [IA] indisponible');
    return 0;
  }
  let hits = 0;
  try {
    const docs = JSON.parse(buf.toString('utf8'))?.response?.docs || [];
    console.log(`  [IA] ${docs.length} packs trouvés`);
    for (const d of docs) {
      const itemUrl = `https://archive.org/details/${d.identifier}`;
      const key = `ia:${d.identifier}`;
      records.set(key, {
        url: itemUrl,
        source: 'internet-archive',
        identifier: d.identifier,
        title: d.title || d.identifier,
        timestamp: String(d.date || '').slice(0, 10),
        era: eraOf(d.date),
        lang: 'en-US',
        type: d.mediatype || 'archive',
        size: 0,
        alreadyInSite: false,
        downloaded: false,
      });
      hits++;
    }
  } catch {}
  return hits;
}

// 4. Flashpoint local (C:\Flashpoint\Data\flashpoint.sqlite)
function mineFlashpoint(records) {
  if (!fs.existsSync(FLASHPOINT_DB)) {
    console.log(`  [Flashpoint] absent (${FLASHPOINT_DB})`);
    return { total: 0, localZips: 0 };
  }
  const db = new DatabaseSync(FLASHPOINT_DB, { readOnly: true });
  let total = 0;
  let localZips = 0;
  try {
    const rows = db.prepare(`
      SELECT g.id, g.title, g.launchCommand, g.releaseDate, g.publisher, g.source, gd.path AS dataPath
      FROM game g
      LEFT JOIN game_data gd ON gd.gameId = g.id
      WHERE lower(g.title) LIKE '%monster high%'
         OR lower(g.launchCommand) LIKE '%monsterhigh%'
         OR lower(g.source) LIKE '%monsterhigh%'
      ORDER BY g.releaseDate ASC, g.title ASC
    `).all();
    const gamesDir = path.join(path.dirname(FLASHPOINT_DB), 'Games');
    for (const r of rows) {
      const hasLocalZip = Boolean(r.dataPath && fs.existsSync(path.join(gamesDir, r.dataPath)));
      if (hasLocalZip) localZips++;
      const key = `flashpoint:${r.id}`;
      records.set(key, {
        url: r.launchCommand || r.source || `flashpoint://${r.id}`,
        source: 'flashpoint',
        id: r.id,
        title: r.title,
        publisher: r.publisher || '',
        timestamp: r.releaseDate || '',
        era: eraOf(r.releaseDate),
        lang: langOf(r.launchCommand || ''),
        type: extOf(r.launchCommand || '').slice(1) || 'swf',
        size: 0,
        alreadyInSite: false,
        downloaded: hasLocalZip,
        localZip: hasLocalZip ? r.dataPath : undefined,
      });
      total++;
    }
    console.log(`  [Flashpoint] ${total} entrées Monster High (${localZips} ZIP locaux présents)`);
  } finally {
    db.close();
  }
  return { total, localZips };
}

// 5. Monster High Wiki API (7 catégories)
async function mineWiki(records) {
  let total = 0;
  for (const cat of WIKI_CATEGORIES) {
    let cmcontinue = '';
    let catCount = 0;
    for (let page = 0; page < 5; page++) {
      const url = `https://monsterhigh.fandom.com/api.php?action=query&list=categorymembers&cmtitle=${encodeURIComponent('Category:' + cat)}&cmlimit=500&format=json${cmcontinue ? '&cmcontinue=' + encodeURIComponent(cmcontinue) : ''}`;
      const buf = await curlGet(url, 20, 2);
      if (!buf) break;
      let data;
      try { data = JSON.parse(buf.toString('utf8')); } catch { break; }
      const members = data?.query?.categorymembers || [];
      for (const m of members) {
        const title = m.title || '';
        const ext = extOf(title);
        const key = `wiki:${title.toLowerCase()}`;
        if (!records.has(key)) {
          records.set(key, {
            url: `https://monsterhigh.fandom.com/wiki/${encodeURIComponent(title.replace(/ /g, '_'))}`,
            source: 'mh-wiki',
            category: cat,
            title,
            timestamp: '',
            era: eraOf(title),
            lang: 'en-US',
            type: ext ? ext.slice(1) : 'wiki',
            size: 0,
            alreadyInSite: false,
            downloaded: false,
          });
          total++;
          catCount++;
        }
      }
      cmcontinue = data?.continue?.cmcontinue || '';
      if (!cmcontinue) break;
      await sleep(250);
    }
    console.log(`  [Wiki] Category:${cat} -> ${catCount} éléments`);
  }
  return total;
}

export function buildReport(items) {
  const bySource = {};
  const byEra = {};
  const byLang = {};
  const byType = {};
  let inSiteCount = 0;
  let downloadedCount = 0;
  const swfWithRoutes = [];
  const novelTreasures = [];

  for (const x of items) {
    bySource[x.source] = (bySource[x.source] || 0) + 1;
    byEra[x.era || 'unknown'] = (byEra[x.era || 'unknown'] || 0) + 1;
    byLang[x.lang || 'en-US'] = (byLang[x.lang || 'en-US'] || 0) + 1;
    byType[x.type || 'other'] = (byType[x.type || 'other'] || 0) + 1;
    if (x.alreadyInSite) inSiteCount++;
    if (x.downloaded) downloadedCount++;
    if (x.swfRoutes?.length) swfWithRoutes.push(x);
    if (!x.alreadyInSite && (x.downloaded || x.type === 'swf' || x.type === 'ttf' || x.type === 'mp3' || x.type === 'xml')) {
      novelTreasures.push(x);
    }
  }

  const tbl = (obj) => Object.entries(obj).sort((a, b) => b[1] - a[1]).map(([k, v]) => `| \`${k}\` | ${v} |`).join('\n');

  const lines = [
    '# Rapport de Datamining G1 — ComebackMH (Phase 9 bis)',
    `_Généré le ${new Date().toISOString()}_`,
    '',
    `- **Total ressources uniques recensées :** ${items.length}`,
    `- **Déjà présentes dans \`site/\` :** ${inSiteCount}`,
    `- **Téléchargées & validées localement (\`data/datamine/\` ou ZIP Flashpoint) :** ${downloadedCount}`,
    `- **Nouveaux SWF avec routes internes extraites :** ${swfWithRoutes.length}`,
    '',
    '## Répartition par source',
    '| Source | Entrées |',
    '|---|---:|',
    tbl(bySource),
    '',
    '## Répartition par ère (2010–2015)',
    '| Ère | Entrées |',
    '|---|---:|',
    tbl(byEra),
    '',
    '## Répartition par langue',
    '| Langue | Entrées |',
    '|---|---:|',
    tbl(byLang),
    '',
    '## Répartition par type (top 15)',
    '| Type | Entrées |',
    '|---|---:|',
    Object.entries(byType).sort((a, b) => b[1] - a[1]).slice(0, 15).map(([k, v]) => `| \`${k}\` | ${v} |`).join('\n'),
    '',
    '## Pépites inédites hors `site/` (échantillon prioritaire pour Phases 10–26)',
    ...novelTreasures.slice(0, 80).map((x) => `- **[${x.source} · ${x.era} · ${x.type}]** ${x.title ? `${x.title} — ` : ''}\`${x.url}\`${x.file ? ` → \`data/datamine/${x.file}\`` : ''}`),
  ];

  if (swfWithRoutes.length) {
    lines.push('', '## Routes internes extraites des nouveaux SWF');
    for (const s of swfWithRoutes.slice(0, 20)) {
      lines.push(`- \`${s.url}\` (${s.swfRoutes.length} routes) : ${s.swfRoutes.slice(0, 8).map((r) => `\`${r}\``).join(', ')}`);
    }
  }
  return lines.join('\n') + '\n';
}

function runSelfTest() {
  assert.equal(extOf('http://www.monsterhigh.com/files/test.SWF?v=1'), '.swf');
  assert.equal(eraOf('20130520042709'), '2013');
  assert.equal(langOf('http://www.monsterhigh.com/fr-fr/home'), 'fr-FR');
  assert.equal(validMagic(Buffer.from([0x43, 0x57, 0x53, 0x09, 0, 0, 0, 0]), '.swf'), true);
  assert.equal(validMagic(Buffer.from('<html>kids.mattel.com</html>'), '.swf'), false);
  assert.equal(validMagic(Buffer.from('<?xml version="1.0"?><nodes/>'), '.xml'), true);
  assert.equal(validMagic(Buffer.from('<!DOCTYPE html><html></html>'), '.xml'), false);
  const fakeSwf = Buffer.concat([Buffer.from('FWS\x09\x00\x00\x00\x00'), Buffer.from('abc/files/promo_1.jpg\x00/assets/en-US/test.xml\x00')]);
  assert.deepEqual(extractSwfRoutes(fakeSwf), ['/files/promo_1.jpg', '/assets/en-US/test.xml']);
  const rep = buildReport([{ url: 'http://m.monsterhigh.com/a.ttf', source: 'wayback', era: '2012', lang: 'en-US', type: 'ttf', alreadyInSite: false, downloaded: true, file: 'x.ttf' }]);
  assert.ok(rep.includes('Rapport de Datamining G1') && rep.includes('`ttf`'));
  console.log('datamine-g1.mjs --self-test OK');
}

async function main() {
  if (process.argv.includes('--self-test')) return runSelfTest();

  fs.mkdirSync(DATA_DIR, { recursive: true });
  const srcArg = process.argv.includes('--sources') ? process.argv[process.argv.indexOf('--sources') + 1] : 'wayback,cc,ia,flashpoint,wiki';
  const enabled = new Set(srcArg.split(',').map((s) => s.trim().toLowerCase()));
  const maxDl = process.argv.includes('--max-downloads') ? Number(process.argv[process.argv.indexOf('--max-downloads') + 1]) : 60;

  const records = new Map();
  // Charger l'existant (data/datamine-index.json puis data/datamine/index.json hérité)
  for (const prevPath of [LEGACY_INDEX, OUT_INDEX]) {
    if (!fs.existsSync(prevPath)) continue;
    try {
      const arr = JSON.parse(fs.readFileSync(prevPath, 'utf8'));
      for (const x of arr) {
        const key = `${x.source || 'wayback'}:${(x.identifier || x.id || x.title || x.url || '').toLowerCase()}`;
        if (!records.has(key)) {
          records.set(key, { ...x, downloaded: Boolean(x.downloaded || x.file), alreadyInSite: inSite(x.url || '') });
        }
      }
    } catch {}
  }
  console.log(`Préchargé ${records.size} entrées existantes.`);

  if (enabled.has('flashpoint')) {
    console.log('\n[1/5] Flashpoint local...');
    mineFlashpoint(records);
  }
  if (enabled.has('wiki')) {
    console.log('\n[2/5] Monster High Wiki API...');
    await mineWiki(records);
  }
  if (enabled.has('ia')) {
    console.log('\n[3/5] Internet Archive...');
    await mineInternetArchive(records);
  }
  if (enabled.has('cc')) {
    console.log('\n[4/5] Common Crawl (2013–2015)...');
    await mineCommonCrawl(records);
  }
  if (enabled.has('wayback')) {
    console.log(`\n[5/5] Wayback Machine CDX (18 domaines, max ${maxDl} téléchargements)...`);
    const wb = await mineWayback(records, maxDl);
    console.log(`  Wayback résumé : ${wb.cdxHits} URLs CDX, ${wb.downloaded} nouveaux fichiers validés.`);
  }

  const items = [...records.values()];
  fs.writeFileSync(OUT_INDEX, JSON.stringify(items, null, 2));
  fs.writeFileSync(OUT_REPORT, buildReport(items));
  console.log(`\nTerminé : ${items.length} ressources -> data/datamine-index.json + data/datamine-report.md`);
}

main().catch((e) => { console.error(e); process.exit(1); });
