// Télécharge séquentiellement (1 à la fois, anti-rate-limit Archive.org) les fichiers clés de la Home Flash 2013
// Usage: node tools/fetch-home-flash.mjs
import fs from 'node:fs/promises';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';

const execFileAsync = promisify(execFile);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE_DIR = path.join(ROOT, 'site');

const GLOBAL = '/assets/en-US/global/';
const HOME = '/assets/en-US/pages/home/';

// Priorité 1 : tout ce qu'il faut pour que shell.swf démarre et affiche la Home G1
const TARGETS = [
  `${GLOBAL}swf/shell.swf`,
  `${GLOBAL}xml/global_config.xml`,
  `${GLOBAL}swf/loader_anim.swf`,
  `${GLOBAL}xml/global_text.xml`,
  `${GLOBAL}xml/global_tracking.xml`,
  `${GLOBAL}swf/sound_bank.swf`,
  `${GLOBAL}swf/shared_assets.swf`,
  `${GLOBAL}swf/site_nav.swf`,
  `${GLOBAL}swf/character_animations.swf`,
  `${GLOBAL}swf/cda_si.swf`,
  `${GLOBAL}xml/video_schedule.xml`,
  `${GLOBAL}xml/icoffin_replies.xml`,
  `${HOME}home_intro.swf`,
  `${HOME}home_content.swf`,
  '/spirit-meter/xml',
  '/prize/xml',
  '/promo/xml',
  '/scream_deck/xml',
  '/mattel_cda/xml/177/feed.xml',
  '/sites/all/themes/monsterhigh/css/default.css',
  '/sites/all/themes/monsterhigh/css/layout.css',
  '/sites/all/themes/monsterhigh/css/type.css',
  '/sites/all/themes/monsterhigh/css/style.css',
  '/sites/all/themes/monsterhigh/css/footer.css',
  '/sites/all/themes/monsterhigh/js/ui.js',
  '/misc/jquery.js',
  '/misc/drupal.js',
  '/sites/all/modules/contrib/swfobject_api/swfobject.js',
  '/sites/all/modules/contrib/swfobject_api/swfobject_api.js',
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function curlGet(url, retries = 3) {
  for (let i = 0; i < retries; i++) {
    try {
      const { stdout } = await execFileAsync(
        'curl.exe',
        ['-sL', '--max-time', '30', '-w', '\n%{http_code}', url],
        { encoding: 'buffer', maxBuffer: 50 * 1024 * 1024 }
      );
      const sep = stdout.lastIndexOf(0x0a);
      const code = Number(stdout.subarray(sep + 1).toString('ascii').trim());
      const body = stdout.subarray(0, sep);

      if (code === 200) {
        const head = body.subarray(0, 400).toString('utf8');
        if (head.includes('Internet Archive: Temporarily Offline')) {
          console.log(`    [503-HTML] pause 15s...`);
          await sleep(15000);
          continue;
        }
        if (head.includes('Wayback Machine has not archived')) return { code: 404, body: null };
        return { code: 200, body };
      }
      if (code === 404) return { code: 404, body: null };
      console.log(`    [HTTP ${code}] pause ${12 * (i + 1)}s avant retry...`);
      await sleep(12000 * (i + 1));
    } catch {
      console.log(`    [CONN-ERR] pause ${12 * (i + 1)}s avant retry...`);
      await sleep(12000 * (i + 1));
    }
  }
  return { code: 0, body: null };
}

async function main() {
  console.log(`Téléchargement séquentiel poli (${TARGETS.length} fichiers clés)...`);
  let ok = 0, cached = 0, miss = 0, err = 0;

  for (const relPath of TARGETS) {
    const dest = path.join(SITE_DIR, relPath.slice(1));
    try {
      const st = await fs.stat(dest);
      if (st.size > 0) {
        cached++;
        console.log(`  [CACHED] ${relPath} (${st.size} o)`);
        continue;
      }
    } catch {}

    const r = await curlGet(`https://web.archive.org/web/2013id_/http://www.monsterhigh.com${relPath}`);
    if (r.code === 200 && r.body?.length > 0) {
      await fs.mkdir(path.dirname(dest), { recursive: true });
      await fs.writeFile(dest, r.body);
      ok++;
      console.log(`  [OK]     ${relPath} (${r.body.length} o)`);
    } else if (r.code === 404) {
      miss++;
      console.log(`  [404]    ${relPath}`);
    } else {
      err++;
      console.log(`  [ERR ${r.code}]  ${relPath}`);
    }
    await sleep(3200); // ~15-18 req/min max, respecte le rate-limit Archive.org
  }

  console.log(`\nBilan : ${cached} en cache, ${ok} téléchargés, ${miss} vrais 404, ${err} erreurs réseau.`);
}

main();
