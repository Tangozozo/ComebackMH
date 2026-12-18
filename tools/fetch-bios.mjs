// Phase 1 : Télécharge les 24 fiches bios individuelles (mh_*.swf) avec validation magic bytes SWF
// Usage: node tools/fetch-bios.mjs
import fs from 'node:fs/promises';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';

const execFileAsync = promisify(execFile);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE_DIR = path.join(ROOT, 'site');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function isValidSwf(buf) {
  if (!buf || buf.length < 32) return false;
  const sig = buf.subarray(0, 3).toString('ascii');
  return sig === 'FWS' || sig === 'CWS' || sig === 'ZWS';
}

async function fetchValidSwf(relPath) {
  // Teste le crawl 2013-01-29 puis 2012-06-01 (évite les redirections kids.mattel.com 2020s grâce à isValidSwf)
  for (const ts of ['20130129', '20120601']) {
    const url = `https://web.archive.org/web/${ts}id_/http://www.monsterhigh.com${relPath}`;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const { stdout } = await execFileAsync(
          'curl.exe',
          ['-sL', '--max-time', '30', '-w', '\n%{http_code}', url],
          { encoding: 'buffer', maxBuffer: 50 * 1024 * 1024 }
        );
        const sep = stdout.lastIndexOf(0x0a);
        const code = Number(stdout.subarray(sep + 1).toString('ascii').trim());
        const body = stdout.subarray(0, sep);
        if (code === 200 && isValidSwf(body)) return { body, ts };
        if (code === 200 || code === 404) break; // HTML 2020s ou 404 -> inutile de retry le même ts
        await sleep(6000);
      } catch {
        await sleep(5000);
      }
    }
    await sleep(1500);
  }
  return null;
}

async function main() {
  const xml = await fs.readFile(path.join(SITE_DIR, 'assets/en-US/global/xml/global_config.xml'), 'utf8');
  // Chaque fiche bio vit dans son propre dossier : /assets/en-US/pages/<pageId>/<swf> (ex: bios_frankie/mh_frankie.swf)
  const pageRe = /<page\s+id="(bios_[a-z0-9_]+)"[^>]*>([\s\S]*?)<\/page>/gi;
  const swfs = [];
  let pm;
  while ((pm = pageRe.exec(xml)) !== null) {
    const swfMatch = pm[2].match(/\[PAGE\](mh_[a-z0-9_]+\.swf)/i);
    if (swfMatch) swfs.push(`/assets/en-US/pages/${pm[1]}/${swfMatch[1]}`);
  }

  console.log(`Phase 1 : Aspiration de ${swfs.length} fiches bios SWF (validation FWS/CWS/ZWS)...`);
  let ok = 0, cached = 0, miss = 0;

  for (const relPath of swfs) {
    const dest = path.join(SITE_DIR, relPath.slice(1));
    try {
      const existing = await fs.readFile(dest);
      if (isValidSwf(existing)) {
        cached++;
        console.log(`  [CACHED] ${relPath} (${existing.length} o)`);
        continue;
      }
    } catch {}

    const r = await fetchValidSwf(relPath);
    if (r) {
      await fs.mkdir(path.dirname(dest), { recursive: true });
      await fs.writeFile(dest, r.body);
      ok++;
      console.log(`  [OK]     ${relPath} (${r.body.length} o, snap ${r.ts})`);
    } else {
      miss++;
      console.log(`  [MISS]   ${relPath}`);
    }
    await sleep(1800);
  }

  console.log(`\nBilan Phase 1 : ${cached} en cache, ${ok} SWF valides téléchargés, ${miss} introuvables.`);
}

main();
