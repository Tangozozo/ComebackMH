# TEST_REPORT — Résultats Réels des Tests & Mesures de Performance

**Date d'exécution :** 2026-12-22  
**Machine / Runtime :** Windows, Node.js `v24.22.0`, Chromium headless (via `tools/verify-site.mjs`).  
**Règle d'intégrité :** Tous les chiffres ci-dessous proviennent directement d'exécutions réelles sur ce dépôt après application des corrections de l'audit.

---

## 1. Suite de tests automatisés (`node tools/test-suite.mjs` / `npm test`)

**Résultat :** **15/15 PASS, 0 FAIL** — Démarrage serveur mesuré : **110 ms** (port éphémère `18089`, restauration automatique de `data/profile.json` en fin de run).

| ID | Catégorie | Scénario testé | Statut | Durée |
|---|---|---|---|---:|
| `SEC-03` | Sécurité | `GET /%E0%A4%A` (URL malformée) → HTTP `400`, serveur stable | PASS | 1.1 ms |
| `SEC-02` | Sécurité | Path traversal `/../server.mjs`, `/..%2fserver.mjs`, `/%2e%2e%2fpackage.json` → `404` | PASS | 7.3 ms |
| `SEC-04` | Sécurité | CSRF `POST /api/profile` avec `Origin: https://evil.example` → `403` | PASS | 2.3 ms |
| `SEC-04b` | Sécurité | CSRF `POST /polls/xml/update` avec `Origin: https://evil.example` → `403` | PASS | 1.2 ms |
| `SEC-05` | Sécurité | Prototype pollution `{"studentId":{"__proto__":{"polluted":"yes"}}}` ignorée | PASS | 4.9 ms |
| `SEC-05b` | Sécurité | Payload JSON invalide `{invalid json` sur `POST /api/profile` → `400` | PASS | 1.4 ms |
| `SEC-06` | Sécurité | En-têtes `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy: no-referrer` | PASS | 3.3 ms |
| `SEC-01` | Sécurité | Présence de `escHtml` et échappement Student ID / Honor Roll / C.A. Cupid dans `js/mh-interactive.js` | PASS | 1.2 ms |
| `FUNC-01` | Fonctionnel | `GET /user/xml/1337` reflète dynamiquement `<![CDATA[AuditGhoul]]>` | PASS | 1.1 ms |
| `FUNC-02` | Fonctionnel | 12 routes SPA Flash & mini-jeux (`/`, `/home`, `/bios`, `/games`, `/fearbook`, `/registration`, `/academics`, `/athletics`, `/arts`, `/lounge`, `/games/casketball-queen`, `/catacombs/`) → `200 text/html` | PASS | 16.5 ms |
| `FUNC-03` | Fonctionnel | 2 pistes MP3 distinctes servies pour The Arts (`MH_Freaky_64k.mp3` vs `we_are_monster_high.mp3`) | PASS | 5.3 ms |
| `FUNC-04` | Fonctionnel | Route inexistante `/route-qui-nexiste-pas-du-tout` → `404` | PASS | 1.5 ms |
| `PERF-01` | Performance | Compression Brotli (`br`) + validation `ETag`/`304` sur `/js/mh-interactive.js` | PASS | 6.6 ms |
| `PERF-02` | Performance | Compression Brotli (`br`) + `Cache-Control: max-age=86400` sur Ruffle `.wasm` | PASS | 419.8 ms |
| `PKG-01` | Packaging | Validation `package.json`, `start.bat` et `start.sh` | PASS | 2.7 ms |

> **Anomalie réelle détectée et corrigée grâce aux tests :** au premier passage, `SEC-05b` a échoué (`200 !== 400`) car `parsePayload()` dans `server.mjs` avalait silencieusement `JSON.parse()` dans un `try/catch` retournant `{}`. La correction en 1 ligne a ramené la suite à 15/15 PASS.

---

## 2. Vérification globale du site (`node tools/verify-site.mjs` / `npm run verify`)

Exécutée contre `server.mjs` actif sur `http://127.0.0.1:8080` :

```text
verify-site.mjs terminé en 8.35s : 1089 fichiers scannés, 181 routes HTTP 200/304 + 6 pages Chromium headless vérifiées, 0 erreur(s).
ALL CHECKS PASSED (100 % VERT).
```

---

## 3. Auto-test de l'outil de datamining (`node tools/datamine-g1.mjs --self-test`)

```text
datamine-g1.mjs --self-test OK
```

---

## 4. Métriques de performance mesurées

| Ressource / Opération | Taille brute | Taille Brotli (`br`) | Gain | Latence à froid | Latence à chaud / `304` |
|---|---:|---:|---:|---:|---:|
| Démarrage `server.mjs` | — | — | — | **110 ms** | — |
| `/js/mh-interactive.js` | ~76 Ko | **25.1 Ko** (`25 666 B`) | **-67 %** | **5.35 ms** | **1.07 ms** (`304`) |
| `/ruffle/*.wasm` | **14 173 Ko** | **4 387 Ko** | **-69.0 %** | **355.03 ms** | **63.80 ms** (cache LRU) |
| Vérification complète (`verify-site.mjs`) | 1 089 fichiers | — | — | **11.91 s** (`128` SHA-256 + `184` routes + `7` Chromium) | — |
| Benchmark mémoire (`tools/bench-memory.mjs`, 20 nav.) | — | — | — | **15.81 s** (pic **`14.27 Mo`**, fin **`14.12 Mo`**, **0 exception JS**, **0 fuite**) | — |

---

## 5. Couverture non testée dans cette passe (transparence)

- **Linux / macOS** : `start.sh` a été vérifié syntaxiquement et par existence, mais non exécuté sur un hôte Linux ou macOS réel (poste d'audit Windows).
- **Jeu `monster-freakout`** : reste bloqué sur une erreur interne Ruffle `0.8.0` (`AVM2 TypeError #1009`), non corrigeable côté serveur sans mise à jour amont de Ruffle.
- **Époques secondaires (2010–2012, 2014–2015) et VF complète** : l'infrastructure de bascule `?era=` et le fallback FR→US sont en place, mais les contenus historiques complets de ces ères relèvent des Phases 21 et 23 (non encore implémentées).
