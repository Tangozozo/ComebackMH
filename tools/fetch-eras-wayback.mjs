#!/usr/bin/env node
// Aspirateur & constructeur d'ères historiques Monster High G1 (2010, 2011, 2012, 2015) depuis Wayback Machine
// Validation stricte par magic bytes (rejette les redirections HTML kids.mattel.com)
// Usage : node tools/fetch-eras-wayback.mjs [--self-test]
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ERAS_DIR = path.join(ROOT, 'site', 'eras');

export function isValidMagic(buf, ext) {
  if (!buf || buf.length < 4) return false;
  const e = ext.toLowerCase();
  if (e === '.swf') return (buf[0] === 0x46 || buf[0] === 0x43 || buf[0] === 0x5a) && buf[1] === 0x57 && buf[2] === 0x53;
  if (e === '.png') return buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  if (e === '.jpg' || e === '.jpeg') return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  if (e === '.gif') return buf.subarray(0, 4).toString('ascii') === 'GIF8';
  if (e === '.xml') return buf.toString('utf8', 0, 256).trimStart().startsWith('<');
  if (e === '.css') {
    const head = buf.toString('utf8', 0, 256).trimStart().toLowerCase();
    return !head.startsWith('<!doctype html') && !head.startsWith('<html');
  }
  return true;
}

if (process.argv.includes('--self-test')) {
  assert.equal(isValidMagic(Buffer.from('CWS\x09xxxx'), '.swf'), true);
  assert.equal(isValidMagic(Buffer.from('<!DOCTYPE html>'), '.swf'), false);
  assert.equal(isValidMagic(Buffer.from('<?xml version="1.0"?>'), '.xml'), true);
  assert.equal(isValidMagic(Buffer.from('<!doctype html>'), '.css'), false);
  assert.equal(isValidMagic(Buffer.from('body { color: #000; }'), '.css'), true);
  console.log('fetch-eras-wayback.mjs --self-test OK');
  process.exit(0);
}

function curlFetch(url) {
  try {
    return execFileSync('curl.exe', ['-sL', '--max-time', '15', '-A', 'Mozilla/5.0', url], { maxBuffer: 25 * 1024 * 1024 });
  } catch {
    return null;
  }
}

async function fetchWaybackAsset(ts, origPath, destFile) {
  const normPath = origPath.startsWith('/') ? origPath : '/' + origPath;
  const ext = path.extname(normPath.split('?')[0]);
  const wbUrl = `https://web.archive.org/web/${ts}id_/http://www.monsterhigh.com${normPath}`;
  const buf = curlFetch(wbUrl);
  if (!buf || !isValidMagic(buf, ext)) return false;
  await fs.mkdir(path.dirname(destFile), { recursive: true });
  await fs.writeFile(destFile, buf);
  return buf.length;
}

const ERA_BAR_HTML = `<div id="era-bar" style="margin-top:8px;color:#666;font-size:10px;text-align:center;font-family:Arial,sans-serif;">
  G1 Era:
  <a href="/home?era=2010" data-era="2010" style="color:#888;margin:0 4px;">2010</a>|
  <a href="/home?era=2011" data-era="2011" style="color:#888;margin:0 4px;">2011</a>|
  <a href="/home?era=2012" data-era="2012" style="color:#888;margin:0 4px;">2012</a>|
  <a href="/home?era=2013" data-era="2013" style="color:#888;margin:0 4px;">2013</a>|
  <a href="/home?era=2014" data-era="2014" style="color:#888;margin:0 4px;">2014</a>|
  <a href="/home?era=2015" data-era="2015" style="color:#888;margin:0 4px;">2015</a>
  &nbsp;&middot;&nbsp;Lang:
  <a href="?lang=en" data-lang="en" style="color:#888;margin:0 4px;">EN</a>|
  <a href="?lang=fr" data-lang="fr" style="color:#888;margin:0 4px;">FR</a>
</div>`;

const FLASH_ERAS = [
  { era: '2010', ts: '20100614141817', label: 'Juin 2010 (Lancement G1)' },
  { era: '2011', ts: '20110616231105', label: 'Juin 2011 (Extension Campus)' },
  { era: '2012', ts: '20120517035643', label: 'Mai 2012 (Âge d\'or Flash)' },
];

const CORE_FLASH_PATHS = [
  '/assets/en-US/global/swf/shell.swf',
  '/assets/en-US/global/swf/site_nav.swf',
  '/assets/en-US/global/xml/global_config.xml',
  '/assets/en-US/global/xml/global_text.xml',
  '/assets/en-US/pages/home/home_content.swf',
];

const report = {};

for (const cfg of FLASH_ERAS) {
  const eraDir = path.join(ERAS_DIR, cfg.era);
  const rawHtml = await fs.readFile(path.join(eraDir, `raw-${cfg.era}.html`), 'utf8').catch(() => '');
  const titleMatch = rawHtml.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch ? titleMatch[1].trim() : `Monster High (${cfg.era})`;
  const saved = [];
  for (const p of CORE_FLASH_PATHS) {
    const dest = path.join(eraDir, p.replace(/^\/+/, ''));
    const bytes = await fetchWaybackAsset(cfg.ts, p, dest);
    if (bytes) saved.push({ path: p, bytes });
  }
  const indexHtml = `<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Strict//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-strict.dtd">
<html xmlns="http://www.w3.org/1999/xhtml" xml:lang="en-US" lang="en-US" dir="ltr">
<head>
  <meta http-equiv="Content-Type" content="text/html; charset=utf-8" />
  <title>${title} [${cfg.era}]</title>
  <link rel="shortcut icon" href="/sites/all/themes/monsterhigh/favicon.ico" type="image/x-icon" />
  <link type="text/css" rel="stylesheet" media="all" href="/sites/all/themes/monsterhigh/css/default.css" />
  <link type="text/css" rel="stylesheet" media="all" href="/sites/all/themes/monsterhigh/css/layout.css" />
  <link type="text/css" rel="stylesheet" media="all" href="/sites/all/themes/monsterhigh/css/style.css" />
  <link type="text/css" rel="stylesheet" media="all" href="/sites/all/themes/monsterhigh/css/footer.css" />
  <style type="text/css">
    html, body { background-color: #000000; color: #cccccc; }
    #era-banner { width: 974px; margin: 0 auto 6px; padding: 5px 10px; box-sizing: border-box; background: #140a18; border: 1px solid #ec008c; font-family: Arial, sans-serif; font-size: 11px; color: #f0d8eb; text-align: center; }
    #flash_content { width: 974px; height: 1000px; margin: 0 auto; background-color: #000000; }
  </style>
  <script type="text/javascript">
    window.RufflePlayer = window.RufflePlayer || {};
    window.RufflePlayer.config = { publicPath: "/ruffle/", autoplay: "on", unmuteOverlay: "visible", warnOnUnsupportedContent: false, letterbox: "off", quality: "high", maxExecutionDuration: 15, allowScriptAccess: true, logLevel: "error" };
  </script>
  <script type="text/javascript" src="/ruffle/ruffle.js"></script>
  <script type="text/javascript" src="/js/mh-interactive.js"></script>
</head>
<body>
  <div id="page">
    <div id="era-banner">
      <strong>Archive Wayback ${cfg.era}</strong> · ${cfg.label} (snapshot <code>${cfg.ts}</code> · ${saved.length}/${CORE_FLASH_PATHS.length} actifs d'époque natifs, fallback 2013 pour les SWF Lost Media)
      · <a href="/home?era=2013" style="color:#00a8e1;font-weight:bold;">Revenir à 2013</a>
    </div>
    <div id="main"><div id="flash_content"></div></div>
    <div id="footer">
      <p class="copyright">&copy; ${cfg.era} Mattel, Inc. All Rights Reserved.</p>
      ${ERA_BAR_HTML}
    </div>
  </div>
  <script type="text/javascript">
    window.addEventListener("DOMContentLoaded", function () {
      var a = document.querySelector('#era-bar a[data-era="${cfg.era}"]');
      if (a) { a.style.color = "#ec008c"; a.style.fontWeight = "bold"; }
      var ruffle = window.RufflePlayer.newest();
      var player = ruffle.createPlayer();
      player.style.width = "974px";
      player.style.height = "1000px";
      document.getElementById("flash_content").appendChild(player);
      player.load({
        url: "/assets/en-US/global/swf/shell.swf",
        parameters: {
          config: "xml/global_config.xml",
          page: "home",
          uid: "1337",
          ouid: "1337",
          language: "en-US",
          globalbasepath: "/assets/en-US/global/",
          pagebasepath: "/assets/en-US/pages/home/",
          assetsPath: "/assets/en-US/pages/home/",
          configURL: "/mattel_cda/xml/177/feed.xml",
          fontsFolder: "cda/swf/"
        },
        allowScriptAccess: true,
        wmode: "opaque",
        backgroundColor: "#000000"
      });
      if (window.MHInteractive) window.MHInteractive.mount("home");
    });
  </script>
</body>
</html>
`;
  await fs.writeFile(path.join(eraDir, 'index.html'), indexHtml, 'utf8');
  report[cfg.era] = { ts: cfg.ts, title, savedCount: saved.length, saved };
  console.log(`[${cfg.era}] ${saved.length}/${CORE_FLASH_PATHS.length} SWF/XML d'époque aspirés -> site/eras/${cfg.era}/index.html`);
}

// Ère 2015 (HTML5 pré-Reboot) : aspiration des CSS + images locales référencées dans raw-2015.html
const dir2015 = path.join(ERAS_DIR, '2015');
const raw2015 = await fs.readFile(path.join(dir2015, 'raw-2015.html'), 'utf8').catch(() => '');
if (raw2015) {
  const ts15 = '20150615094707';
  const relUrls = new Set();
  for (const m of raw2015.matchAll(/(?:href|src)=["'](\/(?:en-us|Static|Content|Images)[^"'#?]+\.(?:css|png|jpg|jpeg|gif))(?:\?[^"']*)?["']/gi)) {
    relUrls.add(m[1]);
  }
  let ok15 = 0;
  const list15 = [...relUrls].slice(0, 35);
  for (const u of list15) {
    const dest = path.join(dir2015, u.replace(/^\/+/, ''));
    const bytes = await fetchWaybackAsset(ts15, u, dest);
    if (bytes) ok15++;
  }
  // Nettoyage des scripts trackers tiers externes et injection du bandeau d'ère dans site/eras/2015/index.html
  let html15 = raw2015
    .replace(/<script\b[^>]*src=["']https?:\/\/[^"']+["'][^>]*><\/script>/gi, '')
    .replace(/<body([^>]*)>/i, `<body$1><div id="era-banner" style="background:#140a18;border-bottom:2px solid #ec008c;color:#f0d8eb;font-family:Arial,sans-serif;font-size:12px;padding:7px 12px;text-align:center;"><strong>Archive Wayback 2015 (Fin G1 pré-Reboot)</strong> · snapshot <code>${ts15}</code> (${ok15}/${list15.length} CSS/images restaurés localement) · <a href="/home?era=2013" style="color:#00a8e1;font-weight:bold;">Revenir à 2013</a>${ERA_BAR_HTML}</div>`);
  await fs.writeFile(path.join(dir2015, 'index.html'), html15, 'utf8');
  report['2015'] = { ts: ts15, assetsFetched: ok15, assetsTried: list15.length };
  console.log(`[2015] ${ok15}/${list15.length} CSS/images d'époque aspirés -> site/eras/2015/index.html`);
}

console.log('\nRésumé:', JSON.stringify(report, null, 2));
