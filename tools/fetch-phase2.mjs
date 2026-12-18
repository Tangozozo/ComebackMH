// Télécharge les vignettes Home + toutes les pages principales du menu Monster High 2013
// Usage: node tools/fetch-phase2.mjs
import fs from 'node:fs/promises';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';

const execFileAsync = promisify(execFile);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE_DIR = path.join(ROOT, 'site');

const TARGETS = [
  // 1) Pages principales du menu (site_nav.swf) en PRIORITÉ
  '/assets/en-US/pages/bios/bios_content.swf',
  '/assets/en-US/pages/students/students_content.swf',
  '/gallery/xml/studentsgallery',
  '/assets/en-US/pages/games/games_content.swf',
  '/game/xml',
  '/game/xml/featured',
  '/assets/en-US/pages/games/featured_game.xml',
  '/assets/en-US/pages/lounge/lounge_content.swf',
  '/assets/en-US/pages/lounge/xml/lounge_config.xml',
  '/assets/en-US/pages/lounge/xml/magazine.xml',
  '/assets/en-US/pages/registration/registration_content.swf',
  '/assets/en-US/pages/registration/default_thumbnail.jpg',
  '/assets/en-US/pages/registration/course_list.xml',
  '/assets/en-US/pages/academics/academics_content.swf',
  '/assets/en-US/pages/academics/teachers.xml',
  '/assets/en-US/pages/academics/honor_roll.xml',
  '/assets/en-US/pages/athletics/athletics_content.swf',
  '/assets/en-US/pages/athletics/printables.xml',
  '/assets/en-US/pages/athletics/codes.xml',
  '/assets/en-US/pages/athletics/featured_game.xml',
  '/assets/en-US/pages/arts/arts_content.swf',
  '/assets/en-US/pages/arts/xml/music.xml',
  '/wallpaper/xml',
  '/icon/xml',
  '/assets/en-US/pages/explore/explore_content.swf',
  '/gallery/xml/exploregallery',
  '/fastfact/xml',
  '/assets/en-US/pages/fearbook/soundBank.swf',
  '/assets/en-US/pages/fearbook/fearbook_content.swf',
  '/assets/en-US/pages/fearbook/Fearbook.swf',
  '/assets/en-US/pages/fearbook/Fearbook_Shell.swf',
  '/assets/en-US/pages/fearbook/xml/config.xml',
  '/assets/en-US/pages/fearbook/xml/fb_text.xml',
  '/polls/xml/list',
  // 2) Miniatures promos Home & avatars
  '/files/135x85_trick-or-trance.jpg',
  '/files/631.png',
  '/files/135x85_shop_generic.jpg',
  '/files/whats_hot_monsterhigh_magazine.jpg',
  '/files/promo_PrizeLocked.jpg',
  '/files/icon_twitter_draculaura.png',
  '/files/icon_twitter_frankie.png',
  '/files/icon_twitter_clawdeen.png',
  '/files/icon_twitter_cleo.png',
  '/files/icon_twitter_deuce.png',
  '/files/icon_twitter_ghoulia.png',
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function curlGet(url) {
  for (let i = 0; i < 2; i++) {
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
          await sleep(10000);
          continue;
        }
        if (head.includes('Wayback Machine has not archived')) return { code: 404, body: null };
        return { code: 200, body };
      }
      if (code === 404) return { code: 404, body: null };
      console.log(`    [HTTP ${code}] pause 8s...`);
      await sleep(8000);
    } catch {
      console.log(`    [TIMEOUT] pause 6s...`);
      await sleep(6000);
    }
  }
  return { code: 0, body: null };
}

async function main() {
  console.log(`Aspiration Phase 2 : ${TARGETS.length} fichiers (vignettes Home + 9 pages du menu)...`);
  let ok = 0, cached = 0, miss = 0;

  for (const relPath of TARGETS) {
    const fileRel = path.extname(relPath) ? relPath : `${relPath}.xml`;
    const dest = path.join(SITE_DIR, fileRel.slice(1));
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
      if (relPath.endsWith('.xml') || relPath.includes('/xml')) {
        const text = r.body.toString('utf8').replace(/https?:\/\/(?:www|fr)\.monsterhigh\.com\//gi, '/');
        await fs.writeFile(dest, text, 'utf8');
      } else {
        await fs.writeFile(dest, r.body);
      }
      ok++;
      console.log(`  [OK]     ${relPath} (${r.body.length} o)`);
    } else {
      miss++;
      console.log(`  [${r.code || 'ERR'}]    ${relPath}`);
    }
    await sleep(2200);
  }

  console.log(`\nBilan Phase 2 : ${cached} en cache, ${ok} téléchargés, ${miss} manquants.`);
}

main();
