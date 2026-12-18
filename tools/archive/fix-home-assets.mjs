// Réécrit les URLs absolues monsterhigh.com dans les XML locaux -> chemins relatifs /
// et télécharge toutes les images/sons référencés (avatars iCoffin, cartes promo, etc.)
// Usage: node tools/fix-home-assets.mjs
import fs from 'node:fs/promises';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';

const execFileAsync = promisify(execFile);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE_DIR = path.join(ROOT, 'site');

const XML_FILES = [
  'scream_deck/xml',
  'promo/xml',
  'prize/xml',
  'spirit-meter/xml',
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function curlGet(url, retries = 2) {
  for (let i = 0; i < retries; i++) {
    try {
      const { stdout } = await execFileAsync(
        'curl.exe',
        ['-sL', '--max-time', '15', '-w', '\n%{http_code}', url],
        { encoding: 'buffer', maxBuffer: 50 * 1024 * 1024 }
      );
      const sep = stdout.lastIndexOf(0x0a);
      const code = Number(stdout.subarray(sep + 1).toString('ascii').trim());
      const body = stdout.subarray(0, sep);
      if (code === 200) {
        const head = body.subarray(0, 400).toString('utf8');
        if (head.includes('Internet Archive: Temporarily Offline')) {
          await sleep(6000);
          continue;
        }
        if (head.includes('Wayback Machine has not archived')) return null;
        return body;
      }
      if (code === 404) return null;
      await sleep(4000 * (i + 1));
    } catch {
      await sleep(3000 * (i + 1));
    }
  }
  return null;
}

async function main() {
  const assetPaths = new Set();

  for (const rel of XML_FILES) {
    const full = path.join(SITE_DIR, rel);
    let txt;
    try {
      txt = await fs.readFile(full, 'utf8');
    } catch { continue; }

    // Trouve toutes les URLs /files/... (absolues ou déjà relatives, en excluant ]]> des CDATA)
    const matches = txt.match(/(?:https?:\/\/(?:www|fr)\.monsterhigh\.com)?(\/files\/[^"'<\s\]]+)/gi) || [];
    for (const m of matches) {
      const idx = m.indexOf('/files/');
      if (idx >= 0) assetPaths.add(m.slice(idx).split('?')[0]);
    }

    // Réécrit les URLs absolues -> relatives pour supprimer les erreurs CORS
    const rewritten = txt.replace(/https?:\/\/(?:www|fr)\.monsterhigh\.com\//gi, '/');
    if (rewritten !== txt) {
      await fs.writeFile(full, rewritten, 'utf8');
      console.log(`[XML REWRITTEN] ${rel}`);
    }
  }

  // Images d'abord (visuels immédiats), MP3 ensuite
  const sorted = [...assetPaths].sort((a, b) => Number(a.endsWith('.mp3')) - Number(b.endsWith('.mp3')));
  console.log(`\nTéléchargement de ${sorted.length} médias référencés par la Home (images en priorité)...`);
  let ok = 0, cached = 0, miss = 0;

  for (const relPath of sorted) {
    const dest = path.join(SITE_DIR, relPath.slice(1));
    try {
      const st = await fs.stat(dest);
      if (st.size > 0) {
        cached++;
        console.log(`  [CACHED] ${relPath} (${st.size} o)`);
        continue;
      }
    } catch {}

    const buf = await curlGet(`https://web.archive.org/web/2013id_/http://www.monsterhigh.com${relPath}`);
    if (buf && buf.length > 0) {
      await fs.mkdir(path.dirname(dest), { recursive: true });
      await fs.writeFile(dest, buf);
      ok++;
      console.log(`  [OK]     ${relPath} (${buf.length} o)`);
    } else {
      miss++;
      console.log(`  [404]    ${relPath}`);
    }
    await sleep(1800);
  }

  console.log(`\nBilan médias Home : ${cached} en cache, ${ok} téléchargés, ${miss} manquants.`);
}

main();
