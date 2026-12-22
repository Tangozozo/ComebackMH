# PLAN DE CORRECTION HIÉRARCHISÉ — ComebackMH

_Issu de `AUDIT_COMPLET.md` et `SECURITY_AUDIT.md` — classé par priorité P0 → P3._

---

## 1. Défauts bloquants & sécurité (P0)

| ID | Correction | Fichiers | Difficulté | Risque régression | Test de validation |
|---|---|---|---|---|---|
| C1 | Protéger `decodeURIComponent()` (`try/catch` → `HTTP 400`) + corriger `startsWith(SITE_DIR + path.sep)` et `startsWith(eraDir + path.sep)` | `server.mjs` | Faible | Nul | `test-suite.mjs` (`GET /%E0%A4%A` → `400`, `GET /../server.mjs` → `404`) |
| C2 | Ajouter `escHtml()` dans `js/mh-interactive.js` et échapper toutes les entrées utilisateur injectées dans `innerHTML` (Student ID, Honor Roll, C.A. Cupid) | `js/mh-interactive.js` | Faible | Nul | `test-suite.mjs` (vérification échappement XSS `<script>` / `<img onerror>`) |

## 2. Sécurité & robustesse serveur (P1)

| ID | Correction | Fichiers | Difficulté | Risque régression | Test de validation |
|---|---|---|---|---|---|
| C3 | Ajouter en-têtes de sécurité (`X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy: no-referrer`), garde `Origin` anti-CSRF sur `POST`/`PUT`, filtrage anti-prototype-pollution (`safeAssign`) | `server.mjs` | Faible | Faible (vérifier Flash POST sans `Origin` autorisé) | `test-suite.mjs` (headers, rejet `Origin: https://evil.example`, rejet `__proto__`) |
| C4 | Ajouter arrêt gracieux (`SIGINT` / `SIGTERM`) drainant `saveQueue` avant fermeture + gestion d'erreur globale du handler HTTP (`500` propre sans crash) | `server.mjs` | Faible | Nul | `test-suite.mjs` (démarrage/arrêt propre) |

## 3. Packaging, distribution & tests automatisés (P1)

| ID | Correction | Fichiers | Difficulté | Risque régression | Test de validation |
|---|---|---|---|---|---|
| C5 | Créer `package.json` (zéro dépendance, `npm start`, `npm test`, `npm run verify`, `engines >= 20`), `start.bat` (Windows 1-clic) et `start.sh` (macOS/Linux) | `package.json`, `start.bat`, `start.sh` | Faible | Nul | `test-suite.mjs` (validation JSON + existence scripts) |
| C6 | Créer `tools/test-suite.mjs` : tests unitaires, sécurité, routes, persistance disque, compression Brotli/Gzip, `ETag`/`304`, `datamine-g1.mjs --self-test` | `tools/test-suite.mjs` | Moyenne | Nul | Exécution réelle `node tools/test-suite.mjs` + `node tools/verify-site.mjs` |

## 4. Documentation professionnelle (P1)

| ID | Correction | Fichiers | Difficulté | Risque régression | Test de validation |
|---|---|---|---|---|---|
| C7 | Réécrire `README.md` (commandes exactes, architecture, provenance/authenticité, limitations honnêtes, contribution) + livrer `TECHNICAL_REPORT.md`, `TEST_REPORT.md`, `FINAL_EVALUATION.md` | `README.md`, `TECHNICAL_REPORT.md`, `TEST_REPORT.md`, `FINAL_EVALUATION.md` | Faible | Nul | Relecture croisée vs code réel |

## 5. Chantiers fonctionnels hors périmètre immédiat (P2 — conservés dans `ROADMAP.md`)

- **Phase 21** : lecteur `/videos` (webisodes G1 locaux).
- **Phase 23** : bascule `EN | FR` authentique.
- **Phases 24–25** : activation des ères `2010`, `2011`, `2012`, `2014 US`, `2015`.
- **Mise à jour Ruffle** : re-test de `monster-freakout` (`TypeError #1009` sur `0.8.0`).
