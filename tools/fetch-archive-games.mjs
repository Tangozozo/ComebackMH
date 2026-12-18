// Télécharge les arborescences complètes (multi-SWF, XML, sons, images) des 8 vrais mini-jeux officiels
// Monster High depuis Archive.org dans site/games-swf/<slug>/ et génère site/games-swf/manifest.json
// Usage: node tools/fetch-archive-games.mjs
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = path.join(ROOT, 'site', 'games-swf');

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

const ASSET_RE = /\.(swf|xml|mp3|jpg|jpeg|png|gif|json|flv|txt)$/i;
const IGNORE_RE = /(_files\.xml|_meta\.xml|_meta\.sqlite|__ia_thumb\.jpg|unhacked\.swf)$/i;

function isValidSwf(buf) {
  return buf && buf.length > 32 && /^(FWS|CWS|ZWS)/.test(buf.subarray(0, 3).toString('ascii'));
}

function pickEntrySwf(files) {
  const swfs = files.filter((f) => /\.swf$/i.test(f.name));
  // Les archives Flashpoint/IA préfixent le SWF d'entrée par "A-" (ex: A-game.swf, A-index.swf, A-catacombs_content.swf)
  const aPrefixed = swfs.find((f) => /^A-[^/]+\.swf$/i.test(f.name));
  if (aPrefixed) return aPrefixed.name;
  // Sinon prend le SWF à la racine le plus gros
  const rootSwfs = swfs.filter((f) => !f.name.includes('/')).sort((a, b) => Number(b.size || 0) - Number(a.size || 0));
  if (rootSwfs.length > 0) return rootSwfs[0].name;
  swfs.sort((a, b) => Number(b.size || 0) - Number(a.size || 0));
  return swfs[0]?.name || null;
}

async function fetchBundle(game) {
  const gameDir = path.join(OUT_DIR, game.slug);
  const metaRes = await fetch(`https://archive.org/metadata/${game.iaId}`, { signal: AbortSignal.timeout(15000) });
  if (!metaRes.ok) throw new Error(`HTTP ${metaRes.status} metadata ${game.iaId}`);
  const meta = await metaRes.json();

  const assets = (meta.files || []).filter((f) => ASSET_RE.test(f.name) && !IGNORE_RE.test(f.name));
  const entry = pickEntrySwf(assets);
  if (!entry) throw new Error(`Aucun SWF d'entrée trouvé dans ${game.iaId}`);

  console.log(`\n[${game.slug}] ${assets.length} fichiers | entrée: ${entry}`);
  let ok = 0, cached = 0;

  for (const f of assets) {
    const dest = path.join(gameDir, f.name);
    try {
      const st = await fs.stat(dest);
      if (st.size > 0) {
        cached++;
        continue;
      }
    } catch {}

    const encodedPath = f.name.split('/').map(encodeURIComponent).join('/');
    const dlUrl = `https://archive.org/download/${game.iaId}/${encodedPath}`;
    const res = await fetch(dlUrl, { signal: AbortSignal.timeout(60000) });
    if (!res.ok) {
      console.log(`  [ERR ${res.status}] ${f.name}`);
      continue;
    }
    const buf = Buffer.from(await res.arrayBuffer());
    if (/\.swf$/i.test(f.name) && !isValidSwf(buf)) {
      console.log(`  [BAD SWF] ${f.name}`);
      continue;
    }
    await fs.mkdir(path.dirname(dest), { recursive: true });
    await fs.writeFile(dest, buf);
    ok++;
    console.log(`  [OK] ${f.name} (${Math.round(buf.length / 1024)} Ko)`);
  }

  // Détecte le vrai répertoire de base si config.xml vit dans un sous-dossier (ex: catacombs -> assets/games/Catacombs/swf/)
  const configFile = assets.find((f) => /(?:^|\/)config\.xml$/i.test(f.name));
  const baseSubDir = configFile && configFile.name.includes('/')
    ? configFile.name.slice(0, configFile.name.lastIndexOf('/') + 1)
    : '';
  let entryRel = entry;
  // Si le SWF d'entrée (A-*.swf) est à la racine mais config.xml est dans un sous-dossier, le copier à côté de config.xml
  if (baseSubDir && !entry.includes('/')) {
    const targetCopy = path.join(gameDir, baseSubDir, entry);
    await fs.copyFile(path.join(gameDir, entry), targetCopy).catch(() => {});
    entryRel = `${baseSubDir}${entry}`;
  }

  console.log(`  -> ${ok} téléchargés, ${cached} en cache.`);
  return {
    slug: game.slug,
    title: game.title,
    iaId: game.iaId,
    base: `/games-swf/${game.slug}/${baseSubDir}`,
    entry: `/games-swf/${game.slug}/${entryRel}`,
    fileCount: assets.length,
  };
}

async function main() {
  await fs.mkdir(OUT_DIR, { recursive: true });
  const manifest = {};
  for (const g of GAMES) {
    try {
      manifest[g.slug] = await fetchBundle(g);
    } catch (e) {
      console.log(`[ERR] ${g.slug}: ${e.message}`);
    }
  }
  await fs.writeFile(path.join(OUT_DIR, 'manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');
  console.log(`\nManifest généré : site/games-swf/manifest.json (${Object.keys(manifest).length}/8 bundles complets)`);
}

main();
