#!/usr/bin/env node
// Suite de tests automatisés ComebackMH (sécurité, fonctionnel, persistance, cache/compression, packaging)
// Zéro dépendance externe — utilise uniquement Node.js >= 20 standard.
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.env.TEST_PORT || 18089);
const PROFILE_FILE = path.join(ROOT, 'data', 'profile.json');
const CI_MODE = process.argv.includes('--ci');
let HAS_SITE = false;
try { await fs.access(path.join(ROOT, 'site', 'index.html')); HAS_SITE = true; } catch {}
const RUN_SITE_TESTS = HAS_SITE && !CI_MODE;

function req(urlPath, opts = {}) {
  return new Promise((resolve, reject) => {
    const start = performance.now();
    const r = http.request({
      hostname: '127.0.0.1',
      port: PORT,
      path: urlPath,
      method: opts.method || 'GET',
      headers: opts.headers || {},
    }, (res) => {
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => {
        const body = Buffer.concat(chunks);
        resolve({
          status: res.statusCode,
          headers: res.headers,
          body,
          text: body.toString('utf8'),
          ms: +(performance.now() - start).toFixed(2),
        });
      });
    });
    r.on('error', reject);
    if (opts.body) r.write(opts.body);
    r.end();
  });
}

async function waitServer(timeoutMs = 5000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const r = await req('/api/profile');
      if (r.status === 200) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 80));
  }
  throw new Error('Timeout en attendant server.mjs');
}

const results = [];
async function test(name, fn) {
  const t0 = performance.now();
  try {
    await fn();
    results.push({ name, ok: true, ms: +(performance.now() - t0).toFixed(1) });
    console.log(`  [PASS] ${name} (${(performance.now() - t0).toFixed(1)} ms)`);
  } catch (err) {
    results.push({ name, ok: false, error: err.message });
    console.error(`  [FAIL] ${name}: ${err.message}`);
  }
}

let savedProfileBackup = null;
try {
  savedProfileBackup = await fs.readFile(PROFILE_FILE, 'utf8');
} catch {}

const bootStart = performance.now();
const srv = spawn(process.execPath, [path.join(ROOT, 'server.mjs')], {
  cwd: ROOT,
  env: { ...process.env, PORT: String(PORT) },
  stdio: ['ignore', 'pipe', 'pipe'],
});

const metrics = {};

try {
  await waitServer();
  metrics.bootMs = +(performance.now() - bootStart).toFixed(1);
  console.log(`\nComebackMH test-suite (port ${PORT}, démarrage ${metrics.bootMs} ms)\n`);

  // --- 1. SÉCURITÉ ---
  await test('SEC-03: URL malformée /%E0%A4%A renvoie 400 sans crash serveur', async () => {
    const r = await req('/%E0%A4%A');
    assert.equal(r.status, 400);
    assert.equal(r.headers['x-content-type-options'], 'nosniff');
  });

  await test('SEC-02: Path traversal /../server.mjs et /..%2fserver.mjs bloqués (404)', async () => {
    const r1 = await req('/../server.mjs');
    const r2 = await req('/..%2fserver.mjs');
    const r3 = await req('/%2e%2e%2fpackage.json');
    assert.equal(r1.status, 404);
    assert.equal(r2.status, 404);
    assert.equal(r3.status, 404);
  });

  await test('SEC-04: CSRF Origin externe sur POST /api/profile bloqué (403)', async () => {
    const r = await req('/api/profile', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Origin': 'https://evil.example' },
      body: JSON.stringify({ username: 'Hacker' }),
    });
    assert.equal(r.status, 403);
  });

  await test('SEC-04b: CSRF Origin externe sur POST /polls/xml/update bloqué (403)', async () => {
    const r = await req('/polls/xml/update', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Origin': 'https://evil.example' },
      body: JSON.stringify({ poll_id: 'test' }),
    });
    assert.equal(r.status, 403);
  });

  await test('SEC-05: Prototype pollution via POST /api/profile ignorée', async () => {
    const r = await req('/api/profile', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Origin': `http://localhost:${PORT}` },
      body: '{"studentId":{"__proto__":{"polluted":"yes"},"name":"AuditGhoul"}}',
    });
    assert.equal(r.status, 200);
    assert.equal(({}).polluted, undefined);
    const parsed = JSON.parse(r.text);
    assert.equal(parsed.username, 'AuditGhoul');
  });

  await test('SEC-05b: Payload JSON invalide sur POST /api/profile renvoie 400', async () => {
    const r = await req('/api/profile', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{invalid json',
    });
    assert.equal(r.status, 400);
  });

  await test('SEC-06: En-têtes de sécurité + CSP compatible Ruffle présents', async () => {
    const r = await req('/api/profile');
    assert.equal(r.status, 200);
    assert.equal(r.headers['x-content-type-options'], 'nosniff');
    assert.equal(r.headers['x-frame-options'], 'SAMEORIGIN');
    assert.equal(r.headers['referrer-policy'], 'strict-origin-when-cross-origin');
    assert.match(r.headers['content-security-policy'] || '', /wasm-unsafe-eval/);
  });

  await test('SEC-01: Modules JS définissent escHtml et protègent Student ID / Honor Roll / Cupid / Videos', async () => {
    const utils = await fs.readFile(path.join(ROOT, 'js', 'shared', 'utils.js'), 'utf8');
    const reg = await fs.readFile(path.join(ROOT, 'js', 'modules', 'registration.js'), 'utf8');
    const acad = await fs.readFile(path.join(ROOT, 'js', 'modules', 'academics.js'), 'utf8');
    const lounge = await fs.readFile(path.join(ROOT, 'js', 'modules', 'lounge.js'), 'utf8');
    const videos = await fs.readFile(path.join(ROOT, 'js', 'modules', 'videos.js'), 'utf8');
    assert.ok(utils.includes('export function escHtml('), 'escHtml manquante');
    assert.ok(reg.includes('escHtml(name)'), 'Student ID name non échappé');
    assert.ok(acad.includes('escHtml(h.name)'), 'Honor Roll name non échappé');
    assert.ok(lounge.includes('escHtml(customAnswer.q)'), 'Cupid question non échappée');
    assert.ok(videos.includes('escHtml(cur.title)'), 'Videos title non échappé');
  });

  await test('ARCH-01: Loader js/mh-interactive.js modulaire (< 60 lignes) + 8 modules servis en 200', async () => {
    const loader = await fs.readFile(path.join(ROOT, 'js', 'mh-interactive.js'), 'utf8');
    assert.ok(loader.split(/\r?\n/).length <= 60, 'Loader trop long');
    for (const m of ['home', 'fearbook', 'registration', 'academics', 'athletics', 'lounge', 'arts', 'videos']) {
      const r = await req(`/js/modules/${m}.js`, { method: 'HEAD' });
      assert.equal(r.status, 200, `/js/modules/${m}.js a retourné ${r.status}`);
    }
  });

  await test('FUNC-06: Bascule langue EN | FR (/api/lang?lang=fr + Set-Cookie)', async () => {
    const r = await req('/api/lang?lang=fr');
    assert.equal(r.status, 200);
    assert.equal(JSON.parse(r.text).lang, 'fr');
    const sc = Array.isArray(r.headers['set-cookie']) ? r.headers['set-cookie'].join(';') : String(r.headers['set-cookie'] || '');
    assert.ok(sc.includes('mh_lang=fr'));
  });

  // --- 2. FONCTIONNEL & PERSISTANCE ---
  await test('FUNC-01: /user/xml/1337 reflète dynamiquement le pseudo persisté', async () => {
    const r = await req('/user/xml/1337');
    assert.equal(r.status, 200);
    assert.match(r.headers['content-type'], /xml/);
    assert.ok(r.text.includes('<![CDATA[AuditGhoul]]>'), 'Pseudo attendu absent du XML');
  });

  if (RUN_SITE_TESTS) {
    await test('FUNC-02: Routes Flash SPA et mini-jeux servent 200 HTML', async () => {
      for (const route of ['/', '/home', '/bios', '/games', '/fearbook', '/registration', '/academics', '/athletics', '/arts', '/lounge', '/videos', '/games/casketball-queen', '/catacombs/']) {
        const r = await req(route);
        assert.equal(r.status, 200, `Route ${route} a retourné ${r.status}`);
        assert.match(r.headers['content-type'], /text\/html/);
      }
    });

    await test('FUNC-03: Deux pistes MP3 distinctes servies pour The Arts', async () => {
      const r1 = await req('/games-swf/dawn-of-dance-game/play.monsterhigh.com/en-ca/mp3/MH_Freaky_64k.mp3', { method: 'HEAD' });
      const r2 = await req('/files/we_are_monster_high.mp3', { method: 'HEAD' });
      assert.equal(r1.status, 200);
      assert.equal(r2.status, 200);
      assert.notEqual(r1.headers['content-length'], r2.headers['content-length']);
    });

    await test('FUNC-05: Section /videos, /api/videos et video_schedule.xml opérationnels', async () => {
      const rPage = await req('/videos');
      assert.equal(rPage.status, 200);
      assert.match(rPage.headers['content-type'], /text\/html/);
      const rApi = await req('/api/videos');
      assert.equal(rApi.status, 200);
      const data = JSON.parse(rApi.text);
      assert.ok(Array.isArray(data.files) && typeof data.count === 'number');
      const rXml = await req('/assets/en-US/global/xml/video_schedule.xml');
      assert.equal(rXml.status, 200);
      assert.ok(rXml.text.includes('Freaky Fridate'));
    });

    await test('FUNC-07: Machine à remonter le temps — les 6 ères (2010..2015) répondent 200 HTML', async () => {
      for (const era of ['2010', '2011', '2012', '2013', '2014', '2015']) {
        const r = await req(`/home?era=${era}`);
        assert.equal(r.status, 200, `Era ${era} a retourné ${r.status}`);
        assert.match(r.headers['content-type'], /text\/html/);
        const sc = Array.isArray(r.headers['set-cookie']) ? r.headers['set-cookie'].join(';') : String(r.headers['set-cookie'] || '');
        assert.ok(sc.includes(`mh_era=${era}`), `Cookie mh_era=${era} absent`);
      }
    });

    await test('PERF-03: Streaming HTTP 206 Partial Content (Range) + 416 hors bornes', async () => {
      const r206 = await req('/files/we_are_monster_high.mp3', { headers: { 'Range': 'bytes=0-1023' } });
      assert.equal(r206.status, 206);
      assert.equal(r206.body.length, 1024);
      assert.match(r206.headers['content-range'], /^bytes 0-1023\/\d+$/);
      assert.equal(r206.headers['accept-ranges'], 'bytes');
      const r416 = await req('/files/we_are_monster_high.mp3', { headers: { 'Range': 'bytes=999999999-' } });
      assert.equal(r416.status, 416);
    });

    await test('PERF-02: Compression Brotli + Cache long sur Ruffle WASM', async () => {
      const ruffleDir = path.join(ROOT, 'site', 'ruffle');
      const files = await fs.readdir(ruffleDir);
      const wasm = files.find((f) => f.endsWith('.wasm'));
      assert.ok(wasm, 'Aucun fichier .wasm dans site/ruffle');
      const rawStat = await fs.stat(path.join(ruffleDir, wasm));
      const cold = await req(`/ruffle/${wasm}`, { headers: { 'Accept-Encoding': 'br' } });
      const warm = await req(`/ruffle/${wasm}`, { headers: { 'Accept-Encoding': 'br' } });
      assert.equal(cold.status, 200);
      assert.equal(cold.headers['content-encoding'], 'br');
      assert.match(cold.headers['cache-control'], /max-age=86400/);
      assert.ok(cold.body.length < rawStat.size * 0.5, 'Compression Brotli WASM insuffisante');
      metrics.wasmRawKB = +(rawStat.size / 1024).toFixed(0);
      metrics.wasmBrKB = +(cold.body.length / 1024).toFixed(0);
      metrics.wasmColdMs = cold.ms;
      metrics.wasmWarmMs = warm.ms;
    });
  }

  await test('FUNC-04: Route inexistante renvoie 404 proprement', async () => {
    const r = await req('/route-qui-nexiste-pas-du-tout');
    assert.equal(r.status, 404);
  });

  await test('PERF-01: Compression Brotli + ETag/304 sur /js/modules/fearbook.js', async () => {
    const cold = await req('/js/modules/fearbook.js', { headers: { 'Accept-Encoding': 'br, gzip' } });
    assert.equal(cold.status, 200);
    assert.equal(cold.headers['content-encoding'], 'br');
    assert.ok(cold.headers['etag']);
    const warm = await req('/js/modules/fearbook.js', { headers: { 'Accept-Encoding': 'br', 'If-None-Match': cold.headers['etag'] } });
    assert.equal(warm.status, 304);
    metrics.jsBrColdMs = cold.ms;
    metrics.jsBrBytes = cold.body.length;
    metrics.js304Ms = warm.ms;
  });

  // --- 4. PACKAGING, DOCUMENTATION & REPRODUCTIBILITÉ ---
  await test('PKG-01: package.json, start.bat, start.sh et ci.yml valides', async () => {
    const pkg = JSON.parse(await fs.readFile(path.join(ROOT, 'package.json'), 'utf8'));
    assert.equal(pkg.type, 'module');
    assert.ok(pkg.scripts?.start && pkg.scripts?.test && pkg.scripts?.verify && pkg.scripts?.doctor);
    await fs.access(path.join(ROOT, 'start.bat'));
    await fs.access(path.join(ROOT, 'start.sh'));
    await fs.access(path.join(ROOT, '.github', 'workflows', 'ci.yml'));
  });

  await test('DOC-01: Cohérence documentaire (tous les scripts tools/*.mjs cités dans package.json existent)', async () => {
    const pkg = JSON.parse(await fs.readFile(path.join(ROOT, 'package.json'), 'utf8'));
    for (const cmd of Object.values(pkg.scripts || {})) {
      const m = String(cmd).match(/tools\/[a-z0-9_-]+\.mjs/i);
      if (m) await fs.access(path.join(ROOT, m[0]));
    }
  });

  await test('PROV-01: Manifeste SHA-256 (tools/provenance-manifest.json) valide et empreintes vérifiées', async () => {
    const prov = JSON.parse(await fs.readFile(path.join(ROOT, 'tools', 'provenance-manifest.json'), 'utf8'));
    assert.equal(prov.algorithm, 'SHA-256');
    assert.ok(Array.isArray(prov.entries) && prov.entries.length >= 100);
    let verified = 0;
    for (const e of prov.entries) {
      if (!RUN_SITE_TESTS && e.path.startsWith('site/')) continue;
      const raw = await fs.readFile(path.join(ROOT, e.path));
      const data = e.normalizeEol ? Buffer.from(raw.toString('utf8').replace(/\r\n/g, '\n'), 'utf8') : raw;
      const actual = crypto.createHash('sha256').update(data).digest('hex');
      assert.equal(actual, e.sha256, `SHA-256 mismatch sur ${e.path}`);
      verified++;
    }
    assert.ok(verified >= 11, `Trop peu d'empreintes vérifiées: ${verified}`);
  });
} finally {
  srv.kill('SIGTERM');
  if (savedProfileBackup !== null) {
    await fs.writeFile(PROFILE_FILE, savedProfileBackup, 'utf8').catch(() => {});
  } else {
    await fs.unlink(PROFILE_FILE).catch(() => {});
  }
}

const passed = results.filter((r) => r.ok).length;
const failed = results.filter((r) => !r.ok).length;
console.log(`\nRésumé: ${passed}/${results.length} PASS, ${failed} FAIL`);
console.log('Métriques mesurées:', JSON.stringify(metrics));
process.exit(failed > 0 ? 1 : 0);
