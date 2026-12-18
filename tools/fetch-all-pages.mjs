// Parse global_config.xml et aspire toutes les pages Flash G1 (SWF, XML, images) dans site/
// Usage: node tools/fetch-all-pages.mjs [page1 page2 ...] (sans argument = pages principales du menu)
import fs from 'node:fs/promises';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';

const execFileAsync = promisify(execFile);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE_DIR = path.join(ROOT, 'site');
const GLOBAL_BASE = '/assets/en-US/global/';

const DEFAULT_PAGES = [
  'students', 'bios', 'explore', 'registration', 'academics',
  'athletics', 'arts', 'games', 'lounge', 'fearbook', 'calendar',
  'sweet1600', 'codeentry',
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function curlGet(url, retries = 3) {
  for (let i = 0; i < retries; i++) {
    try {
      const { stdout } = await execFileAsync(
        'curl.exe',
        ['-sL', '--max-time', '35', '-w', '\n%{http_code}', url],
        { encoding: 'buffer', maxBuffer: 50 * 1024 * 1024 }
      );
      const sep = stdout.lastIndexOf(0x0a);
      const code = Number(stdout.subarray(sep + 1).toString('ascii').trim());
      const body = stdout.subarray(0, sep);
      if (code === 200) {
        const head = body.subarray(0, 400).toString('utf8');
        if (head.includes('Internet Archive: Temporarily Offline')) {
          await sleep(12000);
          continue;
        }
        if (head.includes('Wayback Machine has not archived')) return null;
        return body;
      }
      if (code === 404) return null;
      await sleep(10000 * (i + 1));
    } catch {
      await sleep(10000 * (i + 1));
    }
  }
  return null;
}

function parsePagesFromConfig(xml, wantedPages) {
  const targets = new Set();
  const pageRe = /<page\s+id="([^"]+)"[^>]*>([\s\S]*?)<\/page>/g;
  let pm;
  while ((pm = pageRe.exec(xml)) !== null) {
    const pageId = pm[1];
    if (!wantedPages.has(pageId)) continue;
    const body = pm[2];
    const pageFolder = pageId.startsWith('bios_') ? 'bios' : pageId;
    const pageBase = `/assets/en-US/pages/${pageFolder}/`;

    const itemRe = /<item[^>]+url="([^"]+)"/g;
    let im;
    while ((im = itemRe.exec(body)) !== null) {
      let u = im[1]
        .replace('[GLOBAL]', GLOBAL_BASE)
        .replace('[PAGE]', pageBase);
      if (u.startsWith('/')) targets.add(u);
    }
  }
  return [...targets];
}

async function main() {
  const args = process.argv.slice(2);
  const xml = await fs.readFile(path.join(SITE_DIR, 'assets/en-US/global/xml/global_config.xml'), 'utf8');

  let wanted;
  if (args.includes('--all')) {
    wanted = new Set([...xml.matchAll(/<page\s+id="([^"]+)"/g)].map((m) => m[1]));
  } else if (args.length > 0) {
    wanted = new Set(args);
  } else {
    wanted = new Set(DEFAULT_PAGES);
  }

  const urls = parsePagesFromConfig(xml, wanted);
  console.log(`Aspiration de ${urls.length} fichiers pour ${wanted.size} pages (${[...wanted].join(', ')})...`);

  let ok = 0, cached = 0, miss = 0;
  for (const relPath of urls) {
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
      // Si c'est un XML, réécrit directement les URLs monsterhigh.com -> /
      if (relPath.endsWith('.xml') || relPath.includes('/xml')) {
        const text = buf.toString('utf8').replace(/https?:\/\/(?:www|fr)\.monsterhigh\.com\//gi, '/');
        await fs.writeFile(dest, text, 'utf8');
      } else {
        await fs.writeFile(dest, buf);
      }
      ok++;
      console.log(`  [OK]     ${relPath} (${buf.length} o)`);
    } else {
      miss++;
      console.log(`  [404]    ${relPath}`);
    }
    await sleep(1800);
  }

  console.log(`\nBilan pages : ${cached} en cache, ${ok} téléchargés, ${miss} manquants.`);
}

main();
