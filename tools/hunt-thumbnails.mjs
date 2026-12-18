// Phase 2 : Chasse multi-dates (2011, 2012, 2013) des vrais médias /files/* (avatars iCoffin, MP3,
// miniatures Home & Games) + anciens feed.xml CDA via archive.org/wayback/available + validation magic bytes
// Usage: node tools/hunt-thumbnails.mjs
import fs from 'node:fs/promises';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';

const execFileAsync = promisify(execFile);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE_DIR = path.join(ROOT, 'site');

const TIMESTAMPS = ['20130129', '20120601', '20110601'];

function isValidMedia(relPath, buf) {
  if (!buf || buf.length < 32) return false;
  const ext = path.extname(relPath).toLowerCase();
  if (ext === '.png') return buf.subarray(0, 4).toString('hex') === '89504e47';
  if (ext === '.jpg' || ext === '.jpeg') return buf.subarray(0, 3).toString('hex') === 'ffd8ff';
  if (ext === '.gif') return /^GIF8[79]a/.test(buf.subarray(0, 6).toString('ascii'));
  if (ext === '.swf') return /^(FWS|CWS|ZWS)/.test(buf.subarray(0, 3).toString('ascii'));
  if (ext === '.mp3') {
    const h = buf.subarray(0, 3).toString('ascii');
    return h === 'ID3' || (buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0);
  }
  return true;
}

async function checkAvail(relPath) {
  for (const ts of TIMESTAMPS) {
    try {
      const res = await fetch(
        `https://archive.org/wayback/available?url=${encodeURIComponent('www.monsterhigh.com' + relPath)}&timestamp=${ts}`,
        { signal: AbortSignal.timeout(8000) }
      );
      if (!res.ok) continue;
      const data = await res.json();
      const s = data?.archived_snapshots?.closest;
      if (s?.available && s.url && Number(s.timestamp.slice(0, 4)) <= 2015) {
        return s;
      }
    } catch {}
  }
  return null;
}

async function curlRaw(snapshotUrl) {
  const rawUrl = snapshotUrl.replace(/\/web\/(\d+)\//, '/web/$1id_/');
  try {
    const { stdout } = await execFileAsync(
      'curl.exe',
      ['-sL', '--max-time', '25', '-w', '\n%{http_code}', rawUrl],
      { encoding: 'buffer', maxBuffer: 50 * 1024 * 1024 }
    );
    const sep = stdout.lastIndexOf(0x0a);
    const code = Number(stdout.subarray(sep + 1).toString('ascii').trim());
    const body = stdout.subarray(0, sep);
    return code === 200 ? body : null;
  } catch {
    return null;
  }
}

async function runPool(items, concurrency, fn) {
  let i = 0;
  await Promise.all(Array.from({ length: concurrency }, async () => {
    while (i < items.length) await fn(items[i++]);
  }));
}

async function main() {
  // 1) Collecte tous les /files/* référencés dans promo/xml, scream_deck/xml, prize/xml, game/xml.xml, game/xml/featured.xml
  const xmlSources = [
    'promo/xml',
    'scream_deck/xml',
    'prize/xml',
    'game/xml.xml',
    'game/xml/featured.xml',
  ];
  const fileSet = new Set();
  for (const rel of xmlSources) {
    const txt = await fs.readFile(path.join(SITE_DIR, rel), 'utf8').catch(() => '');
    for (const m of txt.matchAll(/(\/files\/[^"'<\s\]]+\.(?:png|jpg|jpeg|gif|swf|mp3))/gi)) {
      fileSet.add(m[1]);
    }
  }
  // Ajoute aussi les avatars sans suffixe _0/_1/_2
  for (const c of ['frankie', 'draculaura', 'clawdeen', 'lagoona', 'cleo', 'deuce', 'ghoulia']) {
    fileSet.add(`/files/icon_twitter_${c}.png`);
  }

  const list = [...fileSet];
  console.log(`=== 1) Scan multi-dates (2011-2013) de ${list.length} médias /files/* ===`);
  const hits = [];

  await runPool(list, 6, async (relPath) => {
    const dest = path.join(SITE_DIR, relPath.slice(1));
    try {
      const existing = await fs.readFile(dest);
      if (isValidMedia(relPath, existing)) return;
    } catch {}
    const snap = await checkAvail(relPath);
    if (snap) {
      console.log(`  [HIT] ${relPath} @ ${snap.timestamp.slice(0, 8)}`);
      hits.push({ relPath, dest, snap });
    }
  });

  console.log(`  -> ${hits.length} médias repérés sur Wayback. Téléchargement + validation magic bytes...`);
  let ok = 0, bad = 0;
  for (const { relPath, dest, snap } of hits) {
    const buf = await curlRaw(snap.url);
    if (buf && isValidMedia(relPath, buf)) {
      await fs.mkdir(path.dirname(dest), { recursive: true });
      await fs.writeFile(dest, buf);
      ok++;
      console.log(`  [OK]  ${relPath} (${buf.length} o)`);
    } else {
      bad++;
      console.log(`  [BAD] ${relPath} (invalide/HTML)`);
    }
  }

  // 2) Sondage des anciens feed.xml CDA (2011-2012) pour voir si d'autres slides SWF sont archivées
  console.log('\n=== 2) Sondage feed.xml CDA 2011-2012 ===');
  for (const ts of ['20110601', '20120101', '20120601', '20121101']) {
    try {
      const res = await fetch(
        `https://archive.org/wayback/available?url=${encodeURIComponent('www.monsterhigh.com/mattel_cda/xml/177/feed.xml')}&timestamp=${ts}`,
        { signal: AbortSignal.timeout(8000) }
      );
      const j = await res.json();
      const s = j.archived_snapshots?.closest;
      console.log(`  ts=${ts} => ${s?.available ? s.timestamp : 'NONE'}`);
    } catch {}
  }

  // 3) Corrige SmartURL dans feed.xml : /files/ -> http://localhost:2013/files/
  const feedPath = path.join(SITE_DIR, 'mattel_cda/xml/177/feed.xml');
  const feedTxt = await fs.readFile(feedPath, 'utf8').catch(() => '');
  if (feedTxt) {
    const fixed = feedTxt
      .replace(/<!\[CDATA\[\/files\//g, '<![CDATA[http://localhost:2013/files/')
      .replace(/<!\[CDATA\[\//g, '<![CDATA[http://localhost:2013/');
    if (fixed !== feedTxt) {
      await fs.writeFile(feedPath, fixed, 'utf8');
      console.log('\n[FIXED] SmartURL dans site/mattel_cda/xml/177/feed.xml -> http://localhost:2013/...');
    }
  }

  console.log(`\nBilan Phase 2 : ${ok} vrais médias téléchargés, ${bad} rejetés, ${list.length - hits.length} absents de Wayback.`);
}

main();
