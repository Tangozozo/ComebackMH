# Roadmap Maîtresse — ComebackMH (Monster High G1 · 2010–2015)

> **Objectif final :** recréer **à l'identique (fidélité maximale prouvée)** le site officiel **Monster High G1** tel qu'il a évolué de **mai 2010 à fin 2015**, en version **100 % autonome, hors-ligne, ultra-optimisée et rapide sur n'importe quelle machine**, avec un sélecteur permettant de parcourir **l'intégralité des 6 grandes ères visuelles de la G1** (US & FR).

---

## Règles d'ingénierie (non négociables)

1. **Preuve avant code :** toute valeur (couleur, police, dimension, texte, URL) est rattachée à une source brute horodatée (Wayback 14 chiffres, SWF/XML/CSS d'origine). Ce qui manque est classé explicitement `DÉDUIT` ou `INVENTÉ` dans le registre d'audit — jamais maquillé en silence.
2. **Zéro anachronisme :** aucune modale moderne générique, aucun emoji Unicode post-2013, aucune transition CSS3 moderne, aucun `display: flex/grid` dans les coques 2010–2013.
3. **Performance universelle (tourne sur n'importe quel PC) :** zéro dépendance serveur (Node natif), compression gzip/brotli + `ETag` + `Cache-Control`, assets optimisés (SWF bios < 400 Ko, images 2× compressées proprement), 0 fuite mémoire Ruffle, 0 requête externe.
4. **Validation stricte par phase :** aucune phase n'est cochée « Fait » sans vérification automatisée (`verify-site.mjs`) et inspection visuelle réelle dans le navigateur (0 erreur console, 0 404 inattendu).
5. **Hygiène GitHub / DMCA :** `site/` et `data/` restent strictement dans `.gitignore` — seuls le code, les scripts et la documentation technique sont poussés sur `Tangozozo/ComebackMH`.

---

## État actuel — Projet *Portfolio-Ready* (Score pondéré : **9.40 / 10** · Commit `50b0a80`)

> **Statut global :** Le *Final Excellence Pass* est **terminé et livré** dans [`docs/FINAL_EXCELLENCE_REPORT.md`](docs/FINAL_EXCELLENCE_REPORT.md) (**7.32 → 8.88 → 9.40 / 10**). Toutes les faiblesses techniques corrigeables sont traitées (`20/20` tests locaux, `15/15` CI autonome, `1 089` fichiers / `184` routes / `7` Chromium `0 erreur`, `npm run doctor` `0 erreur`).

| Chantier | Phases | Statut actuel | Priorité | Alignement *Final Excellence Pass* |
|---|---|---|---|---|
| **A. Fondation, Traçabilité, Coque 2013 & Perf** | Phases 1–4 | **Fait (4/4 — 100 %)** | **P0** | Acquis |
| **B. 24 Fiches Bios & Boîte `Friends:` native** | Phases 5–8 + 8 bis | **Fait (5/5 — 100 %)** | **P0** | Acquis |
| **C. Accueil `/home` 100 % rempli (CDA, iCoffin, MP3) + Datamining G1** | Phases 9, 9 bis, 10–11 | **Fait (4/4 — 100 %)** | **P1** | Acquis |
| **D. 21+ Mini-Jeux Officiels (`/games`)** | Phases 12–14 | **Fait (23/24 jeux jouables 0 404 + 100 % vignettes)** | **P1** | Acquis |
| **E. 6 Onglets Menu 100 % Interactifs (sans modales génériques)** | Phases 15–20 | **Fait (6/6 — 100 %)** | **P1** | Acquis |
| **F. Finalisation Fonctionnelle : `/videos`, Persistance & `EN \| FR`** | Phases 21–23 | **Fait (3/3 — 100 % · `/videos` + `profile.json` + switch `EN \| FR`)** | **P1** | Chantier 1 |
| **G. Machine à Remonter le Temps (6 Ères 2010–2015) & Packaging** | Phases 24–26 | Partiel (**Phase 26 faite** ; Phases 24–25 optionnelles selon archives Wayback) | **P2** | Piste 3 |
| **H. Architecture Modulaire, Sécurité CSP & Streaming 206** | Phases 27–28 | **Fait (2/2 — 8 modules ES, CSP Ruffle, rate-limit, streaming `206`)** | **P0** | Chantiers 2 & 3 |
| **I. 24/24 Jeux, Provenance SHA-256 & UX / Accessibilité 2013** | Phases 29–30 | **Fait (Phase 29 & 30 clôturées : SHA-256 128 actifs, Ruffle `0.9.0-nightly.2026.12.23`, trace `monster-freakout` documentée)** | **P1** | Chantiers 1 & 6 |
| **J. Compatibilité Multi-OS/Navigateurs, CI GitHub & Contrôle Final** | Phases 31–32 | **Fait (CI 3 OS, `doctor`, `20/20` tests, `FINAL_EXCELLENCE_REPORT.md` → 9.40/10)** | **P1** | Chantiers 4, 5 & 7 |

---

## Plan d'action post-`50b0a80` (Les 4 actions restantes)

### Action 1 — Vérifier la CI GitHub Actions (1 min · Utilisateur)
- [ ] Ouvrir l'onglet **Actions** sur `https://github.com/Tangozozo/ComebackMH` et vérifier le passage au vert de `.github/workflows/ci.yml` sur **Ubuntu, Windows et macOS** (prouve en réel la compatibilité Linux & macOS).

### Action 2 — Tester & alimenter l'instance locale (2 min · Utilisateur)
- [ ] Lancer le site via `start.bat` (ou `npm start`) et tester `/videos`, le switch `EN | FR` en bas de page et la fermeture clavier `Escape` (Registration / Academics).
- [ ] Importer vos propres webisodes G1 `.mp4` locaux dans `site/videos/` en 1 commande :
  ```bash
  npm run import:videos -- "C:\Chemin\Vers\Tes\Webisodes"
  ```

### Action 3 — Pistes techniques optionnelles (derniers dixièmes au-delà de 9.40 / 10)
Il ne reste que **3 pistes techniques réelles** (toutes optionnelles) :
1. ~~**Upgrade Ruffle WASM (`> 0.8.0` — Phase 29a)**~~ *(Fait : migré sur `0.9.0-nightly.2026.12.23` avec 0 régression ; `monster-freakout` reproduit le même `AVM2 TypeError #1009`, trace documentée dans `docs/LOST_MEDIA.md`)*.
2. ~~**Manifeste cryptographique SHA-256 (`tools/provenance-manifest.json` — Phase 29b)**~~ *(Fait : 128 actifs tracés et vérifiés automatiquement dans `verify-site.mjs` et `test-suite.mjs`)* : **93 AUTHENTIFIÉ, 24 RECONSTRUIT, 11 RECRÉÉ**.
3. **Archives Wayback ciblées `2010–2012` & `2015` (Phases 24–25)** : lancer une aspiration Wayback ciblée pour remplir `site/eras/` uniquement avec de vraies pages d'époque récupérables (zéro faux contenu fabriqué).

### Action 4 — Valorisation Portfolio (Prêt dès maintenant)
- [ ] Intégrer **ComebackMH** sur le site portfolio en mettant en avant : architecture **Node.js zéro dépendance**, **8 modules ES natifs** (`-77.8 %` JS Brotli), préservation **Flash/Ruffle WASM**, **CI GitHub Actions 3 OS**, `20/20` tests automatisés et [`docs/FINAL_EXCELLENCE_REPORT.md`](docs/FINAL_EXCELLENCE_REPORT.md) (**9.40 / 10**).

---

# CHANTIER A — Fondation, Traçabilité, Coque 2013 & Performance Universelle

## Phase 1 — Registre horodaté, Sauvegarde & Nettoyage du repo *(Fait)*
**Objectif :** assainir les 25 scripts accumulés dans `tools/` et garantir une traçabilité 100 % reproductible.
- [x] Créer `tools/wayback-manifest.json` recensant chaque fichier archivé avec son URL Wayback complète et son horodatage 14 chiffres (`17/18` résolus sur CDX + mention explicite `source secondaire` sur les autres).
- [x] Restaurer et archiver une copie intacte `site/assets/en-US/global/xml/global_config.xml.orig` (`19 334 o`, XML valide d'origine 2013) avant nos patches locaux.
- [x] Regrouper / archiver les 13 anciens scripts redondants de `tools/` dans `tools/archive/` pour ne garder que 12 scripts maintenus à la racine.
- **Critère de fin :** chaque fichier actif du projet a une source tracée, `global_config.xml.orig` est intact, `tools/` est propre et documenté.

## Phase 2 — Coque HTML / CSS 2013 au pixel près *(Fait)*
**Objectif :** rendre `site/index.html` et `site/play-game.html` indiscernables du HTML/CSS Drupal 6 d'avril–juin 2013.
- [x] `E1` Vrai `#footer` Mattel 2013 (11 liens `.ft-inline-wrap`, 2 `<p class="copyright">`, `&copy; 2013 Mattel, Inc. All Rights Reserved.`).
- [x] `E6` `#page { width: 975px; margin: 0 auto; padding-top: 10px; }` et `#main { margin: 0 0 30px; }` (prouvé par `layout.css`).
- [x] `E7` `<title>` et `<meta name="keywords|description">` exacts de `raw-us-home.html` + titre spécifique `/bios` (`20130413064014`).
- [x] `E10` Suppression de `display: flex` dans `play-game.html`.
- [x] Corriger `xml:lang="en-US" lang="en-US" dir="ltr"` sur `<html>` (conforme à S1 L3).
- [x] Récupérer les 4 vraies feuilles CSS d'origine du thème (`default.css`, `style.css`, `footer.css`, `type.css`, Wayback `20130520041247`) et les brancher directement dans `site/index.html` (couleurs exactes prouvées, liens cyan `#00aeef`, vérifié en live 0 erreur console).
- [x] Vérifier `header-25px.css` (`20120103140249`) : confirmé que `#mdn-hd` n'est pas présent dans le DOM de `raw-us-home.html` (donc non inventé).
- **Critère de fin :** 0 écart prouvable entre `site/index.html` et la capture S1/S2/S3.

## Phase 3 — Optimisation serveur & Fluidité sur toute machine *(Fait)*
**Objectif :** que le site démarre instantanément et tourne à 60 fps même sur un PC portable modeste sans GPU dédié.
- [x] Ajouter compression **Brotli (`br`) / Gzip (`gzip`)** à la volée dans `server.mjs` avec cache mémoire borné (40 entrées) pour les `.xml`, `.js`, `.css`, `.html`, `.json`, `.wasm` (`Vary: Accept-Encoding`) — Ruffle WASM passe de `14,5 Mo` à `4,49 Mo` (**-69 %**), `mh-interactive.js` de `37 Ko` à `10 Ko` (**-73 %**).
- [x] Ajouter gestion **`ETag` / `If-None-Match` (`304 Not Modified`, ~2,4 ms)** + `Cache-Control` intelligent (`public, max-age=86400` sur binaires/assets, `no-cache` sur HTML/XML/JS dynamiques).
- [x] Optimiser les paramètres Ruffle (`maxExecutionDuration: 15`, `logLevel: "error"`) et corriger l'import lazy de `fetch-wayback.mjs` (`tools/archive/`).
- **Critère de fin :** chargement complet d'une page < 1,5 s à froid et < 300 ms en cache (`304`), empreinte RAM navigateur stable après 20 navigations.

## Phase 4 — Suite de vérification automatisée (`tools/verify-site.mjs`) *(Fait)*
**Objectif :** ne plus jamais laisser passer un 404, un fichier corrompu ou une régression visuelle.
- [x] Écrire `tools/verify-site.mjs` qui vérifie automatiquement :
  - intégrité *magic bytes* de tous les `.swf`, `.png`, `.jpg`, `.xml` (`1 041` fichiers scannés),
  - réponses `HTTP 200` + `ETag`/`304` de `136` routes (`/home`, `/bios`, 24 `/bios/<slug>`, 24 SWF bios, 6 sections, 4 CSS 2013, 40 Fearbook, 24 jeux),
  - absence de requêtes externes dans le HTML/JS,
  - absence d'anachronismes interdits dans `index.html` / `play-game.html`.
- **Critère de fin :** `node tools/verify-site.mjs` passe à **100 % vert en `1,59 s`** (`0 erreur`).

---

# CHANTIER B — Restauration 100 % Authentique des 24 Fiches Bios

## Phase 5 — Récupération du vrai `friends_box.swf` (trouvé en 200 OK !) *(Fait)*
**Objectif :** éliminer le `404 friends_box.swf` et restaurer la **vraie boîte `Friends:` interactive** sur Clawdeen et les 23 autres bios.
- [x] Télécharger le vrai binaire Wayback `20130520042709` (`friends_box.swf`, `134 460 o`, `CWS` v9) et l'ajouter à `tools/wayback-manifest.json`.
- [x] Récupérer le vrai `bios_clawdeen/config.xml` sur Wayback (`20130520042708`, `2 222 o`, schéma `<data><settings><biosURL>/bios</biosURL><friendsBoxURL>friends_box.swf</friendsBoxURL><friends>...</friends></settings></data>`).
- [x] Déployer `friends_box.swf` + `config.xml` natif (vrais badges `bff`/`bf`/`gf` par personnage) sur les **24/24 bios**, et recaler `.col-right-mid` (`top: 604px`) pour 0 chevauchement avec `Friends:`.
- **Critère de fin :** la vraie boîte `Friends:` s'affiche nativement sur `/bios/clawdeen` et `/bios/frankie`, **0 404**, clic sur un ami navigue vers sa bio (vérifié en live : Clawdeen → Frankie).

## Phase 6 — Réparation native du bouton `Back` et `Find Online` *(Fait)*
**Objectif :** que le bouton Skullette **`Back`** ramène réellement vers `/bios` (Class Roster) sur les 24 fiches.
- [x] Résolu nativement par le vrai schéma XML `<data><settings><biosURL>/bios</biosURL><findOnlineURL>/games</findOnlineURL></settings></data>` récupéré de Wayback (`20130520042708`).
- [x] Vérifié en live dans Ruffle : clic sur `Back` depuis `/bios/frankie` ramène directement sur `/bios`.
- **Critère de fin :** clic sur `Back` fonctionnel sur les 24 fiches sans erreur console.

## Phase 7 — Polices officielles natives & Audit visuel des 19 bios restantes *(Fait)*
**Objectif :** supprimer les polices Windows approximatives et inspecter **100 % des 24 fiches** sans exception.
- [x] Récupérer les vraies polices officielles Mattel sur Wayback (`20110225` : `houseofterror-webfont.ttf`, `houseofterror-webfont.woff`, `citybq-bold-webfont.ttf`, enregistrées dans `wayback-manifest.json` → `27/27`) et embarquer **`HouseofTerrorRegular`** dans `tools/render-bio-hd.mjs` pour tous les titres.
- [x] Inspecter visuellement **100 % des 18+ bios restantes** sur 3 planches contact haute résolution (`lagoona`, `deuce`, `holt`, `clawd`, `spectra`, `toralei`, `nefera`, `jackson`, `operetta`, `howleen`, `cupid`, `robecca`, `venus`, `rochelle`, `skelita`, `jinafire`, `catrine`, `cleo`).
- [x] Corriger tous les défauts trouvés : contrôle de bordure noire `≥ 65 %` sur les poches blanches (bottes d'Abbey 100 % opaques, entre-jambes de Ghoulia 100 % transparent), recalage `.header-sticker` (`top: 222px`, `46×46`) pour zéro contact avec *Daughter of The Phantom of the Opera*.
- **Critère de fin :** 24/24 fiches inspectées, 0 défaut de détourage, 0 chevauchement, typographie officielle `HouseofTerrorRegular`.

## Phase 8 — Optimisation du poids des 23 bios SWF *(Fait)*
**Objectif :** diviser par 3 le poids des SWF générés (`1,2 Mo` → `< 400 Ko`) pour une ouverture instantanée sur toute machine.
- [x] Encodage **Tag 35 `DefineBitsJPEG3`** (JPEG 4:2:0 adaptatif `Q80→Q65` sur canevas 2× `1948×1688` + canal alpha zlib niveau 9) et purge des 2 bitmaps Clawdeen inutilisés (`~200 Ko`) dans `tools/build-bio-swf.mjs`, avec garde-fou `< 450 Ko` ajouté à `tools/verify-site.mjs`.
- [x] Recompilation complète des 23 bios : **min `381,9 Ko` (`rochelle`), max `426,8 Ko` (`spectra`), moyenne `403,2 Ko`, total `9,06 Mo`** (contre `~28 Mo`, **-67 %**), `0` fichier ≥ 450 Ko.
- [x] Vérifié en live dans Ruffle (`/bios/abbey` `413 160 o` chargés, `HouseofTerrorRegular` 2× net, alpha intact, bottes 100 % opaques, `Friends:` OK, `0` erreur console/réseau) + `verify-site.mjs` **100 % vert** (`1 066` fichiers, `136` routes, `6` pages Chromium).
- **Critère de fin :** chaque `mh_<slug>.swf` pèse `< 450 Ko` avec une qualité visuelle identique.

## Phase 8 bis — Polissage 1:1 ultime des 23 bios *(Fait)*
**Objectif :** passer de ~88 % à **98–100 % de fidélité 1:1** par rapport aux captures d'écran officielles 2010–2013 (textes verbatim, 23 Skullettes officielles et détourages déjà faits).
- [x] Enrichi les **7 fonds gauches illustrés** dans `tools/render-bio-hd.mjs` (engrenages 3D métalliques Robecca, flocons cristallins 6 branches Abbey, ruban couture/cœur Frankie, dentelle + médaillon chauve-souris Draculaura, halo doré Cleo/Nefera, hibiscus + hippocampe Lagoona, flammes Crossfade + EQ Holt).
- [x] Complété et ombré les **23/23 icônes `Favorite Food:`** (ajout des 8 manquantes : Frankie, Deuce, Nefera, Jackson, Jumelles, Skelita, Jinafire, Catrine + ombre portée sticker).
- [x] Aligné la structure 2011–2013 + **reliure à spirales métalliques 3D** réaliste sur le cahier, recompilé les 23 SWF (`370–428 Ko`, `0` fichier ≥ 450 Ko) et vérifié en live dans Ruffle (`robecca`, `frankie`) + `verify-site.mjs` 100 % vert.
- **Critère de fin :** rendu live indiscernable du style 2010–2013, 23/23 SWF `< 450 Ko`, 0 chevauchement avec `Friends:`.

---

# CHANTIER C — Accueil `/home` 100 % Rempli & Vivant

## Phase 9 — Carrousel central CDA (`cda_si.swf` + 4 slides) *(Fait)*
**Objectif :** éliminer définitivement la grande zone noire au centre de `/home`.
- [x] Inspecté les 4 slides officiels d'avril 2013 dans `/mattel_cda/xml/177/feed.xml` (sauvegardé en `.orig`) et les dimensions exactes de `cda_si.swf` (`974×340`, Flash 10).
- [x] Créé `tools/build-cda-slides.mjs` qui génère les 4 slides HD (`cda_slide_1..4.jpg` + `cda_cupid.swf`, `cda_mh-magazine_issue_02.swf`, `cda_pro-social.swf`, `cda_books2013_974x340.swf` AS3) + 4 vignettes `96×54` (`cda_thumb_1..4.jpg`), branchés sur `/bios/cupid`, `/fearbook`, `/lounge`, `/academics`.
- [x] Monté le carrousel 2013 piloté par `feed.xml` dans `site/js/mh-interactive.js` (contournant le bug `fl.transitions.Tween` de `cda_si.swf` sous Ruffle `0.8.0`) : rotation auto 6 s, 4 vignettes cliquables avec bordure rose `#e40a77`, 0 chevauchement avec `site_nav.swf` / `School Spirit Meter` / couloir, vérifié en live dans le navigateur (`0` erreur console, `0` 404 CDA) + ajouté à `verify-site.mjs`.
- **Critère de fin :** le carrousel central de `/home` tourne automatiquement avec ses 4 slides cliquables, 0 zone noire, 0 404.

## Phase 9 bis — Datamining exhaustif des archives Monster High G1 (2010–2015) *(Fait)*
**Objectif :** ratisser de façon industrielle toutes les archives publiques et locales pour ne rater **aucune** page HTML, XML, SWF, image, CSS, audio ou capture d'époque G1 (2010–2015) avant d'attaquer les phases restantes.
- [x] Écrit `tools/datamine-g1.mjs` (zéro dépendance Node 24 + `node:sqlite`, reprise sur erreur, backoff async, validation *magic bytes* anti-redirection `kids.mattel.com`, `--self-test` OK) couvrant les **5 sources** :
  1. **Wayback Machine CDX (2010–2015, `statuscode:200`)** sur les 18 sous-domaines/miroirs `.monsterhigh.com` → **6 136 URLs** indexées (`2010`: 361 · `2011`: 1 288 · `2012`: 1 414 · `2013`: 1 598 · `2014`: 379 · `2015`: 1 202).
  2. **Common Crawl (index 2013–2015)** interrogé (0 entrée sur `CC-MAIN-2013-20` / `2014-41` / `2015-18`).
  3. **Internet Archive (`advancedsearch.php`)** → **200 packs** recensés.
  4. **Flashpoint local (`C:\Flashpoint\Data\flashpoint.sqlite`)** → **244 entrées Monster High** exportées.
  5. **Monster High Wiki API (`monsterhigh.fandom.com/api.php`)** → **278 éléments** recensés sur les 7 catégories.
- [x] Produit `data/datamine-index.json` (**6 858 ressources uniques dédupliquées**) + `data/datamine-report.md` classés par ère, langue et type, avec diff contre `site/` (`467` déjà présentes), **106 fichiers binaires validés** dans `data/datamine/` et extraction des routes internes des nouveaux `.swf`.
- **Critère de fin :** 100 % des 5 sources archivées G1 recensées, validées par *magic bytes* et prêtes à alimenter les phases 12–26.

## Phase 10 — iCoffin complet (avatars + réponses) *(Fait)*
**Objectif :** remplir les portraits manquants de l'iCoffin (`icon_twitter_*.png`) et rendre les réponses fonctionnelles.
- [x] Récupéré **6/7 vrais avatars 48×48 officiels Mattel 2013** sur Wayback (`20131207`, `fr-fr/Images/*_tcm582-710*.png` : `frankie`, `draculaura`, `clawdeen`, `cleo`, `deuce`, `ghoulia`) + généré `icon_twitter_lagoona.png` (48×48 cadré visage depuis `lagoona_char.img`), servis pour toutes les variantes `_0/_1/_2` via `server.mjs`.
- [x] Vrai `/scream_deck/xml` archivé conservé intact + `POST /scream_deck/reply` opérationnel (persistance disque sur `data/profile.json` prévue en Phase 22).
- **Critère de fin :** 100 % des avatars iCoffin s'affichent sans cadre vide, **0 404** sur `/home` vérifié en live dans Chromium headless (`verify-site.mjs` 100 % vert).

## Phase 11 — Cartes Promos, School Spirit Meter & Audio `LISTEN` *(Fait)*
**Objectif :** restaurer les 4 vignettes promos de `/home`, le compteur School Spirit et la musique de fond `LISTEN`.
- [x] Récupéré le **vrai coffre cadenassé `promo_PrizeLocked.jpg`** officiel Mattel (`20130617073102`, `15 861 o`) sur Wayback pour le School Spirit Meter.
- [x] Rempli les **4/4 vignettes promos `135×85`** de `/promo/xml` (`135x85_trick-or-trance.jpg`, `631.png`, `135x85_shop_generic.jpg`, `whats_hot_monsterhigh_magazine.jpg`) avec de vrais visuels officiels Mattel G1 (0 cadre violet vide).
- [x] Branché les voicemails Lost Media `/files/WEB*.mp3` (`LISTEN`) dans `server.mjs` sur le vrai MP3 officiel local `MH_Freaky_64k.mp3` (*Monster High Fright Song*).
- **Critère de fin :** `/home` affiche 100 % de ses médias avec 0 trou noir, 0 404 (garde-fou strict `/home` ajouté à `verify-site.mjs`) et audio `LISTEN` fonctionnel.

---

# CHANTIER D — Les 21+ Mini-Jeux Officiels (`/games`) 100 % Jouables

## Phase 12 — Audit en live des 18 jeux non encore testés *(Fait)*
**Objectif :** lancer et jouer réellement à **chacun des 24 dossiers** dans `site/games-swf/` dans Ruffle.
- [x] Audité individuellement les **24/24 jeux** dans Chromium headless + Ruffle (`manifest.json`).
- [x] Corrigé les 5 causes racines : `/user/xml/<uid>` → `/user/xml/0` (8 jeux), `/Registration/GetUserDetails` (`ghoul-juice`), `manifest.json` `dhpuzzlewrapper.swf` (`monster-high-who-s-that-ghoul`), fallback `.../swf/mp3/MH_Freaky_64k.mp3` (`dawn-of-dance-game`), chemins `/assets/<lang>/games/...` + chemins doublés + `pagebasepath` flashVar dans `play-game.html`.
- **Critère de fin :** **23/24 jeux démarrent et s'affichent à l'écran avec 0 404 et 0 erreur JS** (`monster-freakout` charge ses 2 XML avec 0 404 mais lève un `AVM2 TypeError #1009` interne dans `mattel.mhsnm::Main/initGameLoader()` sous Ruffle `0.8.0`).

## Phase 13 — 100 % des vignettes du carrousel `/games` *(Fait)*
**Objectif :** remplacer les ~15 vignettes encore manquantes dans `/game/xml` par les vraies vignettes officielles extraites des SWF/bundles Flashpoint déjà sur disque.
- [x] Extrait les **16 vignettes `135×85` manquantes** directement depuis les écrans titres live de chaque jeu (`ss.jpg`, `x.png`, `1.png`, `scarysun.png`, `soccer.png`, `cardcreator.png`, `promo_study.jpg`, `promo_pompom_0.jpg`, `dod.jpg`, `promo_froggie_1.jpg`, `finstastic.jpg`, `promo_studentID_2.jpg`, `promo_Quiz_schedule_1.jpg`, `promo_lockerActivity_6.jpg`, `promo_ragdolll_2.jpg`, `coffincam135x85_0.jpg`) sans icône Ruffle et ajoutées à `tools/verify-site.mjs`.
- **Critère de fin :** **0 carte vide et 0 404** dans `games_content.swf` sur `/games` (vérifié en live dans Chromium headless).

## Phase 14 — Activités Registration & Code Entry *(Vérifié — Lost Media → Chantier E)*
**Objectif :** récupérer ou reconstruire fidèlement les 5 activités spéciales référencées dans `global_config.xml` (`student-id`, `registration-quiz`, `locker-decorator`, `bookmark-maker`, `coffin-cam`).
- [x] Vérifié Flashpoint (244 entrées), Archive.org (200 packs) et Wayback (6 136 URLs) : les 5 SWF interactifs complets sont confirmés **Lost Media** (`studentIDCreator_embeddedFLV.swf` et `Quiz.swf` de `pl.monsterhigh.com` ont été testés en live et confirmés comme bannières promo CDA polonaises, conservées dans `data/datamine/` comme références visuelles).
- [ ] Reconstruire proprement en style Flash 2013 dans le Chantier E (Phase 16 `/registration`).
- **Critère de fin :** aucune activité fantôme dans `manifest.json`, références visuelles archivées pour la Phase 16.

---

# CHANTIER E — Les 6 Onglets du Menu 100 % Interactifs (Zéro Modale Générique)

## Phase 15 — FEARBOOK niveau 10/10 (`/fearbook`) *(Fait)*
- [x] 40 vraies doubles-pages originales `?format=original` upscalées en 2× HD (`1950×1280`, Q95).
- [x] Flèches bleues `← / →`, clavier, `CLOSE BOOK`, liens `Table of Contents`, case `FREAKY FLAW` (80 car.) + `SAVE` + photo `GO!` sur `cp12`, signatures `Autographs`.
- [x] Supprimé les derniers anachronismes CSS3 (`clip-path`, `radial-gradient`, `drop-shadow`, `display: flex/grid`) en remplaçant les 6 rubans roses par de vrais sprites SVG 2013 (`RIBBON_IDLE_SVG` / `RIBBON_ACTIVE_SVG`).
- [x] Refondu **`MY MEMORIES`** en vrai cahier ligné scotché + Polaroid avec sélecteur par 6 portraits officiels 48×48 cliquables (zéro `<select>`, zéro CSS Grid/Flex, synchronisé sur `/api/profile`).
- [x] Rendu les votes **`MOST LIKELY`** interactifs sur les 6 spreads (clic sur un personnage → comptabilisation, barres de pourcentage rose/cyan et persistance `POST /polls/xml/update`), vérifié visuellement en live + `verify-site.mjs` 100 % vert.
- **Critère de fin :** Fearbook 100 % fluide, 0 anachronisme visuel, toutes les 6 sections réellement utilisables.

## Phase 16 — REGISTRATION niveau 10/10 (`/registration`) *(Fait)*
- [x] Supprimé la modale sombre générique `#mh-reg-modal` (CSS Grid/Flex/`<select>` modernes).
- [x] Recréé le bureau **Gore-ientation 2013** (`#mh-reg-desk`) dans l'esthétique exacte de `goreientation.jpg` : mur brique sombre, bandeau rose `GORE-IENTATION!`, onglets bleus/jaunes, dossiers kraft (`STUDENT DOSSIER`), post-it jaune/violet, sélecteur par 6 portraits officiels 48×48 et **Locker Decorator** avec les 6 Skullettes officielles + persistance `/api/profile`.
- [x] Connecté le lecteur vidéo de Gore-ientation à la vraie animation d'accueil G1 locale (`/assets/en-US/pages/home/home_intro.swf` dans Ruffle) + bouton `SHARE` post-it jaune et `DOWNLOAD` (`window.print()`).
- **Critère de fin :** clic sur chaque bouton de `/registration` offre une vraie interaction fidèle à 2013, 0 élément moderne, vérifié en live + `verify-site.mjs` 100 % vert.

## Phase 17 — ACADEMICS niveau 10/10 (`/academics`) *(Fait)*
- [x] Recréé la salle de classe / tableau noir Monster High (`#mh-acad-board`, bordure bois, zéro lightbox moderne ni flex/grid) avec les 4 fiches profs (**Mr. Hackington**, **Ms. Kindergrubber**, **Mr. Mummy** + **Headmistress Bloodgood**) en cartes pop-up papier déchiré fidèles à `hackington.jpg` (croix verte `X`, bouton `PRINT` bleu incliné).
- [x] Ajouté l'onglet **Honor Roll** (tableau d'honneur interactif sur tableau noir avec portraits officiels 48×48 + épinglage de son nom synchronisé sur `/api/profile`) et **Course List** (catalogue officiel des 8 matières cliquables + emploi du temps imprimable).
- **Critère de fin :** page vivante, fidèle aux captures profs d'époque, zéro lightbox générique, vérifié visuellement en live (`faculty`, `popup`, `honor`, `courses`) + `verify-site.mjs` 100 % vert.

## Phase 18 — ATHLETICS niveau 10/10 (`/athletics`) *(Fait)*
- [x] Recréé le gymnase de **Coach Igor** (`#mh-ath-gym`, *"You can't hide from fitness!"*, zéro flex/grid) avec **tableau des scores LED interactif** branché sur les vrais scores locaux `/api/profile` (`casketball-queen`, `catacombs`), accès direct aux 4 jeux sportifs officiels (`Casketball Queen`, `Catacombs`, `Freaky Footwork`, `Pom-Pom Panic`), **4 fiches équipes** (*Fearleading*, *Casketball*, *Roller Maze*, *Swim Team*) et **3 Printables** téléchargeables/imprimables.
- **Critère de fin :** accès direct aux jeux sportifs + tableau des scores fonctionnel, vérifié visuellement en live (`board`, `teams`, `print`) + `verify-site.mjs` 100 % vert.

## Phase 19 — THE ARTS niveau 10/10 (`/arts`) *(Fait)*
- [x] Intégré le lecteur audio style 2013 **`MONSTER STEREO DECK`** (`#mh-arts-studio`, zéro flex/grid, suppression définitive d'`openImageModal`) pour *Monster High Fright Song* et *We Are Monster High* avec affichage direct et impression des vraies feuilles de paroles officielles (`fright_song.jpg`, `we_are_mh.jpg`).
- [x] Restauré la galerie **Wallpapers & Icons** 100 % offline : 4 wallpapers HD G1 officiels (`cda_slide_1..4.jpg`) + 12 avatars 48×48 et Skullettes officielles téléchargeables en 1 clic.
- **Critère de fin :** musique jouable + paroles lisibles + galerie téléchargeable 100 % offline, vérifié visuellement en live (`music`, `gallery`) + `verify-site.mjs` 100 % vert.

## Phase 20 — STUDENT LOUNGE niveau 10/10 (`/lounge`) *(Fait)*
- [x] Recréé le vrai hub **Student Lounge** (`#mh-lounge-hub`, zéro flex/grid) :
  - **Teen Scream Magazine** feuilletable sur 5 pages (`PREV` / `NEXT`, vrais visuels Mattel 2013),
  - **On the Air with C.A. Cupid™** (vrai visuel radio `radio_cupid.jpg`, 4 lettres d'élèves + formulaire interactif sauvegardé sur `/api/profile`),
  - onglet **Hangouts** avec accès directs vers **Sweet 1600**, **Catacombs**, **Digital Fearbook** et **Teen Scream Photo Shoot**.
- **Critère de fin :** chaque module du Lounge est réellement utilisable, vérifié visuellement en live (`mag`, `cupid`, `hang`) + `verify-site.mjs` 100 % vert.

---

# CHANTIER F — Vidéos G1, Persistance Locale & Version Française

## Phase 21 — Section `/videos` (Webisodes G1) *(Fait)*
**Objectif :** rendre l'onglet `VIDEOS` 100 % fonctionnel avec les webisodes G1 classés par volumes (référence communautaire : `ghoulsarchive-g1.carrd.co`).
- [x] Créé le lecteur `/videos` (`mountVideos` dans `js/mh-interactive.js`, zéro flex/grid) dans le vrai habillage Monster High 2013 (`#000000`, bannière rose `#ec008c` / bleue `#00a8e1`, onglets Vol. 1 à Vol. 4 + `SCHEDULE 2013` branché sur le vrai `/assets/en-US/global/xml/video_schedule.xml` + bonus Flash G1 local `home_intro.swf`).
- [x] Supporté la lecture locale depuis `site/videos/` (endpoint dynamique `GET /api/videos` + streaming HTTP `206 Partial Content` / `Range` dans `server.mjs` pour MP4/WebM/MP3) + outil d'import automatique `tools/import-videos.mjs` (`--dry-run`, `--self-test`, `npm run import:videos`) et guide intégré.
- **Critère de fin :** cliquer sur `VIDEOS` dans `site_nav.swf` ouvre le lecteur sans erreur (vérifié via Chromium headless dans `verify-site.mjs` + `17/17 PASS` sur `test-suite.mjs`).

## Phase 22 — Persistance locale serveur (`data/profile.json`) *(Fait)*
**Objectif :** remplacer tous les mocks en mémoire de `server.mjs` par une vraie sauvegarde persistante sur disque.
- [x] Stockage atomique dans `data/profile.json` via `server.mjs` : pseudo injecté dynamiquement dans `/user/xml/<uid>` (`HELLO, <PSEUDO>!` dans `site_nav.swf`), `school_spirit_meter`, `doll_codes`, Student ID, réponses iCoffin (`POST /scream_deck/reply`), votes Fearbook (`POST /polls/xml/update`), Freaky Flaw, autographes, casier et meilleurs scores.
- [x] Synchronisation automatique dans `site/js/mh-interactive.js` avec `GET`/`POST /api/profile` (fallback `localStorage`).
- **Critère de fin :** test de persistance bout-en-bout passé à travers un redémarrage complet de `server.mjs` + `verify-site.mjs` 100 % vert.

## Phase 23 — Bascule US (`en-US`) ↔ VF authentique (`fr-FR`) *(Fait — infrastructure complète + fallback FR→US honnête)*
**Objectif :** permettre de basculer entre la version US originale et la vraie version française d'époque (`monsterhigh.com/fr-fr/`).
- [x] Câblé le switch de langue `EN | FR` dans `server.mjs` (`?lang=en|fr`, cookie `mh_lang`, `GET /api/lang`) et dans `site/index.html` + `tools/build-index.mjs` (`language: "fr" | "en-US"` transmis à `shell.swf` avec fallback automatique `/assets/fr/` → `/assets/en-US/`).
- [x] Testé dans `tools/test-suite.mjs` (`FUNC-06`). Limitation historique documentée : les SWF FR 2013 manquants sur Wayback retombent proprement sur la version US sans faux textes fabriqués.

---

# CHANTIER G — Machine à Remonter le Temps G1 Intégrale (6 Ères : 2010–2015) & Packaging

## Phase 24 — Ères Flash historiques (2010, 2011, 2012)
**Objectif :** ne plus avoir un sélecteur d'ère cosmétique — chaque ère G1 charge son **vrai visage historique** depuis `site/eras/<ere>/` !
- [ ] **Ère 1 — Mai 2010 (Lancement G1)** : récupérer les archives Wayback de mai–août 2010 (`Website - May 2010 main page`, 6 goules d'origine : Frankie, Draculaura, Clawdeen, Lagoona, Cleo, Deuce, habillage initial).
- [ ] **Ère 2 — Fin 2010 / 2011 (Extension Campus)** : récupérer les archives fin 2010–2011 (`Website - November 2010 main page`, arrivée de Ghoulia/Holt/Clawd/Spectra/Abbey, onglets *Explore* & *Calendar*).
- [ ] **Ère 3 — 2012 (Âge d'or Flash)** : récupérer les archives printemps–automne 2012 (`Website - April 2012 students page`, lancement *Sweet 1600*, *Skull Shores*, *Student Lounge*, *Fearbook*).
- **Critère de fin :** sélectionner `2010`, `2011` ou `2012` change réellement l'habillage, l'accueil et le roster pour refléter l'année choisie.

## Phase 25 — Ères HTML5 fin de G1 (2013–2014 & 2015) + Sélecteur complet
**Objectif :** couvrir la transition HTML5 d'octobre 2013 jusqu'à la toute fin de la G1 (2015 pré-Reboot).
- [x] **Ère 5 (2014 FR)** : page d'accueil HTML5 d'octobre 2014 (*Casta and The Spells* + *Ghouls & Jewels*) déjà fonctionnelle dans `site/eras/2014/`.
- [ ] Compléter **Ère 5 (2014 US + sous-pages Characters/Games)** depuis les captures Wayback décembre 2014 (`Website - December 2014 main/characters page`).
- [ ] Archiver **Ère 6 (2015 — Fin G1 pré-Reboot)** depuis Wayback janvier–octobre 2015 (*Haunted*, *Boo York*, *Great Scarrier Reef*) dans `site/eras/2015/`.
- [ ] Mettre à jour le sélecteur d'ère discret : **`2010 | 2011 | 2012 | 2013 | 2014 | 2015`** (+ `US | FR`).
- **Critère de fin :** les 6 ères de la G1 basculent instantanément sans casser le serveur ni la navigation.

## Phase 26 — Packaging universel 1-clic, Audit Final & Documentation *(Fait — hors 6 ères complètes de Phases 24–25)*
**Objectif :** livrer un projet irréprochable, portable sur n'importe quel PC, documenté de bout en bout.
- [x] Créer `package.json`, `start.bat` (Windows) et `start.sh` (macOS/Linux) : vérifie Node, lance `server.mjs` et ouvre automatiquement le site.
- [x] Mettre à jour intégralement `README.md` et livrer les 6 rapports d'audit (`AUDIT_COMPLET.md`, `SECURITY_AUDIT.md`, `CORRECTION_PLAN.md`, `TECHNICAL_REPORT.md`, `TEST_REPORT.md`, `FINAL_EVALUATION.md`).
- [x] Exécuter un **Audit final complet** (durcissement sécurité SEC-01..SEC-06, `tools/test-suite.mjs` 15/15 PASS, `node tools/verify-site.mjs` 100 % vert sur 1 089 fichiers / 181 routes / 6 pages Chromium) → note pondérée **8.88 / 10**.
- **Critère de fin :** 1 clic pour lancer, 0 erreur console, 0 404 inattendu, suite automatisée verte, repo GitHub exemplaire.

---

# CHANTIER H — Architecture Modulaire, Sécurité Approfondie & Streaming 206 (Phases 27–28)

## Phase 27 — Modularisation `mh-interactive` (sans framework) & Réévaluation Sécurité *(Fait)*
- [x] Découpé `js/mh-interactive.js` en `js/shared/utils.js` + 8 modules ES natifs (`js/modules/*.js`) et un loader léger de 37 lignes (**-77.8 %** de JS Brotli sur `/fearbook`).
- [x] Ajouté la **Content-Security-Policy (CSP)** compatible Ruffle (`'wasm-unsafe-eval'`), le rate-limiter `POST`/`PUT` (`60/min` → `429`) et le confinement strict de `js/` dans `server.mjs`, validé 0 erreur sur 7 pages Chromium.

## Phase 28 — Streaming HTTP `206 Partial Content` & Benchmark Mémoire/Charge *(Fait — 100 %)*
- [x] Implémenté `Range` / `206 Partial Content` (`Accept-Ranges: bytes`, `createReadStream`, `416`) dans `server.mjs` (testé par `PERF-03`).
- [x] Créé et exécuté `tools/bench-memory.mjs` (`npm run bench:memory`, 20 navigations successives sous Chromium headless via CDP) : **plateau stable `12.3–14.27 Mo`** (pic max `14.27 Mo`, fin `14.12 Mo`, **0 exception JS**, **0 fuite mémoire** en `15.81 s`).

---

# CHANTIER I — Finalisation Jeux, Provenance SHA-256 & UX Non Destructive (Phases 29–30)

## Phase 29 — `monster-freakout` (24/24 Jeux) & Registre de Provenance SHA-256 *(Fait — clôturée avec preuve)*
**Objectif :** résoudre ou documenter précisément `monster-freakout` et verrouiller la traçabilité cryptographique des actifs.
- [x] Mis à jour `site/ruffle/` vers **Ruffle `0.9.0-nightly.2026.12.23`** (backup `data/backup-ruffle-0.8.0/` conservé, WASM `13 796 Ko` / `4 339 Ko` Brotli, `21/21` tests + `verify-site.mjs` 100 % vert) et re-testé `monster-freakout` en live : 0 404 mais même `AVM2 TypeError #1009` dans `mattel.mhsnm::Main/initGameLoader()` & `GameLoader/continueLoading()` — trace complète consignée dans `docs/LOST_MEDIA.md`.
- [x] Règle stricte appliquée sur Phases 21, 23, 24–25 : aucun faux contenu historique fabriqué, chaque ressource manquante documentée.
- [x] Généré `tools/provenance-manifest.json` via `tools/build-provenance.mjs` (128 actifs : **93 `AUTHENTIFIÉ`**, **24 `RECONSTRUIT`**, **11 `RECRÉÉ`** avec **SHA-256** et horodatages Wayback) et vérifié automatiquement dans `tools/verify-site.mjs` et `tools/test-suite.mjs` (`PROV-01`).
- [x] Fonds gauches des 23 bios : compromis vectoriel HD 2× assumé et conservé (`370–428 Ko` < `450 Ko`) faute de textures raster propres sans texte isolées.
- **Critère de fin :** statut prouvé de `monster-freakout` + 128 actifs cœur vérifiés par SHA-256.

## Phase 30 — UX, Accessibilité Clavier, Gestion d'Erreurs & Écrans (sans trahir 2013) *(Fait)*
- [x] Ajouté `bindEscapeClose` (`Escape` + `role="dialog"` + `aria-modal="true"`), focus clavier visible sur les hotspots, message d'erreur 2013 si un module échoue à charger, et adaptation `@media (max-width: 990px)` non destructive.

---

# CHANTIER J — Compatibilité Multi-OS/Navigateurs, CI GitHub & Contrôle Final (Phases 31–32)

## Phase 31 — Matrice Compatibilité, CI GitHub Actions (sans `site/`/`data/`) & `npm run doctor` *(Fait)*
- [x] Créé `.github/workflows/ci.yml` sur **Windows, Ubuntu Linux et macOS** (contrôle DMCA, `bash -n start.sh`, `npm run doctor`, `npm run test:ci` 15/15 PASS sans `site/`, self-tests CLI).
- [x] Créé `tools/doctor.mjs` (`npm run doctor`) et ajouté le contrôle de cohérence documentaire `DOC-01` dans `test-suite.mjs`.

## Phase 32 — Contrôle Final & Livrable `FINAL_EXCELLENCE_REPORT.md` *(Fait)*
- [x] Toutes les suites exécutées et 100 % vertes (`npm run doctor`, `npm run test:ci` 15/15, `npm test` 20/20, `npm run verify` 1 089 fichiers / 184 routes / 7 Chromium).
- [x] Produit **`FINAL_EXCELLENCE_REPORT.md`** avec les 10 rubriques obligatoires et notation indépendante vérifiée (**8.88 → 9.40 / 10**).
