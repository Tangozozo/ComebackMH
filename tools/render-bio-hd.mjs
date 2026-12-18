/**
 * render-bio-hd.mjs — Rend n'importe quelle fiche étudiante Monster High G1 en PNG 2x (1948x1688)
 * avec cahier à spirales montant derrière les onglets bleus (y=76), motif signature du personnage,
 * textes nets 2x, détourage automatique + contour sticker blanc des artworks HD officiels.
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { BIOS_CATALOG } from './bios-catalog.mjs';

const CHROME_CANDIDATES = [
  path.join(process.env.LOCALAPPDATA || '', 'ms-playwright', 'chromium-1255', 'chrome-win64', 'chrome.exe'),
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
];

export function findChrome() {
  for (const p of CHROME_CANDIDATES) {
    if (p && fs.existsSync(p)) return p;
  }
  const pwDir = path.join(process.env.LOCALAPPDATA || '', 'ms-playwright');
  if (fs.existsSync(pwDir)) {
    for (const d of fs.readdirSync(pwDir)) {
      const c = path.join(pwDir, d, 'chrome-win64', 'chrome.exe');
      if (fs.existsSync(c)) return c;
    }
  }
  throw new Error('Aucun binaire Chromium/Edge trouvé pour le rendu HD.');
}

function toDataUri(filePath) {
  const buf = fs.readFileSync(filePath);
  const magic = buf.subarray(0, 4).toString('hex');
  const mime = magic === '89504e47' ? 'image/png'
    : magic === '52494646' ? 'image/webp'
    : 'image/jpeg';
  return `data:${mime};base64,${buf.toString('base64')}`;
}

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function leftPatternCss(pattern, c1, c2) {
  switch (pattern) {
    case 'stripes':
      return `background-color: ${c2};
        background-image: repeating-linear-gradient(-32deg, ${c1} 0 18px, ${c2} 18px 36px, rgba(255,255,255,0.85) 36px 40px, ${c2} 40px 56px);`;
    case 'diamond':
      return `background-color: ${c2};
        background-image:
          repeating-linear-gradient(45deg, ${c1}cc 0 16px, transparent 16px 44px),
          repeating-linear-gradient(-45deg, ${c1}cc 0 16px, transparent 16px 44px),
          repeating-linear-gradient(45deg, transparent 0 20px, rgba(255,255,255,0.6) 20px 23px, transparent 23px 44px);`;
    case 'bubbles':
      return `background-color: ${c2};
        background-image:
          radial-gradient(circle at 24px 24px, ${c1} 0 14px, transparent 15px),
          radial-gradient(circle at 60px 60px, rgba(255,255,255,0.45) 0 10px, transparent 11px),
          linear-gradient(180deg, ${c1}88, ${c2});
        background-size: 76px 76px, 76px 76px, 100% 100%;`;
    case 'scales':
      return `background-color: ${c2};
        background-image:
          radial-gradient(circle at 100% 150%, ${c1} 24%, ${c2} 25%, ${c2} 28%, ${c1} 29%, ${c1} 36%, ${c2} 36%, ${c2} 40%, transparent 40%),
          radial-gradient(circle at 0 150%, ${c1} 24%, ${c2} 25%, ${c2} 28%, ${c1} 29%, ${c1} 36%, ${c2} 36%, ${c2} 40%, transparent 40%),
          radial-gradient(circle at 50% 100%, ${c2} 10%, ${c1} 11%, ${c1} 23%, ${c2} 24%, ${c2} 30%, ${c1} 31%, ${c1} 43%, ${c2} 44%, ${c2} 50%, ${c1} 51%, ${c1} 63%, ${c2} 64%, ${c2} 71%, transparent 71%);
        background-size: 46px 24px;`;
    case 'chains':
      return `background-color: ${c2};
        background-image:
          repeating-linear-gradient(60deg, ${c1}aa 0 12px, transparent 12px 34px),
          repeating-linear-gradient(-60deg, rgba(255,255,255,0.35) 0 6px, transparent 6px 28px);`;
    case 'plaid':
    default:
      return `background-color: ${c2};
        background-image:
          repeating-linear-gradient(45deg, ${c1}dd 0 18px, transparent 18px 54px),
          repeating-linear-gradient(-45deg, ${c1}b8 0 18px, transparent 18px 54px),
          repeating-linear-gradient(45deg, transparent 0 24px, rgba(255,255,255,0.9) 24px 29px, transparent 29px 54px),
          repeating-linear-gradient(-45deg, transparent 0 24px, rgba(255,255,255,0.9) 24px 29px, transparent 29px 54px);`;
  }
}

function stickerSvg(type, accent) {
  if (type === 'star') {
    return `<svg class="header-sticker" viewBox="0 0 90 90">
      <polygon points="45,8 55,33 82,35 61,52 68,78 45,64 22,78 29,52 8,35 35,33"
               fill="${accent}" stroke="#111" stroke-width="3" stroke-linejoin="round"/>
    </svg>`;
  }
  if (type === 'bolt') {
    return `<svg class="header-sticker" viewBox="0 0 90 90">
      <polygon points="52,8 18,48 42,48 30,82 72,38 48,38"
               fill="${accent}" stroke="#111" stroke-width="3" stroke-linejoin="round"/>
    </svg>`;
  }
  return `<svg class="header-sticker" viewBox="0 0 90 90">
    <g transform="rotate(8 45 45)">
      <path d="M45 24 C34 8 10 14 10 34 C10 56 45 78 45 78 C45 78 80 56 80 34 C80 14 56 8 45 24 Z"
            fill="${accent}" stroke="#111111" stroke-width="3" stroke-linejoin="round"/>
      <path d="M28 17 L60 66" stroke="#111" stroke-width="2.5"/>
      <path d="M26 26 L36 22 M32 36 L42 32 M38 46 L48 42 M44 56 L54 52" stroke="#111" stroke-width="2.4" stroke-linecap="round"/>
    </g>
  </svg>`;
}

const HOT_FONT_PATH = path.resolve('site/sites/all/themes/monsterhigh/css/fonts/houseofterror-webfont.ttf');
let cachedHotFontUri = null;
function getHouseOfTerrorUri() {
  if (cachedHotFontUri !== null) return cachedHotFontUri;
  cachedHotFontUri = fs.existsSync(HOT_FONT_PATH)
    ? `data:font/ttf;base64,${fs.readFileSync(HOT_FONT_PATH).toString('base64')}`
    : '';
  return cachedHotFontUri;
}

function buildHtml(bio, charDataUri, petDataUri) {
  const hotFontUri = getHouseOfTerrorUri();
  const showHeaderSticker = bio.name.length <= 14;
  const titleSize = bio.name.length > 20 ? 21 : bio.name.length > 16 ? 23 : 26;
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<style>
  ${hotFontUri ? `@font-face { font-family: 'HouseofTerrorRegular'; src: url('${hotFontUri}') format('truetype'); font-weight: normal; font-style: normal; }` : ''}
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 974px;
    height: 844px;
    overflow: hidden;
    background: transparent;
    -webkit-font-smoothing: antialiased;
    text-rendering: geometricPrecision;
  }
  .stage { position: relative; width: 974px; height: 844px; }
  .notebook-bg {
    position: absolute; left: 0; top: 76px; width: 974px; height: 768px;
    background: #ffffff;
    clip-path: polygon(
      0% 0%, 100% 0%, 99.6% 96%, 98.4% 98.5%, 94% 99.8%, 88% 98.6%, 80% 99.6%,
      71% 98.4%, 63% 99.4%, 55% 98.2%, 47% 99.5%, 39% 98.3%, 31% 99.4%,
      24% 98.5%, 17% 99.6%, 9% 98.4%, 2% 99.5%, 0% 97.5%
    );
    overflow: hidden;
  }
  .ruled-lines {
    position: absolute; inset: -120px -80px; transform: rotate(-4.2deg);
    background: repeating-linear-gradient(
      to bottom, transparent 0px, transparent 23px,
      rgba(180, 195, 205, 0.34) 23px, rgba(180, 195, 205, 0.34) 24.5px
    );
  }
  .left-strip {
    position: absolute; left: 0; top: 0; width: 248px; height: 768px;
    ${leftPatternCss(bio.pattern, bio.accent, bio.accent2)}
    clip-path: polygon(0 0, 86% 0, 100% 100%, 0 100%);
  }
  .accent-ribbon {
    position: absolute; left: 148px; top: 0; width: 118px; height: 768px;
    background: ${bio.accent};
    clip-path: polygon(0 0, 48% 0, 100% 100%, 34% 100%);
  }
  .spiral-seam { position: absolute; left: 162px; top: 0; width: 130px; height: 768px; pointer-events: none; }
  .watermark-svg { position: absolute; inset: 0; pointer-events: none; }
  #charCanvas { position: absolute; left: 10px; top: 196px; width: 262px; height: 626px; z-index: 5; }
  .pet-circle {
    position: absolute; left: 562px; top: 224px; width: 88px; height: 88px;
    border-radius: 50%; background: ${bio.accent}; z-index: 4;
  }
  #petCanvas { position: absolute; left: 556px; top: 200px; width: 108px; height: 122px; z-index: 6; }
  .col-center { position: absolute; left: 315px; top: 242px; width: 248px; z-index: 6; }
  .col-right-top { position: absolute; left: 682px; top: 242px; width: 236px; z-index: 6; }
  .col-right-mid { position: absolute; left: 576px; top: 656px; width: 348px; z-index: 6; }
  .title-main {
    font-family: 'HouseofTerrorRegular', 'Franklin Gothic Demi Cond', 'Arial Narrow', Impact, sans-serif;
    font-size: ${titleSize}px; font-weight: normal; line-height: 1.05; letter-spacing: 0.2px;
    color: #000000; margin-bottom: 3px;
  }
  .subtitle {
    font-family: 'Candara', 'Trebuchet MS', sans-serif;
    font-size: 13.0px; font-weight: 700; line-height: 1.24; color: #111111; margin-bottom: 8px;
  }
  h2 {
    font-family: 'HouseofTerrorRegular', 'Franklin Gothic Demi Cond', 'Arial Narrow', Impact, sans-serif;
    font-size: 21px; font-weight: normal; line-height: 1.08; color: #000000;
    margin-top: 8px; margin-bottom: 2px; letter-spacing: 0.2px; white-space: nowrap;
  }
  p {
    font-family: 'Candara', 'Trebuchet MS', sans-serif;
    font-size: 12.2px; font-weight: 700; line-height: 1.22; color: #111111;
  }
  .skullette { position: absolute; left: 263px; top: 244px; width: 44px; height: 44px; z-index: 7; }
  .header-sticker { position: absolute; left: 504px; top: 222px; width: 46px; height: 46px; z-index: 7; }
  .bolt-sticker { position: absolute; left: 266px; top: 666px; width: 40px; height: 60px; z-index: 7; }
</style>
</head>
<body>
<div class="stage">
  <div class="notebook-bg">
    <div class="ruled-lines"></div>
    <div class="left-strip"></div>
    <div class="accent-ribbon"></div>

    <svg style="position:absolute;left:0;top:630px;width:240px;height:140px;z-index:3" viewBox="0 0 240 140">
      <polygon points="34,74 42,96 66,96 47,110 54,132 34,118 14,132 21,110 2,96 26,96" fill="${bio.accent}"/>
      <polygon points="108,82 115,100 134,100 119,111 124,130 108,119 92,130 97,111 82,100 101,100" fill="#ffffff"/>
      <polygon points="62,24 67,37 81,37 70,45 74,58 62,50 50,58 54,45 43,37 57,37" fill="#ffffff" opacity="0.9"/>
    </svg>

    <svg class="spiral-seam" viewBox="0 0 130 768" preserveAspectRatio="none">
      <path d="M 38,0 L 130,0 L 130,768 L 106,768 L 99,732 L 104,696 L 94,658 L 98,620 L 89,582 L 94,544 L 84,506 L 89,468 L 79,430 L 84,392 L 74,354 L 79,316 L 69,278 L 74,240 L 64,202 L 69,164 L 58,126 L 63,88 L 52,50 L 56,18 Z" fill="#ffffff"/>
      <g>
        ${Array.from({ length: 24 }, (_, i) => {
          const y = 30 + i * 31;
          const x = 44 + (i * 2.55);
          return `<circle cx="${x.toFixed(1)}" cy="${y}" r="6.5" fill="#7c98a8" opacity="0.55"/><circle cx="${(x + 2).toFixed(1)}" cy="${y}" r="5.5" fill="#ffffff"/>`;
        }).join('')}
      </g>
      <path d="M 68,20 L 122,740" stroke="#9aa7b0" stroke-width="1.2" stroke-dasharray="6,5" fill="none" opacity="0.65"/>
    </svg>

    <svg class="watermark-svg" viewBox="0 0 974 768">
      <g transform="translate(595, 290) rotate(-10) scale(1.65)" opacity="0.13">
        <path d="M40 16 C30 0 6 6 6 26 C6 46 40 68 40 68 C40 68 74 46 74 26 C74 6 50 0 40 16 Z" fill="${bio.accent}" stroke="#111" stroke-width="2"/>
      </g>
      <g transform="translate(760, 480) rotate(8) scale(1.5)" opacity="0.11">
        <polygon points="36,4 10,44 28,44 18,82 54,36 34,36" fill="${bio.accent}"/>
      </g>
      <path d="M 885,560 Q 920,655 942,760" stroke="#aeb8bf" stroke-width="1.4" fill="none" opacity="0.65"/>
      ${Array.from({ length: 12 }, (_, i) => {
        const y = 570 + i * 16;
        const x = 889 + i * 4.5;
        return `<line x1="${x - 7}" y1="${y + 3}" x2="${x + 7}" y2="${y - 3}" stroke="#aeb8bf" stroke-width="1.3" opacity="0.65"/>`;
      }).join('')}
    </svg>
  </div>

  <canvas id="charCanvas" width="524" height="1252"></canvas>

  <div class="pet-circle"></div>
  ${petDataUri
    ? '<canvas id="petCanvas" width="216" height="244"></canvas>'
    : `<svg style="position:absolute;left:574px;top:236px;width:64px;height:64px;z-index:6" viewBox="0 0 64 64">
        <ellipse cx="32" cy="29" rx="18" ry="15" fill="#ffffff" stroke="#111" stroke-width="2.6"/>
        <rect x="20" y="38" width="24" height="10" rx="4" fill="#ffffff" stroke="#111" stroke-width="2.6"/>
        <circle cx="24" cy="28" r="4.5" fill="#111"/><circle cx="40" cy="28" r="4.5" fill="#111"/>
        <polygon points="32,31 29.5,36 34.5,36" fill="#111"/>
      </svg>`}

  <svg class="skullette" viewBox="0 0 64 64">
    <circle cx="32" cy="32" r="29" fill="${bio.accent}" stroke="#111" stroke-width="2"/>
    <ellipse cx="32" cy="30" rx="17" ry="14" fill="#ffffff" stroke="#111" stroke-width="2.6"/>
    <rect x="21" y="38" width="22" height="10" rx="4" fill="#ffffff" stroke="#111" stroke-width="2.6"/>
    <line x1="27" y1="40" x2="27" y2="48" stroke="#111" stroke-width="2"/>
    <line x1="32" y1="40" x2="32" y2="48" stroke="#111" stroke-width="2"/>
    <line x1="37" y1="40" x2="37" y2="48" stroke="#111" stroke-width="2"/>
    <circle cx="25" cy="29" r="4.2" fill="#111"/>
    <circle cx="39" cy="29" r="4.2" fill="#111"/>
    <polygon points="32,32 29.5,37 34.5,37" fill="#111"/>
  </svg>

  ${showHeaderSticker ? stickerSvg(bio.sticker, bio.accent) : ''}

  <svg class="bolt-sticker" viewBox="0 0 56 84">
    <polygon points="34,4 6,46 25,46 14,80 50,36 30,36" fill="${bio.accent}" stroke="#ffffff" stroke-width="2"/>
  </svg>

  <div class="col-center">
    <div class="title-main">${esc(bio.name)}</div>
    <div class="subtitle">${esc(bio.parent)}<br>${esc(bio.age)}</div>

    <h2>Killer Style:</h2>
    <p>${esc(bio.killerStyle)}</p>

    <h2>Freaky Flaw:</h2>
    <p>${esc(bio.freakyFlaw)}</p>

    <h2>Favorite Color:</h2>
    <p>${esc(bio.favColor)}</p>

    <h2>Favorite Food:</h2>
    <p>${esc(bio.favFood)}</p>

    <h2>Biggest Pet Peeve:</h2>
    <p>${esc(bio.petPeeve)}</p>

    <h2>Favorite Activity:</h2>
    <p>${esc(bio.favActivity)}</p>
  </div>

  <div class="col-right-top">
    <h2 style="margin-top:0">Pet:</h2>
    <p>${esc(bio.petText)}</p>
  </div>

  <div class="col-right-mid">
    <h2>Favorite School Subject:</h2>
    <p>${esc(bio.favSubject)}</p>

    <h2>Least Favorite School Subject:</h2>
    <p>${esc(bio.leastSubject)}</p>
  </div>
</div>

<script>
function processArt(canvasId, dataUri, addWhiteOutline) {
  return new Promise((resolve) => {
    const canvas = document.getElementById(canvasId);
    if (!canvas || !dataUri) return resolve();
    const img = new Image();
    img.onload = () => {
      const ctx = canvas.getContext('2d');
      const cw = canvas.width, ch = canvas.height;
      const pad = addWhiteOutline ? 16 : 6;
      const scale = Math.min((cw - pad * 2) / img.width, (ch - pad * 2) / img.height);
      const dw = Math.round(img.width * scale);
      const dh = Math.round(img.height * scale);
      const dx = Math.round((cw - dw) / 2);
      const dy = Math.round((ch - dh) / 2);

      // Détourage à la résolution NATIVE non redimensionnée (zéro flou bilinéaire sur les contours)
      const nw = img.width, nh = img.height;
      const nat = document.createElement('canvas');
      nat.width = nw; nat.height = nh;
      const nctx = nat.getContext('2d');
      nctx.drawImage(img, 0, 0);

      const im = nctx.getImageData(0, 0, nw, nh);
      const d = im.data;
      const bg = new Uint8Array(nw * nh);
      const stack = [];
      const isBg = (i) => {
        if (d[i + 3] < 20) return true;
        return d[i] > 235 && d[i + 1] > 235 && d[i + 2] > 235;
      };
      for (let x = 0; x < nw; x++) { stack.push(x, (nh - 1) * nw + x); }
      for (let y = 0; y < nh; y++) { stack.push(y * nw, y * nw + nw - 1); }

      while (stack.length) {
        const idx = stack.pop();
        if (bg[idx]) continue;
        const p = idx * 4;
        if (!isBg(p)) continue;
        bg[idx] = 1;
        d[p + 3] = 0;
        const x = idx % nw, y = (idx / nw) | 0;
        if (x > 0 && !bg[idx - 1]) stack.push(idx - 1);
        if (x < nw - 1 && !bg[idx + 1]) stack.push(idx + 1);
        if (y > 0 && !bg[idx - nw]) stack.push(idx - nw);
        if (y < nh - 1 && !bg[idx + nw]) stack.push(idx + nw);
      }

      if (addWhiteOutline) {
        // 1b. Ombres de sol gris pâle collées au bas (ex: Cupid) + ovales d'ombre déconnectés (ex: Spectra)
        const minShadowY = Math.floor(nh * 0.88);
        const sStack = [];
        for (let y = minShadowY; y < nh; y++) {
          for (let x = 0; x < nw; x++) {
            const idx = y * nw + x;
            if (bg[idx]) continue;
            const p = idx * 4;
            const r = d[p], g = d[p + 1], b = d[p + 2];
            const lum = 0.299 * r + 0.587 * g + 0.114 * b;
            const sat = Math.max(r, g, b) - Math.min(r, g, b);
            if (lum > 175 && sat < 22) {
              const adjBg = (x > 0 && bg[idx - 1]) || (x < nw - 1 && bg[idx + 1]) || (y > 0 && bg[idx - nw]) || (y < nh - 1 && bg[idx + nw]);
              if (adjBg) sStack.push(idx);
            }
          }
        }
        while (sStack.length) {
          const idx = sStack.pop();
          if (bg[idx]) continue;
          const x = idx % nw, y = (idx / nw) | 0;
          if (y < minShadowY) continue;
          const p = idx * 4;
          const r = d[p], g = d[p + 1], b = d[p + 2];
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          const sat = Math.max(r, g, b) - Math.min(r, g, b);
          if (lum <= 175 || sat >= 22) continue;
          bg[idx] = 1;
          d[p + 3] = 0;
          if (x > 0 && !bg[idx - 1]) sStack.push(idx - 1);
          if (x < nw - 1 && !bg[idx + 1]) sStack.push(idx + 1);
          if (y > minShadowY && !bg[idx - nw]) sStack.push(idx - nw);
          if (y < nh - 1 && !bg[idx + nw]) sStack.push(idx + nw);
        }

        // Supprime les îlots d'ombre au sol totalement déconnectés (y > 85 % hauteur, ex: Spectra)
        const fgSeen = new Uint8Array(nw * nh);
        for (let start = 0; start < nw * nh; start++) {
          if (bg[start] || fgSeen[start]) continue;
          const comp = [];
          const q = [start];
          let minY = nh;
          fgSeen[start] = 1;
          while (q.length) {
            const cur = q.pop();
            comp.push(cur);
            const x = cur % nw, y = (cur / nw) | 0;
            if (y < minY) minY = y;
            if (x > 0 && !bg[cur - 1] && !fgSeen[cur - 1]) { fgSeen[cur - 1] = 1; q.push(cur - 1); }
            if (x < nw - 1 && !bg[cur + 1] && !fgSeen[cur + 1]) { fgSeen[cur + 1] = 1; q.push(cur + 1); }
            if (y > 0 && !bg[cur - nw] && !fgSeen[cur - nw]) { fgSeen[cur - nw] = 1; q.push(cur - nw); }
            if (y < nh - 1 && !bg[cur + nw] && !fgSeen[cur + nw]) { fgSeen[cur + nw] = 1; q.push(cur + nw); }
          }
          if (minY > nh * 0.85 && comp.length < nw * nh * 0.08) {
            for (let k = 0; k < comp.length; k++) { bg[comp[k]] = 1; d[comp[k] * 4 + 3] = 0; }
          }
        }

        // 2e passe : poches blanches intérieures (entre jambes/bras/queue/bandelettes/couettes)
        // Mesure le ratio d'encre noire (lum < 110) dans un rayon de 3 px au-delà du halo d'anti-aliasing :
        // >= 96 % = vrai fond blanc fermé ; <= 89 % = vêtement/fourrure/peau blanche (bottes d'Abbey, jupe Draculaura, etc.).
        const isPureWhite = (i) => {
          if (d[i + 3] < 200) return false;
          const r = d[i], g = d[i + 1], b = d[i + 2];
          return r > 240 && g > 240 && b > 240 && (Math.max(r, g, b) - Math.min(r, g, b)) < 12;
        };
        const seen = new Uint8Array(nw * nh);
        for (let start = 0; start < nw * nh; start++) {
          if (bg[start] || seen[start] || !isPureWhite(start * 4)) continue;
          const comp = [];
          const border = [];
          const borderMark = new Uint8Array(nw * nh);
          const q = [start];
          seen[start] = 1;
          while (q.length) {
            const cur = q.pop();
            comp.push(cur);
            const x = cur % nw, y = (cur / nw) | 0;
            const nbs = [
              x > 0 ? cur - 1 : -1,
              x < nw - 1 ? cur + 1 : -1,
              y > 0 ? cur - nw : -1,
              y < nh - 1 ? cur + nw : -1
            ];
            for (let k = 0; k < 4; k++) {
              const nb = nbs[k];
              if (nb < 0 || bg[nb]) continue;
              if (isPureWhite(nb * 4)) {
                if (!seen[nb]) { seen[nb] = 1; q.push(nb); }
              } else if (!borderMark[nb]) {
                borderMark[nb] = 1;
                border.push(nb);
              }
            }
          }
          if (comp.length < 150 || border.length === 0) continue;
          let borderDark = 0;
          for (let b = 0; b < border.length; b++) {
            const bi = border[b];
            const bx = bi % nw, by = (bi / nw) | 0;
            let foundDark = false;
            for (let oy = -3; oy <= 3 && !foundDark; oy++) {
              const ny = by + oy;
              if (ny < 0 || ny >= nh) continue;
              for (let ox = -3; ox <= 3; ox++) {
                const nx = bx + ox;
                if (nx < 0 || nx >= nw) continue;
                const np = (ny * nw + nx) * 4;
                if (d[np + 3] < 200) continue;
                const lum = 0.299 * d[np] + 0.587 * d[np + 1] + 0.114 * d[np + 2];
                if (lum < 110) { foundDark = true; break; }
              }
            }
            if (foundDark) borderDark++;
          }
          if ((borderDark / border.length) >= 0.96) {
            for (let k = 0; k < comp.length; k++) { bg[comp[k]] = 1; d[comp[k] * 4 + 3] = 0; }
            // Nettoie le liseré blanc anti-aliasé de 1 px autour de la poche vidée
            for (let b = 0; b < border.length; b++) {
              const np = border[b] * 4;
              if (d[np] > 210 && d[np + 1] > 210 && d[np + 2] > 210) {
                bg[border[b]] = 1;
                d[np + 3] = 0;
              }
            }
          }
        }
      }
      nctx.putImageData(im, 0, 0);

      const tmp = document.createElement('canvas');
      tmp.width = cw; tmp.height = ch;
      const tctx = tmp.getContext('2d');
      tctx.drawImage(nat, dx, dy, dw, dh);

      if (addWhiteOutline) {
        const sil = document.createElement('canvas');
        sil.width = cw; sil.height = ch;
        const sctx = sil.getContext('2d');
        sctx.drawImage(tmp, 0, 0);
        sctx.globalCompositeOperation = 'source-in';
        sctx.fillStyle = '#ffffff';
        sctx.fillRect(0, 0, cw, ch);
        const r = 6;
        for (let a = 0; a < 16; a++) {
          const rad = (a / 16) * Math.PI * 2;
          ctx.drawImage(sil, Math.round(Math.cos(rad) * r), Math.round(Math.sin(rad) * r));
        }
      }
      ctx.drawImage(tmp, 0, 0);
      resolve();
    };
    img.onerror = () => resolve();
    img.src = dataUri;
  });
}

Promise.all([
  processArt('charCanvas', ${JSON.stringify(charDataUri)}, true),
  processArt('petCanvas', ${JSON.stringify(petDataUri || '')}, false),
]).then(() => { document.body.dataset.ready = '1'; });
</script>
</body>
</html>`;
}

export function renderBioHd(bio, charPath, petPath, outPath) {
  const chrome = findChrome();
  const charUri = toDataUri(charPath);
  const petUri = petPath && fs.existsSync(petPath) ? toDataUri(petPath) : null;
  const html = buildHtml(bio, charUri, petUri);
  const tmpHtml = path.resolve(outPath).replace(/\.png$/i, '.tmp.html');
  fs.mkdirSync(path.dirname(path.resolve(outPath)), { recursive: true });
  fs.writeFileSync(tmpHtml, html, 'utf8');
  try {
    execFileSync(chrome, [
      '--headless=new',
      '--disable-gpu',
      '--no-sandbox',
      '--hide-scrollbars',
      '--window-size=974,844',
      '--force-device-scale-factor=2',
      '--default-background-color=00000000',
      '--virtual-time-budget=3000',
      `--screenshot=${path.resolve(outPath)}`,
      'file:///' + tmpHtml.replace(/\\/g, '/'),
    ], { stdio: 'pipe' });
  } finally {
    fs.rmSync(tmpHtml, { force: true });
  }
  return fs.statSync(outPath).size;
}

// CLI support
if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'))) {
  const args = process.argv.slice(2);
  const getArg = (flag, fallback) => {
    const i = args.indexOf(flag);
    return i !== -1 && args[i + 1] ? args[i + 1] : fallback;
  };
  const slug = getArg('--slug', null);
  const bio = BIOS_CATALOG.find(b => b.slug === slug);
  if (!bio) {
    console.error('Usage: node tools/render-bio-hd.mjs --slug <slug> --char <char.jpg> [--pet <pet.jpg>] --out <out.png>');
    process.exit(1);
  }
  const bytes = renderBioHd(bio, getArg('--char', null), getArg('--pet', null), getArg('--out', null));
  console.log('Rendered HD 2x bio PNG:', { slug, bytes });
}
