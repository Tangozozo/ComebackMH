# TECHNICAL_REPORT — Architecture Finale & Choix Techniques de ComebackMH

**Date :** 2026-12-22  
**Environnement vérifié :** Node.js `v24.22.0` (Windows, zéro dépendance npm), Ruffle WebAssembly `0.8.0` (local), Chromium headless pour la validation E2E.

---

## 1. Vue d'ensemble de l'architecture

ComebackMH repose sur une architecture **locale, autonome et zéro dépendance** pensée pour préserver et exécuter le site Monster High G1 (2010–2015) sans serveur tiers ni base de données externe :

```text
c:\Users\lovej\Documents\comebackmh\
├── server.mjs               # Serveur HTTP local (127.0.0.1:8080) : routage SPA Flash, API profil,
│                            # overlays d'époques, fallback FR→US, ETag/304, Brotli/Gzip, sécurité
├── js/
│   └── mh-interactive.js    # Couche interactive HTML/JS 2013 versionnée dans Git (Home CDA, Fearbook,
│                            # Registration, Academics, Athletics, The Arts, Student Lounge)
├── tools/
│   ├── test-suite.mjs       # Suite automatisée (15 tests : sécurité, fonctionnel, perf, packaging)
│   ├── verify-site.mjs      # Vérification intégrale (1089 fichiers, 181 routes HTTP, 6 pages Chromium)
│   ├── datamine-g1.mjs      # Indexeur multi-sources G1 (Wayback CDX, Flashpoint, Archive.org, Wikimedia)
│   ├── build-bio-swf.mjs    # Compilateur de 23 bios SWF AS3/SVG 2010–2013 (< 450 Ko chacune)
│   ├── build-index.mjs      # Générateur de site/index.html (avec @media print)
│   ├── build-play-game.mjs  # Générateur de site/play-game.html (24 jeux Flash officiels)
│   └── archive/             # Outils historiques ponctuels archivés
├── package.json             # Métadonnées npm (type: module, engines >=20, scripts standardisés)
├── start.bat / start.sh     # Lanceurs 1 clic Windows & macOS/Linux (détection Node, ouverture navigateur)
├── site/                    # [GITIGNORED — DMCA] Assets restaurés, SWF, XML, Ruffle WASM, jeux
└── data/                    # [GITIGNORED] Profil local persistant (profile.json) & index datamine
```

### Séparation stricte Code vs Assets (Hygiène DMCA)
- **Dans Git** : uniquement le moteur serveur (`server.mjs`), la couche interactive (`js/mh-interactive.js`), les outils de build/vérification (`tools/`), les scripts de lancement et la documentation technique.
- **Hors Git (`.gitignore`)** : tous les binaires protégés Mattel (`site/`), l'émulateur compilé (`site/ruffle/`), les archives brutes et le profil utilisateur (`data/`).

---

## 2. Architecture du serveur HTTP (`server.mjs`)

### Pipeline de résolution d'une requête
1. **Validation & décodage sûr** : `safeDecode()` intercepte toute séquence URL malformée (`URIError`) et retourne immédiatement `400 Bad Request`.
2. **Sélection d'époque** : `parseEra()` lit `?era=YYYY` (avec pose de cookie `mh_era`, `SameSite=Lax`) ou le cookie existant (défaut `2013`).
3. **Endpoints dynamiques & persistance** :
   - `GET/POST /api/profile` : lecture/fusion sécurisée (`safeAssign`, anti-prototype pollution, contrôle `Origin` anti-CSRF) et écriture atomique sérialisée (`saveQueue` + `.tmp` → `rename`) dans `data/profile.json`.
   - `GET /user/xml/:uid` : génère à la volée le profil XML attendu par `site_nav.swf` (affiche `HELLO, <PSEUDO>!` ou `HELLO, GUEST!` sans modifier le SWF d'origine).
   - `POST /user/update/resource`, `/scream_deck/reply`, `/polls/xml/update` : interceptent les appels ActionScript 3 d'origine et persistent School Spirit, votes et réponses dans `data/profile.json`.
4. **Routage SPA Flash & Mini-jeux** :
   - Les routes de navigation interne (`FLASH_ROUTES`, `/bios/*`) servent `site/index.html` qui charge `shell.swf` et monte `window.MHInteractive`.
   - Les 24 routes `/games/<slug>` et `/catacombs/` servent `site/play-game.html`.
5. **Résolution fichiers multi-niveaux (`resolveFile`)** :
   - Overlay d'époque `site/eras/<era>/...` (si `era !== '2013'`) avec confinement strict (`full.startsWith(eraDir + path.sep)`).
   - Route versionnée `/js/mh-interactive.js` servie directement depuis la racine du dépôt (`js/mh-interactive.js`).
   - Résolution `site/` avec confinement strict (`safeSitePath`) et fallback automatique `/assets/fr/` → `/assets/en-US/`.
   - Fallback audio local pour `/files/WEB*.mp3`.
6. **Compression, Cache & Sécurité HTTP** :
   - `ETag` faible basé sur `size + mtimeMs` et réponse `304 Not Modified`.
   - Compression **Brotli** (qualité 4) ou **Gzip** (niveau 6) mise en cache LRU borné (40 entrées max) pour les assets textuels et `.wasm`.
   - En-têtes systématiques : `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy: no-referrer`.
7. **Résilience & arrêt propre** :
   - Boundary `try/catch` globale dans `http.createServer` (évite tout crash non géré).
   - Gestionnaires `SIGINT`/`SIGTERM` attendant la fin de `saveQueue` avant `server.close()`.

---

## 3. Intégration Flash / ActionScript 3 & Ruffle WebAssembly

- **Moteur d'émulation** : Ruffle `0.8.0` embarqué localement dans `site/ruffle/` (WASM `14 173 Ko` bruts → `4 387 Ko` en Brotli, mis en cache 24 h).
- **Shell & Navigation authentiques** : `shell.swf`, `site_nav.swf` et `bio_loader.swf` proviennent des archives Wayback Machine 2013 et s'exécutent nativement sous Ruffle.
- **23 bios SWF compilées (`tools/build-bio-swf.mjs`)** : reconstruites pour correspondre aux captures officielles 2010–2013 (textes verbatim, 23 Skullettes officielles, 23 icônes `Favorite Food:` ombrées, reliure spirale 3D), chaque SWF pesant entre `370 Ko` et `428 Ko` (< `450 Ko`).
- **Contournements documentés des limites Ruffle `0.8.0`** :
  - `cda_si.swf` (carrousel `/home`) souffre d'un bug `fl.transitions.Tween` sous Ruffle `0.8.0` → remplacé proprement par `mountHomeCda` piloté par le vrai flux `/mattel_cda/xml/177/feed.xml`.
  - `monster-freakout` (1/24 jeux) charge ses SWF/XML avec 0 erreur 404 mais déclenche `AVM2 TypeError #1009` dans `mattel.mhsnm::Main/initGameLoader()` sous Ruffle `0.8.0` (limitation émulateur documentée, 23/24 autres jeux jouables).

---

## 4. Couche interactive 2013 (`js/mh-interactive.js`)

Pour préserver l'authenticité visuelle de 2013 tout en garantissant l'interactivité complète hors-ligne :
- **Discipline stylistique 2013** : zéro `display: flex`, zéro `display: grid`, zéro `<select>` natif brut, zéro `clip-path`/`radial-gradient` moderne ; positionnement absolu au pixel sur la grille `954×640` / `942×624`, sprites SVG vectoriels pour les rubans du Fearbook, police officielle `HouseofTerrorRegular`.
- **Sécurité DOM** : fonction `escHtml()` systématique sur toutes les données saisies par l'utilisateur avant injection dans `innerHTML` (Student ID, Honor Roll, C.A. Cupid) et validation stricte de couleur hexadécimale sur le casier.
- **Impression propre** : feuille `@media print` injectée dans `site/index.html` et `tools/build-index.mjs` (validée via Chromium `Page.printToPDF`).

---

## 5. Modèle de préservation et traçabilité historique

Toutes les ressources du projet se classent explicitement en 4 catégories vérifiables :

| Catégorie | Exemples dans ComebackMH | Provenance |
|---|---|---|
| **Authentifié (Original)** | `shell.swf`, `site_nav.swf`, 24 jeux SWF, 40 doubles-pages Fearbook `?format=original`, 6/7 avatars Twitter 48×48, `promo_PrizeLocked.jpg`, `MH_Freaky_64k.mp3`, `we_are_monster_high.mp3`, feuilles profs & paroles | Wayback Machine CDX, Flashpoint Infinity, Archive.org (`data/datamine-index.json`, 6 858 entrées indexées) |
| **Partiellement reconstruit** | 23 bios SWF (`build-bio-swf.mjs`), avatar Lagoona recadré visage | Textes verbatim + Skullettes & détourages officiels sur fonds illustrés vectoriels HD |
| **Recréé (fidèle 2013)** | Modules interactifs Fearbook (My Memories, votes), Registration Desk, Academics (Honor Roll, Course List), Athletics (Scoreboard), The Arts (Stereo Deck), Student Lounge (Teen Scream, C.A. Cupid) | Reconstruit en HTML/JS 2013 faute de SWF serveur PHP/Drupal d'origine |
| **Non restauré / En attente** | Époques 2010–2012 & 2014–2015 complètes (Phase 21), VF complète (Phase 23), `monster-freakout` (bug Ruffle `0.8.0`) | Documenté dans `ROADMAP.md` |
