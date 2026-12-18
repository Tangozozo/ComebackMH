# Roadmap — ComebackMH (Monster High G1 — 2013)

Objectif : recréer une version **100 % autonome, hors-ligne et fidèle** du site Monster High G1 (2012–2013) sur `http://localhost:2013/`, sans plus jamais dépendre de la Wayback Machine.

---

## Phase 0 — Socle autonome & premières pages Flash *(Terminé)*
- [x] Serveur local zéro dépendance ([server.mjs](server.mjs), port `2013`) avec routing Flash interne et fallback FR → US.
- [x] Émulateur **Ruffle WASM** vendoring 100 % local (`site/ruffle/`, zéro CDN, zéro CORS).
- [x] **Accueil (`/home`)** complet : intro animée `2 0 1 3` (`home_intro.swf`), barre de nav (`site_nav.swf`), campus, iCoffin (`scream_deck/xml`), School Spirit Meter, cartes promo, sons (`sound_bank.swf`), animations (`character_animations.swf`).
- [x] **Students (`/bios`)** : salle de classe & Class Roster complet (`bios_content.swf` + `data.xml`, zéro 404).
- [x] **Games (`/games`)** : page jeux complète (`games_content.swf`, `/game/xml`, `/game/xml/featured`).
- [x] Contrôle d'intégrité par *magic bytes* pour rejeter automatiquement les redirections Wayback vers `kids.mattel.com` (2020s).

---

## Phase 1 — Les 24 fiches bios individuelles des goules *(Terminé)*
Rendre chaque portrait cliquable dans `/bios` (Class Roster) avec sa fiche d'époque :
- [x] Décompiler `bios_content.swf` + `/bios/frankie` (2013-01-28) et brancher le routage exact `/bios/<nom>` → `bios_<nom>/mh_<nom>.swf` dans `server.mjs` et `site/index.html`.
- [x] **Clawdeen Wolf** (`bios_clawdeen/mh_clawdeen.swf`, 285 Ko) : vrai SWF récupéré, validé et testé dans Ruffle (`http://localhost:2013/bios/clawdeen`, 0 erreur).
- [x] Audit Wayback multi-sources (`www`/`uk`/`fr`, 98 fichiers via `archive.org/wayback/available`) : confirmé que les **23 autres `mh_*.swf`** ne sont plus archivés en SWF valides sur Wayback (absents ou redirections HTML post-refonte 2014).
- [x] **Reconstruction fidèle "carnet à spirales 2013"** (`site/bio-viewer.html` + `site/data/bios-g1.json`) pour les 23 autres goules avec switch `FR / EN`, BFFs cliquables et motifs d'époque, vérifié sur `/bios/frankie` et `/bios/draculaura` (0 erreur console).

---

## Phase 2 — Récupération des autres pages du menu (chasse multi-domaines + Flashpoint)
Combler les pages absentes de la capture US 2013 (`lounge`, `arts`, `fearbook`, `registration`, `academics`, `athletics`, `explore`, `calendar`, `sweet1600`, `codeentry`) :
- [ ] Sonder Wayback avec borne stricte **`from=20100101&to=20141231`** (pour bloquer toute redirection 2020s) sur les miroirs internationaux de Mattel : `uk.monsterhigh.com`, `ca.monsterhigh.com`, `au.monsterhigh.com`, `fr.monsterhigh.com`, `de.monsterhigh.com`, `es.monsterhigh.com`, `it.monsterhigh.com`.
- [ ] Compléter les SWF introuvables sur Wayback depuis **BlueMaxima's Flashpoint Archive** (notamment le **Fearbook** complet et ses sous-pages `Fearbook_*.swf`, photos de classe et `soundBank.swf`).
- [ ] Tester chaque page restaurée dans Ruffle et logger/résoudre ses XML manquants.

---

## Phase 3 — Zéro carré noir / zéro cadre violet (visuels & habillage 2013)
- [ ] Récupérer les vrais avatars iCoffin (`/files/icon_twitter_*.png`) et messages vocaux MP3 (`LISTEN`) via snapshots 2011–2013 ou extraction depuis les SWF/archives fans.
- [ ] Récupérer les **4 vignettes promos** de la Home (`promo/xml`) et les **~22 vignettes de jeux** de `/games` (`game/xml`).
- [ ] Restaurer l'habillage extérieur authentique autour du cadre `974×1000` dans `site/index.html` : fond thématique G1 (ex. skin **Scaris** ou **Classic G1**), logo, sélecteur de skin/ère (`2012 Classic` / `2013 Scaris`) et footer d'époque.

---

## Phase 4 — Mini-jeux Flash jouables & Webisodes G1 (`/videos`)
- [ ] Récupérer `play_game_content.swf` (ou wrapper Ruffle intégré) et les vrais SWF des mini-jeux listés dans `/game/xml` (*Trick or Trance*, *Drivers Dread*, *Skulltastic Survival*, *Locker Decorator*, *Student ID*, *Registration Quiz*, *Sweet Memories*, *Ghoul Juice*, *Casketball Queen*, *Bookmark Maker*, *Coffin Cam*, *Monster Freakout*) via Wayback + Flashpoint.
- [ ] Brancher chaque lien `/games/<slug>` et `/catacombs/` dans `server.mjs` pour lancer directement le jeu correspondant dans Ruffle.
- [ ] Restaurer `/videos` : lecteur vidéo HTML5 intégré dans le design 2013 + catalogue des webisodes G1 (VF/VO).

---

## Phase 5 — Mix VF / US authentique (switch `FR / EN`)
- [ ] Traduire en français fidèle à la VF de 2013 les fichiers XML de données :
  - `assets/en-US/global/xml/global_text.xml` (libellés globaux et menus)
  - `assets/en-US/pages/bios/data.xml` (Class Roster)
  - `scream_deck/xml` & `icoffin_replies.xml` (statuts iCoffin)
  - `promo/xml` & `game/xml` (titres et descriptions promos/jeux)
- [ ] Ajouter un sélecteur `FR / EN` dans le header pour basculer entre la version originale US et la version FR sans écraser les fichiers d'origine.

---

## Phase 6 — Machine à remonter le temps G1 (navigation entre les époques 2010–2015)
Permettre de basculer à tout moment entre les grandes ères de la G1 depuis un sélecteur d'époque dans le header, sans dupliquer les assets communs :
- [ ] Architecture d'overlays par ère dans `site/eras/<ere>/` (prioritaire sur `site/` dans `server.mjs` via cookie ou `?era=...`) pour changer automatiquement : `home_intro.swf`, skin de fond, `promo/xml`, `scream_deck/xml`, `global_config.xml` et éventuellement la coquille HTML/CSS.
- [ ] **Ère 2010–2011 (Lancement G1 / Classic)** : intro et accueil d'origine, les 7 goules de base, promos et fonds classiques.
- [ ] **Ère 2012 (Sweet 1600 / Ghouls Rule / Skull Shores)** : intro 2012, page événementielle `sweet1600`, promos & Fearbook 2012.
- [ ] **Ère 2013 (Scaris / 13 Wishes / Catacombs)** : *(socle actuel)* intro `2 0 1 3`, skin Scaris, nouveaux élèves (Skelita, Jinafire, Catrine).
- [ ] **Ère 2014–2015 (Freaky Fusion / Boo York / fin G1 HTML5)** : capture de la refonte HTML5/responsive de fin de G1 (avant le reboot G2 de 2016).
- [ ] Barre discrète de sélection d'époque (`2010–11` · `2012` · `2013` · `2014–15`) avec transition propre et option "masquer la barre" pour l'immersion totale.

---

## Phase 7 — Persistance locale (Compte, Casier, Fearbook, Codes)
Remplacer les endpoints Mattel morts par une sauvegarde locale dans `data/profile.json` (côté `server.mjs`) :
- [ ] Pseudo personnalisé affiché dans `HELLO, <PSEUDO>!` (via `/user/xml/0`).
- [ ] Sauvegarde réelle sur `POST /user/update/resource` : décoration du casier (`locker_modifications`), carte d'étudiant (`photo_modifications`), résultats de quiz (`quiz_results`), Fearbook (`fearbook`), jauge School Spirit (`school_spirit_meter`) et codes poupées (`doll_codes` / `Got a Code?`).
- [ ] Sauvegarde des votes de sondages (`/polls/xml/update`) et des réponses iCoffin (`/scream_deck/reply`).

---

## Phase 8 — Packaging "1 clic" & vérification finale
- [ ] Créer `start.bat` à la racine : double-clic → démarre `node server.mjs` et ouvre automatiquement `http://localhost:2013/home`.
- [ ] Ajouter un script `tools/verify-site.mjs` qui vérifie les *magic bytes* de tous les fichiers dans `site/`, l'absence d'URLs externes `monsterhigh.com` dans les XML, et le taux de couverture par page et par époque.
