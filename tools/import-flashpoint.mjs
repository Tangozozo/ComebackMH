// Phase 3 : Extracteur automatique BlueMaxima's Flashpoint -> site/ (zéro dépendance, Node 24 node:sqlite + tar.exe)
// Usage :
//   node tools/import-flashpoint.mjs --dir "C:\Flashpoint"           (liste + importe tout ce qui est téléchargé)
//   node tools/import-flashpoint.mjs --dir "C:\Flashpoint" --list    (liste uniquement les entrées Monster High dans flashpoint.sqlite)
//   node tools/import-flashpoint.mjs --self-test                     (auto-test sur base SQLite + ZIP temporaires)
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

const execFileAsync = promisify(execFile);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE_DIR = path.join(ROOT, 'site');

// Correspondance titre Flashpoint -> slug /games/<slug> de site/game/xml.xml
const GAME_SLUG_MAP = [
  [/skulltastic\s+survival/i, 'skulltastic-survival'],
  [/food\s+fright/i, 'food-fright'],
  [/fear[-\s]*a[-\s]*mid/i, 'fear-a-mid'],
  [/scary\s+sun/i, 'scary-sun'],
  [/freaky\s+footwork/i, 'freaky-footwork'],
  [/monster\s+mail/i, 'monster-mail'],
  [/cram\s+fest/i, 'cram-fest'],
  [/pom[-\s]*pom\s+panic/i, 'pom-pom-panic'],
  [/dawn\s+of\s+(?:the\s+)?dance/i, 'dawn-of-dance-game'],
  [/froggie\s+dash/i, 'froggie-dash'],
  [/student\s+id/i, 'student-id'],
  [/registration\s+quiz/i, 'registration-quiz'],
  [/locker\s+decorator|decorate\s+your\s+locker/i, 'locker-decorator'],
  [/bookmark\s+maker/i, 'bookmark-maker'],
  [/coffin\s+cam/i, 'coffin-cam'],
  [/driver'?s?\s+dread/i, 'drivers-dread'],
  [/monster\s+freakout/i, 'monster-freakout'],
  [/casketball\s+queen/i, 'casketball-queen'],
  [/ghoul\s+juice/i, 'ghoul-juice'],
  [/photo\s*shoot/i, 'photoshoot'],
  [/catacomb|trick\s+or\s+trance/i, 'catacombs'],
];

function isValidPayload(filePath, buf) {
  if (!buf || buf.length < 16) return false;
  const ext = path.extname(filePath).toLowerCase();
  if (ext === '.swf') return /^(FWS|CWS|ZWS)/.test(buf.subarray(0, 3).toString('ascii'));
  if (ext === '.png') return buf.subarray(0, 4).toString('hex') === '89504e47';
  if (ext === '.jpg' || ext === '.jpeg') return buf.subarray(0, 3).toString('hex') === 'ffd8ff';
  if (ext === '.xml') return buf.subarray(0, 64).toString('utf8').trimStart().startsWith('<');
  return true;
}

function slugify(title) {
  for (const [re, slug] of GAME_SLUG_MAP) {
    if (re.test(title)) return slug;
  }
  return title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48);
}

async function detectFlashpointDir(cliDir) {
  const candidates = cliDir
    ? [cliDir]
    : [
        'C:\\Flashpoint',
        'C:\\Flashpoint Infinity',
        path.join(os.homedir(), 'Downloads', 'Flashpoint'),
        path.join(os.homedir(), 'Downloads', 'Flashpoint Infinity'),
        path.join(os.homedir(), 'Desktop', 'Flashpoint'),
      ];
  for (const c of candidates) {
    try {
      await fs.access(path.join(c, 'Data', 'flashpoint.sqlite'));
      return c;
    } catch {}
  }
  return null;
}

function queryMonsterHighGames(dbPath, officialOnly = false) {
  const db = new DatabaseSync(dbPath, { readOnly: true });
  try {
    const where = officialOnly
      ? `lower(g.launchCommand) LIKE '%monsterhigh%'
         OR lower(g.source) LIKE '%monsterhigh%'
         OR (lower(g.title) LIKE '%monster high%' AND lower(g.publisher) LIKE '%mattel%')
         OR g.title LIKE '%Skulltastic%' OR g.title LIKE '%Food Fright%' OR g.title LIKE '%Fear-A-Mid%'
         OR g.title LIKE '%Scary Sun%' OR g.title LIKE '%Freaky Footwork%' OR g.title LIKE '%Cram Fest%'
         OR g.title LIKE '%Pom-Pom%' OR g.title LIKE '%Dawn of the Dance%' OR g.title LIKE '%Froggie Dash%'
         OR g.title LIKE '%Locker Decorator%' OR g.title LIKE '%Student ID%' OR g.title LIKE '%Fearbook%'
         OR g.title = 'Monster High'`
      : `lower(g.title) LIKE '%monster high%'
         OR lower(g.launchCommand) LIKE '%monsterhigh.com%'
         OR lower(g.source) LIKE '%monsterhigh.com%'`;
    return db.prepare(`
      SELECT g.id, g.title, g.launchCommand, g.releaseDate, g.platformName, g.publisher, g.source,
             gd.dateAdded AS dataDateAdded, gd.path AS dataPath, gd.parameters AS dataParams
      FROM game g
      LEFT JOIN game_data gd ON gd.gameId = g.id
      WHERE ${where}
      ORDER BY g.releaseDate ASC, g.title ASC
    `).all();
  } finally {
    db.close();
  }
}

async function walkFiles(dir, out = []) {
  const entries = await fs.readdir(dir, { withFileTypes: true }).catch(() => []);
  for (const e of entries) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) await walkFiles(full, out);
    else out.push(full);
  }
  return out;
}

// Importe les fichiers monsterhigh.com extraits d'un dossier (htdocs ou ZIP décompressé) dans site/
async function importExtractedTree(extractDir, gameTitle, launchCommand, targetSiteDir = SITE_DIR) {
  const files = await walkFiles(extractDir);
  let importedSiteAssets = 0;
  let importedGameFiles = 0;
  let entrySwf = null;
  const slug = slugify(gameTitle);

  for (const full of files) {
    const rel = path.relative(extractDir, full).replace(/\\/g, '/');
    const buf = await fs.readFile(full);
    if (!isValidPayload(full, buf)) continue;

    // 1) Si le fichier appartient à l'arborescence officielle monsterhigh.com (/assets/en-US/..., /files/...)
    const mhMatch = rel.match(/(?:^|\/)(?:www|fr|uk)\.monsterhigh\.com\/((?:assets|files|mattel_cda)\/.+)$/i);
    if (mhMatch) {
      const dest = path.join(targetSiteDir, mhMatch[1]);
      await fs.mkdir(path.dirname(dest), { recursive: true });
      await fs.writeFile(dest, buf);
      importedSiteAssets++;
      continue;
    }

    // 2) Sinon importe le bundle jeu complet dans site/games-swf/<slug>/
    const cleanRel = rel.replace(/^content\//i, '').replace(/^htdocs\//i, '');
    const dest = path.join(targetSiteDir, 'games-swf', slug, cleanRel);
    await fs.mkdir(path.dirname(dest), { recursive: true });
    await fs.writeFile(dest, buf);
    importedGameFiles++;

    if (/\.swf$/i.test(cleanRel)) {
      if (launchCommand && launchCommand.toLowerCase().includes(path.basename(cleanRel).toLowerCase())) {
        entrySwf = cleanRel;
      } else if (!entrySwf) {
        entrySwf = cleanRel;
      }
    }
  }

  return { slug, importedSiteAssets, importedGameFiles, entrySwf };
}

async function runSelfTest() {
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'cbmh-fp-test-'));
  const fakeFp = path.join(tmp, 'fp');
  const fakeSite = path.join(tmp, 'site');
  await fs.mkdir(path.join(fakeFp, 'Data', 'Games'), { recursive: true });
  await fs.mkdir(path.join(tmp, 'zipsrc', 'content', 'www.monsterhigh.com', 'assets', 'en-US', 'pages', 'bios_frankie'), { recursive: true });

  // Crée une mini base flashpoint.sqlite de test
  const dbPath = path.join(fakeFp, 'Data', 'flashpoint.sqlite');
  const db = new DatabaseSync(dbPath);
  db.exec(`CREATE TABLE game (id TEXT, title TEXT, launchCommand TEXT, releaseDate TEXT, platformName TEXT, source TEXT);`);
  db.prepare(`INSERT INTO game VALUES (?, ?, ?, ?, ?, ?)`).run(
    'test-uuid-1', 'Monster High: Food Fright', 'http://www.monsterhigh.com/games/food-fright/game.swf', '2012-05-01', 'Flash', 'http://www.monsterhigh.com'
  );
  db.close();

  // Crée un faux SWF valide (header CWS) pour tester l'import
  const dummySwf = Buffer.concat([Buffer.from('CWS\x0a'), Buffer.alloc(64, 0x41)]);
  await fs.writeFile(
    path.join(tmp, 'zipsrc', 'content', 'www.monsterhigh.com', 'assets', 'en-US', 'pages', 'bios_frankie', 'mh_frankie.swf'),
    dummySwf
  );

  const rows = queryMonsterHighGames(dbPath);
  if (rows.length !== 1 || slugify(rows[0].title) !== 'food-fright') {
    throw new Error('Self-test SQLite/slugify failed');
  }
  const res = await importExtractedTree(path.join(tmp, 'zipsrc'), rows[0].title, rows[0].launchCommand, fakeSite);
  const importedPath = path.join(fakeSite, 'assets', 'en-US', 'pages', 'bios_frankie', 'mh_frankie.swf');
  await fs.access(importedPath);
  await fs.rm(tmp, { recursive: true, force: true });
  console.log('[SELF-TEST OK] SQLite query, slugify (food-fright), magic-bytes & monsterhigh.com tree routing validés !');
}

async function main() {
  const args = process.argv.slice(2);
  if (args.includes('--self-test')) {
    await runSelfTest();
    return;
  }

  const dirIdx = args.indexOf('--dir');
  const cliDir = dirIdx >= 0 ? args[dirIdx + 1] : null;
  const listOnly = args.includes('--list');
  const officialOnly = args.includes('--official');
  const autoDownload = args.includes('--download');

  const fpDir = await detectFlashpointDir(cliDir);
  if (!fpDir) {
    console.log('Flashpoint non détecté sur ce PC.');
    console.log('1) Télécharge Flashpoint Infinity sur https://flashpointarchive.org/downloads (ex. dans C:\\Flashpoint)');
    console.log('2) Lance Flashpoint Infinity une fois pour initialiser Data\\flashpoint.sqlite');
    console.log('3) Relance : node tools/import-flashpoint.mjs --dir "C:\\Flashpoint"');
    process.exit(1);
  }

  const dbPath = path.join(fpDir, 'Data', 'flashpoint.sqlite');
  const prefs = JSON.parse(await fs.readFile(path.join(fpDir, 'preferences.json'), 'utf8').catch(() => '{}'));
  const cdnBase = prefs?.gameDataSources?.[0]?.arguments?.[0] || 'https://download.flashpointarchive.org/gib-roms/Games/';
  const games = queryMonsterHighGames(dbPath, officialOnly);
  console.log(`Flashpoint détecté : ${fpDir}`);
  console.log(`${games.length} entrées Monster High${officialOnly ? ' (OFFICIELLES)' : ''} trouvées dans flashpoint.sqlite :\n`);

  const gamesZipDir = path.join(fpDir, 'Data', 'Games');
  await fs.mkdir(gamesZipDir, { recursive: true });
  let zipEntries = await fs.readdir(gamesZipDir).catch(() => []);

  let totalSiteAssets = 0;
  let totalGameBundles = 0;
  const manifestPath = path.join(SITE_DIR, 'games-swf', 'manifest.json');
  const manifest = JSON.parse(await fs.readFile(manifestPath, 'utf8').catch(() => '{}'));

  for (const g of games) {
    let zipName = zipEntries.find((z) => z.startsWith(g.id) && z.endsWith('.zip'));
    if (!zipName && autoDownload && g.dataDateAdded) {
      const tsMs = new Date(g.dataDateAdded).getTime();
      const expectedZip = `${g.id}-${tsMs}.zip`;
      const dlUrl = `${cdnBase}${expectedZip}`;
      try {
        const res = await fetch(dlUrl, { signal: AbortSignal.timeout(60000) });
        if (res.ok) {
          const buf = Buffer.from(await res.arrayBuffer());
          await fs.writeFile(path.join(gamesZipDir, expectedZip), buf);
          zipName = expectedZip;
          console.log(`  [DL OK] ${expectedZip} (${Math.round(buf.length / 1024)} Ko) | ${g.title}`);
        } else {
          console.log(`  [DL ${res.status}] ${expectedZip} | ${g.title}`);
        }
      } catch (e) {
        console.log(`  [DL ERR] ${g.title}: ${e.message}`);
      }
    }

    const status = zipName ? '[ZIP LOCAL]' : '[NON TÉLÉCHARGÉ]';
    console.log(`  ${status} ${g.releaseDate || '????'} | ${g.title} | ${g.launchCommand || ''}`);
    if (listOnly || !zipName) continue;

    const tmpExtract = await fs.mkdtemp(path.join(os.tmpdir(), 'cbmh-fp-zip-'));
    try {
      await execFileAsync('tar.exe', ['-xf', path.join(gamesZipDir, zipName), '-C', tmpExtract]);
      const r = await importExtractedTree(tmpExtract, g.title, g.launchCommand, SITE_DIR);
      totalSiteAssets += r.importedSiteAssets;
      if (r.importedGameFiles > 0 && r.entrySwf) {
        totalGameBundles++;
        manifest[r.slug] = {
          slug: r.slug,
          title: g.title,
          source: 'flashpoint',
          base: `/games-swf/${r.slug}/${path.dirname(r.entrySwf) === '.' ? '' : path.dirname(r.entrySwf) + '/'}`,
          entry: `/games-swf/${r.slug}/${r.entrySwf}`,
          fileCount: r.importedGameFiles,
        };
      }
      console.log(`     -> importé : ${r.importedSiteAssets} assets monsterhigh.com, ${r.importedGameFiles} fichiers jeu`);
    } finally {
      await fs.rm(tmpExtract, { recursive: true, force: true });
    }
  }

  // Vérifie aussi Legacy/htdocs/www.monsterhigh.com si présent
  const legacyMh = path.join(fpDir, 'Legacy', 'htdocs', 'www.monsterhigh.com');
  try {
    await fs.access(legacyMh);
    console.log('\nScan de Legacy/htdocs/www.monsterhigh.com...');
    const r = await importExtractedTree(path.join(fpDir, 'Legacy', 'htdocs'), 'legacy', '', SITE_DIR);
    totalSiteAssets += r.importedSiteAssets;
    console.log(`  -> ${r.importedSiteAssets} assets monsterhigh.com importés depuis Legacy/htdocs.`);
  } catch {}

  if (!listOnly && totalGameBundles > 0) {
    await fs.mkdir(path.dirname(manifestPath), { recursive: true });
    await fs.writeFile(manifestPath, JSON.stringify(manifest, null, 2), 'utf8');
  }

  console.log(`\nBilan import Flashpoint : ${totalSiteAssets} assets monsterhigh.com + ${totalGameBundles} bundles de jeux importés.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
