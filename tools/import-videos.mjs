#!/usr/bin/env node
// Outil d'import automatique de webisodes Monster High G1 dans site/videos/
// Usage :
//   node tools/import-videos.mjs <dossier-source> [--dry-run] [--move]
//   node tools/import-videos.mjs --self-test
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DEST_BASE = path.join(ROOT, 'site', 'videos');

export function slugifyVideoName(filename) {
  const ext = path.extname(filename).toLowerCase();
  const stem = path.basename(filename, path.extname(filename));
  const slug = stem
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return (slug || 'video') + ext;
}

export function detectVolume(relPath) {
  const s = relPath.toLowerCase();
  if (/(?:^|[\\/_\s-])(?:vol(?:ume)?\s*1|s0?1(?=e\d|[\\/_\s-]|$)|season\s*1)/.test(s)) return 'vol1';
  if (/(?:^|[\\/_\s-])(?:vol(?:ume)?\s*2|s0?2(?=e\d|[\\/_\s-]|$)|season\s*2)/.test(s)) return 'vol2';
  if (/(?:^|[\\/_\s-])(?:vol(?:ume)?\s*3|s0?3(?=e\d|[\\/_\s-]|$)|season\s*3)/.test(s)) return 'vol3';
  if (/(?:^|[\\/_\s-])(?:vol(?:ume)?\s*4|s0?4(?=e\d|[\\/_\s-]|$)|season\s*4)/.test(s)) return 'vol4';
  return 'specials';
}

async function collectVideos(dir, relPrefix = '') {
  const out = [];
  const entries = await fs.readdir(dir, { withFileTypes: true });
  for (const ent of entries) {
    if (ent.name.startsWith('.')) continue;
    const full = path.join(dir, ent.name);
    const rel = relPrefix ? `${relPrefix}/${ent.name}` : ent.name;
    if (ent.isDirectory()) {
      out.push(...await collectVideos(full, rel));
    } else if (ent.isFile() && /\.(?:mp4|webm)$/i.test(ent.name)) {
      out.push({ full, rel, name: ent.name });
    }
  }
  return out;
}

function runSelfTest() {
  assert.equal(slugifyVideoName('Vol.1 - 01 Jaundice Brothers (HD).MP4'), 'vol-1-01-jaundice-brothers-hd.mp4');
  assert.equal(slugifyVideoName('Freaky Fridate.webm'), 'freaky-fridate.webm');
  assert.equal(detectVolume('Volume 1/Jaundice Brothers.mp4'), 'vol1');
  assert.equal(detectVolume('S02E01_Scream_Building.mp4'), 'vol2');
  assert.equal(detectVolume('vol3/Dodgeskull.mp4'), 'vol3');
  assert.equal(detectVolume('Season 4/Freaky Fridate.mp4'), 'vol4');
  assert.equal(detectVolume('Fright_Song_MV.mp4'), 'specials');
  console.log('import-videos.mjs --self-test OK');
}

if (process.argv.includes('--self-test')) {
  runSelfTest();
  process.exit(0);
}

const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const dryRun = process.argv.includes('--dry-run');
const moveMode = process.argv.includes('--move');

if (!args.length) {
  console.log('Usage : node tools/import-videos.mjs <dossier-source> [--dry-run] [--move]');
  console.log('Exemple : node tools/import-videos.mjs "C:\\Downloads\\MH-G1-Webisodes"');
  console.log('Les fichiers .mp4 / .webm sont classés automatiquement dans site/videos/vol1..vol4/ ou specials/.');
  process.exit(0);
}

const srcDir = path.resolve(args[0]);
const list = await collectVideos(srcDir);
if (!list.length) {
  console.log(`Aucun fichier .mp4 ou .webm trouvé dans ${srcDir}`);
  process.exit(0);
}

let imported = 0;
for (const item of list) {
  const vol = detectVolume(item.rel);
  const destDir = path.join(DEST_BASE, vol);
  const destName = slugifyVideoName(item.name);
  const dest = path.join(destDir, destName);
  if (dryRun) {
    console.log(`[DRY-RUN] ${item.rel} -> site/videos/${vol}/${destName}`);
  } else {
    await fs.mkdir(destDir, { recursive: true });
    if (moveMode) await fs.rename(item.full, dest);
    else await fs.copyFile(item.full, dest);
    console.log(`[OK] ${item.rel} -> site/videos/${vol}/${destName}`);
  }
  imported++;
}
console.log(`\nTerminé : ${imported} vidéo(s) ${dryRun ? 'détectée(s)' : 'importée(s)'} dans site/videos/.`);
