# ComebackMH — Documentation technique de rétro-ingénierie (Monster High G1 · 2012–2013)

Ce document retrace **toute la démarche de rétro-ingénierie** menée pour ressusciter le site officiel **Monster High G1 (2012–2013)** en local, hors-ligne et sans dépendre de la Wayback Machine en direct : architecture découverte, méthodologie, réussites rapides, échecs rencontrés et solutions techniques.

---

## 1. Architecture d'origine découverte

En inspectant le HTML brut (`id_` sans réécriture Wayback) des snapshots de `fr.monsterhigh.com` (juin 2013, ère *Scaris*) et `www.monsterhigh.com` (janvier–juin 2013), nous avons reconstitué l'architecture exacte du site Mattel :

```text
Navigateur (2013)
 └── Drupal 6 (coquille HTML/CSS/JS, thème /sites/all/themes/monsterhigh/, Boost cache)
      └── #flash_content (974 × 1000 px)
           └── /assets/<lang>/global/swf/shell.swf   (AS3 · Flash 10 · Smashing Ideas)
                ├── /assets/<lang>/global/xml/global_config.xml   (carte complète du site)
                ├── /assets/<lang>/global/swf/loader_anim.swf     (écran de chargement Skullette)
                ├── /assets/<lang>/global/swf/site_nav.swf        (barre de navigation + onglets)
                ├── /assets/<lang>/global/swf/shared_assets.swf   (UI partagée + fond campus)
                ├── /assets/<lang>/global/swf/sound_bank.swf      (banque de sons)
                ├── /assets/<lang>/global/swf/character_animations.swf (animations header)
                ├── /assets/<lang>/global/swf/cda_si.swf          (conteneur promo CDA)
                ├── /assets/<lang>/pages/<pageId>/<page>_content.swf (contenu de la page)
                └── Endpoints XML dynamiques Drupal :
                     ├── /user/xml/0             (profil utilisateur, casier, Fearbook, quiz)
                     ├── /user/update/resource   (POST sauvegarde profil)
                     ├── /scream_deck/xml        (flux iCoffin + messages vocaux MP3)
                     ├── /scream_deck/reply      (POST réponse iCoffin)
                     ├── /promo/xml              (cartes promos par page)
                     ├── /prize/xml              (récompenses débloquées)
                     ├── /spirit-meter/xml       (jauge School Spirit Meter)
                     └── /game/xml (+ /featured) (catalogue des mini-jeux)
```

### Décompilation statique de `shell.swf` et `bios_content.swf`
Les fichiers `.swf` Monster High utilisent l'en-tête `CWS` (8 octets d'en-tête + flux compressé zlib). En décompressant le corps zlib avec Node (`zlib.inflateSync`) et en extrayant les chaînes AS3 :
- **`shell.swf` (30 Ko)** révèle les classes `mattel.monsterhigh.site.domain.SiteContext`, `DisplayController`, `ProfileMediator`, `FilePathTranslator` (qui remplace `[GLOBAL]` et `[PAGE]` dans `global_config.xml`) et `smashing.net.LoadQueue`.
- **`bios_content.swf` (433 Ko)** révèle `com.monsterhigh.bios.Students` et `gotoBiosPage` : cliquer sur un élève redirige vers `/bios/<slug>` (ex. `/bios/clawdeen`, `/bios/frankie`).
- L'inspection du HTML brut de `/bios/frankie` (`2013-01-28`) a révélé un détail crucial : chaque fiche individuelle vit dans **son propre dossier** `pagebasepath = "/assets/en-US/pages/bios_<slug>/"` et charge `mh_<slug>.swf`.

---

## 2. Ce qui a fonctionné facilement (succès rapides)

1. **Ruffle WASM sur AS3 Smashing Ideas** : `shell.swf`, `home_intro.swf`, `home_content.swf`, `site_nav.swf`, `bios_content.swf`, `mh_clawdeen.swf` et `games_content.swf` tournent **sans aucune erreur console** sous `@ruffle-rs/ruffle` (0.8.0) vendored en local (`site/ruffle/`).
2. **Démarrage direct sans Drupal 6** : remplacer `swfobject_api.js` + `jquery.js` (non archivés) par un montage direct `RufflePlayer.newest().createPlayer()` avec les `flashVars` exacts (`config`, `page`, `globalbasepath`, `pagebasepath`, `assetsPath`, `configURL`, `fontsFolder`) a fait démarrer le site du premier coup.
3. **Routage local transparent (`server.mjs`)** : servir `site/index.html` pour toutes les routes internes de `site_nav.swf` (`/home`, `/bios`, `/games`, `/bios/<slug>`, etc.) et déduire `pageId` depuis `window.location.pathname` rend la navigation interne Flash 100 % fonctionnelle.
4. **Découverte du crawl Wayback du 29 janvier 2013** : un crawl quasi complet de `www.monsterhigh.com` a eu lieu le `2013-01-29` vers `23:39 UTC`, contenant tous les gros SWF globaux, la Home, `/bios`, `/bios/clawdeen` et `/games`.

---

## 3. Échecs, pièges rencontrés et solutions techniques

| # | Problème / Échec rencontré | Cause racine identifiée | Solution mise en place |
|---|---|---|---|
| 1 | **HTTP 429 immédiat** avec `fetch()` de Node.js | Archive.org filtre/throttle le client HTTP `undici` de Node alors que `curl.exe` passe en `200 OK`. | Remplacement de `fetch()` par `curl.exe` natif Windows pour les téléchargements + pacing séquentiel poli. |
| 2 | **HTTP 503 ("Temporarily Offline")** sur CDX `matchType=prefix` | L'API CDX préfixe d'Archive.org coupe sous charge. | Passage à l'API légère `https://archive.org/wayback/available?url=...&timestamp=...` (rapide, tolère le parallélisme). |
| 3 | **Faux positifs `200 OK` de ~5 Ko et ~43 Ko** (`lounge_content.swf`, avatars PNG) | Quand un fichier 2013 manque, Wayback redirige vers une capture des années 2020 où `monsterhigh.com` redirige en `200 OK` (HTML gzippé/brotli) vers `kids.mattel.com`. | **Validation stricte par *magic bytes*** : `FWS`/`CWS`/`ZWS` pour `.swf`, `89504E47` pour `.png`, `FFD8FF` pour `.jpg`, `<` pour `.xml`, + rejet de tout timestamp `> 2016`. |
| 4 | **Blocage sur le fond du campus** après avoir cliqué `SKIP` sur l'intro 2013 | `shell.swf` attendait `cda_si.swf` et `/user/xml/0` (`onProfileInitComplete`) qui renvoyaient 404. | Récupération des snapshots exacts du `2013-01-29` (`cda_si.swf` 158 Ko + `/user/xml/0` 769 o) → `site_nav.swf` et `home_content.swf` se sont immédiatement affichés. |
| 5 | **Écran noir sur `/bios`** malgré `bios_content.swf` en `200 OK` | `bios_content.swf` charge `/assets/en-US/pages/bios/data.xml` en dur au démarrage. | Récupération de `data.xml` (210 o) → affichage complet du Class Roster avec 0 404. |
| 6 | **Collision NTFS `/game/xml` vs `/game/xml/featured`** | Sur Windows, impossible d'avoir un fichier `site/game/xml` et un dossier `site/game/xml/`. | Stockage des endpoints sans extension en `*.xml` (`site/game/xml.xml` + `site/game/xml/featured.xml`) et résolution transparente dans `server.mjs`. |
| 7 | **Erreurs CORS sur les images iCoffin / promos** | Les XML d'origine contenaient des URLs absolues `http://www.monsterhigh.com/files/...`. | Réécriture automatique vers `/files/...` lors de l'aspiration + vendoring local de Ruffle (`0` requête externe). |
| 8 | **23 fiches bios (`mh_*.swf`) et plusieurs pages (`fearbook`, `lounge`, `arts`) absentes de Wayback** | Les crawlers Wayback de 2010–2014 n'ont jamais suivi tous les chargements dynamiques AS3 ; même les captures 2014–2015 de `mh_frankie.swf` / `mh_draculaura.swf` sont des redirections HTML. | Traque multi-miroirs internationaux (`tools/deep-hunt.mjs`) + piste **BlueMaxima's Flashpoint Archive** pour les vrais SWF officiels non présents sur Wayback. |
| 9 | **Mauvaise piste : reconstruction HTML5 des bios** | Tentative initiale de compenser les 23 SWF absents par un gabarit HTML5 recréé — rejetée par exigence d'authenticité 100 % d'époque. | Suppression complète des pages recréées ; retour strict au 100 % fichiers d'origine. |

---

## 4. Outils développés dans `tools/`

- [`server.mjs`](server.mjs) — Serveur HTTP local zéro dépendance (port `2013`), routage Flash, fallback FR → US, mocks des endpoints POST morts (`/user/update/resource`, `/scream_deck/reply`), journal `missing.log`.
- [`tools/build-index.mjs`](tools/build-index.mjs) — Génère `site/index.html` avec Ruffle WASM local et résolution automatique de `pageId` / `pagebasepath`.
- [`tools/fetch-home-flash.mjs`](tools/fetch-home-flash.mjs) — Aspirateur séquentiel poli pour le noyau Flash + Home 2013.
- [`tools/hunt-multisource.mjs`](tools/hunt-multisource.mjs) — Scanner parallèle via `archive.org/wayback/available` avec validation *magic bytes*.
- [`tools/deep-hunt.mjs`](tools/deep-hunt.mjs) — Chasse exhaustive sur les 18 miroirs internationaux + extraction des vrais SWF des 20+ mini-jeux officiels depuis `game/xml.xml`.

---

## 5. État vérifié de l'archive locale (100 % authentique)

| Page / Module | Statut | Fichiers d'origine validés |
|---|---|---|
| **Moteur global** | Opérationnel (0 erreur) | `shell.swf`, `loader_anim.swf`, `site_nav.swf`, `shared_assets.swf`, `sound_bank.swf`, `character_animations.swf`, `cda_si.swf`, `global_config.xml`, `global_text.xml`, `global_tracking.xml`, `/user/xml/0` |
| **`/home` (Accueil 2013)** | Opérationnel (0 erreur) | `home_intro.swf` (694 Ko), `home_content.swf` (576 Ko), `/scream_deck/xml`, `/promo/xml`, `/prize/xml`, `/spirit-meter/xml`, `video_schedule.xml`, `icoffin_replies.xml` |
| **`/bios` (Class Roster)** | Opérationnel (0 404) | `bios_content.swf` (434 Ko), `bios/data.xml` |
| **`/bios/clawdeen`** | Opérationnel (0 erreur) | `bios_clawdeen/mh_clawdeen.swf` (285 Ko) |
| **`/games` (Jeux)** | Opérationnel (0 erreur) | `games_content.swf` (293 Ko), `/game/xml`, `/game/xml/featured`, `featured_game.xml` |
| **Autres bios / pages / mini-jeux** | En cours de traque | `tools/deep-hunt.mjs` (18 miroirs internationaux + pages jeux) + Flashpoint Archive |
