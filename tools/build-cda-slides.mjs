/**
 * build-cda-slides.mjs — Carrousel central CDA de /home (974x340) à partir de VRAIES images Mattel.
 *
 * Les 4 slides d'origine d'avril 2013 (cda_cupid.swf, cda_mh-magazine_issue_02.swf, cda_pro-social.swf,
 * cda_books2013_974x340.swf) sont introuvables (Wayback CDX = aucune capture). Plutôt que d'inventer des
 * bannières, on recadre tel quel 4 visuels officiels Mattel 2011–2013 archivés sur Monster High Wiki :
 * aucun texte, dégradé ni bouton ajouté.
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const FILES_DIR = path.resolve('site/files');
const SRC_DIR = path.resolve('data/cda-sources');
const FEED_PATH = path.resolve('site/mattel_cda/xml/177/feed.xml');
fs.mkdirSync(FILES_DIR, { recursive: true });
fs.mkdirSync(SRC_DIR, { recursive: true });

// mode: 'cover' = remplit 974x340 (recadrage centré, offsetY en px après mise à l'échelle) ; 'fit' = tient en hauteur sur fond noir
const SLIDES = [
  { wiki: 'File:Website - original maximum student line-up.jpg', title: 'Monster High Students', exit: '/bios', mode: 'cover' },
  { wiki: 'File:FreakFab13 - main.jpg', title: 'Freaky Fab 13', exit: '/games', mode: 'fit' },
  { wiki: 'File:Tumblr - 2013 banner.jpg', title: 'Monster High 2013', exit: '/fearbook', mode: 'fit', crop: [28, 120, 790, 426] },
  { wiki: 'File:Website - Scaris horizon.jpg', title: 'Scaris: City of Frights', exit: '/videos', mode: 'cover', offsetY: 120 },
];

const qs = new URLSearchParams({ action: 'query', titles: SLIDES.map(s => s.wiki).join('|'), prop: 'imageinfo', iiprop: 'url', format: 'json' }).toString();
const info = JSON.parse(execFileSync('curl.exe', ['-sL', '-A', 'Mozilla/5.0', `https://monsterhigh.fandom.com/api.php?${qs}`]).toString('utf8'));
const urlByTitle = {};
for (const p of Object.values(info.query?.pages || {})) if (p.imageinfo?.[0]?.url) urlByTitle[p.title] = p.imageinfo[0].url;

const py = `
import sys, json
from PIL import Image
src, out, thumb, cfg = sys.argv[1], sys.argv[2], sys.argv[3], json.loads(sys.argv[4])
im = Image.open(src).convert('RGB')
if cfg.get('crop'):
    im = im.crop(tuple(cfg['crop']))
W, H = 974, 340
if cfg['mode'] == 'cover':
    s = max(W / im.width, H / im.height)
    im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    x = (im.width - W) // 2
    y = cfg.get('offsetY', (im.height - H) // 2)
    im = im.crop((x, y, x + W, y + H))
else:
    s = H / im.height
    im = im.resize((round(im.width * s), H), Image.LANCZOS)
    canvas = Image.new('RGB', (W, H), (0, 0, 0))
    canvas.paste(im, ((W - im.width) // 2, 0))
    im = canvas
im.save(out, format='JPEG', quality=90, subsampling=0, optimize=True)
im.resize((96, 54), Image.LANCZOS).save(thumb, format='JPEG', quality=88, optimize=True)
`;

for (let i = 0; i < SLIDES.length; i++) {
  const s = SLIDES[i];
  const url = urlByTitle[s.wiki];
  if (!url) throw new Error(`Image introuvable sur le wiki : ${s.wiki}`);
  const src = path.join(SRC_DIR, `cda_src_${i + 1}.jpg`);
  if (!fs.existsSync(src) || fs.statSync(src).size < 2000) {
    execFileSync('curl.exe', ['-sL', '-A', 'Mozilla/5.0', '-e', 'https://monsterhigh.fandom.com/', url + '&format=original', '-o', src]);
  }
  if (!fs.readFileSync(src).subarray(0, 3).toString('hex').startsWith('ffd8ff') && !fs.readFileSync(src).subarray(0, 4).toString('hex').startsWith('89504e47')) {
    throw new Error(`Téléchargement invalide (pas une image) : ${s.wiki}`);
  }
  const out = path.join(FILES_DIR, `cda_slide_${i + 1}.jpg`);
  const thumb = path.join(FILES_DIR, `cda_thumb_${i + 1}.jpg`);
  execFileSync('python', ['-c', py, src, out, thumb, JSON.stringify(s)]);
  console.log(`[OK] cda_slide_${i + 1}.jpg ← ${s.wiki} (${Math.round(fs.statSync(out).size / 1024)} Ko)`);
}

// Retire les anciens slides inventés
for (const f of ['cda_cupid.swf', 'cda_mh-magazine_issue_02.swf', 'cda_pro-social.swf', 'cda_books2013_974x340.swf']) {
  fs.rmSync(path.join(FILES_DIR, f), { force: true });
}

// feed.xml : on garde la structure d'origine (.orig) et on pointe les 4 <content> vers les vraies images
let xml = fs.readFileSync(FEED_PATH + '.orig', 'utf8');
xml = xml.replace(/<endDate>[^<]+<\/endDate>/, '<endDate>04/23/2099</endDate>');
xml = xml.replace(/<contentType>swf<\/contentType>/g, '<contentType>image</contentType>');
xml = xml.replace(/<cycleSeconds>1<\/cycleSeconds>/g, '<cycleSeconds>6</cycleSeconds>');
let n = 0;
xml = xml.replace(/<contentURL><!\[CDATA\[[^\]]+\]\]><\/contentURL>/g, () => `<contentURL><![CDATA[http://localhost:2013/files/cda_slide_${++n}.jpg]]></contentURL>`);
n = 0;
xml = xml.replace(/<thumbURL><!\[CDATA\[[^\]]*\]\]><\/thumbURL>/g, () => `<thumbURL><![CDATA[http://localhost:2013/files/cda_thumb_${++n}.jpg]]></thumbURL>`);
n = 0;
xml = xml.replace(/<titleText><text><!\[CDATA\[[\s\S]*?\]\]><\/text>/g, () => `<titleText><text><![CDATA[<h1>${SLIDES[n++]?.title || ''}</h1>]]></text>`);
n = 0;
xml = xml.replace(/<exitURL><!\[CDATA\[(?!http:\/\/www\.hotwheels\.com)[^\]]+\]\]><\/exitURL><exitWindow><!\[CDATA\[[^\]]+\]\]><\/exitWindow>/g,
  () => `<exitURL><![CDATA[http://localhost:2013${SLIDES[n++]?.exit || '/games'}]]></exitURL><exitWindow><![CDATA[_self]]></exitWindow>`);
fs.writeFileSync(FEED_PATH, xml, 'utf8');
console.log('feed.xml mis à jour (4 vraies images Mattel, 6 s).');
