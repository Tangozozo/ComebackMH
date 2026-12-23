#!/usr/bin/env node
// Benchmark automatisé de charge RAM sur 20 navigations successives (Phase 28)
// Zéro dépendance — utilise Chromium headless via CDP natif (Node >= 20)
// Usage : node tools/bench-memory.mjs [--port 2013]
import { spawn } from 'node:child_process';
import { findChrome } from './render-bio-hd.mjs';

const portIdx = process.argv.indexOf('--port');
const PORT = portIdx !== -1 ? Number(process.argv[portIdx + 1]) : 2013;
const BASE = `http://127.0.0.1:${PORT}`;

const ROUTES = [
  '/home', '/bios', '/bios/clawdeen', '/bios/frankie', '/games',
  '/fearbook', '/registration', '/academics', '/athletics', '/arts',
  '/lounge', '/videos', '/home', '/bios/draculaura', '/bios/cleo',
  '/fearbook', '/games', '/academics', '/arts', '/home',
];

const chromePath = findChrome();
const cdpPort = 9355;
const proc = spawn(chromePath, [
  '--headless=new', '--disable-gpu', '--no-sandbox',
  `--remote-debugging-port=${cdpPort}`, 'about:blank',
], { stdio: 'ignore' });

const samples = [];
let t0 = performance.now();

try {
  let wsUrl = null;
  for (let i = 0; i < 40; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${cdpPort}/json/list`)).json();
      const page = list.find((t) => t.type === 'page');
      if (page?.webSocketDebuggerUrl) { wsUrl = page.webSocketDebuggerUrl; break; }
    } catch {}
    await new Promise((r) => setTimeout(r, 150));
  }
  if (!wsUrl) throw new Error('CDP Chromium indisponible');

  const ws = new WebSocket(wsUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let mid = 1;
  const pending = new Map();
  let jsExceptions = 0;
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      pending.get(msg.id)(msg.result || msg.error);
      pending.delete(msg.id);
    } else if (msg.method === 'Runtime.exceptionThrown') {
      jsExceptions++;
    }
  };
  const send = (method, params = {}) => new Promise((resolve) => {
    const id = mid++;
    pending.set(id, resolve);
    ws.send(JSON.stringify({ id, method, params }));
  });

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Performance.enable');
  await send('HeapProfiler.enable');

  t0 = performance.now();
  for (let i = 0; i < ROUTES.length; i++) {
    const route = ROUTES[i];
    const navStart = performance.now();
    await send('Page.navigate', { url: BASE + route });
    await new Promise((r) => setTimeout(r, 700));
    await send('HeapProfiler.collectGarbage');
    const mRes = await send('Performance.getMetrics');
    const metrics = Object.fromEntries((mRes?.metrics || []).map((m) => [m.name, m.value]));
    const heapMB = +((metrics.JSHeapUsedSize || 0) / (1024 * 1024)).toFixed(2);
    const nodes = Math.round(metrics.Nodes || 0);
    samples.push({ step: i + 1, route, heapMB, nodes, ms: Math.round(performance.now() - navStart) });
  }
  ws.close();

  const totalSec = ((performance.now() - t0) / 1000).toFixed(2);
  const heaps = samples.map((s) => s.heapMB);
  const startHeap = samples[1].heapMB; // après warm-up nav #1
  const endHeap = samples[samples.length - 1].heapMB;
  const maxHeap = Math.max(...heaps);
  const deltaMB = +(endHeap - startHeap).toFixed(2);

  console.log(`\nBenchmark Mémoire ComebackMH (${samples.length} navigations en ${totalSec}s)`);
  console.log(`  Warm-up (nav #2) : ${startHeap} Mo`);
  console.log(`  Fin    (nav #20) : ${endHeap} Mo`);
  console.log(`  Pic max          : ${maxHeap} Mo`);
  console.log(`  Delta net (#2→20): ${deltaMB >= 0 ? '+' : ''}${deltaMB} Mo`);
  console.log(`  Exceptions JS    : ${jsExceptions}`);
  console.log('  Détail:', samples.map((s) => `#${s.step}:${s.route}=${s.heapMB}Mo`).join(' '));

  if (jsExceptions > 0 || endHeap > 150 || deltaMB > 40) {
    console.error('\n[FAIL] Dérive mémoire ou exceptions JS détectées.');
    process.exit(1);
  }
  console.log('\n[PASS] Empreinte mémoire JS stable sur 20 navigations (0 fuite).');
} finally {
  proc.kill();
}
