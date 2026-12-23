#!/usr/bin/env node
// Générateur du manifeste cryptographique SHA-256 de provenance ComebackMH
// Usage : node tools/build-provenance.mjs [--self-test]
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT_FILE = path.join(ROOT, 'tools', 'provenance-manifest.json');
const WAYBACK_MANIFEST = path.join(ROOT, 'tools', 'wayback-manifest.json');

export function sha256Buffer(buf, normalizeEol = false) {
  const data = normalizeEol ? Buffer.from(buf.toString('utf8').replace(/\r\n/g, '\n'), 'utf8') : buf;
  return crypto.createHash('sha256').update(data).digest('hex');
}

if (process.argv.includes('--self-test')) {
  const h1 = sha256Buffer(Buffer.from('a\r\nb\r\n'), true);
  const h2 = sha256Buffer(Buffer.from('a\nb\n'), true);
  assert.equal(h1, h2);
  assert.equal(h1.length, 64);
  console.log('build-provenance.mjs --self-test OK');
  process.exit(0);
}

async function addEntry(entries, seen, relPath, meta) {
  const norm = relPath.replace(/\\/g, '/');
  if (seen.has(norm)) return;
  const full = path.join(ROOT, norm);
  let buf;
  try {
    buf = await fs.readFile(full);
  } catch {
    return;
  }
  seen.add(norm);
  const isTextRepo = Boolean(meta.normalizeEol);
  entries.push({
    path: norm,
    status: meta.status, // AUTHENTIFIÉ | RECONSTRUIT | RECRÉÉ
    source: meta.source,
    timestamp: meta.timestamp || null,
    url: meta.url || null,
    bytes: buf.length,
    normalizeEol: isTextRepo,
    sha256: sha256Buffer(buf, isTextRepo),
  });
}

const entries = [];
const seen = new Set();

// 1. Actifs cœur Wayback 2013 tracés dans tools/wayback-manifest.json
try {
  const wb = JSON.parse(await fs.readFile(WAYBACK_MANIFEST, 'utf8'));
  for (const a of wb.waybackAssets || []) {
    await addEntry(entries, seen, a.localPath, {
      status: 'AUTHENTIFIÉ',
      source: a.sourceType || 'wayback_2013',
      timestamp: a.timestamp || null,
      url: a.waybackUrl || a.originalUrl || null,
    });
  }
} catch {}

// 2. Actifs authentiques complémentaires (Wayback / Archive.org / Flashpoint)
const extraAuthentic = [
  ['site/assets/en-US/global/xml/video_schedule.xml', 'wayback_2013', '20130520042708', 'http://www.monsterhigh.com/assets/en-US/global/xml/video_schedule.xml'],
  ['site/assets/en-US/pages/bios_clawdeen/friends_box.swf', 'wayback_2013', '20130520042709', 'http://www.monsterhigh.com/assets/en-US/pages/bios_clawdeen/friends_box.swf'],
  ['site/files/promo_PrizeLocked.jpg', 'wayback_2013', '20130617073102', 'http://www.monsterhigh.com/files/promo_PrizeLocked.jpg'],
  ['site/files/we_are_monster_high.mp3', 'archive_org', null, 'https://archive.org/ (Official G1 We Are Monster High)'],
  ['site/games-swf/dawn-of-dance-game/play.monsterhigh.com/en-ca/mp3/MH_Freaky_64k.mp3', 'flashpoint_g1', null, 'play.monsterhigh.com/en-ca/mp3/MH_Freaky_64k.mp3'],
  ['site/files/icon_twitter_frankie.png', 'wayback_2013', null, 'http://www.monsterhigh.com/files/icon_twitter_frankie.png'],
  ['site/files/icon_twitter_draculaura.png', 'wayback_2013', null, 'http://www.monsterhigh.com/files/icon_twitter_draculaura.png'],
  ['site/files/icon_twitter_clawdeen.png', 'wayback_2013', null, 'http://www.monsterhigh.com/files/icon_twitter_clawdeen.png'],
  ['site/files/icon_twitter_cleo.png', 'wayback_2013', null, 'http://www.monsterhigh.com/files/icon_twitter_cleo.png'],
  ['site/files/icon_twitter_deuce.png', 'wayback_2013', null, 'http://www.monsterhigh.com/files/icon_twitter_deuce.png'],
  ['site/files/icon_twitter_ghoulia.png', 'wayback_2013', null, 'http://www.monsterhigh.com/files/icon_twitter_ghoulia.png'],
];
for (const [p, source, timestamp, url] of extraAuthentic) {
  await addEntry(entries, seen, p, { status: 'AUTHENTIFIÉ', source, timestamp, url });
}

// 3. 40 doubles-pages Fearbook originales HD + visuels de sections authentiques
try {
  const fbManifest = JSON.parse(await fs.readFile(path.join(ROOT, 'site/assets/fearbook-pages/manifest.json'), 'utf8'));
  for (const p of fbManifest.pages || []) {
    const rel = 'site' + p.file;
    await addEntry(entries, seen, rel, {
      status: 'AUTHENTIFIÉ',
      source: 'wikia_original_2x_hd',
      url: p.file,
    });
  }
} catch {}

try {
  const secDir = path.join(ROOT, 'site/assets/section-art');
  for (const f of (await fs.readdir(secDir)).sort()) {
    if (!/\.(?:jpg|png)$/i.test(f)) continue;
    await addEntry(entries, seen, `site/assets/section-art/${f}`, {
      status: 'AUTHENTIFIÉ',
      source: 'monsterhigh_wiki_capture_2013',
    });
  }
} catch {}

// 4. Actifs RECONSTRUITS (23 bios SWF compilées + avatar Lagoona recadré)
try {
  const pagesDir = path.join(ROOT, 'site/assets/en-US/pages');
  for (const d of (await fs.readdir(pagesDir)).sort()) {
    if (!d.startsWith('bios_') || d === 'bios_clawdeen') continue;
    const sub = path.join(pagesDir, d);
    const files = await fs.readdir(sub).catch(() => []);
    for (const f of files) {
      if (f.startsWith('mh_') && f.endsWith('.swf')) {
        await addEntry(entries, seen, `site/assets/en-US/pages/${d}/${f}`, {
          status: 'RECONSTRUIT',
          source: 'tools/build-bio-swf.mjs (textes verbatim + Skullettes officielles)',
        });
      }
    }
  }
} catch {}

await addEntry(entries, seen, 'site/files/icon_twitter_lagoona.png', {
  status: 'RECONSTRUIT',
  source: 'recadrage visage depuis artwork officiel Lagoona (avatar Wayback 404)',
});

// 5. Code cœur RECRÉÉ (versionné dans Git, EOL normalisés LF pour vérification cross-OS)
const recreatedRepoFiles = [
  'server.mjs',
  'js/mh-interactive.js',
  'js/shared/utils.js',
  'js/modules/home.js',
  'js/modules/fearbook.js',
  'js/modules/registration.js',
  'js/modules/academics.js',
  'js/modules/athletics.js',
  'js/modules/lounge.js',
  'js/modules/arts.js',
  'js/modules/videos.js',
];
for (const p of recreatedRepoFiles) {
  await addEntry(entries, seen, p, {
    status: 'RECRÉÉ',
    source: 'ComebackMH (reconstruction fidèle 2013, zéro dépendance)',
    normalizeEol: true,
  });
}

const counts = { AUTHENTIFIÉ: 0, RECONSTRUIT: 0, RECRÉÉ: 0 };
for (const e of entries) counts[e.status] = (counts[e.status] || 0) + 1;

const manifest = {
  schemaVersion: 1,
  generatedAt: new Date().toISOString(),
  algorithm: 'SHA-256',
  summary: { total: entries.length, ...counts },
  entries,
};

await fs.writeFile(OUT_FILE, JSON.stringify(manifest, null, 2) + '\n', 'utf8');
console.log(`Manifeste généré : tools/provenance-manifest.json (${entries.length} actifs : ${counts.AUTHENTIFIÉ} AUTHENTIFIÉ, ${counts.RECONSTRUIT} RECONSTRUIT, ${counts.RECRÉÉ} RECRÉÉ)`);
