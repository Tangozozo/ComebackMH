// Chasse exhaustive 100 % authentique :
// 1) Tous les 24 domaines internationaux Monster High (2011-2015) pour les 23 bios manquantes
// 2) Toutes les pages /games/<slug> de site/game/xml.xml pour extraire et télécharger les vrais SWF des mini-jeux
// Usage: node tools/deep-hunt.mjs
import fs from 'node:fs/promises';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';

const execFileAsync = promisify(execFile);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE_DIR = path.join(ROOT, 'site');

// Les domaines officiels Monster High extraits du sélecteur de langue 2013
const INTL_MIRRORS = [
  { host: 'de.monsterhigh.com', lang: 'de' },
  { host: 'es.monsterhigh.com', lang: 'es' },
  { host: 'it.monsterhigh.com', lang: 'it' },
  { host: 'mx.monsterhigh.com', lang: 'es-MX' },
  { host: 'br.monsterhigh.com', lang: 'pt-BR' },
  { host: 'nl.monsterhigh.com', lang: 'nl' },
  { host: 'pl.monsterhigh.com', lang: 'pl' },
  { host: 'ru.monsterhigh.com', lang: 'ru' },
  { host: 'se.monsterhigh.com', lang: 'sv' },
  { host: 'dk.monsterhigh.com', lang: 'da' },
  { host: 'no.monsterhigh.com', lang: 'no' },
  { host: 'fi.monsterhigh.com', lang: 'fi' },
  { host: 'cz.monsterhigh.com', lang: 'cs' },
  { host: 'hu.monsterhigh.com', lang: 'hu' },
  { host: 'pt.monsterhigh.com', lang: 'pt' },
  { host: 'gr.monsterhigh.com', lang: 'el' },
  { host: 'au.monsterhigh.com', lang: 'en-AU' },
  { host: 'ca.monsterhigh.com', lang: 'en-CA' },
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function isValidSwf(buf) {
  if (!buf || buf.length < 32) return false;
  return /^(FWS|CWS|ZWS)/.test(buf.subarray(0, 3).toString('ascii'));
}

async function checkAvail(url, ts = '20130129') {
  try {
    const res = await fetch(
      `https://archive.org/wayback/available?url=${encodeURIComponent(url)}&timestamp=${ts}`,
      { signal: AbortSignal.timeout(8000) }
    );
    if (!res.ok) return null;
    const data = await res.json();
    const s = data?.archived_snapshots?.closest;
    if (!s?.available || !s.url) return null;
    if (Number(s.timestamp.slice(0, 4)) > 2016) return null;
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
    while (i < items.length) {
      await fn(items[i++]);
    }
  }));
}

async function huntInternationalBios() {
  const xml = await fs.readFile(path.join(SITE_DIR, 'assets/en-US/global/xml/global_config.xml'), 'utf8');
  const pageRe = /<page\s+id="(bios_[a-z0-9_]+)"[^>]*>([\s\S]*?)<\/page>/gi;
  const bios = [];
  let pm;
  while ((pm = pageRe.exec(xml)) !== null) {
    const swfMatch = pm[2].match(/\[PAGE\](mh_[a-z0-9_]+\.swf)/i);
    if (swfMatch && pm[1] !== 'bios_clawdeen') {
      bios.push({ pageId: pm[1], swf: swfMatch[1] });
    }
  }

  console.log(`=== 1) Chasse sur ${INTL_MIRRORS.length} miroirs internationaux pour ${bios.length} bios ===`);
  const found = [];

  await runPool(bios, 6, async ({ pageId, swf }) => {
    for (const m of INTL_MIRRORS) {
      const candidate = `${m.host}/assets/${m.lang}/pages/${pageId}/${swf}`;
      const snap = await checkAvail(candidate, '20130129');
      if (snap) {
        console.log(`  [HIT BIO] ${pageId}/${swf} via ${m.host} @ ${snap.timestamp.slice(0, 8)}`);
        found.push({ pageId, swf, snap, host: m.host });
        return;
      }
    }
  });

  console.log(`  -> ${found.length} bios repérées sur les miroirs internationaux.`);
  let ok = 0;
  for (const f of found) {
    const buf = await curlRaw(f.snap.url);
    if (buf && isValidSwf(buf)) {
      const dest = path.join(SITE_DIR, 'assets/en-US/pages', f.pageId, f.swf);
      await fs.mkdir(path.dirname(dest), { recursive: true });
      await fs.writeFile(dest, buf);
      ok++;
      console.log(`  [OK SWF] ${f.pageId}/${f.swf} (${buf.length} o via ${f.host})`);
    } else {
      console.log(`  [BAD]    ${f.pageId}/${f.swf} (HTML/invalide)`);
    }
    await sleep(1000);
  }
  return ok;
}

async function huntGames() {
  const gameXml = await fs.readFile(path.join(SITE_DIR, 'game/xml.xml'), 'utf8');
  const links = [...new Set([...gameXml.matchAll(/<link>\s*<!\[CDATA\[([^\]]+)\]\]>\s*<\/link>/g)].map((m) => m[1].trim()))]
    .filter((l) => l.startsWith('/games/'));

  console.log(`\n=== 2) Chasse des vrais SWF de ${links.length} mini-jeux officiels ===`);
  const gameSnaps = [];

  await runPool(links, 6, async (link) => {
    const snap = await checkAvail(`www.monsterhigh.com${link}`, '20130129');
    if (snap) {
      console.log(`  [HTML OK] ${link} @ ${snap.timestamp.slice(0, 8)}`);
      gameSnaps.push({ link, snap });
    }
  });

  const swfUrls = new Set();
  for (const { link, snap } of gameSnaps) {
    const htmlBuf = await curlRaw(snap.url);
    if (!htmlBuf) continue;
    const html = htmlBuf.toString('utf8');
    // Extrait tous les .swf référencés dans la page du jeu (hors shell.swf / expressinstall.swf)
    const matches = html.match(/(?:https?:\\?\/\\?\/[^"'\s]+|\/[^"'\s]+)\.swf/gi) || [];
    for (const raw of matches) {
      const clean = raw.replace(/\\\//g, '/').split('?')[0];
      if (/shell\.swf|expressinstall\.swf|728x90/i.test(clean)) continue;
      swfUrls.add(clean.startsWith('http') ? clean : `http://www.monsterhigh.com${clean}`);
    }
    await sleep(600);
  }

  console.log(`  -> ${swfUrls.size} URLs SWF de mini-jeux extraites des pages HTML.`);
  let ok = 0;
  for (const fullUrl of swfUrls) {
    const u = new URL(fullUrl);
    const snap = await checkAvail(`${u.hostname}${u.pathname}`, '20130129');
    if (!snap) {
      console.log(`  [MISS]   ${u.pathname}`);
      continue;
    }
    const buf = await curlRaw(snap.url);
    if (buf && isValidSwf(buf)) {
      const dest = path.join(SITE_DIR, u.pathname.replace(/^\/+/, ''));
      await fs.mkdir(path.dirname(dest), { recursive: true });
      await fs.writeFile(dest, buf);
      ok++;
      console.log(`  [OK SWF] ${u.pathname} (${buf.length} o @ ${snap.timestamp.slice(0, 8)})`);
    } else {
      console.log(`  [BAD]    ${u.pathname} (HTML/invalide)`);
    }
    await sleep(1000);
  }
  return ok;
}

async function main() {
  const biosOk = await huntInternationalBios();
  const gamesOk = await huntGames();
  console.log(`\n=== BILAN DEEP HUNT ===\nBios SWF récupérées : ${biosOk}\nMini-jeux SWF récupérés : ${gamesOk}`);
}

main();
