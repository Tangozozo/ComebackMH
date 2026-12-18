/**
 * build-all-bios.mjs — Télécharge les artworks HD officiels des 23 goules (+ familiers)
 * depuis Monster High Wiki, rend chaque fiche en 2x HD (1948x1688) via Chromium,
 * et compile les 23 vrais fichiers Flash 9 (mh_<slug>.swf + config.xml).
 * Ne touche jamais à mh_clawdeen.swf (original intact).
 *
 * Usage:
 *   node tools/build-all-bios.mjs [--only slug1,slug2]
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { BIOS_CATALOG } from './bios-catalog.mjs';
import { renderBioHd } from './render-bio-hd.mjs';

const ART_DIR = path.resolve('site/assets/bio-art');
fs.mkdirSync(ART_DIR, { recursive: true });

function isValidImage(filePath) {
  if (!fs.existsSync(filePath)) return false;
  const buf = fs.readFileSync(filePath);
  if (buf.length < 1500) return false;
  const h = buf.subarray(0, 4).toString('hex');
  return h.startsWith('ffd8ff') || h === '89504e47' || h === '52494646';
}

function downloadImage(url, destPath) {
  if (isValidImage(destPath)) return true;
  execFileSync('curl.exe', [
    '-sL',
    '-A', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    '-e', 'https://monsterhigh.fandom.com/',
    url,
    '-o', destPath,
  ], { stdio: 'pipe' });
  if (!isValidImage(destPath)) {
    fs.rmSync(destPath, { force: true });
    return false;
  }
  return true;
}

const onlyArgIdx = process.argv.indexOf('--only');
const onlySet = onlyArgIdx !== -1 && process.argv[onlyArgIdx + 1]
  ? new Set(process.argv[onlyArgIdx + 1].split(',').map(s => s.trim()))
  : null;

const targets = onlySet ? BIOS_CATALOG.filter(b => onlySet.has(b.slug)) : BIOS_CATALOG;
let ok = 0;
let failed = [];

for (const bio of targets) {
  const charPath = path.join(ART_DIR, `${bio.slug}_char.img`);
  const petPath = bio.petUrl ? path.join(ART_DIR, `${bio.slug}_pet.img`) : null;
  const tmpPng = path.join(ART_DIR, `${bio.slug}_hd.png`);

  try {
    const gotChar = downloadImage(bio.charUrl, charPath);
    if (!gotChar) throw new Error(`Artwork personnage invalide: ${bio.charUrl}`);

    let gotPet = false;
    if (petPath && bio.petUrl) {
      gotPet = downloadImage(bio.petUrl, petPath);
    }

    renderBioHd(bio, charPath, gotPet ? petPath : null, tmpPng);
    execFileSync(process.execPath, [
      path.resolve('tools/build-bio-swf.mjs'),
      '--slug', bio.slug,
      '--image', tmpPng,
      '--hd',
      '--jpeg3',
      '--width', '974',
    ], { stdio: 'pipe' });

    fs.rmSync(tmpPng, { force: true });
    const swfSize = fs.statSync(path.resolve(`site/assets/en-US/pages/bios_${bio.slug}/mh_${bio.slug}.swf`)).size;
    console.log(`[OK] ${bio.slug.padEnd(15)} pet=${gotPet ? 'YES' : 'NO '} swf=${Math.round(swfSize / 1024)} KB`);
    ok++;
  } catch (err) {
    console.error(`[FAIL] ${bio.slug}:`, err.message);
    failed.push(bio.slug);
  }
}

console.log(`\nTerminé: ${ok}/${targets.length} fiches HD 2x compilées.${failed.length ? ' Échecs: ' + failed.join(', ') : ''}`);
if (failed.length) process.exit(1);
