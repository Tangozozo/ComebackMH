// Phase 4 : Sonde play.monsterhigh.com et anciens CDN Mattel sur Wayback pour les SWF Lost Media
// (23 bios, Fearbook, Lounge, Arts, Registration, 5 activités manquantes) + validation magic bytes
// Usage: node tools/hunt-cdn-lostmedia.mjs
import fs from 'node:fs/promises';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';

const execFileAsync = promisify(execFile);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE_DIR = path.join(ROOT, 'site');

function isValidSwf(buf) {
  return buf && buf.length > 32 && /^(FWS|CWS|ZWS)/.test(buf.subarray(0, 3).toString('ascii'));
}

async function checkAvail(url, ts = '20140601') {
  try {
    const res = await fetch(
      `https://archive.org/wayback/available?url=${encodeURIComponent(url)}&timestamp=${ts}`,
      { signal: AbortSignal.timeout(8000) }
    );
    if (!res.ok) return null;
    const j = await res.json();
    const s = j.archived_snapshots?.closest;
    if (!s?.available || !s.url || Number(s.timestamp.slice(0, 4)) > 2017) return null;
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

async function main() {
  const candidates = [];

  // 1) play.monsterhigh.com (locales en-us, en-ca, fr-fr, de-de) : 5 activités manquantes + pages + bios
  const playLocales = ['en-us', 'en-ca', 'fr-fr', 'de-de'];
  const missingGames = [
    ['locker-decorator', 'locker_decorator', 'locker-decorator/swf/index.swf'],
    ['student-id', 'student_id', 'student-id/swf/index.swf'],
    ['registration-quiz', 'registration_quiz', 'registration-quiz/swf/index.swf'],
    ['bookmark-maker', 'bookmark_maker', 'bookmark-maker/swf/index.swf'],
    ['coffin-cam', 'coffin_cam', 'coffin-cam/swf/index.swf'],
  ];
  for (const loc of playLocales) {
    for (const [slug, alt, sub] of missingGames) {
      candidates.push({ label: `play/${loc}/${slug}`, url: `play.monsterhigh.com/${loc}/Content/assets/games/${sub}`, destRel: `games-swf/${slug}/index.swf` });
      candidates.push({ label: `play/${loc}/${alt}`, url: `play.monsterhigh.com/${loc}/Content/assets/games/${alt}/swf/index.swf`, destRel: `games-swf/${slug}/index.swf` });
    }
    // Pages principales sur play.monsterhigh.com
    for (const [page, swf] of [
      ['fearbook', 'Fearbook.swf'],
      ['fearbook', 'fearbook_content.swf'],
      ['lounge', 'lounge_content.swf'],
      ['arts', 'arts_content.swf'],
      ['registration', 'registration_content.swf'],
      ['academics', 'academics_content.swf'],
      ['athletics', 'athletics_content.swf'],
      ['explore', 'explore_content.swf'],
    ]) {
      candidates.push({
        label: `play/${loc}/${page}/${swf}`,
        url: `play.monsterhigh.com/${loc}/Content/assets/pages/${page}/${swf}`,
        destRel: `assets/en-US/pages/${page}/${swf}`,
      });
    }
  }

  // 2) Anciens CDN Mattel / Akamai pour bios et pages clés
  const cdnHosts = ['cdn.monsterhigh.com', 'content.monsterhigh.com', 'mattel.edgesuite.net/monsterhigh'];
  const keyPaths = [
    'assets/en-US/pages/bios_frankie/mh_frankie.swf',
    'assets/en-US/pages/bios_draculaura/mh_draculaura.swf',
    'assets/en-US/pages/bios_lagoona/mh_lagoona.swf',
    'assets/en-US/pages/bios_cleo/mh_cleo.swf',
    'assets/en-US/pages/fearbook/Fearbook.swf',
    'assets/en-US/pages/lounge/lounge_content.swf',
    'assets/en-US/pages/arts/arts_content.swf',
  ];
  for (const host of cdnHosts) {
    for (const kp of keyPaths) {
      candidates.push({ label: `${host}/${kp}`, url: `${host}/${kp}`, destRel: kp });
    }
  }

  console.log(`Phase 4 : Sondage parallèle de ${candidates.length} URLs sur play.monsterhigh.com & anciens CDN Mattel...`);
  const hits = [];

  await runPool(candidates, 8, async (c) => {
    const snap = await checkAvail(c.url);
    if (snap) {
      console.log(`  [HIT] ${c.label} @ ${snap.timestamp.slice(0, 8)}`);
      hits.push({ ...c, snap });
    }
  });

  console.log(`  -> ${hits.length} hits repérés. Vérification magic bytes...`);
  let ok = 0;
  for (const h of hits) {
    const buf = await curlRaw(h.snap.url);
    if (buf && isValidSwf(buf)) {
      const dest = path.join(SITE_DIR, h.destRel);
      await fs.mkdir(path.dirname(dest), { recursive: true });
      await fs.writeFile(dest, buf);
      ok++;
      console.log(`  [OK SWF] ${h.destRel} (${buf.length} o via ${h.label})`);
    } else {
      console.log(`  [BAD]    ${h.label} (non-SWF/HTML)`);
    }
  }
  console.log(`\nBilan Phase 4 CDN : ${ok} nouveaux SWF valides récupérés sur ${candidates.length} sondés.`);
}

main();
