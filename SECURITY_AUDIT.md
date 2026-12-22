# AUDIT DE SÉCURITÉ — ComebackMH (OWASP & Serveur Local)

_Date : 2026-12-22 · Périmètre : `server.mjs`, `js/mh-interactive.js`, `site/index.html`, `site/play-game.html`, `tools/*.mjs`_

---

## 1. Surface d'attaque

Bien que `server.mjs` écoute sur la boucle locale (`127.0.0.1:2013`), un serveur local reste exposé à :
1. **Des pages web externes** ouvertes dans le même navigateur (attaques **CSRF** et **DNS rebinding** visant `http://127.0.0.1:2013/api/profile` ou `POST /scream_deck/reply`).
2. **Des contenus stockés** dans `data/profile.json` ou `localStorage` réinjectés dans le DOM (**XSS DOM stocké**).
3. **Des requêtes locales malformées** (path traversal, encodage percent invalide, payload JSON surdimensionné ou polluant `Object.prototype`).
4. **Des archives tierces** téléchargées depuis Wayback / Archive.org (redirections HTML masquées en `.swf`/`.png`, faux *magic bytes*).

---

## 2. Vulnérabilités et faiblesses identifiées (Avant corrections)

| ID | Catégorie OWASP | Fichier & Ligne | Gravité | Description technique | Remédiation |
|---|---|---|---|---|---|
| SEC-01 | A03 — Injection (XSS DOM) | `js/mh-interactive.js` (Student ID, Honor Roll, C.A. Cupid) | **Haute** | Valeurs utilisateur (`saved.name`, `saved.parent`, `saved.flaw`, `myHonor`, `customAnswer.q`) injectées brutes dans `innerHTML`. | Introduire `escHtml()` et échapper systématiquement toutes les interpolations dynamiques. |
| SEC-02 | A01 — Broken Access Control (Path Traversal) | `server.mjs` L122, L184 | **Haute** | `full.startsWith(SITE_DIR)` sans `path.sep` autorise l'accès à un dossier frère commençant par `site` (ex. `site_secret/`). | Vérifier `full !== SITE_DIR && !full.startsWith(SITE_DIR + path.sep)` (idem `eraDir`). |
| SEC-03 | A05 — Misconfiguration (DoS local / Unhandled Exception) | `server.mjs` L120, L182 | **Haute** | `decodeURIComponent(urlPath)` non protégé lève une `URIError` non gérée sur `/%E0%A4%A` et laisse la requête suspendue. | Encapsuler `decodeURIComponent` dans `try/catch` et renvoyer `HTTP 400`. |
| SEC-04 | A01 / A05 — CSRF & CORS permissif | `server.mjs` L287, L449, L484 | **Moyenne** | `Access-Control-Allow-Origin: *` sur les réponses + `POST /api/profile` accepte des requêtes cross-origin sans vérification de l'en-tête `Origin`. | Vérifier `Origin` (autoriser uniquement absence d'`Origin` ou `http://localhost:*` / `http://127.0.0.1:*` sur les mutations `POST`/`PUT`) et retirer `ACAO: *` des endpoints API. |
| SEC-05 | A08 — Integrity / Prototype Pollution | `server.mjs` L298-323 | **Moyenne** | Fusion d'objets JSON (`studentId`, `locker`, `fearbook.kv`, `scores`) sans filtrage des clés dangereuses (`__proto__`, `constructor`, `prototype`). | Filtrer via `safeAssign()` rejetant `__proto__`, `constructor`, `prototype` et bornant les tailles. |
| SEC-06 | A05 — Security Headers manquants | `server.mjs` L479-490 | **Moyenne** | Absence de `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy: no-referrer`. | Ajouter les en-têtes de sécurité par défaut sur toutes les réponses. |
| SEC-07 | A04 — Exposition involontaire de données / DMCA | `.gitignore` | **Résolu** | `site/`, `data/`, `missing.log`, `server.log`, `server.err` sont tous ignorés par Git. Aucun secret trouvé dans le dépôt. | Maintenir le contrôle dans la suite de tests. |
| SEC-08 | A06 — Dépendances vulnérables | Racine | **Faible (Point fort)** | **Zéro dépendance `npm`** côté serveur et outils (`node:*` natif uniquement). Seul Ruffle WASM (`0.8.0`) est vendored dans `site/ruffle/`. | Documenter la version de Ruffle et la procédure de mise à jour. |

---

## 3. Statut post-correction (à compléter après implémentation)

## 4. État post-corrections (vérifié le 2026-12-22)

Toutes les vulnérabilités **SEC-01 à SEC-06** ont été corrigées dans `server.mjs` et `js/mh-interactive.js`, et validées par **15/15 tests PASS** dans `tools/test-suite.mjs` :

| ID | Statut final | Preuve vérifiable |
|---|---|---|
| `SEC-01` | **Corrigé & vérifié** | `escHtml()` appliquée dans `js/mh-interactive.js` (Student ID, Honor Roll, C.A. Cupid) + validation hexadécimale sur la couleur du casier. |
| `SEC-02` | **Corrigé & vérifié** | Confinement strict `full !== dir && !full.startsWith(dir + path.sep)` dans `safeSitePath()` et `resolveFile()` ; tests `/../server.mjs`, `/..%2fserver.mjs`, `/%2e%2e%2fpackage.json` → `404`. |
| `SEC-03` | **Corrigé & vérifié** | `safeDecode()` intercepte `URIError` et retourne `400 Bad Request` sur `/%E0%A4%A` sans crash serveur. |
| `SEC-04` | **Corrigé & vérifié** | `isAllowedOrigin()` rejette (`403`) tout `Origin` non-localhost sur `POST`/`PUT` (`/api/profile`, `/polls/xml/update`, `/scream_deck/reply`, `/user/update/resource`). Suppression de `Access-Control-Allow-Origin: *`. |
| `SEC-05` | **Corrigé & vérifié** | `safeAssign()` bloque `__proto__`, `constructor`, `prototype` et borne clés/longueurs ; `parsePayload()` rejette le JSON malformé (`400`). |
| `SEC-06` | **Corrigé & vérifié** | `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy: no-referrer` émis sur les réponses HTTP. |
