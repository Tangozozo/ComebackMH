// Phase 5 : Aspire les vrais CSS/JS/images de la refonte HTML5 FR d'octobre 2014 dans site/eras/2014/
// et génère site/eras/2014/index.html autonome avec switch retour 2013
// Usage: node tools/fetch-era-2014.mjs
import fs from 'node:fs/promises';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';

const execFileAsync = promisify(execFile);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ERA_DIR = path.join(ROOT, 'site', 'eras', '2014');
const TARGET_TS = '20141010';

function isValid(relPath, buf) {
  if (!buf || buf.length < 16) return false;
  const ext = path.extname(relPath).toLowerCase();
  if (ext === '.png') return buf.subarray(0, 4).toString('hex') === '89504e47';
  if (ext === '.jpg' || ext === '.jpeg') return buf.subarray(0, 3).toString('hex') === 'ffd8ff';
  if (ext === '.gif') return /^GIF8[79]a/.test(buf.subarray(0, 6).toString('ascii'));
  if (ext === '.css' || ext === '.js') {
    const h = buf.subarray(0, 120).toString('utf8').trimStart();
    return !h.startsWith('<!DOCTYPE') && !h.startsWith('<html');
  }
  return true;
}

async function checkAvail(relPath) {
  try {
    const res = await fetch(
      `https://archive.org/wayback/available?url=${encodeURIComponent('www.monsterhigh.com' + relPath)}&timestamp=${TARGET_TS}`,
      { signal: AbortSignal.timeout(8000) }
    );
    if (!res.ok) return null;
    const j = await res.json();
    const s = j.archived_snapshots?.closest;
    if (!s?.available || !s.url || Number(s.timestamp.slice(0, 4)) > 2016) return null;
    return s;
  } catch {
    return null;
  }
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

function extractUrls(text, baseUrl = 'http://www.monsterhigh.com/fr-fr/index.html') {
  const urls = new Set();
  const re = /(?:href|src)=["']([^"']+)["']|url\(["']?([^"')]+)["']?\)/gi;
  let m;
  while ((m = re.exec(text)) !== null) {
    const raw = (m[1] || m[2] || '').trim();
    if (!raw || raw.startsWith('data:') || raw.startsWith('#') || raw.startsWith('javascript:')) continue;
    try {
      const u = new URL(raw, baseUrl);
      if (u.hostname.endsWith('monsterhigh.com') && /\.(css|js|png|jpg|jpeg|gif|ico|woff|ttf|svg)$/i.test(u.pathname)) {
        urls.add(u.pathname);
      }
    } catch {}
  }
  return [...urls];
}

async function downloadBatch(relPaths) {
  const hits = [];
  await runPool(relPaths, 8, async (rel) => {
    const dest = path.join(ERA_DIR, rel.slice(1));
    try {
      const st = await fs.stat(dest);
      if (st.size > 0) return;
    } catch {}
    const snap = await checkAvail(rel);
    if (snap) hits.push({ rel, dest, snap });
  });

  let ok = 0;
  const downloadedCss = [];
  await runPool(hits, 3, async ({ rel, dest, snap }) => {
    const buf = await curlRaw(snap.url);
    if (buf && isValid(rel, buf)) {
      await fs.mkdir(path.dirname(dest), { recursive: true });
      await fs.writeFile(dest, buf);
      ok++;
      if (rel.endsWith('.css')) downloadedCss.push({ rel, dest });
    }
  });
  return { found: hits.length, ok, downloadedCss };
}

async function main() {
  let html = await fs.readFile(path.join(ERA_DIR, 'raw-2014.html'), 'utf8');

  const htmlAssets = extractUrls(html);
  console.log(`Ère 2014 (HTML5 FR) : ${htmlAssets.length} assets référencés dans raw-2014.html...`);
  const r1 = await downloadBatch(htmlAssets);
  console.log(`  -> ${r1.ok}/${r1.found} assets HTML téléchargés (${r1.downloadedCss.length} CSS).`);

  // Extrait les images/fonts dans les CSS téléchargés
  const cssAssets = new Set();
  for (const { rel, dest } of r1.downloadedCss) {
    const css = await fs.readFile(dest, 'utf8').catch(() => '');
    for (const u of extractUrls(css, `http://www.monsterhigh.com${rel}`)) cssAssets.add(u);
  }
  if (cssAssets.size > 0) {
    console.log(`Scan de ${cssAssets.size} images/fonts dans les CSS 2014...`);
    const r2 = await downloadBatch([...cssAssets]);
    console.log(`  -> ${r2.ok}/${r2.found} assets CSS téléchargés.`);
  }

  // Nettoie les trackers (New Relic, Tealium) et injecte le switch discret d'époque dans le footer
  html = html
    .replace(/<script[^>]*NREUM[\s\S]*?<\/script>/gi, '')
    .replace(/https?:\/\/www\.monsterhigh\.com\//gi, '/')
    .replace(/<\/body>/i, `
<div style="background:#000;border-top:1px solid #222;padding:10px;text-align:center;font-family:Arial,sans-serif;font-size:11px;color:#888;">
  G1 Era:
  <a href="/home?era=2011" style="color:#aaa;margin:0 6px;text-decoration:none;">2010–2011</a> |
  <a href="/home?era=2012" style="color:#aaa;margin:0 6px;text-decoration:none;">2012</a> |
  <a href="/home?era=2013" style="color:#aaa;margin:0 6px;text-decoration:none;">2013 (Flash)</a> |
  <a href="/home?era=2014" style="color:#ec008c;font-weight:bold;margin:0 6px;text-decoration:none;">2014–2015 (HTML5 FR)</a>
</div>
</body>`);

  await fs.writeFile(path.join(ERA_DIR, 'index.html'), html, 'utf8');
  console.log('site/eras/2014/index.html généré !');
}

main();
