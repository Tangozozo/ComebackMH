// Réécrit site/mattel_cda/xml/177/feed.xml en chemins locaux et télécharge les slides/fonts CDA valides
// Usage: node tools/fetch-cda.mjs
import fs from 'node:fs/promises';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';

const execFileAsync = promisify(execFile);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE_DIR = path.join(ROOT, 'site');
const FEED_PATH = path.join(SITE_DIR, 'mattel_cda/xml/177/feed.xml');

function isValid(relPath, buf) {
  if (!buf || buf.length < 32) return false;
  const ext = path.extname(relPath).toLowerCase();
  if (ext === '.swf') return /^(FWS|CWS|ZWS)/.test(buf.subarray(0, 3).toString('ascii'));
  if (ext === '.png') return buf.subarray(0, 4).toString('hex') === '89504e47';
  if (ext === '.jpg' || ext === '.jpeg') return buf.subarray(0, 3).toString('hex') === 'ffd8ff';
  return true;
}

async function checkAndDownload(relPath) {
  const dest = path.join(SITE_DIR, relPath.slice(1));
  try {
    const existing = await fs.readFile(dest);
    if (isValid(relPath, existing)) return { status: 'cached', size: existing.length };
  } catch {}

  const res = await fetch(
    `https://archive.org/wayback/available?url=${encodeURIComponent('www.monsterhigh.com' + relPath)}&timestamp=20130425`,
    { signal: AbortSignal.timeout(10000) }
  );
  const data = await res.json();
  const s = data?.archived_snapshots?.closest;
  if (!s?.available || !s.url || Number(s.timestamp.slice(0, 4)) > 2016) {
    return { status: 'miss' };
  }
  const rawUrl = s.url.replace(/\/web\/(\d+)\//, '/web/$1id_/');
  const { stdout } = await execFileAsync(
    'curl.exe',
    ['-sL', '--max-time', '25', '-w', '\n%{http_code}', rawUrl],
    { encoding: 'buffer', maxBuffer: 50 * 1024 * 1024 }
  );
  const sep = stdout.lastIndexOf(0x0a);
  const code = Number(stdout.subarray(sep + 1).toString('ascii').trim());
  const body = stdout.subarray(0, sep);
  if (code === 200 && isValid(relPath, body)) {
    await fs.mkdir(path.dirname(dest), { recursive: true });
    await fs.writeFile(dest, body);
    return { status: 'ok', size: body.length, ts: s.timestamp.slice(0, 8) };
  }
  return { status: 'bad' };
}

async function main() {
  let xml = await fs.readFile(FEED_PATH, 'utf8');
  const urls = new Set();
  for (const m of xml.matchAll(/(?:https?:\/\/www\.monsterhigh\.com)?(\/files\/[^\]"'<\s]+)/gi)) {
    urls.add(m[1]);
  }
  // Fonts CDA référencées par feed.xml
  urls.add('/cda/swf/Housterr.swf');
  urls.add('/cda/swf/Triplex.swf');
  urls.add('/assets/en-US/global/cda/swf/Housterr.swf');
  urls.add('/assets/en-US/global/cda/swf/Triplex.swf');

  xml = xml.replace(/https?:\/\/www\.monsterhigh\.com\//gi, '/');
  await fs.writeFile(FEED_PATH, xml, 'utf8');
  console.log(`feed.xml réécrit. Vérification de ${urls.size} assets CDA...`);

  for (const u of urls) {
    const r = await checkAndDownload(u);
    console.log(`  [${r.status.toUpperCase()}] ${u}${r.size ? ` (${r.size} o)` : ''}`);
  }
}

main();
