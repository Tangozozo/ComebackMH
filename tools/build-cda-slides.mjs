/**
 * build-cda-slides.mjs — Génère les 4 vrais slides Flash 9 (974x340) + vignettes 96x54
 * du carrousel central CDA (/home -> cda_si.swf -> /mattel_cda/xml/177/feed.xml).
 *
 * Slides officiels d'avril 2013 (issus du feed.xml d'origine) :
 *   1. cda_cupid.swf                 — Love Lessons With C.A. Cupid (/bios/cupid)
 *   2. cda_mh-magazine_issue_02.swf  — Haunt Off the Press (/fearbook)
 *   3. cda_pro-social.swf            — Party with a Purpose — Boo-Lu (/lounge)
 *   4. cda_books2013_974x340.swf     — A Spellbinding Read! Rochelle/Robecca/Venus (/academics)
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { execFileSync } from 'node:child_process';
import { findChrome } from './render-bio-hd.mjs';

const FILES_DIR = path.resolve('site/files');
const ART_DIR = path.resolve('site/assets/bio-art');
const FEED_PATH = path.resolve('site/mattel_cda/xml/177/feed.xml');
const HOT_FONT = path.resolve('site/sites/all/themes/monsterhigh/css/fonts/houseofterror-webfont.ttf');

fs.mkdirSync(FILES_DIR, { recursive: true });
fs.mkdirSync(ART_DIR, { recursive: true });

// Sauvegarde intacte du feed.xml d'origine avant patch local
if (fs.existsSync(FEED_PATH) && !fs.existsSync(FEED_PATH + '.orig')) {
  fs.copyFileSync(FEED_PATH, FEED_PATH + '.orig');
}

// Télécharge Boo-Lu Cerone (official 2013 Website artwork) si absent
const booluPath = path.join(ART_DIR, 'boolu_char.img');
if (!fs.existsSync(booluPath)) {
  execFileSync('curl.exe', [
    '-sL',
    '-A', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    '-e', 'https://monsterhigh.fandom.com/',
    'https://static.wikia.nocookie.net/monsterhigh/images/9/90/Website_-_BOO-Lu_profile.jpg/revision/latest?cb=20131102171437',
    '-o', booluPath,
  ]);
}

function toDataUri(p) {
  if (!fs.existsSync(p)) return '';
  const b = fs.readFileSync(p);
  const h = b.subarray(0, 4).toString('hex');
  const mime = h === '89504e47' ? 'image/png' : h === '52494646' ? 'image/webp' : 'image/jpeg';
  return `data:${mime};base64,${b.toString('base64')}`;
}

const hotFontUri = fs.existsSync(HOT_FONT) ? `data:font/ttf;base64,${fs.readFileSync(HOT_FONT).toString('base64')}` : '';

// Minimal Flash 9 SWF wrapper (974x340) embedding a baseline JPEG via Tag 21 DefineBitsJPEG2
class BitWriter {
  constructor() { this.bytes = []; this.cur = 0; this.bits = 0; }
  writeBits(val, n) {
    for (let i = n - 1; i >= 0; i--) {
      this.cur = (this.cur << 1) | ((val >>> i) & 1);
      if (++this.bits === 8) { this.bytes.push(this.cur); this.cur = 0; this.bits = 0; }
    }
  }
  writeSBits(val, n) { this.writeBits(val & ((1 << n) - 1), n); }
  toBuffer() { if (this.bits) { this.bytes.push(this.cur << (8 - this.bits)); this.cur = 0; this.bits = 0; } return Buffer.from(this.bytes); }
}
function sbits(...vals) {
  let m = 1;
  for (const v of vals) {
    let b = v > 0 ? Math.floor(Math.log2(v)) + 2 : v === -1 ? 2 : Math.floor(Math.log2(-v - 1 || 1)) + 2;
    if (b > m) m = b;
  }
  return m;
}
function encodeRect(xmin, xmax, ymin, ymax) {
  const bw = new BitWriter(), n = sbits(xmin, xmax, ymin, ymax);
  bw.writeBits(n, 5); bw.writeSBits(xmin, n); bw.writeSBits(xmax, n); bw.writeSBits(ymin, n); bw.writeSBits(ymax, n);
  return bw.toBuffer();
}
function encodeMatrix({ scaleX = 1, scaleY = 1, tx = 0, ty = 0 }) {
  const bw = new BitWriter();
  const hasScale = scaleX !== 1 || scaleY !== 1;
  bw.writeBits(hasScale ? 1 : 0, 1);
  if (hasScale) {
    const sx = Math.round(scaleX * 65536), sy = Math.round(scaleY * 65536), n = sbits(sx, sy);
    bw.writeBits(n, 5); bw.writeSBits(sx, n); bw.writeSBits(sy, n);
  }
  bw.writeBits(0, 1);
  const txT = Math.round(tx * 20), tyT = Math.round(ty * 20);
  if (!txT && !tyT) bw.writeBits(0, 5);
  else { const n = sbits(txT, tyT); bw.writeBits(n, 5); bw.writeSBits(txT, n); bw.writeSBits(tyT, n); }
  return bw.toBuffer();
}
function makeTag(code, payload) {
  if (payload.length < 0x3f && code !== 21) {
    const h = Buffer.alloc(2); h.writeUInt16LE((code << 6) | payload.length, 0); return Buffer.concat([h, payload]);
  }
  const h = Buffer.alloc(6); h.writeUInt16LE((code << 6) | 0x3f, 0); h.writeUInt32LE(payload.length, 2); return Buffer.concat([h, payload]);
}
function buildSimpleJpegSwf(jpgBuf, width, height) {
  const wT = width * 20, hT = height * 20;
  // FileAttributes (Tag 69): ActionScript3=1 (0x08) | UseNetwork=1 (0x01) = 0x09 -> MovieClip AVM2 natif
  const fileAttrs = makeTag(69, Buffer.from([0x09, 0x00, 0x00, 0x00]));
  const bgTag = makeTag(9, Buffer.from([0x00, 0x00, 0x00]));
  const id1 = Buffer.alloc(2); id1.writeUInt16LE(1, 0);
  const bmpTag = makeTag(21, Buffer.concat([id1, jpgBuf]));

  // DefineShape (id=2) drawing bitmap 1 at 1:1
  const id2 = Buffer.alloc(2); id2.writeUInt16LE(2, 0);
  const fillHdr = Buffer.alloc(4); fillHdr[0] = 1; fillHdr[1] = 0x41; fillHdr.writeUInt16LE(1, 2);
  const bw = new BitWriter();
  bw.writeBits(1, 4); bw.writeBits(0, 4);
  bw.writeBits(0, 1); bw.writeBits(0, 1); bw.writeBits(0, 1); bw.writeBits(0, 1); bw.writeBits(1, 1); bw.writeBits(1, 1);
  bw.writeBits(0, 5); bw.writeBits(1, 1);
  const edge = (v, d) => {
    const n = Math.max(2, sbits(d));
    bw.writeBits(1, 1); bw.writeBits(1, 1); bw.writeBits(n - 2, 4); bw.writeBits(0, 1); bw.writeBits(v ? 1 : 0, 1); bw.writeSBits(d, n);
  };
  edge(false, wT); edge(true, hT); edge(false, -wT); edge(true, -hT);
  bw.writeBits(0, 6);
  const shapeTag = makeTag(2, Buffer.concat([id2, encodeRect(0, wT, 0, hT), fillHdr, encodeMatrix({ scaleX: 20, scaleY: 20 }), Buffer.from([0]), bw.toBuffer()]));

  const placeHdr = Buffer.alloc(5); placeHdr[0] = 0x06; placeHdr.writeUInt16LE(1, 1); placeHdr.writeUInt16LE(2, 3);
  const placeTag = makeTag(26, Buffer.concat([placeHdr, encodeMatrix({})]));
  const showTag = makeTag(1, Buffer.alloc(0));
  const endTag = makeTag(0, Buffer.alloc(0));

  const fpsFrames = Buffer.from([0x00, 0x18, 0x01, 0x00]); // 24 fps, 1 frame
  const body = Buffer.concat([encodeRect(0, wT, 0, hT), fpsFrames, fileAttrs, bgTag, bmpTag, shapeTag, placeTag, showTag, endTag]);
  const z = zlib.deflateSync(body);
  const hdr = Buffer.alloc(8);
  hdr.write('CWS', 0, 'ascii');
  hdr[3] = 9;
  hdr.writeUInt32LE(8 + body.length, 4);
  return Buffer.concat([hdr, z]);
}

const SLIDES = [
  {
    swf: 'cda_cupid.swf',
    thumb: 'cda_thumb_1.jpg',
    bg: 'radial-gradient(circle at 28% 45%, #ec008c 0%, #5c0038 52%, #12040e 100%)',
    pattern: 'repeating-linear-gradient(-35deg, rgba(255,255,255,0.06) 0 18px, transparent 18px 36px)',
    kicker: 'MONSTER HIGH RADIO · ON AIR',
    title: 'LOVE LESSONS WITH C.A. CUPID',
    sub: "Monster High's relationship expert reveals her freaky-fab new assignment!",
    cta: 'MEET C.A. CUPID',
    accent: '#ec008c',
    chars: [{ file: 'cupid_char.img', left: 30, top: 8, height: 326 }],
    skullette: 'cupid_skullette.png',
    exitUrl: '/bios/cupid',
  },
  {
    swf: 'cda_mh-magazine_issue_02.swf',
    thumb: 'cda_thumb_2.jpg',
    bg: 'linear-gradient(125deg, #00a8e1 0%, #1a1038 55%, #0d0614 100%)',
    pattern: 'repeating-linear-gradient(45deg, rgba(236,0,140,0.12) 0 22px, transparent 22px 44px)',
    kicker: 'NEW ISSUE #02 · MONSTER HIGH MAGAZINE',
    title: 'HAUNT OFF THE PRESS!',
    sub: 'Ghoul-La-La! Exclusive interviews, fearbook snapshots & scary-cool style.',
    cta: 'OPEN FEARBOOK',
    accent: '#00aeef',
    chars: [
      { file: 'frankie_char.img', left: -24, top: 10, height: 325 },
      { file: 'draculaura_char.img', left: 108, top: 14, height: 320 },
    ],
    skullette: 'frankie_skullette.png',
    exitUrl: '/fearbook',
  },
  {
    swf: 'cda_pro-social.swf',
    thumb: 'cda_thumb_3.jpg',
    bg: 'linear-gradient(125deg, #6e18b8 0%, #ec008c 55%, #16051e 100%)',
    pattern: 'repeating-linear-gradient(-30deg, rgba(255,255,255,0.08) 0 16px, transparent 16px 32px)',
    kicker: 'GHOULS HELPING GHOULS · SKULLERSHIP',
    title: 'PARTY WITH A PURPOSE',
    sub: 'Our newest ghoul Boo-Lu shows you howl to gHost a Philanthro-party!',
    cta: 'VISIT STUDENT LOUNGE',
    accent: '#ff3aa8',
    chars: [
      { file: 'boolu_char.img', left: 52, top: 10, height: 325 },
    ],
    skullette: 'draculaura_skullette.png',
    exitUrl: '/lounge',
  },
  {
    swf: 'cda_books2013_974x340.swf',
    thumb: 'cda_thumb_4.jpg',
    bg: 'linear-gradient(125deg, #0c2620 0%, #3a124c 52%, #120618 100%)',
    pattern: 'repeating-linear-gradient(35deg, rgba(118,214,24,0.09) 0 20px, transparent 20px 40px)',
    kicker: 'OFFICIAL MONSTER HIGH NOVEL SERIES',
    title: 'A SPELLBINDING READ!',
    sub: 'Follow Rochelle, Robecca & Venus in "Ghoulfriends Just Want to Have Fun!"',
    cta: 'EXPLORE ACADEMICS',
    accent: '#76d618',
    chars: [
      { file: 'rochelle_char.img', left: -28, top: 14, height: 320 },
      { file: 'robecca_char.img', left: 72, top: 8, height: 328 },
      { file: 'venus_char.img', left: 168, top: 16, height: 318 },
    ],
    skullette: 'robecca_skullette.png',
    exitUrl: '/academics',
  },
];

const chrome = findChrome();

for (let i = 0; i < SLIDES.length; i++) {
  const s = SLIDES[i];
  const charItems = s.chars.map((c, idx) => ({
    id: `c${idx}`,
    uri: toDataUri(path.join(ART_DIR, c.file)),
    left: c.left, top: c.top, height: c.height,
  }));
  const skUri = toDataUri(path.join(ART_DIR, s.skullette));

  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
    ${hotFontUri ? `@font-face { font-family: 'HouseofTerrorRegular'; src: url('${hotFontUri}') format('truetype'); }` : ''}
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { width: 974px; height: 340px; overflow: hidden; background: #000; }
    .slide { position: relative; width: 974px; height: 340px; background: ${s.bg}; overflow: hidden; }
    .pat { position: absolute; inset: 0; background-image: ${s.pattern}; }
    .vignette { position: absolute; inset: 0; background: linear-gradient(90deg, rgba(0,0,0,0) 0%, rgba(0,0,0,0.22) 38%, rgba(0,0,0,0.72) 72%, rgba(0,0,0,0.88) 100%); }
    .char-cv { position: absolute; z-index: 4; }
    .copy { position: absolute; left: 416px; top: 36px; width: 416px; z-index: 6; }
    .kicker {
      display: inline-block; padding: 4px 12px; background: ${s.accent}; color: #fff;
      font: 700 12px 'Trebuchet MS', Arial, sans-serif; letter-spacing: 1.4px;
      border: 2px solid #fff; transform: rotate(-1.5deg); margin-bottom: 10px;
    }
    h1 {
      font-family: 'HouseofTerrorRegular', Impact, sans-serif; font-weight: normal;
      font-size: 40px; line-height: 1.0; color: #ffffff;
      text-shadow: 3px 3px 0 #000, -1px -1px 0 #000, 0 0 18px ${s.accent};
      margin-bottom: 10px;
    }
    p {
      font: 700 14.5px/1.35 'Candara', 'Trebuchet MS', sans-serif; color: #f2f2f2;
      text-shadow: 1px 1px 2px #000; margin-bottom: 16px; max-width: 400px;
    }
    .cta {
      display: inline-block; padding: 8px 22px; background: #ec008c; color: #fff;
      font-family: 'HouseofTerrorRegular', Impact, sans-serif; font-size: 22px; letter-spacing: 0.8px;
      border: 2px solid #fff; box-shadow: 0 3px 0 #000;
    }
    .sk { position: absolute; left: 790px; top: 18px; width: 58px; height: 58px; z-index: 7; opacity: 0.92; }
  </style></head><body>
  <div class="slide">
    <div class="pat"></div>
    <div class="vignette"></div>
    ${charItems.map(c => `<canvas class="char-cv" id="${c.id}" width="320" height="${c.height}" style="left:${c.left}px;top:${c.top}px;width:320px;height:${c.height}px"></canvas>`).join('')}
    ${skUri ? `<img class="sk" src="${skUri}">` : ''}
    <div class="copy">
      <div class="kicker">${s.kicker}</div>
      <h1>${s.title}</h1>
      <p>${s.sub}</p>
      <div class="cta">${s.cta} &raquo;</div>
    </div>
  </div>
  <script>
  const items = ${JSON.stringify(charItems)};
  Promise.all(items.map(it => new Promise(res => {
    const cv = document.getElementById(it.id);
    if (!cv || !it.uri) return res();
    const img = new Image();
    img.onload = () => {
      const nw = img.width, nh = img.height;
      const nat = document.createElement('canvas'); nat.width = nw; nat.height = nh;
      const nctx = nat.getContext('2d'); nctx.drawImage(img, 0, 0);
      const im = nctx.getImageData(0, 0, nw, nh), d = im.data;
      const bg = new Uint8Array(nw * nh), st = [];
      const isBg = p => d[p+3] < 20 || (d[p] > 235 && d[p+1] > 235 && d[p+2] > 235);
      for (let x = 0; x < nw; x++) st.push(x, (nh-1)*nw+x);
      for (let y = 0; y < nh; y++) st.push(y*nw, y*nw+nw-1);
      while (st.length) {
        const idx = st.pop(); if (bg[idx]) continue;
        const p = idx*4; if (!isBg(p)) continue;
        bg[idx] = 1; d[p+3] = 0;
        const x = idx % nw, y = (idx / nw) | 0;
        if (x > 0 && !bg[idx-1]) st.push(idx-1);
        if (x < nw-1 && !bg[idx+1]) st.push(idx+1);
        if (y > 0 && !bg[idx-nw]) st.push(idx-nw);
        if (y < nh-1 && !bg[idx+nw]) st.push(idx+nw);
      }
      nctx.putImageData(im, 0, 0);
      const ctx = cv.getContext('2d');
      const sc = Math.min((cv.width - 12) / nw, (cv.height - 12) / nh);
      const dw = Math.round(nw * sc), dh = Math.round(nh * sc);
      const dx = Math.round((cv.width - dw) / 2), dy = Math.round((cv.height - dh) / 2);
      // White sticker halo
      const sil = document.createElement('canvas'); sil.width = cv.width; sil.height = cv.height;
      const sctx = sil.getContext('2d'); sctx.drawImage(nat, dx, dy, dw, dh);
      sctx.globalCompositeOperation = 'source-in'; sctx.fillStyle = '#fff'; sctx.fillRect(0, 0, cv.width, cv.height);
      for (let a = 0; a < 12; a++) {
        const r = (a / 12) * Math.PI * 2;
        ctx.drawImage(sil, Math.round(Math.cos(r)*4), Math.round(Math.sin(r)*4));
      }
      ctx.drawImage(nat, dx, dy, dw, dh);
      res();
    };
    img.onerror = () => res();
    img.src = it.uri;
  }))).then(() => { document.body.dataset.ready = '1'; });
  </script></body></html>`;

  const tmpHtml = path.join(FILES_DIR, `_tmp_cda_${i}.html`);
  const tmpPng = path.join(FILES_DIR, `_tmp_cda_${i}.png`);
  fs.writeFileSync(tmpHtml, html, 'utf8');
  execFileSync(chrome, [
    '--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
    '--window-size=974,340', '--force-device-scale-factor=1',
    '--virtual-time-budget=2500', `--screenshot=${tmpPng}`,
    'file:///' + tmpHtml.replace(/\\/g, '/'),
  ], { stdio: 'pipe' });

  // Convert PNG -> baseline JPEG (974x340) + 96x54 thumb via Python Pillow
  const py = `
import sys
from PIL import Image
im = Image.open(sys.argv[1]).convert('RGB')
im.save(sys.argv[2], format='JPEG', quality=88, subsampling=0, optimize=True)
im.resize((96, 54), Image.LANCZOS).save(sys.argv[3], format='JPEG', quality=85, optimize=True)
`;
  const jpgOut = path.join(FILES_DIR, `cda_slide_${i + 1}.jpg`);
  const thumbOut = path.join(FILES_DIR, s.thumb);
  execFileSync('python', ['-c', py, tmpPng, jpgOut, thumbOut]);

  const swfBuf = buildSimpleJpegSwf(fs.readFileSync(jpgOut), 974, 340);
  const swfOut = path.join(FILES_DIR, s.swf);
  fs.writeFileSync(swfOut, swfBuf);
  fs.rmSync(tmpHtml, { force: true });
  fs.rmSync(tmpPng, { force: true });
  console.log(`[OK] cda_slide_${i + 1}.jpg (${Math.round(fs.statSync(jpgOut).size / 1024)} KB) + ${s.swf} (${Math.round(swfBuf.length / 1024)} KB) + thumb=${Math.round(fs.statSync(thumbOut).size / 1024)} KB`);
}

// Patch site/mattel_cda/xml/177/feed.xml : contentType=image (.jpg natif getContentAsBitmap), 974x340, cycleSeconds=6, vraies thumbs & routes locales
let xml = fs.readFileSync(FEED_PATH + '.orig', 'utf8');
xml = xml.replace(/<endDate>[^<]+<\/endDate>/, '<endDate>04/23/2099</endDate>');
xml = xml.replace(/<contentType>swf<\/contentType>/g, '<contentType>image</contentType>');
let slideIdx = 0;
xml = xml.replace(/<contentURL><!\[CDATA\[[^\]]+\]\]><\/contentURL>/g, () => {
  slideIdx++;
  return `<contentURL><![CDATA[http://localhost:2013/files/cda_slide_${slideIdx}.jpg]]></contentURL>`;
});
xml = xml.replace(/<width><!\[CDATA\[640\]\]><\/width><height><!\[CDATA\[360\]\]><\/height>/g, '<width><![CDATA[974]]></width><height><![CDATA[340]]></height>');
xml = xml.replace(/<cycleSeconds>1<\/cycleSeconds>/g, '<cycleSeconds>6</cycleSeconds>');
let thumbIdx = 0;
xml = xml.replace(/<thumbURL><!\[CDATA\[http:\/\/localhost:2013\/\]\]><\/thumbURL>/g, () => {
  thumbIdx++;
  return `<thumbURL><![CDATA[http://localhost:2013/files/cda_thumb_${thumbIdx}.jpg]]></thumbURL>`;
});
const exits = ['/bios/cupid', '/fearbook', '/lounge', '/academics'];
let exitIdx = 0;
xml = xml.replace(/<exitURL><!\[CDATA\[(?!http:\/\/www\.hotwheels\.com)[^\]]+\]\]><\/exitURL><exitWindow><!\[CDATA\[[^\]]+\]\]><\/exitWindow>/g, () => {
  const target = exits[exitIdx++] || '/games';
  return `<exitURL><![CDATA[http://localhost:2013${target}]]></exitURL><exitWindow><![CDATA[_self]]></exitWindow>`;
});
xml = xml.replace(/<textAreaStyle><active><!\[CDATA\[true\]\]><\/active>/, '<textAreaStyle><active><![CDATA[false]]></active>');
fs.writeFileSync(FEED_PATH, xml, 'utf8');
console.log('Updated site/mattel_cda/xml/177/feed.xml (4 JPEG slides 974x340, 4 thumbs, 6s cycle, local routes).');
