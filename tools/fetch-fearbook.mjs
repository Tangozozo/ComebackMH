/**
 * fetch-fearbook.mjs — Télécharge les 41 vraies doubles-pages du Digital Fearbook Monster High
 * depuis Monster High Wiki dans site/assets/fearbook-pages/ et génère manifest.json ordonné par chapitre.
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const OUT_DIR = path.resolve('site/assets/fearbook-pages');
fs.mkdirSync(OUT_DIR, { recursive: true });

const apiUrl = 'https://monsterhigh.fandom.com/api.php?' + new URLSearchParams({
  action: 'query', format: 'json', list: 'allimages', aiprefix: 'Digital_fearbook_-_', ailimit: '80',
});
const res = JSON.parse(execFileSync('curl.exe', ['-sL', apiUrl], { encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 }));
const imgs = res.query?.allimages || [];

function classify(name) {
  const short = name.replace(/^Digital_fearbook_-_/, '').replace(/\.[^.]+$/, '');
  if (short === 'ToC') return { chapter: 'toc', order: 0 };
  if (short.startsWith('CP')) return { chapter: 'class_photos', order: 100 };
  if (short.startsWith('ML')) return { chapter: 'most_likely', order: 200 };
  if (short.startsWith('SaC')) return { chapter: 'sports_and_clubs', order: 300 };
  if (short.startsWith('AG')) return { chapter: 'autographs', order: 400 };
  return { chapter: 'other', order: 500 };
}

const force = process.argv.includes('--force');
const pages = [];
for (const img of imgs) {
  if (img.name.includes('3X')) continue; // skip badge/promo icon
  const slug = img.name.replace(/^Digital_fearbook_-_/, '').toLowerCase();
  const dest = path.join(OUT_DIR, slug);
  if (force || !fs.existsSync(dest) || fs.statSync(dest).size < 2000) {
    // ?format=original force Fandom à servir le vrai JPEG original (~252 Ko) au lieu du WebP compressé (~144 Ko)
    const origUrl = img.url.includes('?') ? `${img.url}&format=original` : `${img.url}?format=original`;
    execFileSync('curl.exe', [
      '-sL', '-A', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      '-H', 'Accept: image/jpeg,image/png,*/*',
      '-e', 'https://monsterhigh.fandom.com/', origUrl, '-o', dest,
    ], { stdio: 'pipe' });
  }
  const meta = classify(img.name);
  pages.push({
    file: `/assets/fearbook-pages/${slug}`,
    chapter: meta.chapter,
    sortKey: `${String(meta.order).padStart(3, '0')}_${slug}`,
  });
}

pages.sort((a, b) => a.sortKey.localeCompare(b.sortKey));
const chapters = {};
pages.forEach((p, idx) => {
  if (chapters[p.chapter] === undefined) chapters[p.chapter] = idx;
});

fs.writeFileSync(
  path.join(OUT_DIR, 'manifest.json'),
  JSON.stringify({ total: pages.length, chapters, pages: pages.map(({ file, chapter }) => ({ file, chapter })) }, null, 2),
  'utf8'
);
console.log('Fearbook manifest ready:', { total: pages.length, chapters });
