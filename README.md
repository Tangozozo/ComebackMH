<div align="center">

# ComebackMH

**Préservation numérique & reconstruction locale autonome du site officiel Monster High G1 (2010–2015 · réf. printemps 2013)**

[![CI](https://github.com/Tangozozo/ComebackMH/actions/workflows/ci.yml/badge.svg)](https://github.com/Tangozozo/ComebackMH/actions/workflows/ci.yml)
![Node.js](https://img.shields.io/badge/Node.js-%3E%3D%2020-339933?logo=node.js&logoColor=white)
![Dependencies](https://img.shields.io/badge/dependencies-0-brightgreen)
![Ruffle](https://img.shields.io/badge/Flash%20Runtime-Ruffle%20WASM-ec008c)
![Tests](https://img.shields.io/badge/tests-22%2F22%20passing-00a8e1)
![Audit](https://img.shields.io/badge/audit%20score-9.58%2F10-blueviolet)
![License](https://img.shields.io/badge/license-MIT-black)

<br />

[Aperçu](#aperçu) · [Démarrage rapide](#démarrage-rapide) · [Architecture](#architecture) · [Provenance](#provenance--authenticité-historique) · [Tests](#tests--vérification) · [Documentation](#documentation-technique--audits)

</div>

---

## Aperçu

À la fermeture des serveurs Flash de Mattel et à l'arrêt d'Adobe Flash Player (2020), le site original **Monster High G1** est devenu inaccessible ou éclaté entre Wayback Machine, Flashpoint et diverses archives.

**ComebackMH** restaure cette expérience **100 % hors-ligne** en combinant :
- Les **vrais binaires Flash SWF** d'époque exécutés via **Ruffle WebAssembly**.
- Un **serveur HTTP Node.js natif** (zéro dépendance npm, Brotli/Gzip, `ETag`/`304`, streaming `206 Range`, CSP Ruffle, persistance disque).
- **8 modules ES natifs** recréant fidèlement les onglets dont le backend Drupal/PHP a disparu — dans le strict respect du design **2013** (zéro `flex`/`grid`, zéro framework).

### Chiffres clés vérifiés

| Indicateur | Valeur mesurée |
|---|---|
| **Fiches personnages (`/bios`)** | **24 / 24** (`friends_box.swf` natif + 23 bios SWF `< 450 Ko`) |
| **Mini-jeux Flash (`/games`)** | **23 / 24** jouables avec `0` erreur 404 |
| **Sections interactives 2013** | **7 / 7** (Fearbook, Registration, Academics, Athletics, The Arts, Student Lounge, Videos) |
| **Ressources G1 indexées** | **6 858** entrées (`tools/datamine-g1.mjs` sur 5 sources) |
| **Dépendances npm externes** | **0** (`node:*` natif uniquement) |
| **Performance serveur** | Démarrage **`111 ms`**, JS Brotli **`6.5 Ko`** (`-77.8 %`), WASM Brotli **`-69 %`**, `304` en **`1.2 ms`** |
| **Couverture automatisée** | **`22 / 22`** tests (`npm test`) · **`16 / 16`** CI autonome · **`128`** empreintes SHA-256 · **`1 089`** fichiers / **`184`** routes / **`7`** pages Chromium |

---

## Fonctionnalités restaurées

- **Accueil `/home` 2013** : `shell.swf` + `site_nav.swf` natifs, carrousel `/mattel_cda/xml/177/feed.xml`, 7 avatars iCoffin, 4 promos `135×85`, bascule `EN | FR`.
- **Students (`/bios`)** : 24 fiches personnages complètes avec boîte `Friends:` interactive native et bouton `Back`.
- **Mini-Jeux (`/games`)** : 23/24 jeux Flash officiels jouables hors-ligne (dont *Casketball Queen*, *Dawn of the Dance*, *Catacombs*).
- **Digital Fearbook (`/fearbook`)** : 40 doubles-pages originales HD, rubans SVG 2013, *My Memories* Polaroid, votes *Most Likely* et autographes persistants.
- **Registration (`/registration`)** : bureau *Gore-ientation*, vidéo d'accueil G1 locale, *Student ID* relié à `HELLO, <PSEUDO>!`, *Registration Quiz* et *Locker Decorator*.
- **Academics, Athletics, The Arts & Student Lounge** : tableau noir & fiches profs imprimables, gymnase Coach Igor + Scoreboard LED, *Monster Stereo Deck* (2 pistes MP3 officielles + paroles + Wallpapers/Icons), *Teen Scream Magazine* & *C.A. Cupid™*.
- **Videos (`/videos`)** : lecteur G1 2013 (Vol. 1–4), vrai `video_schedule.xml`, streaming HTTP `206 Partial Content` et import automatique local (`npm run import:videos`).

---

## Démarrage rapide

### Prérequis
- **Node.js `>= 20.0.0`** (aucun `npm install` requis).
- Vos assets restaurés placés dans `site/` (dossier volontairement exclu de Git pour raisons DMCA).

### Lancement en 1 clic
| Plateforme | Commande / Action |
|---|---|
| **Windows** | Double-cliquer sur [`start.bat`](start.bat) |
| **macOS / Linux** | `chmod +x start.sh && ./start.sh` |
| **CLI (tous OS)** | `npm start` puis ouvrir `http://localhost:2013/home` |

### Commandes utiles
```bash
npm run doctor                                     # Diagnostic complet de l'environnement local
npm test                                           # 20 tests automatisés (sécurité, API, streaming 206, perf)
npm run test:ci                                    # 15 tests autonomes (sans site/ ni data/)
npm run verify                                     # Scan 1 089 fichiers + 184 routes + 7 pages Chromium
npm run import:videos -- "C:\Chemin\Vers\MP4"      # Classe automatiquement vos webisodes G1 dans site/videos/
```

---

## Architecture

```mermaid
flowchart LR
  Browser["Navigateur (127.0.0.1:2013)"] -->|"Brotli/Gzip · ETag 304 · 206 Range · CSP"| Server["server.mjs (Node >=20, 0 dep)"]
  Server -->|"Origin CSRF · Rate-Limit · safeAssign"| API["/api/profile · /api/videos · /api/lang · /user/xml/:uid"]
  API -->|"saveQueue atomique"| Data["data/profile.json (gitignored)"]
  Server -->|"SPA Flash Routes"| Shell["site/index.html + Ruffle WASM"]
  Shell -->|"SWF authentiques"| SWF["shell.swf · site_nav.swf · 24 bios · 24 jeux"]
  Shell -->|"Import dynamique à la demande"| JS["js/mh-interactive.js -> 8 js/modules/*.js"]
  Server -->|"Overlays ?era= & ?lang="| Eras["site/eras/2014/..."]
```

<details>
<summary><strong>Voir l'arborescence complète du dépôt</strong></summary>

```text
ComebackMH/
├── .github/workflows/ci.yml # CI multi-OS (Ubuntu, Windows, macOS) autonome sans site/ ni data/
├── docs/                    # Rapports techniques, audits sécurité, rétro-ingénierie & Lost Media
├── js/
│   ├── mh-interactive.js    # Loader dynamique léger (37 lignes, 0 bundler)
│   ├── shared/utils.js      # Helpers partagés (escHtml, profil, Escape/ARIA)
│   └── modules/*.js         # 8 modules ES natifs (home, fearbook, registration, academics, athletics, lounge, arts, videos)
├── tools/
│   ├── test-suite.mjs       # 20 tests automatisés (15 en mode --ci)
│   ├── verify-site.mjs      # Vérification intégrale (fichiers, routes, Chromium CDP)
│   ├── doctor.mjs           # Diagnostic environnement local
│   ├── import-videos.mjs    # Importateur automatique de webisodes G1
│   ├── datamine-g1.mjs      # Indexeur multi-sources G1 (6 858 ressources)
│   └── build-*.mjs          # Compilateurs SWF bios & générateurs HTML
├── server.mjs               # Serveur HTTP local durci (Node natif)
├── start.bat / start.sh     # Lanceurs 1 clic Windows / Unix
├── package.json             # Scripts npm (zéro dépendance)
├── ROADMAP.md               # Feuille de route complète (Chantiers A–J)
├── CONTRIBUTING.md          # Guide de contribution & hygiène DMCA
├── LICENSE                  # Licence MIT (code & docs uniquement)
├── site/                    # [GITIGNORED — DMCA] Binaires Flash, Ruffle WASM, médias
└── data/                    # [GITIGNORED] Profil local & index datamine
```

</details>

---

## Provenance & Authenticité historique

| Catégorie | Contenu |
|---|---|
| **Authentifié (Original)** | `shell.swf`, `site_nav.swf`, `friends_box.swf`, `video_schedule.xml`, 24 jeux SWF, 40 doubles-pages Fearbook, 5 feuilles CSS 2013, 2 pistes MP3 officielles, fiches profs & paroles, 6/7 avatars iCoffin (Wayback Machine / Flashpoint / Archive.org). |
| **Partiellement reconstruit** | 23 bios SWF (textes verbatim + Skullettes et détourages officiels sur fonds vectoriels HD `< 450 Ko`), avatar Lagoona recadré. |
| **Recréé (fidèle 2013)** | Modules interactifs des 7 sections (`js/modules/*.js`), API locales `/api/profile`, `/api/videos`, `/api/lang` et `/user/xml/:uid` remplaçant le backend Drupal/PHP disparu. |

---

## Tests & Vérification

La CI [`.github/workflows/ci.yml`](.github/workflows/ci.yml) valide automatiquement chaque push sur **Ubuntu, Windows et macOS** :
- Garde anti-fuite DMCA (`site/` et `data/` absents de `git ls-files`)
- Validation syntaxique Unix de `start.sh` (`bash -n`)
- `npm run doctor` + `npm run test:ci` (`15/15 PASS` sans `site/`)
- Auto-tests des outils CLI (`import-videos.mjs`, `datamine-g1.mjs`)

---

## Documentation technique & Audits

<details>
<summary><strong>Consulter les 9 rapports techniques et audits dans <code>docs/</code></strong></summary>

| Document | Contenu |
|---|---|
| [`docs/FINAL_EXCELLENCE_REPORT.md`](docs/FINAL_EXCELLENCE_REPORT.md) | Rapport final *Final Excellence Pass* (**7.32 → 8.88 → 9.58 / 10**) & matrice de compatibilité |
| [`docs/TECHNICAL_REPORT.md`](docs/TECHNICAL_REPORT.md) | Architecture détaillée, pipeline HTTP et modèle de provenance |
| [`docs/SECURITY_AUDIT.md`](docs/SECURITY_AUDIT.md) | Audit OWASP serveur local & preuves des correctifs `SEC-01..06` |
| [`docs/TEST_REPORT.md`](docs/TEST_REPORT.md) | Résultats réels des tests et benchmarks mesurés |
| [`docs/FINAL_EVALUATION.md`](docs/FINAL_EVALUATION.md) | Évaluation pondérée initiale (**7.32 → 8.88 / 10**) |
| [`docs/AUDIT_COMPLET.md`](docs/AUDIT_COMPLET.md) | Audit forensique initial (Phases I–IX) |
| [`docs/CORRECTION_PLAN.md`](docs/CORRECTION_PLAN.md) | Plan de remédiation P0 → P3 |
| [`docs/REVERSE_ENGINEERING.md`](docs/REVERSE_ENGINEERING.md) | Notes de rétro-ingénierie Flash / AS3 / SWF |
| [`docs/LOST_MEDIA.md`](docs/LOST_MEDIA.md) | Inventaire des ressources Lost Media identifiées |

</details>

---

## Limitations connues & Mentions légales

- **`monster-freakout` (1/24 jeux)** : bloque dans Ruffle `0.8.0` (`AVM2 TypeError #1009`) malgré `0` erreur 404.
- **Époques `2010–2012` et `2015`** : non fabriquées faute de captures Wayback complètes (seule l'ère `2014` FR est active en plus de `2013`).
- **Webisodes `.mp4`** : non distribués dans le dépôt (DMCA) ; importables localement via `npm run import:videos`.
- **DMCA & Propriété intellectuelle** : *Monster High™* et tous les assets graphiques, sonores, vidéo et Flash associés appartiennent à **Mattel, Inc.** Ce dépôt est un projet de préservation historique à but non lucratif et **ne distribue aucun binaire Mattel**. Voir [`CONTRIBUTING.md`](CONTRIBUTING.md) et [`LICENSE`](LICENSE).
