#!/usr/bin/env node
// Diagnostic rapide de l'environnement local ComebackMH (npm run doctor)
import fs from 'node:fs/promises';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.env.PORT || 2013);

let warnings = 0;
let failures = 0;

function ok(msg) { console.log(`  [OK]   ${msg}`); }
function warn(msg) { warnings++; console.log(`  [WARN] ${msg}`); }
function fail(msg) { failures++; console.error(`  [FAIL] ${msg}`); }

async function exists(rel) {
  try { await fs.access(path.join(ROOT, rel)); return true; } catch { return false; }
}

function checkPortFree(port) {
  return new Promise((resolve) => {
    const s = net.createServer();
    s.once('error', () => resolve(false));
    s.once('listening', () => { s.close(() => resolve(true)); });
    s.listen(port, '127.0.0.1');
  });
}

console.log('\nComebackMH Doctor — Diagnostic environnement local\n');

const major = Number(process.versions.node.split('.')[0]);
if (major >= 20) ok(`Node.js v${process.versions.node} (>= 20 requis)`);
else fail(`Node.js v${process.versions.node} trop ancien (>= 20 requis)`);

for (const f of ['server.mjs', 'package.json', 'js/mh-interactive.js', 'js/shared/utils.js', 'start.bat', 'start.sh']) {
  if (await exists(f)) ok(`Fichier cœur présent : ${f}`);
  else fail(`Fichier cœur manquant : ${f}`);
}

const modules = ['home', 'fearbook', 'registration', 'academics', 'athletics', 'lounge', 'arts', 'videos'];
let modOk = 0;
for (const m of modules) if (await exists(`js/modules/${m}.js`)) modOk++;
if (modOk === modules.length) ok(`Modules ES interactifs : ${modOk}/${modules.length} présents`);
else fail(`Modules ES interactifs incomplets : ${modOk}/${modules.length}`);

if (await exists('site/index.html')) {
  ok('Dossier site/ présent (assets restaurés détectés)');
  const ruffleFiles = await fs.readdir(path.join(ROOT, 'site', 'ruffle')).catch(() => []);
  const wasm = ruffleFiles.find((f) => f.endsWith('.wasm'));
  if (wasm) ok(`Ruffle WebAssembly présent : site/ruffle/${wasm}`);
  else warn('Ruffle WASM absent dans site/ruffle/ (Flash non exécutable)');
} else {
  warn('Dossier site/ absent (normal sur un clone GitHub frais ; assets exclus pour DMCA)');
}

if (await exists('data/profile.json')) ok('Profil local persistant détecté : data/profile.json');
else ok('Aucun data/profile.json existant (sera créé automatiquement au premier profil)');

const free = await checkPortFree(PORT);
if (free) ok(`Port ${PORT} libre sur 127.0.0.1`);
else warn(`Port ${PORT} déjà occupé (serveur déjà lancé ou définir PORT=XXXX)`);

console.log(`\nBilan : ${failures} erreur(s), ${warnings} avertissement(s).\n`);
process.exit(failures > 0 ? 1 : 0);
