// Télécharge les vrais SWF officiels des mini-jeux Monster High depuis Internet Archive
// (collection softwarelibrary_flash_monsterhigh) avec validation magic bytes FWS/CWS/ZWS
// Usage: node tools/fetch-archive-games.mjs
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = path.join(ROOT, 'site', 'games-swf');

// Correspondance exacte route /game/xml -> identifiant Internet Archive officiel
const GAMES = [
  { slug: 'photoshoot', title: 'Teen Scream Freaky-Fab Photo Shoot', iaId: 'monster-high_teen-scream-freaky-fab-photo-shoot' },
  { slug: 'monster-freakout', title: 'Monster Freakout', iaId: 'monster-high-monster-freakout' },
  { slug: 'casketball-queen', title: 'Casketball Queen', iaId: 'monster-high-casketball-queen' },
  { slug: 'ghoul-juice', title: 'Ghoul Juice', iaId: 'monster-high-ghoul-juice' },
  { slug: 'drivers-dread', title: "Driver's Dread (Sweet 1600 Drive)", iaId: 'draculauras-sweet-1600-drive' },
  { slug: 'catacombs', title: 'Creeptastic Catacomb Adventures', iaId: 'monster-high-creeptastic-catacomb-adventures' },
  { slug: 'sweet-1600', title: 'Sweet 1600', iaId: 'sweet-1600' },
  { slug: 'scavenger-hunt', title: "Draculaura's Sweet 1600 Scavenger Hunt", iaId: 'monster_high-draculauras-sweet-1600-scavenger-hunt' },
];

function isValidSwf(buf) {
  return buf && buf.length > 64 && /^(FWS|CWS|ZWS)/.test(buf.subarray(0, 3).toString('ascii'));
}

async function fetchOneGame(game) {
  const dest = path.join(OUT_DIR, `${game.slug}.swf`);
  try {
    const existing = await fs.readFile(dest);
    if (isValidSwf(existing)) {
      console.log(`  [CACHED] ${game.slug}.swf (${existing.length} o)`);
      return { ...game, status: 'cached', size: existing.length };
    }
  } catch {}

  const metaRes = await fetch(`https://archive.org/metadata/${game.iaId}`, { signal: AbortSignal.timeout(15000) });
  if (!metaRes.ok) {
    console.log(`  [ERR META] ${game.iaId} (${metaRes.status})`);
    return { ...game, status: 'error' };
  }
  const meta = await metaRes.json();
  const swfFiles = (meta.files || []).filter((f) => /\.swf$/i.test(f.name));
  if (swfFiles.length === 0) {
    console.log(`  [NO SWF] ${game.iaId}`);
    return { ...game, status: 'no-swf' };
  }

  // Prend le plus gros .swf (le jeu principal)
  swfFiles.sort((a, b) => Number(b.size || 0) - Number(a.size || 0));
  const target = swfFiles[0];
  const dlUrl = `https://archive.org/download/${game.iaId}/${encodeURIComponent(target.name)}`;

  const res = await fetch(dlUrl, { signal: AbortSignal.timeout(60000) });
  if (!res.ok) {
    console.log(`  [ERR DL] ${game.slug} (${res.status})`);
    return { ...game, status: 'error' };
  }
  const buf = Buffer.from(await res.arrayBuffer());
  if (!isValidSwf(buf)) {
    console.log(`  [BAD SWF] ${game.slug}`);
    return { ...game, status: 'invalid' };
  }

  await fs.mkdir(OUT_DIR, { recursive: true });
  await fs.writeFile(dest, buf);
  console.log(`  [OK]     ${game.slug}.swf (${buf.length} o <- ${game.iaId}/${target.name})`);
  return { ...game, status: 'ok', size: buf.length, file: target.name };
}

async function main() {
  console.log(`Téléchargement de ${GAMES.length} vrais mini-jeux SWF officiels depuis Internet Archive...\n`);
  const results = [];
  for (const g of GAMES) {
    try {
      results.push(await fetchOneGame(g));
    } catch (e) {
      console.log(`  [ERR]    ${g.slug}: ${e.message}`);
    }
  }
  const ok = results.filter((r) => r.status === 'ok' || r.status === 'cached');
  console.log(`\nBilan : ${ok.length}/${GAMES.length} vrais mini-jeux SWF téléchargés et validés !`);
}

main();
