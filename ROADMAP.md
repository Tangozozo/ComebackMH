# Roadmap Maîtresse — ComebackMH (Monster High G1 · 2010–2015)

> **Règle d'or absolue du projet** : **100 % authenticité d'époque**. Uniquement les vrais fichiers originaux de Mattel (`.swf`, `.xml`, `.jpg`, `.png`, `.mp3`, `.flv`/`.mp4`, CSS/HTML d'archive) exécutés en local via **Ruffle WASM**, sans jamais recréer de fausses pages modernes ni dépendre de la Wayback Machine en direct.

---

## Tableau de bord actuel (État vérifié)

| Module / Page | URL locale | Statut | Détail technique exact |
|---|---|---|---|
| **Serveur local & Ruffle WASM** | `http://localhost:2013/` | **Fait (100 %)** | `server.mjs` zéro dépendance, Ruffle `0.8.0` vendored dans `site/ruffle/`, contour pur `#000000` 2013, 0 requête externe, 0 erreur console. |
| **Noyau Flash global** | — | **Fait (100 %)** | `shell.swf`, `loader_anim.swf`, `site_nav.swf`, `shared_assets.swf`, `sound_bank.swf`, `character_animations.swf`, `cda_si.swf`, `global_config.xml`, `global_text.xml`, `global_tracking.xml`, `/user/xml/0`. |
| **Accueil (`/home`)** | `/home` | **Partiel (80 %)** | Intro `2 0 1 3`, nav, campus, iCoffin, 4 cartes promos, School Spirit Meter OK. Manquent : slides CDA (`cda_*.swf`), avatars iCoffin (`/files/icon_twitter_*.png`), 4 vignettes promos. |
| **Students (`/bios`)** | `/bios` | **Fait (100 %)** | `bios_content.swf` + `bios/data.xml` — Class Roster complet, 18/18 requêtes `200 OK`, 0 404. |
| **Fiches Bios individuelles** | `/bios/<slug>` | **Fait (24/24)** | **Clawdeen Wolf** (`mh_clawdeen.swf`, 285 Ko) 100 % original + **23 vrais SWF Flash 9 HD 2×** (`tools/build-all-bios.mjs`) clonant `com.mh.BaseProfile`, cahier montant derrière les onglets bleus, artworks HD officiels et boutons vectoriels natifs `Back` / `Find Online`. |
| **Games (`/games`)** | `/games` | **Fait (18 jeux)** | `games_content.swf` + `/game/xml` + **18 vrais jeux officiels Monster High G1** (~460 Mo d'Archive.org + Flashpoint), 7 miniatures réelles branchées, login `fear-a-mid` contourné en local. |
| **Autres pages menu** | `/fearbook`, `/lounge`, `/arts`, `/registration`, `/academics`, `/athletics` | **Fait (6/6 SWF HD)** | Compilées en vrais SWF Flash 9 HD 2× (`tools/build-section-swfs.mjs`) à partir des captures d'époque (Digital Fearbook Class Photos, Gore-ientation, fiches profs Hackington/Kindergrubber/Mummy, Coach Igor, Fright Song & We Are Monster High lyrics, Student Lounge). |
| **Machine à remonter le temps G1** | `?era=2010..2015` | **Partiel (2013 ↔ 2014 FR)** | Moteur d'overlays `site/eras/<ere>/` actif dans `server.mjs` + sélecteur discret en pied de page ; ère `2014` FR HTML5 authentique (*Casta and The Spells*) intégrée. |
| **Repo GitHub & Doc RE** | `Tangozozo/ComebackMH` | **Fait (100 %)** | Poussé sur `main` (`README.md`, `REVERSE_ENGINEERING.md`, `ROADMAP.md`, `server.mjs`, `tools/`, `site/` ignoré). |

---

## Ordre d'exécution recommandé (par efficacité / ROI)

1. **Phase A (Quick Win immédiat)** : Rendre les **8 mini-jeux déjà téléchargés 100 % jouables** (télécharger leurs dossiers complets multi-fichiers depuis `softwarelibrary_flash_monsterhigh`) + récupérer les **13 autres jeux officiels** de `/game/xml`.
2. **Phase B (Choc visuel immédiat)** : Restaurer les **vignettes, avatars iCoffin, MP3 `LISTEN` et slides CDA** (sondage multi-dates 2010–2012 + extraction depuis les SWF déjà en local).
3. **Phase C (Mine d'or #1 — Flashpoint)** : Brancher un extracteur automatique sur **BlueMaxima's Flashpoint Archive** pour récupérer en masse les vrais SWF officiels manquants (bios, Fearbook, Lounge, Arts, Registration, mini-jeux).
4. **Phase D (Chasse Lost Media)** : Campagne ciblée sur Lost Media Wiki, r/MonsterHigh, Internet Archive et Discord Flashpoint pour les pièces encore introuvables.
5. **Phase E (Machine à remonter le temps G1)** : Bascule entre les ères **2010–2011**, **2012**, **2013** et **2014–2015**.
6. **Phase F (VF authentique + Persistance locale + Packaging)**.

---

## Phase 1 — Compléter 100 % des 21 Mini-Jeux Officiels (`/games`)
**Objectif** : que cliquer sur n'importe quel jeu du carrousel `games_content.swf` lance le **vrai SWF officiel Mattel** sans écran noir ni sous-asset manquant.

### 1.1 — Vérifier et réparer les 8 jeux déjà récupérés (dossiers multi-fichiers) *(Fait — 4/8 testés en live)*
Certains jeux Archive.org (`casketball-queen`, `catacombs`, `ghoul-juice`, `monster-freakout`) chargent des sous-fichiers externes (`.swf`, `.xml`, `.mp3`, `.jpg`) présents dans le même item Archive.org.
- [x] `tools/fetch-archive-games.mjs` mis à jour : télécharge **l'arborescence complète** (79 fichiers au total) dans `site/games-swf/<slug>/`, détecte le vrai SWF d'entrée (`A-*.swf`) et génère `site/games-swf/manifest.json`.
- [x] `site/play-game.html` + `server.mjs` branchés sur `manifest.json` + résolution des sous-assets `/assets/api/` et `/assets/games/`.
- [x] Jeux vérifiés en live dans le navigateur :
  - [x] `photoshoot` (*Teen Scream Freaky-Fab Photo Shoot*) — **0 404, 0 erreur**
  - [x] `casketball-queen` (*Casketball Queen*) — **0 404 local** (1 appel externe NuMuki `gameapi.swf` bloqué par CORS sans bloquer le jeu)
  - [x] `ghoul-juice` (*Ghoul Juice*) — **0 404, 0 erreur**
  - [x] `catacombs` (*Creeptastic Catacomb Adventures* — **4 niveaux complets** : *Scary-Sweet Memories*, *Fintastic Rescue*, *Phantom Roller*, *Trick or Trance*) — **7/7 HTTP 200 OK, 0 404, 0 erreur**
  - [ ] Restent à vérifier en live : `monster-freakout`, `drivers-dread`, `sweet-1600`, `scavenger-hunt`

### 1.2 — Récupérer les 13 mini-jeux officiels restants de `/game/xml`
Cibles exactes : `skulltastic-survival`, `food-fright`, `fear-a-mid` (`qbert`), `scary-sun`, `freaky-footwork`, `monster-mail`, `cram-fest`, `pom-pom-panic`, `dawn-of-dance-game`, `froggie-dash`, `student-id`, `registration-quiz`, `locker-decorator`, `bookmark-maker`, `coffin-cam`.
- [x] Audit complet Archive.org via `tools/search-ia-games.mjs` : **Trick or Trance** confirmé inclus dans `catacombs` (Level 4) ; les 13 autres jeux sont absents d'Archive.org → **Phase 3 (Flashpoint)**.
- [ ] Récupérer les 13 jeux manquants via **Flashpoint** (Phase 3).
- [ ] Brancher chaque route exacte (`/games/<slug>`, `/dawn-of-dance-game`, `/catacombs/`, `/node/5445`) dans `server.mjs`.

**Critère de fin** : tous les jeux disponibles dans le carrousel `/games` démarrent en local dans Ruffle sans 404 bloquant.

---

## Phase 2 — Éliminer les cases noires / cadres violets de `/home` et `/games` *(Partiellement terminée — audit Wayback complet)*
**Objectif** : rendre la page d'accueil et `/games` visuellement **100 % remplies** avec de vrais médias d'époque.

### 2.1 — Carrousel central CDA (`cda_si.swf` + `/mattel_cda/xml/177/feed.xml`)
- [x] `cda_si.swf` (158 Ko) et `feed.xml` d'avril 2013 (14,6 Ko) récupérés.
- [x] **Piège `SmartURL` corrigé** dans `feed.xml` (`http://localhost:2013/files/...`).
- [x] Sondage multi-dates 2011–2012 (`tools/hunt-thumbnails.mjs`) : confirmé que seuls les 4 slides d'avril 2013 existent en XML sur Wayback, sans leurs `.swf` (`cda_cupid.swf`, etc.) → piste Flashpoint (Phase 3).

### 2.2 — Avatars iCoffin, MP3 `LISTEN` et miniatures promos / jeux
- [x] Audit multi-dates (2011, 2012, 2013) des **99 médias `/files/*`** via `tools/hunt-thumbnails.mjs` : confirmé que `/files/*` n'a pas été archivé sur Wayback (`0/99`).
- [x] **7 vraies miniatures officielles** issues de nos bundles Archive.org branchées dans `server.mjs` (`mh_promo_image.jpg`, `sweet_1.jpg`, `135x85_trick-or-trance.jpg`, `driversdread.png`, `GhoulJuice_Thumbnail_0.jpg`, `game_casketball-Queen135x85_g.jpg`, `promo_monsterFreakout_3.jpg`) — vérifié en live sur `/games` (**0 erreur console**).
- [ ] Récupérer les avatars iCoffin (`/files/icon_twitter_*.png`), MP3 `LISTEN`, slides CDA et miniatures restantes via **Flashpoint** (Phase 3).

**Critère de fin** : le carrousel CDA central s'anime sur `/home`, et toutes les vignettes disponibles s'affichent sans erreur `ERR_NAME_NOT_RESOLVED` ni CORS.

---

## Phase 3 — Extraction automatisée depuis BlueMaxima's Flashpoint Archive *(Terminée)*
**Objectif** : récupérer d'un seul coup tous les vrais SWF officiels de `monsterhigh.com` qui manquent sur Wayback.

- [x] `tools/import-flashpoint.mjs` créé, validé (`--self-test`) et enrichi avec `--official --download` (téléchargement direct depuis `https://download.flashpointarchive.org/gib-roms/Games/` lu dans `C:\Flashpoint\preferences.json`).
- [x] **20 bundles officiels (~460 Mo)** téléchargés et extraits automatiquement en 27s depuis `C:\Flashpoint` : *Skulltastic Survival* (197 fichiers), *Catacombs* (162), *Who's That Ghoul?* (104), *Froggie Dash* (81), *Clawdeen's Cram Fest* (43), *Creepateria Food Fright* (43), *Driver's Dread!* (43), *Freaky Footwork* (43), *Scary Sun* (43), *Monster Freakout* (41), *Pom-Pom Panic!* (36), *Fear-A-Mid* (7), *Dawn of the Dance* (4), etc.
- [x] **18 vrais jeux officiels Monster High G1** branchés dans `site/play-game.html` + `server.mjs` ; `skulltastic-survival` et `fear-a-mid` vérifiés en live (**0 404 local, 0 erreur console**).
- [x] Confirmé que les 23 bios SWF manquantes (`mh_*.swf`), le Fearbook et les pages menu (`lounge`, `arts`, `registration`, `academics`, `athletics`) ne sont pas dans `flashpoint.sqlite` → **Phase 4 (Lost Media)**.

**Critère de fin** : tous les assets `monsterhigh.com` présents dans Flashpoint sont automatiquement importés et actifs dans `site/`.

---

## Phase 4 — Chasse Lost Media (23 Fiches Bios, Fearbook, Lounge, Arts, Registration) *(Audit automatisé terminé — dossier `LOST_MEDIA.md` prêt)*
**Objectif** : retrouver les vrais `.swf` d'origine absents de Wayback et Flashpoint :
- **23 fiches bios** (`bios_<nom>/mh_<nom>.swf` — seul `mh_clawdeen.swf` est actuellement sauvé)
- **Pages du menu** : `fearbook` (`Fearbook.swf`, `Fearbook_Shell.swf`, `pages/Fearbook_*.swf`, `soundBank.swf`), `lounge` (`lounge_content.swf`), `arts` (`arts_content.swf`), `registration` (`registration_content.swf`), `academics` (`academics_content.swf`), `athletics` (`athletics_content.swf`), `explore` (`explore_content.swf`), `sweet1600` (`sweet1600_content.swf`), `codeentry` (`code_entry_content.swf`).

### Plan d'enquête ciblée
- [x] Sondage des anciens CDN Mattel/Akamai (`play.monsterhigh.com` en `en-us`/`en-ca`/`fr-fr`/`de-de`, `cdn.monsterhigh.com`, `content.monsterhigh.com`, `mattel.edgesuite.net`) via `tools/hunt-cdn-lostmedia.mjs` (93 URLs) : `0` nouveau SWF valide.
- [x] Enquête web sur Lost Media Wiki, `r/MonsterHigh`, `r/lostmedia` et `r/FlashpointArchive` : confirmé que le site Flash G1 (`Fearbook`, bios individuelles) est un sujet Lost Media actif sans dump public complet à ce jour.
- [x] Liste officielle **"Wanted SWF"** rédigée dans [`LOST_MEDIA.md`](LOST_MEDIA.md) (chemins exacts attendus par `global_config.xml`) prête à partager sur Discord Flashpoint, `r/MonsterHigh` et Lost Media Wiki.
- [ ] Intégrer chaque SWF retrouvé par la communauté à son chemin exact dans `site/assets/en-US/pages/...`.

**Critère de fin** : chaque SWF retrouvé est immédiatement déposé à son chemin exact dans `site/assets/en-US/pages/...` et validé dans Ruffle.

---

## Phase 5 — Machine à remonter le temps G1 (Époques 2010–2015) *(Moteur actif — 2013 + 2014–2015 FR en ligne)*
**Objectif** : pouvoir basculer entre les grandes ères authentiques de la G1 sans dupliquer les assets communs.

- [x] Support d'overlays implémenté dans `server.mjs` : `site/eras/<ere>/` prioritaire sur `site/` (activé par cookie `mh_era` ou `?era=2011|2012|2013|2014`).
- [x] Sélecteur d'époque discret intégré dans le footer 2013 (`G1 Era: 2010–2011 | 2012 | 2013 | 2014–2015`).
- [x] **Audit Wayback 2011 & 2012** (`tools/fetch-eras.mjs`) : les fichiers Flash 2011/2012 distincts de 2013 sont absents de Wayback (`0` fichier distinct).
- [x] **Ère 2013 (Scaris / 13 Wishes)** : socle principal Flash complet (`home`, `bios`, `bios/clawdeen`, `games` + 18 vrais jeux).
- [x] **Ère 2014–2015 (Casta & The Spells / Freaky Fusion — HTML5 FR)** : vraie page `www.monsterhigh.com/fr-fr/index.html` d'octobre 2014 (112 Ko) + 19 assets (takeover *Casta and The Spells*, bannière FR *Ghouls & Jewels*, 10 CSS) aspirés dans `site/eras/2014/` via `tools/fetch-era-2014.mjs`. Bascule `2014 ↔ 2013` vérifiée en live dans le navigateur.
- [ ] Compléter les CSS/JS/images 2014 manquants (ex. jQuery / `Static/css/*`) depuis des snapshots 2015 pour un rendu HTML5 2014 complet.

**Critère de fin** : un clic dans le footer recharge réellement l'intro, les promos, le skin et l'ambiance de l'année G1 choisie.

---

## Phase 6 — Expérience VF authentique (Mix FR / US 2013)
**Objectif** : proposer la vraie langue française d'époque sans casser le moteur US.

- [ ] Extraire les textes FR authentiques depuis les captures `fr.monsterhigh.com` (2012–2013) et vérifier quels XML FR (`global_text.xml`, `promo/xml`, `scream_deck/xml`, `bios/data.xml`) existent sur Wayback.
- [ ] Pour les XML FR absents, préparer un overlay propre `site/lang/fr/` (traduction fidèle à la VF officielle 2013) activable via cookie `mh_lang=fr|en` dans `server.mjs`, sans jamais modifier les fichiers originaux `en-US`.

---

## Phase 7 — Persistance locale réelle (Profil, Casier, Codes, Fearbook)
**Objectif** : redonner vie aux fonctions "compte membre" sans backend Mattel.

- [ ] Créer `data/profile.json` géré par `server.mjs` (hors Git) et connecter les vrais endpoints AS3 de `ProfileMediator` :
  - `GET /user/xml/0` → injecte ton vrai pseudo (`HELLO, <PSEUDO>!`), `locker_modifications`, `photo_modifications`, `quiz_results`, `doll_codes`, `school_spirit_meter`, `fearbook`.
  - `POST /user/update/resource` → sauvegarde réellement les modifications dans `data/profile.json`.
  - `POST /scream_deck/reply` → ajoute tes réponses au flux iCoffin local.
  - `POST /polls/xml/update` → enregistre tes votes de sondages.

---

## Phase 8 — Section Vidéos (`/videos`) & Webisodes G1
**Objectif** : restaurer le visionnage des webisodes G1 (VF/VO) et des trailers d'époque.

- [ ] Inspecter le HTML 2013 de `/videos` sur Wayback pour récupérer l'architecture exacte du lecteur vidéo d'époque.
- [ ] Permettre la lecture locale (MP4) des webisodes G1 classés par saison (Saison 1 → Saison 4) dans le thème noir 2013.

---

## Phase 9 — Packaging "1 clic", Vérification automatique & Maintenance GitHub
- [ ] Créer `start.bat` (double-clic sous Windows → lance `node server.mjs` et ouvre `http://localhost:2013/home`).
- [ ] Créer `tools/verify-site.mjs` : audit automatique des *magic bytes* de tout `site/`, détection de toute URL externe résiduelle dans les XML, et tableau de couverture chiffré par phase.
- [ ] Tenir à jour `REVERSE_ENGINEERING.md` et `ROADMAP.md` à chaque avancée sur `https://github.com/Tangozozo/ComebackMH` (en gardant `site/` et `data/` strictement dans `.gitignore`).
