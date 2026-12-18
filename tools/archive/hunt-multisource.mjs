// Chasse multi-sources rapide (Phase 1 bis + Phase 2) via archive.org/wayback/available + validation magic bytes
// Usage: node tools/hunt-multisource.mjs
import fs from 'node:fs/promises';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';

const execFileAsync = promisify(execFile);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE_DIR = path.join(ROOT, 'site');

// Miroirs prioritaires (US d'abord, puis UK et FR pour les bios)
const MIRRORS_FULL = [
  { host: 'www.monsterhigh.com', lang: 'en-US' },
  { host: 'uk.monsterhigh.com', lang: 'en-GB' },
  { host: 'fr.monsterhigh.com', lang: 'fr' },
];
const MIRRORS_US = [{ host: 'www.monsterhigh.com', lang: 'en-US' }];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function isValidPayload(relPath, buf) {
  if (!buf || buf.length < 32) return false;
  const ext = path.extname(relPath).toLowerCase();
  if (ext === '.swf') return /^(FWS|CWS|ZWS)/.test(buf.subarray(0, 3).toString('ascii'));
  if (ext === '.png') return buf.subarray(0, 4).toString('hex') === '89504e47';
  if (ext === '.jpg' || ext === '.jpeg') return buf.subarray(0, 3).toString('hex') === 'ffd8ff';
  if (ext === '.xml' || relPath.includes('/xml')) return buf.subarray(0, 64).toString('utf8').trimStart().startsWith('<');
  return true;
}

async function checkAvailability(fullUrl) {
  try {
    const res = await fetch(
      `https://archive.org/wayback/available?url=${encodeURIComponent(fullUrl)}&timestamp=20130129`,
      { signal: AbortSignal.timeout(10000) }
    );
    if (!res.ok) return null;
    const data = await res.json();
    const s = data?.archived_snapshots?.closest;
    if (!s?.available || !s.url) return null;
    // Ignore les captures post-2016 (redirections kids.mattel.com)
    if (Number(s.timestamp.slice(0, 4)) > 2016) return null;
    return s;
  } catch {
    return null;
  }
}

async function downloadSnapshot(snapshotUrl) {
  // Injecte id_ pour récupérer le fichier brut sans wrapper Wayback
  const rawUrl = snapshotUrl.replace(/\/web\/(\d+)\//, '/web/$1id_/');
  try {
    const { stdout } = await execFileAsync(
      'curl.exe',
      ['-sL', '--max-time', '30', '-w', '\n%{http_code}', rawUrl],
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

async function main() {
  const xml = await fs.readFile(path.join(SITE_DIR, 'assets/en-US/global/xml/global_config.xml'), 'utf8');

  // 1) Collecte les 24 fiches bios + toutes les pages principales depuis global_config.xml
  const targets = []; // { localRel, assetSubPath (after /assets/<lang>/) OR rootPath }
  const pageRe = /<page\s+id="([^"]+)"[^>]*>([\s\S]*?)<\/page>/gi;
  let pm;
  while ((pm = pageRe.exec(xml)) !== null) {
    const pageId = pm[1];
    if (pageId === 'home' || pageId === 'bios' || pageId === 'games') continue;
    const itemRe = /<item[^>]+url="([^"]+)"/g;
    let im;
    while ((im = itemRe.exec(pm[2])) !== null) {
      const raw = im[1];
      if (raw.startsWith('[PAGE]')) {
        const sub = `pages/${pageId}/${raw.slice(6)}`;
        targets.push({ localRel: `/assets/en-US/${sub}`, assetSub: sub });
      } else if (raw.startsWith('/')) {
        targets.push({ localRel: raw, rootPath: raw });
      }
    }
  }

  // Dédoublonnage + priorité aux 24 bios individuelles d'abord
  const uniq = new Map();
  for (const t of targets) uniq.set(t.localRel, t);
  const list = [...uniq.values()].sort((a, b) => Number(!a.localRel.includes('/bios_')) - Number(!b.localRel.includes('/bios_')));

  console.log(`Scan parallèle rapide (5 threads) de ${list.length} fichiers (24 bios en priorité)...\n`);
  const hits = [];
  let cached = 0;

  let idx = 0;
  await Promise.all(Array.from({ length: 5 }, async () => {
    while (idx < list.length) {
      const item = list[idx++];
      const fileRel = path.extname(item.localRel) ? item.localRel : `${item.localRel}.xml`;
      const dest = path.join(SITE_DIR, fileRel.slice(1));
      try {
        const existing = await fs.readFile(dest);
        if (isValidPayload(item.localRel, existing)) {
          cached++;
          continue;
        }
      } catch {}

      const mirrors = item.localRel.includes('/bios_') ? MIRRORS_FULL : MIRRORS_US;
      const candidates = item.assetSub
        ? mirrors.map((m) => ({ url: `${m.host}/assets/${m.lang}/${item.assetSub}`, label: `${m.host}/${m.lang}` }))
        : [{ url: `www.monsterhigh.com${item.rootPath}`, label: 'www.monsterhigh.com' }];

      for (const c of candidates) {
        const snap = await checkAvailability(c.url);
        if (snap) {
          hits.push({ item, dest, snap, label: c.label });
          console.log(`  [HIT]  ${item.localRel} (${c.label} @ ${snap.timestamp.slice(0, 8)})`);
          break;
        }
      }
    }
  }));

  console.log(`\n${hits.length} fichiers trouvés sur Wayback (${cached} déjà en cache). Téléchargement séquentiel + vérif magic bytes...`);
  let ok = 0, bad = 0;
  for (const { item, dest, snap, label } of hits) {
    const body = await downloadSnapshot(snap.url);
    if (body && isValidPayload(item.localRel, body)) {
      await fs.mkdir(path.dirname(dest), { recursive: true });
      if (item.localRel.endsWith('.xml') || item.localRel.includes('/xml')) {
        const text = body.toString('utf8').replace(/https?:\/\/(?:www|uk|fr|de|es)\.monsterhigh\.com\//gi, '/');
        await fs.writeFile(dest, text, 'utf8');
      } else {
        await fs.writeFile(dest, body);
      }
      ok++;
      console.log(`  [OK]   ${item.localRel} (${body.length} o | ${label})`);
    } else {
      bad++;
      console.log(`  [BAD]  ${item.localRel} (non-valide / redirection HTML)`);
    }
    await sleep(1200);
  }

  console.log(`\nBilan chasse multi-sources : ${cached} en cache, ${ok} nouveaux fichiers valides récupérés, ${bad} rejetés (HTML), ${list.length - cached - hits.length} absents de Wayback.`);
}

main();
