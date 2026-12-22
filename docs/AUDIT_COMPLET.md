# AUDIT COMPLET — ComebackMH (État Initial Avant Corrections)

_Date d'audit : 2026-12-22 · Commit de référence : `573a883` (`main`) · Environnement : Windows / Node.js 24.22.0_

---

## 1. Synthèse exécutive

**ComebackMH** est un projet de préservation numérique et de rétro-ingénierie du site officiel **Monster High G1 (2010–2015, référence 2013)** tournant 100 % en local via Node.js natif (zéro dépendance `npm`) et **Ruffle WebAssembly (`0.8.0`)**.

Le cœur de préservation et d'immersion Flash est déjà très avancé (Chantiers A à E + Phase 22 terminés), mais l'audit forensique indépendant met en évidence **des défauts réels de sécurité (XSS DOM, contournement de préfixe de chemin, `URIError` non capturée, absence d'en-têtes HTTP de sécurité)**, **l'absence de tests unitaires/sécurité dédiés**, **l'absence de packaging 1-clic (`package.json`, `start.bat`, `start.sh`)**, et **un `README.md` obsolète** pointant vers des scripts archivés.

**Note globale pondérée initiale : `7,25 / 10`** (détail dans `FINAL_EVALUATION.md`).

---

## 2. Phase I — Audit de l'Architecture et de la Qualité du Code

### 2.1 Cartographie du dépôt
- **Racine** : `server.mjs` (498 lignes, serveur HTTP autonome), `js/mh-interactive.js` (1 636 lignes, couche interactive 2013), `README.md`, `ROADMAP.md`, `REVERSE_ENGINEERING.md`, `LOST_MEDIA.md`, `.gitignore`.
- **`tools/`** : 15 scripts actifs (build SWF/bios, datamining 5 sources, import Flashpoint, vérification `verify-site.mjs`, `wayback-manifest.json`) + `tools/archive/` (14 scripts historiques archivés).
- **`site/` et `data/`** : strictement exclus via `.gitignore` (hygiène juridique / DMCA respectée).

### 2.2 Défauts identifiés

| # | Fichier & Emplacement | Gravité | Conséquence | Solution recommandée | Complexité |
|---|---|---|---|---|---|
| A1 | `server.mjs` L120, L182 | **Haute (P0)** | `decodeURIComponent()` sans `try/catch` : une URL malformée (`/%E0%A4%A`) lève une `URIError` non interceptée dans le handler async. | Encapsuler dans `try/catch` et renvoyer `HTTP 400 Bad Request`. | Faible |
| A2 | `server.mjs` L122, L184 | **Haute (P0)** | `full.startsWith(SITE_DIR)` sans séparateur `path.sep` autorise un préfixe voisin (`site_evil/`). | Vérifier `full !== base && !full.startsWith(base + path.sep)`. | Faible |
| A3 | `js/mh-interactive.js` L715-755, L1040-1080, L1380-1430 | **Haute (P0)** | Interpolation directe d'entrées utilisateur (`saved.name`, `saved.parent`, `saved.flaw`, `myHonor`, `customAnswer.q`) dans `innerHTML` → **XSS DOM stocké/réfléchi**. | Ajouter un helper `escHtml()` et échapper 100 % des valeurs dynamiques. | Faible |
| A4 | `server.mjs` L495 | **Moyenne (P1)** | Absence d'arrêt gracieux (`SIGINT`/`SIGTERM`) : risque d'interrompre une écriture `data/profile.json` en cours. | Ajouter `shutdown()` attendant `saveQueue` puis `server.close()`. | Faible |
| A5 | `server.mjs` L449, L484 | **Moyenne (P1)** | `Access-Control-Allow-Origin: *` global + absence de `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`. | Ajouter les en-têtes de sécurité standard et restreindre CORS au besoin strict. | Faible |
| A6 | `README.md` L29-37 | **Moyenne (P1)** | Commandes de démarrage pointant vers `tools/fetch-home-flash.mjs` et `tools/deep-hunt.mjs` (déplacés dans `tools/archive/` en Phase 1). | Réécrire intégralement `README.md` avec commandes exactes et architecture réelle. | Faible |
| A7 | Racine du dépôt | **Moyenne (P1)** | Absence de `package.json`, `start.bat` (Windows) et `start.sh` (macOS/Linux). | Créer `package.json` (zéro dépendance) + lanceurs multiplateformes. | Faible |
| A8 | `js/mh-interactive.js` | **Mineure (P2)** | Fichier unique de 1 636 lignes regroupant 7 modules UI (Home CDA, Fearbook, Registration, Academics, Athletics, Lounge, Arts). | Acceptable en JS sans bundler (1 seule requête HTTP Brotli `~14 Ko`), à découper uniquement si ajout d'un build step. | Moyenne |

---

## 3. Phase II — Audit Rétro-ingénierie & Préservation Numérique

| Critère | Statut | Observation directe |
|---|---|---|
| Wayback Machine + contournements | **Vérifié et fonctionnel** | `tools/datamine-g1.mjs` (6 136 URLs sur 18 sous-domaines, `curl.exe` + backoff async, anti-redirection `kids.mattel.com`). |
| Validation binaire (*magic bytes*) | **Vérifié et fonctionnel** | Contrôle `FWS`/`CWS`/`ZWS`, `PNG`, `JPG`, `GIF8`, `ID3`, `TTF`, `WOFF`, `XML` dans `datamine-g1.mjs` et `verify-site.mjs` (1 089 fichiers). |
| Compilation & décompression SWF | **Vérifié et fonctionnel** | `tools/build-bio-swf.mjs` (Tag 35 `DefineBitsJPEG3`, 23 bios `370–428 Ko`), extraction de routes internes dans `datamine-g1.mjs`. |
| Traçabilité / Provenance | **Partiellement fonctionnel** | `tools/wayback-manifest.json` trace 27 actifs cœur (horodatage 14 chiffres) et `data/datamine-index.json` trace 6 858 entrées avec SHA-256 ; manque une synthèse claire de provenance dans le `README.md` distinguant authentique / reconstruit / recréé. |
| Compatibilité Ruffle `0.8.0` | **Partiellement fonctionnel** | 23/24 jeux + `shell.swf` + 24/24 bios + `friends_box.swf` OK ; `cda_si.swf` contourné proprement en JS ; `monster-freakout` échoue sur `TypeError #1009` interne à Ruffle `0.8.0`. |

---

## 4. Phase III — Audit Fonctionnel (Matrice Vérifiée)

| Fonctionnalité | Statut | Test effectué | Résultat obtenu | Défauts | Priorité |
|---|---|---|---|---|---|
| Accueil `/home` (CDA, iCoffin, Promos, Spirit, `LISTEN`) | **Vérifié et fonctionnel** | Chromium headless + `verify-site.mjs` | 0 404, 0 erreur JS, 7/7 avatars 48×48, 4/4 promos, vrai `promo_PrizeLocked.jpg` | Voicemails `WEB*.mp3` Lost Media → fallback *Fright Song* | P3 |
| 24 Fiches Bios (`/bios/*`) + `friends_box.swf` | **Vérifié et fonctionnel** | Capture live des 23/23 bios recompilées + `clawdeen` original | 24/24 affichées, `370–428 Ko`, 0 404, `Back` & `Friends:` natifs | Fonds gauches en SVG HD 2× (compromis `< 450 Ko`) | P3 |
| Mini-Jeux (`/games` + 24 dossiers) | **Partiellement fonctionnel** | Audit live Chromium des 24 jeux + `/games` | **23/24 jouables 0 404**, 16/16 vignettes `/games` propres | `monster-freakout` noir sous Ruffle `0.8.0` (`AVM2 #1009`) | P2 |
| 6 Onglets Menu (Fearbook, Registration, Academics, Athletics, Arts, Lounge) | **Vérifié et fonctionnel** | Captures live Chromium de chaque onglet + test persistance Scoreboard & downloads | 6/6 interactifs, 0 flex/grid/lightbox, 2 MP3 distincts sur `/arts`, `@media print` propre | XSS DOM à corriger sur champs utilisateur (A3) | P0 |
| Persistance locale `data/profile.json` | **Vérifié et fonctionnel** | Test bout-en-bout à travers redémarrage serveur + `HELLO, TANGUY!` en live | 100 % persisté sur disque + `saveQueue` | Validation clés `__proto__` & garde CSRF à renforcer | P1 |
| Section `/videos` (Phase 21) | **Non implémenté** | Inspection `ROADMAP.md` & `server.mjs` | Route renvoie `index.html` sans lecteur dédié | Planifié en Phase 21 | P2 |
| Bascule `EN \| FR` (Phase 23) & Ères `2010–2012, 2015` (Phases 24–25) | **Partiellement fonctionnel** | Inspection `server.mjs` & `site/eras/` | Seule l'ère `2014` FR est active (`2013 ↔ 2014`) | Ères `2010`, `2011`, `2012`, `2015` et switch `FR` restent à faire | P2 |
| Routes inexistantes & URLs malformées | **Partiellement fonctionnel** | Audit `server.mjs` | 404 propre sur routes normales, mais crash `URIError` sur `/%E0%A4%A` | À corriger (A1) | P0 |

---

## 5. Phase IV, VI, VII, VIII, IX — Résumé des Constats

- **UX / Fidélité historique** : excellente cohérence 2013 (polices officielles `HouseofTerrorRegular` & `CityBQ`, 5 vraies CSS Mattel 2013, 0 `display: flex/grid` dans les coques et les 6 onglets, `@media print` propre). Manque des attributs `aria-label` sur certains boutons secondaires.
- **Performance** : démarrage serveur `< 100 ms`, compression Brotli/Gzip avec cache borné (40 entrées, WASM `-69 %`), `ETag`/`304` en `~2 ms`, 23 bios `< 430 Ko`. Aucun goulot critique.
- **Tests & Fiabilité** : `tools/verify-site.mjs` (`1 089` fichiers, `181` routes, `6` pages Chromium) est solide pour la non-régression, mais **ne teste pas la sécurité** (path traversal, malformed URI, XSS, CSRF, validation JSON, arrêt propre).
- **Installation & Distribution** : aucun `package.json`, aucun `start.bat` / `start.sh`.
- **Documentation** : `ROADMAP.md`, `REVERSE_ENGINEERING.md` et `LOST_MEDIA.md` sont riches et honnêtes, mais `README.md` est daté.
