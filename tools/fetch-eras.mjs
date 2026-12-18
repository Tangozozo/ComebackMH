// Phase 5 : Aspire les vrais fichiers propres à chaque ère G1 (2011, 2012, 2014-15) dans site/eras/<ere>/
// Validation stricte par magic bytes + vérification de différence binaire par rapport à 2013
// Usage: node tools/fetch-eras.mjs
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';

const execFileAsync = promisify(execFile);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE_DIR = path.join(ROOT, 'site');

const FLASH_ERA_FILES = [
  '/assets/en-US/pages/home/home_intro.swf',
  '/assets/en-US/pages/home/home_content.swf',
  '/assets/en-US/global/swf/site_nav.swf',
  '/assets/en-US/global/xml/global_config.xml',
  '/promo/xml',
  '/scream_deck/xml',
  '/spirit-meter/xml',
  '/prize/xml',
  '/game/xml',
];

const ERAS = [
  { id: '2011', ts: '20110601', maxYear: 2011, label: '2010–2011 (Classic G1)' },
  { id: '2012', ts: '20120601', maxYear: 2012, label: '2012 (Sweet 1600 / Ghouls Rule)' },
];

const sha1 = (buf) => crypto.createHash('sha1').update(buf).digest('hex');

function isValid(relPath, buf) {
  if (!buf || buf.length < 32) return false;
  const ext = path.extname(relPath).toLowerCase();
  if (ext === '.swf') return /^(FWS|CWS|ZWS)/.test(buf.subarray(0, 3).toString('ascii'));
  if (ext === '.xml' || relPath.includes('/xml')) return buf.subarray(0, 64).toString('utf8').trimStart().startsWith('<');
  return true;
}

async function checkAvail(url, ts, maxYear) {
  try {
    const res = await fetch(
      `https://archive.org/wayback/available?url=${encodeURIComponent(url)}&timestamp=${ts}`,
      { signal: AbortSignal.timeout(9000) }
    );
    if (!res.ok) return null;
    const j = await res.json();
    const s = j.archived_snapshots?.closest;
    if (!s?.available || !s.url) return null;
    const yr = Number(s.timestamp.slice(0, 4));
    if (yr > maxYear) return null;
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
  for (const era of ERAS) {
    console.log(`\n=== Ère ${era.id} : ${era.label} (cible ${era.ts}, <= ${era.maxYear}) ===`);
    let saved = 0;
    for (const relPath of FLASH_ERA_FILES) {
      const snap = await checkAvail(`www.monsterhigh.com${relPath}`, era.ts, era.maxYear);
      if (!snap) {
        console.log(`  [MISS] ${relPath}`);
        continue;
      }
      const buf = await curlRaw(snap.url);
      if (!buf || !isValid(relPath, buf)) {
        console.log(`  [BAD]  ${relPath} (@ ${snap.timestamp.slice(0, 8)})`);
        continue;
      }

      // Compare avec le fichier 2013 pour ne pas dupliquer un fichier strictement identique
      const baseFileRel = path.extname(relPath) ? relPath : `${relPath}.xml`;
      const basePath = path.join(SITE_DIR, relPath.slice(1));
      const basePathXml = path.join(SITE_DIR, baseFileRel.slice(1));
      let baseBuf = await fs.readFile(basePath).catch(() => null);
      if (!baseBuf) baseBuf = await fs.readFile(basePathXml).catch(() => null);

      const finalBuf = (relPath.endsWith('.xml') || relPath.includes('/xml'))
        ? Buffer.from(buf.toString('utf8').replace(/https?:\/\/(?:www|fr)\.monsterhigh\.com\//gi, '/'), 'utf8')
        : buf;

      if (baseBuf && sha1(baseBuf) === sha1(finalBuf)) {
        console.log(`  [SAME] ${relPath} (identique à 2013 @ ${snap.timestamp.slice(0, 8)})`);
        continue;
      }

      const dest = path.join(SITE_DIR, 'eras', era.id, baseFileRel.slice(1));
      await fs.mkdir(path.dirname(dest), { recursive: true });
      await fs.writeFile(dest, finalBuf);
      saved++;
      console.log(`  [OK]   ${relPath} (${finalBuf.length} o | diff de 2013 @ ${snap.timestamp.slice(0, 8)})`);
    }
    console.log(`  -> ${saved} fichiers distincts sauvegardés dans site/eras/${era.id}/`);
  }

  // Vérifie aussi les snapshots HTML5 2014-2015 de la home
  console.log('\n=== Sondage refonte HTML5 2014–2015 ===');
  for (const u of ['www.monsterhigh.com/en-us/index.html', 'www.monsterhigh.com/fr-fr/index.html', 'play.monsterhigh.com/en-us/index.html']) {
    const snap = await checkAvail(u, '20141001', 2015);
    console.log(`  ${u} => ${snap ? snap.timestamp + ' ' + snap.url : 'NONE'}`);
  }
}

main();
