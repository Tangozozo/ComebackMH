# ComebackMH — Préservation & Rétro-ingénierie du site Monster High G1 (2012–2013)

Projet de rétro-ingénierie et de préservation locale du site officiel **Monster High G1 (2012–2013)** (`shell.swf` AS3 + XML Drupal 6), conçu pour tourner **100 % en local et hors-ligne** dans un navigateur moderne via **Ruffle (WebAssembly)**, sans passer par la Wayback Machine en direct.

> **Avertissement juridique / Copyright** : Ce dépôt contient uniquement les **outils de rétro-ingénierie, le serveur local et la documentation technique**. Aucun fichier binaire, visuel, son ou `.swf` appartenant à Mattel, Inc. n'est hébergé dans ce dépôt Git.

---

## Documentation

- **[REVERSE_ENGINEERING.md](REVERSE_ENGINEERING.md)** — Documentation technique complète : architecture Drupal 6 + `shell.swf` (Smashing Ideas), décompilation zlib, contournements Archive.org, validation *magic bytes*, échecs rencontrés et solutions.
- **[ROADMAP.md](ROADMAP.md)** — Feuille de route détaillée par phase (bios, mini-jeux, Flashpoint, multi-époques G1 2010–2015, persistance locale).
- **[LOST_MEDIA.md](LOST_MEDIA.md)** — Liste officielle *Wanted SWF* des fichiers d'origine encore recherchés (23 bios, Fearbook, pages du menu, 6 activités, slides CDA) à partager avec les communautés de préservation.

---

## Prérequis

- **Node.js 20+** (testé avec Node 24, zéro dépendance `npm`)
- **curl** disponible dans le `PATH` (natif sur Windows 10/11, macOS et Linux)
- **Ruffle WebAssembly** (`@ruffle-rs/ruffle`) vendored dans `site/ruffle/`

---

## Démarrage rapide (reconstruction locale)

1. **Aspirer le noyau Flash 2013 et la Home** :
   ```bash
   node tools/fetch-home-flash.mjs
   ```
2. **Générer `site/index.html` avec Ruffle local** :
   ```bash
   node tools/build-index.mjs
   ```
3. **Lancer la chasse aux bios et mini-jeux sur les miroirs internationaux** :
   ```bash
   node tools/deep-hunt.mjs
   ```
4. **Démarrer le serveur local autonome** :
   ```bash
   node server.mjs
   ```
   Ouvrir **`http://localhost:2013/home`** (ou `/bios`, `/bios/clawdeen`, `/games`).

---

## Structure du dépôt

```text
comebackmh/
├── server.mjs               # Serveur HTTP local autonome (port 2013) + routage Flash
├── REVERSE_ENGINEERING.md   # Journal complet de rétro-ingénierie (stratégie, échecs, solutions)
├── ROADMAP.md               # Feuille de route du projet
├── tools/
│   ├── build-index.mjs      # Génère site/index.html (embed Ruffle + flashVars)
│   ├── fetch-wayback.mjs    # Aspirateur HTML/CSS/JS initial
│   ├── fetch-home-flash.mjs # Aspirateur séquentiel poli des SWF/XML globaux et Home
│   ├── fetch-phase2.mjs     # Aspirateur ciblé des pages du menu
│   ├── fetch-bios.mjs       # Aspirateur des 24 fiches bios individuelles
│   ├── hunt-multisource.mjs # Scanner rapide archive.org/wayback/available + magic bytes
│   └── deep-hunt.mjs        # Chasse 18 miroirs internationaux + 20+ mini-jeux officiels
└── site/                    # (Ignoré par Git) Miroir local des vrais assets + site/ruffle/
```
