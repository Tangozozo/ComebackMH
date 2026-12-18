// Aspirateur one-shot Wayback Machine -> site/ (zéro dépendance, Node 24+ + curl.exe)
// Usage: node tools/fetch-wayback.mjs
import fs from 'node:fs/promises';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';

const execFileAsync = promisify(execFile);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE_DIR = path.join(ROOT, 'site');
const TARGET_TS = '20130601072526';
// US d'abord (beaucoup mieux archivé sur Wayback), FR en fallback (sauf pour /files/ ou /assets/fr/)
const DEFAULT_HOSTS = ['www.monsterhigh.com', 'fr.monsterhigh.com'];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchWithRetry(url, retries = 2) {
  for (let i = 0; i < retries; i++) {
    try {
      const { stdout } = await execFileAsync(
        'curl.exe',
        ['-sL', '--max-time', '12', '-w', '\n%{http_code}', url],
        { encoding: 'buffer', maxBuffer: 50 * 1024 * 1024 }
      );
      const sep = stdout.lastIndexOf(0x0a);
      const code = Number(stdout.subarray(sep + 1).toString('ascii').trim());
      const body = stdout.subarray(0, sep);
      if (code === 200) return body;
      if (code === 404) return null;
      await sleep(3000 * (i + 1));
    } catch {
      await sleep(2000 * (i + 1));
    }
  }
  return null;
}

function isWaybackErrorHtml(buf, cleanPath) {
  if (cleanPath.endsWith('.html') || cleanPath === '/') return false;
  const head = buf.subarray(0, 512).toString('utf8');
  return head.includes('Internet Archive: Temporarily Offline') ||
         head.includes('Wayback Machine has not archived that URL') ||
         (head.trimStart().startsWith('<html') && !cleanPath.endsWith('.htm'));
}

export async function fetchFromWayback(relPath, ts = TARGET_TS) {
  const cleanPath = relPath.split('?')[0].split('#')[0];
  if (!cleanPath.startsWith('/')) return null;

  const dest = path.join(SITE_DIR, cleanPath.slice(1));
  try {
    await fs.access(dest);
    return { status: 'cached', dest };
  } catch {}

  const hosts = cleanPath.startsWith('/assets/en-US/')
    ? ['www.monsterhigh.com']
    : (cleanPath.startsWith('/files/') || cleanPath.startsWith('/assets/fr/'))
      ? ['fr.monsterhigh.com', 'www.monsterhigh.com']
      : DEFAULT_HOSTS;

  // Essaye avec la query d'origine (?x) si présente, puis le chemin nu
  const variants = relPath.includes('?') ? [relPath, cleanPath] : [cleanPath];

  for (const host of hosts) {
    for (const v of variants) {
      const directUrl = `https://web.archive.org/web/${ts}id_/http://${host}${v}`;
      const buf = await fetchWithRetry(directUrl, 2);
      if (buf && !isWaybackErrorHtml(buf, cleanPath)) {
        await fs.mkdir(path.dirname(dest), { recursive: true });
        await fs.writeFile(dest, buf);
        return { status: 'downloaded', host, dest, size: buf.length };
      }
    }
  }
  return { status: 'missing', cleanPath };
}

function extractUrlsFromHtml(html) {
  const urls = new Set();
  const re = /(?:href|src)=["']([^"']+)["']|url\(["']?([^"')]+)["']?\)/gi;
  let m;
  while ((m = re.exec(html)) !== null) {
    const raw = (m[1] || m[2] || '').trim();
    if (!raw || raw.startsWith('data:') || raw.startsWith('#') || raw.startsWith('javascript:')) continue;
    try {
      const u = new URL(raw, 'http://fr.monsterhigh.com/');
      if (u.hostname.endsWith('monsterhigh.com')) {
        if (/\.(css|js|ico|png|jpg|jpeg|gif|swf|xml|json|woff|ttf|svg)$/i.test(u.pathname)) {
          urls.add(u.pathname + u.search);
        }
      }
    } catch {}
  }
  return [...urls];
}

function extractUrlsFromCss(css, cssRelPath) {
  const urls = new Set();
  const re = /url\(["']?([^"')]+)["']?\)/gi;
  const base = `http://www.monsterhigh.com${cssRelPath}`;
  let m;
  while ((m = re.exec(css)) !== null) {
    const raw = m[1].trim();
    if (!raw || raw.startsWith('data:')) continue;
    try {
      const u = new URL(raw, base);
      if (u.hostname.endsWith('monsterhigh.com')) urls.add(u.pathname);
    } catch {}
  }
  return [...urls];
}

async function runPool(items, concurrency, worker) {
  let idx = 0;
  const runners = Array.from({ length: concurrency }, async () => {
    while (idx < items.length) {
      const item = items[idx++];
      await worker(item);
    }
  });
  await Promise.all(runners);
}

async function main() {
  await fs.mkdir(SITE_DIR, { recursive: true });

  const frPath = path.join(SITE_DIR, 'raw-fr-home.html');
  const usPath = path.join(SITE_DIR, 'raw-us-home.html');

  try { await fs.access(frPath); } catch {
    console.log('Téléchargement raw-fr-home.html...');
    const buf = await fetchWithRetry(`https://web.archive.org/web/${TARGET_TS}id_/http://fr.monsterhigh.com:80/`, 3);
    if (!buf) throw new Error('Impossible de récupérer fr.monsterhigh.com');
    await fs.writeFile(frPath, buf);
  }

  const frHtml = await fs.readFile(frPath, 'utf8');
  const usHtml = await fs.readFile(usPath, 'utf8').catch(() => '');

  // Priorité absolue : moteur Flash + thème + JS critiques
  const priority = [
    '/assets/en-US/global/swf/shell.swf',
    '/assets/en-US/global/xml/global_config.xml',
    '/assets/en-US/pages/home/home.swf',
    '/assets/en-US/global/swf/fonts.swf',
    '/mattel_cda/xml/3027/feed.xml',
    '/files/scaris_skin_fr.jpg',
    '/files/728x90_mh13story_fr.swf',
    '/misc/jquery.js?x',
    '/misc/drupal.js?x',
    '/sites/all/modules/contrib/swfobject_api/swfobject.js?x',
    '/sites/all/modules/contrib/swfobject_api/swfobject_api.js?x',
    '/sites/all/modules/contrib/swftools/shared/swfobject2/swfobject.js?x',
    '/sites/all/themes/monsterhigh/css/default.css?x',
    '/sites/all/themes/monsterhigh/css/layout.css?x',
    '/sites/all/themes/monsterhigh/css/type.css?x',
    '/sites/all/themes/monsterhigh/css/style.css?x',
    '/sites/all/themes/monsterhigh/css/footer.css?x',
    '/sites/all/themes/monsterhigh/js/ui.js?x',
  ];

  // Ajoute le configURL US si présent dans raw-us-home.html
  const usFeedMatch = usHtml.match(/mattel_cda\\?\/xml\\?\/(\d+)\\?\/feed\.xml/);
  if (usFeedMatch) priority.push(`/mattel_cda/xml/${usFeedMatch[1]}/feed.xml`);

  const allUrls = [...new Set([...priority, ...extractUrlsFromHtml(frHtml)])];
  console.log(`Aspiration parallèle (4 threads) de ${allUrls.length} assets...`);

  const cssFiles = [];
  let ok = 0, miss = 0;

  await runPool(allUrls, 4, async (p) => {
    const r = await fetchFromWayback(p);
    if (r?.status === 'downloaded' || r?.status === 'cached') {
      ok++;
      console.log(`  [OK] ${p} (${r.status}${r.size ? ' ' + r.size + 'o' : ''})`);
      if (p.split('?')[0].endsWith('.css')) cssFiles.push({ rel: p.split('?')[0], dest: r.dest });
    } else {
      miss++;
      console.log(`  [404] ${p}`);
    }
  });

  const cssAssets = new Set();
  for (const { rel, dest } of cssFiles) {
    const css = await fs.readFile(dest, 'utf8');
    for (const u of extractUrlsFromCss(css, rel)) cssAssets.add(u);
  }
  console.log(`\nAspiration de ${cssAssets.size} images/fonts trouvées dans les CSS...`);
  await runPool([...cssAssets], 4, async (p) => {
    const r = await fetchFromWayback(p);
    if (r?.status === 'downloaded' || r?.status === 'cached') {
      ok++;
      console.log(`  [OK] ${p}`);
    } else {
      miss++;
      console.log(`  [404] ${p}`);
    }
  });

  console.log(`\nTerminé ! ${ok} récupérés, ${miss} manquants.`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
