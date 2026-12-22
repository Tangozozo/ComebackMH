# ComebackMH — Préservation & Reconstruction du Site Monster High G1 (2010–2015)

> Archive locale autonome, sécurisée et historiquement documentée du site officiel **Monster High G1** (référence **printemps 2013**), combinant vrais binaires Flash SWF émulés par **Ruffle WebAssembly**, serveur HTTP **Node.js zéro dépendance** et reconstruction fidèle 2013 des modules serveur disparus.

---

## 1. Pourquoi ce projet existe

À la fermeture des serveurs Flash de Mattel et à la fin d'Adobe Flash Player (2020), le site original Monster High G1 (2010–2015) est devenu inaccessible ou fragmenté entre Wayback Machine, Flashpoint et diverses archives communautaires.

**ComebackMH** a trois objectifs techniques :
1. **Préserver** les ressources originales récupérables (SWF, XML, images, audio, feuilles CSS) sans les altérer.
2. **Reconstruire honnêtement** les briques disparues (API serveur PHP/Drupal, 23 bios SWF Lost Media, interactivité des 6 onglets du menu) dans le strict respect du design **2013** (zéro `flex`/`grid`, zéro modale moderne).
3. **Distinguer explicitement** l'authentique du reconstruit (voir section Provenance ci-dessous).

---

## 2. Ce que permet ComebackMH aujourd'hui

- **Accueil `/home` 2013 complet** : `shell.swf` + `site_nav.swf` natifs, carrousel central piloté par `/mattel_cda/xml/177/feed.xml`, 7 avatars iCoffin, 4 promos officielles `135×85` et audio local.
- **24/24 fiches personnages (`/bios`)** : `bio_loader.swf` + boîte `Friends:` native (`friends_box.swf`), 23 bios SWF compilées (`< 450 Ko` chacune) alignées sur les captures 2010–2013.
- **23/24 mini-jeux Flash officiels jouables (`/games`)** : exécutés hors-ligne sous Ruffle `0.8.0` avec 0 erreur 404 (1 limitation émulateur documentée : `monster-freakout`).
- **6 onglets du menu 100 % interactifs** :
  - **Digital Fearbook (`/fearbook`)** : 40 doubles-pages originales HD, rubans SVG 2013, `MY MEMORIES` Polaroid, votes `MOST LIKELY` et autographes persistants.
  - **Registration (`/registration`)** : bureau Gore-ientation (vidéo d'accueil G1 locale, Student ID connecté à `HELLO, <PSEUDO>!`, Registration Quiz, Locker Decorator).
  - **Academics (`/academics`)** : tableau noir, 4 fiches profs imprimables, Honor Roll interactif et Course List.
  - **Athletics (`/athletics`)** : gymnase Coach Igor, Scoreboard LED local, 4 jeux sportifs, 4 équipes et Printables.
  - **The Arts (`/arts`)** : Monster Stereo Deck avec 2 pistes MP3 officielles distinctes (`Fright Song` & `We Are Monster High`), feuilles de paroles et galerie Wallpapers & Icons.
  - **Student Lounge (`/lounge`)** : Teen Scream Magazine feuilletable (5 pages), *On the Air with C.A. Cupid™* et Hangouts.
- **Persistance locale (`data/profile.json`)** : pseudo, Student ID, casier, votes, scores et réponses Scream Deck sauvegardés atomiquement sur disque via `/api/profile`.

---

## 3. Démarrage rapide (Installation & Lancement)

### Prérequis
- **Node.js `>= 20.0.0`** (zéro dépendance npm à installer).
- Les assets locaux restaurés dans `site/` (exclus de Git pour raisons DMCA — voir section 7).

### Lancement en 1 clic
- **Windows** : double-cliquez sur [`start.bat`](start.bat) (vérifie Node.js, lance `server.mjs` et ouvre `http://localhost:8080/home`).
- **macOS / Linux** : exécutez `./start.sh` (`chmod +x start.sh` au premier lancement).
- **Ligne de commande (tous OS)** :
  ```bash
  npm start
  # ou directement :
  node server.mjs
  ```
  Puis ouvrez `http://localhost:8080/home` (port configurable via la variable d'environnement `PORT`).

---

## 4. Architecture du dépôt

```text
ComebackMH/
├── server.mjs               # Serveur HTTP local durci (Node natif, Brotli/Gzip, ETag/304, API profil)
├── js/
│   ├── mh-interactive.js    # Loader dynamique léger (37 lignes, 0 bundler)
│   ├── shared/utils.js      # Helpers partagés (escHtml, profil, Escape/ARIA)
│   └── modules/*.js         # 8 modules ES natifs (home, fearbook, registration, academics, athletics, lounge, arts, videos)
├── .github/workflows/ci.yml # CI multi-OS (Windows, Linux, macOS) autonome sans site/ ni data/
├── package.json             # Scripts npm (start, test, test:ci, doctor, verify, datamine, import:videos)
├── start.bat / start.sh     # Lanceurs 1 clic Windows / macOS / Linux
├── tools/
│   ├── test-suite.mjs       # 20 tests automatisés (15 en mode --ci autonome)
│   ├── verify-site.mjs      # Scan intégrité 1089 fichiers + 184 routes HTTP + 7 pages Chromium
│   ├── doctor.mjs           # Diagnostic environnement local (npm run doctor)
│   ├── import-videos.mjs    # Import automatique des webisodes G1 dans site/videos/
│   ├── datamine-g1.mjs      # Indexeur multi-sources G1 (6 858 ressources indexées)
│   ├── build-bio-swf.mjs    # Compilateur des 23 bios SWF 2010–2013
│   ├── build-index.mjs      # Générateur de site/index.html (+ @media print)
│   └── build-play-game.mjs  # Générateur de site/play-game.html
├── site/                    # [GITIGNORED] Binaires Flash, Ruffle WASM, images, audio
└── data/                    # [GITIGNORED] Profil utilisateur (profile.json) & index datamine
```

Pour les détails techniques complets, consultez :
- [`TECHNICAL_REPORT.md`](TECHNICAL_REPORT.md) — Architecture détaillée & choix d'ingénierie
- [`SECURITY_AUDIT.md`](SECURITY_AUDIT.md) — Audit de sécurité & correctifs vérifiés
- [`TEST_REPORT.md`](TEST_REPORT.md) — Résultats réels des tests & benchmarks
- [`FINAL_EVALUATION.md`](FINAL_EVALUATION.md) — Notation pondérée initiale (7.32 → 8.88 / 10)
- [`FINAL_EXCELLENCE_REPORT.md`](FINAL_EXCELLENCE_REPORT.md) — Rapport *Final Excellence Pass* (8.88 → 9.40 / 10)
- [`ROADMAP.md`](ROADMAP.md) — Feuille de route complète (Chantiers A–J)

---

## 5. Provenance & Authenticité historique

| Statut | Contenu |
|---|---|
| **Authentifié (Original)** | `shell.swf`, `site_nav.swf`, `friends_box.swf`, 24 jeux SWF, 40 doubles-pages Fearbook, 5 feuilles CSS 2013, 2 pistes MP3 officielles, fiches profs & paroles, 6/7 avatars iCoffin (sources Wayback Machine / Flashpoint / Archive.org). |
| **Partiellement reconstruit** | 23 bios SWF (textes verbatim + Skullettes et détourages officiels sur fonds vectoriels HD), avatar Lagoona recadré. |
| **Recréé (fidèle 2013)** | Modules interactifs des 6 onglets (`js/mh-interactive.js`), API locale `/api/profile` et `/user/xml/:uid` remplaçant le backend Drupal/PHP disparu. |

---

## 6. Tests & Vérification

```bash
# Diagnostic rapide de l'environnement local
npm run doctor

# Suite automatisée complète (20/20 PASS) ou mode CI autonome sans site/ (15/15 PASS)
npm test
npm run test:ci

# Vérification intégrale du site (nécessite server.mjs actif : 1089 fichiers + 184 routes + 7 Chromium)
npm run verify

# Import automatique de vos webisodes G1 locaux dans site/videos/
npm run import:videos -- "C:\Chemin\Vers\Webisodes"
```

---

## 7. Limitations connues & Mentions légales

- **Limitations techniques honnêtes** :
  - `monster-freakout` (1/24 jeux) échoue dans Ruffle `0.8.0` (`AVM2 TypeError #1009`), malgré 0 erreur 404.
  - Les ères complètes `2010`, `2011`, `2012` et `2015` (Phases 24–25) ne sont pas fabriquées faute de captures Wayback complètes ; seule l'ère `2014` FR est active en plus de `2013`.
  - Les webisodes `.mp4` sont exclus du dépôt (DMCA) et à importer localement dans `site/videos/` via `npm run import:videos`.
  - La compatibilité navigateur a été vérifiée sur Windows/Chromium ; Firefox et Safari restent non testés localement (CI GitHub Actions configurée sur Windows/Linux/macOS).
- **DMCA & Propriété intellectuelle** : *Monster High™* et tous les assets graphiques, sonores et Flash associés appartiennent à **Mattel, Inc.** Ce dépôt est un projet de préservation historique à but non lucratif et **ne distribue aucun binaire Mattel** (`site/` et `data/` sont exclus via `.gitignore`).

## 8. Contribuer

Les contributions sont bienvenues sur les outils de préservation (`tools/`), le serveur (`server.mjs`), la couche 2013 (`js/mh-interactive.js`) et la documentation. Avant toute PR, assurez-vous que `npm test` passe à 100 % et qu'aucun fichier de `site/` ou `data/` n'est suivi par Git.
