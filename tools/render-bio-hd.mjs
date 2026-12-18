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

function svgTile(svg) {
  return `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")`;
}

function leftPatternCss(pattern, c1, c2) {
  switch (pattern) {
    case 'fishnet': // Draculaura: hot pink + black diagonal diamond fishnet lattice
      return `background-color: ${c1};
        background-image: ${svgTile(`<svg xmlns="http://www.w3.org/2000/svg" width="44" height="44" viewBox="0 0 44 44"><path d="M0 22 L22 0 L44 22 L22 44 Z" fill="none" stroke="${c2}" stroke-width="3.2"/><circle cx="22" cy="0" r="2.2" fill="${c2}"/><circle cx="0" cy="22" r="2.2" fill="${c2}"/></svg>`)};
        background-size: 44px 44px;`;
    case 'mummy': // Cleo & Nefera: diagonal mummy bandage wraps + gold geometric trim
      return `background-color: ${c1};
        background-image:
          repeating-linear-gradient(-28deg, transparent 0 22px, ${c2}dd 22px 26px, rgba(255,235,160,0.45) 26px 32px, transparent 32px 54px),
          repeating-linear-gradient(14deg, transparent 0 38px, ${c2}99 38px 43px, rgba(255,255,255,0.28) 43px 46px, transparent 46px 76px);`;
    case 'fishscales': // Lagoona: aqua scalloped fish scales
      return `background-color: ${c2};
        background-image: ${svgTile(`<svg xmlns="http://www.w3.org/2000/svg" width="48" height="40" viewBox="0 0 48 40"><path d="M0 20 A24 20 0 0 0 48 20 M-24 0 A24 20 0 0 0 24 0 M24 0 A24 20 0 0 0 72 0 M-24 40 A24 20 0 0 0 24 40 M24 40 A24 20 0 0 0 72 40" fill="${c1}" fill-opacity="0.32" stroke="#b8f8ff" stroke-opacity="0.55" stroke-width="2.4"/></svg>`)};
        background-size: 48px 40px;`;
    case 'snakestripes': // Deuce: neon green & black vertical stripes + snake-scale texture
      return `background-color: ${c2};
        background-image:
          ${svgTile(`<svg xmlns="http://www.w3.org/2000/svg" width="56" height="32" viewBox="0 0 56 32"><rect x="0" y="0" width="28" height="32" fill="${c1}"/><path d="M0 16 A14 14 0 0 0 28 16 M-14 0 A14 14 0 0 0 14 0 M14 0 A14 14 0 0 0 42 0" fill="none" stroke="${c2}" stroke-opacity="0.35" stroke-width="2"/></svg>`)};
        background-size: 56px 32px;`;
    case 'flames': // Holt: fiery orange with rising dark-red/black flame tongues
      return `background-color: ${c1};
        background-image:
          linear-gradient(180deg, #ff9900 0%, ${c1} 55%, #b81800 100%),
          ${svgTile(`<svg xmlns="http://www.w3.org/2000/svg" width="64" height="96" viewBox="0 0 64 96"><path d="M8 96 C2 68 20 56 16 28 C28 48 36 32 32 6 C46 30 58 46 50 96 Z" fill="${c2}" fill-opacity="0.55"/><path d="M22 96 C18 76 30 66 28 44 C38 60 44 74 42 96 Z" fill="#ffd000" fill-opacity="0.45"/></svg>`)};
        background-size: 100% 100%, 64px 96px;`;
    case 'pawprints': // Clawd & Howleen: teal or electric-blue with repeating paw prints
      return `background-color: ${c1};
        background-image: ${svgTile(`<svg xmlns="http://www.w3.org/2000/svg" width="68" height="68" viewBox="0 0 68 68"><g fill="${c2}" fill-opacity="0.52" transform="rotate(-18 22 24)"><ellipse cx="22" cy="28" rx="9" ry="7"/><circle cx="12" cy="17" r="3.6"/><circle cx="19" cy="13" r="3.6"/><circle cx="27" cy="14" r="3.6"/><circle cx="33" cy="19" r="3.4"/></g><g fill="#ffffff" fill-opacity="0.24" transform="translate(30,28) rotate(14 22 24) scale(0.8)"><ellipse cx="22" cy="28" rx="9" ry="7"/><circle cx="12" cy="17" r="3.6"/><circle cx="19" cy="13" r="3.6"/><circle cx="27" cy="14" r="3.6"/><circle cx="33" cy="19" r="3.4"/></g></svg>`)};
        background-size: 68px 68px;`;
    case 'baroque': // Spectra: violet-purple baroque/chain damask
      return `background-color: ${c1};
        background-image: ${svgTile(`<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"><path d="M32 4 C44 16 56 16 60 32 C56 48 44 48 32 60 C20 48 8 48 4 32 C8 16 20 16 32 4 Z" fill="none" stroke="${c2}" stroke-opacity="0.58" stroke-width="3"/><circle cx="32" cy="32" r="9" fill="none" stroke="${c2}" stroke-opacity="0.48" stroke-width="2.5"/><path d="M0 0 L14 14 M64 0 L50 14 M0 64 L14 50 M64 64 L50 50" stroke="#d8a8ff" stroke-opacity="0.28" stroke-width="2"/></svg>`)};
        background-size: 64px 64px;`;
    case 'snowflakes': // Abbey: icy periwinkle-blue with geometric white/blue snowflakes
      return `background-color: ${c1};
        background-image:
          linear-gradient(180deg, #9ad9fa 0%, ${c2} 100%),
          ${svgTile(`<svg xmlns="http://www.w3.org/2000/svg" width="72" height="72" viewBox="0 0 72 72"><g stroke="#ffffff" stroke-opacity="0.65" stroke-width="2.2" stroke-linecap="round"><line x1="22" y1="8" x2="22" y2="36"/><line x1="8" y1="22" x2="36" y2="22"/><line x1="12" y1="12" x2="32" y2="32"/><line x1="32" y1="12" x2="12" y2="32"/></g><g stroke="#e0f6ff" stroke-opacity="0.45" stroke-width="1.8" stroke-linecap="round" transform="translate(34,34) scale(0.75)"><line x1="22" y1="8" x2="22" y2="36"/><line x1="8" y1="22" x2="36" y2="22"/><line x1="12" y1="12" x2="32" y2="32"/><line x1="32" y1="12" x2="12" y2="32"/></g></svg>`)};
        background-size: 100% 100%, 72px 72px;`;
    case 'tiger': // Toralei: bright orange-red with jagged black diagonal tiger stripes
      return `background-color: ${c1};
        background-image: ${svgTile(`<svg xmlns="http://www.w3.org/2000/svg" width="80" height="56" viewBox="0 0 80 56"><path d="M0 10 Q22 4 42 16 Q60 24 80 12 L80 24 Q58 34 38 25 Q18 16 0 22 Z" fill="${c2}"/><path d="M0 38 Q26 48 52 36 Q68 30 80 40 L80 50 Q64 42 46 48 Q22 56 0 46 Z" fill="${c2}"/></svg>`)};
        background-size: 80px 56px;`;
    case 'tigerlight': // Werecat Sisters: cream/white with bold orange & black tiger stripes
      return `background-color: ${c2};
        background-image: ${svgTile(`<svg xmlns="http://www.w3.org/2000/svg" width="84" height="60" viewBox="0 0 84 60"><path d="M0 8 Q24 2 48 14 Q68 22 84 10 L84 22 Q64 32 42 22 Q20 14 0 20 Z" fill="${c1}"/><path d="M0 36 Q28 46 56 34 Q72 28 84 38 L84 48 Q68 40 50 46 Q24 54 0 44 Z" fill="#141414"/></svg>`)};
        background-size: 84px 60px;`;
    case 'argyle': // Jackson: black, white & bright-yellow diagonal argyle diamonds
      return `background-color: ${c2};
        background-image: ${svgTile(`<svg xmlns="http://www.w3.org/2000/svg" width="56" height="72" viewBox="0 0 56 72"><polygon points="28,0 56,36 28,72 0,36" fill="${c1}"/><line x1="0" y1="0" x2="56" y2="72" stroke="#ffffff" stroke-width="1.8" stroke-dasharray="4,3"/><line x1="56" y1="0" x2="0" y2="72" stroke="#ffffff" stroke-width="1.8" stroke-dasharray="4,3"/></svg>`)};
        background-size: 56px 72px;`;
    case 'spiderweb': // Operetta: deep burgundy/black rockabilly spiderwebs + music notes
      return `background-color: ${c1};
        background-image: ${svgTile(`<svg xmlns="http://www.w3.org/2000/svg" width="76" height="76" viewBox="0 0 76 76"><g stroke="${c2}" stroke-opacity="0.7" fill="none" stroke-width="2"><circle cx="38" cy="38" r="12"/><circle cx="38" cy="38" r="24"/><circle cx="38" cy="38" r="36"/><line x1="38" y1="0" x2="38" y2="76"/><line x1="0" y1="38" x2="76" y2="38"/><line x1="8" y1="8" x2="68" y2="68"/><line x1="68" y1="8" x2="8" y2="68"/></g></svg>`)};
        background-size: 76px 76px;`;
    case 'hearts': // C.A. Cupid: black & hot-pink radio booth heart filigree
      return `background-color: ${c2};
        background-image: ${svgTile(`<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"><path d="M32 22 C26 12 12 16 12 28 C12 40 32 52 32 52 C32 52 52 40 52 28 C52 16 38 12 32 22 Z" fill="${c1}" fill-opacity="0.48" stroke="#ff7cc8" stroke-opacity="0.55" stroke-width="2"/></svg>`)};
        background-size: 64px 64px;`;
    case 'gears': // Robecca: black background filled with copper/bronze/gold steampunk gears
      return `background-color: ${c2};
        background-image: ${svgTile(`<svg xmlns="http://www.w3.org/2000/svg" width="84" height="84" viewBox="0 0 84 84"><g fill="none" stroke="${c1}" stroke-opacity="0.72" stroke-width="3"><circle cx="28" cy="28" r="16" stroke-dasharray="6,4"/><circle cx="28" cy="28" r="8"/><circle cx="62" cy="60" r="14" stroke-dasharray="5,4" stroke="#e0a850"/><circle cx="62" cy="60" r="6" stroke="#e0a850"/><circle cx="66" cy="20" r="9" stroke-dasharray="4,3" stroke="#9e5a24"/></g></svg>`)};
        background-size: 84px 84px;`;
    case 'vines': // Venus: black background with neon lime-green & hot-pink thorny vines
      return `background-color: ${c2};
        background-image: ${svgTile(`<svg xmlns="http://www.w3.org/2000/svg" width="68" height="80" viewBox="0 0 68 80"><path d="M12 0 Q34 20 16 40 Q0 60 22 80" fill="none" stroke="${c1}" stroke-width="3.5"/><path d="M52 0 Q32 24 54 48 Q68 64 46 80" fill="none" stroke="#ec008c" stroke-opacity="0.75" stroke-width="2.5"/><path d="M22 20 Q36 14 38 26 Q26 30 22 20 Z M44 48 Q58 42 58 54 Q46 58 44 48 Z" fill="${c1}" fill-opacity="0.85"/></svg>`)};
        background-size: 68px 80px;`;
    case 'wroughtiron': // Rochelle & Catrine: pastel-pink/grey or lavender/black wrought-iron filigree
      return `background-color: ${c1};
        background-image: ${svgTile(`<svg xmlns="http://www.w3.org/2000/svg" width="60" height="60" viewBox="0 0 60 60"><path d="M30 0 Q45 15 30 30 Q15 45 30 60 M0 30 Q15 15 30 30 Q45 45 60 30" fill="none" stroke="${c2}" stroke-opacity="0.58" stroke-width="2.8"/><circle cx="30" cy="30" r="5" fill="${c2}" fill-opacity="0.45"/></svg>`)};
        background-size: 60px 60px;`;
    case 'papel': // Skelita: marigold/pink/black papel picado floral diamonds
      return `background-color: ${c2};
        background-image: ${svgTile(`<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"><polygon points="32,4 60,32 32,60 4,32" fill="none" stroke="${c1}" stroke-width="3"/><circle cx="32" cy="32" r="10" fill="#ec008c" fill-opacity="0.7"/><circle cx="32" cy="32" r="4" fill="#ffd000"/></svg>`)};
        background-size: 64px 64px;`;
    case 'dragonscales': // Jinafire: crimson & jade dragon scales with gold trim
      return `background-color: ${c1};
        background-image: ${svgTile(`<svg xmlns="http://www.w3.org/2000/svg" width="52" height="40" viewBox="0 0 52 40"><path d="M0 20 A26 20 0 0 0 52 20 M-26 0 A26 20 0 0 0 26 0 M26 0 A26 20 0 0 0 78 0" fill="${c2}" fill-opacity="0.45" stroke="#f0c040" stroke-opacity="0.7" stroke-width="2.2"/></svg>`)};
        background-size: 52px 40px;`;
    case 'plaid': // Frankie & Ghoulia: diagonal tartan plaid
    default:
      return `background-color: ${c2};
        background-image:
          repeating-linear-gradient(45deg, ${c1}dd 0 18px, transparent 18px 54px),
          repeating-linear-gradient(-45deg, ${c1}b8 0 18px, transparent 18px 54px),
          repeating-linear-gradient(45deg, transparent 0 24px, rgba(255,255,255,0.88) 24px 29px, transparent 29px 54px),
          repeating-linear-gradient(-45deg, transparent 0 24px, rgba(255,255,255,0.88) 24px 29px, transparent 29px 54px);`;
  }
}

function watermarkSvg(type, accent) {
  const c = accent || '#888888';
  switch (type) {
    case 'gears':
      return `<g transform="translate(745,575)" fill="none" stroke="${c}" stroke-width="10" opacity="0.14"><circle cx="60" cy="60" r="46" stroke-dasharray="14,10"/><circle cx="60" cy="60" r="20"/><circle cx="132" cy="110" r="30" stroke-dasharray="10,8"/><circle cx="132" cy="110" r="12"/></g>`;
    case 'wingedheart':
      return `<g transform="translate(730,585)" fill="${c}" opacity="0.14"><path d="M90 36 C78 14 48 20 48 44 C48 70 90 96 90 96 C90 96 132 70 132 44 C132 20 102 14 90 36 Z"/><path d="M46 46 Q10 22 4 50 Q20 62 46 66 Z M134 46 Q170 22 176 50 Q160 62 134 66 Z"/></g>`;
    case 'bats':
      return `<g fill="${c}" opacity="0.14"><path transform="translate(760,590) scale(1.2)" d="M40 24 C32 8 10 6 2 22 C12 20 18 28 20 38 C28 30 34 32 40 42 C46 32 52 30 60 38 C62 28 68 20 78 22 C70 6 48 8 40 24 Z"/><path transform="translate(650,260) rotate(-14) scale(0.75)" d="M40 24 C32 8 10 6 2 22 C12 20 18 28 20 38 C28 30 34 32 40 42 C46 32 52 30 60 38 C62 28 68 20 78 22 C70 6 48 8 40 24 Z"/></g>`;
    case 'ankh':
      return `<g transform="translate(780,565)" fill="none" stroke="${c}" stroke-width="10" opacity="0.16"><ellipse cx="44" cy="34" rx="22" ry="28"/><line x1="44" y1="62" x2="44" y2="145"/><line x1="12" y1="86" x2="76" y2="86"/></g>`;
    case 'bubbles':
      return `<g fill="none" stroke="${c}" stroke-width="4" opacity="0.22"><circle cx="790" cy="610" r="28"/><circle cx="845" cy="660" r="18"/><circle cx="760" cy="675" r="12"/><circle cx="865" cy="595" r="10"/></g>`;
    case 'snowflakes':
      return `<g transform="translate(760,575)" stroke="${c}" stroke-width="6" stroke-linecap="round" opacity="0.18"><line x1="64" y1="8" x2="64" y2="120"/><line x1="8" y1="64" x2="120" y2="64"/><line x1="24" y1="24" x2="104" y2="104"/><line x1="104" y1="24" x2="24" y2="104"/></g>`;
    case 'paws':
      return `<g transform="translate(760,585) rotate(-12)" fill="${c}" opacity="0.15"><ellipse cx="64" cy="78" rx="34" ry="26"/><circle cx="28" cy="36" r="14"/><circle cx="52" cy="22" r="14"/><circle cx="78" cy="24" r="14"/><circle cx="100" cy="40" r="13"/></g>`;
    case 'chains':
      return `<g transform="translate(745,590) rotate(-15)" fill="none" stroke="${c}" stroke-width="8" opacity="0.16"><rect x="10" y="20" width="54" height="28" rx="14"/><rect x="48" y="34" width="54" height="28" rx="14"/><rect x="86" y="48" width="54" height="28" rx="14"/></g>`;
    case 'music':
      return `<g transform="translate(780,580)" fill="${c}" opacity="0.16"><circle cx="26" cy="96" r="16"/><rect x="38" y="24" width="8" height="72"/><circle cx="82" cy="84" r="16"/><rect x="94" y="12" width="8" height="72"/><polygon points="38,24 102,12 102,26 38,38"/></g>`;
    case 'headphones':
      return `<g transform="translate(760,585)" fill="none" stroke="${c}" stroke-width="10" opacity="0.16"><path d="M22 86 A48 48 0 0 1 118 86"/><rect x="10" y="76" width="22" height="40" rx="8" fill="${c}"/><rect x="108" y="76" width="22" height="40" rx="8" fill="${c}"/></g>`;
    case 'basketball':
      return `<g transform="translate(765,585)" fill="none" stroke="${c}" stroke-width="5" opacity="0.18"><circle cx="56" cy="56" r="48"/><line x1="8" y1="56" x2="104" y2="56"/><line x1="56" y1="8" x2="56" y2="104"/><path d="M22 22 Q56 56 22 90 M90 22 Q56 56 90 90"/></g>`;
    case 'claws':
      return `<g transform="translate(760,585)" fill="${c}" opacity="0.15"><path d="M12 16 Q44 56 64 116 Q38 66 2 24 Z"/><path d="M44 10 Q76 50 96 112 Q70 60 34 18 Z"/><path d="M76 16 Q106 54 124 110 Q100 62 66 24 Z"/></g>`;
    case 'leaves':
      return `<g transform="translate(760,585)" fill="${c}" opacity="0.15"><path d="M20 100 Q40 20 116 14 Q100 92 20 100 Z"/><path d="M20 100 L110 20" stroke="#fff" stroke-width="3"/></g>`;
    case 'bolt':
    default:
      return `<g transform="translate(775,575) rotate(8)" fill="${c}" opacity="0.14"><polygon points="56,4 12,68 42,68 24,126 88,54 54,54"/></g>`;
  }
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

function buildHtml(bio, charDataUri, petDataUri, skulletteDataUri) {
  const hotFontUri = getHouseOfTerrorUri();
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
    position: absolute; left: 0; top: 0; width: 274px; height: 768px;
    ${leftPatternCss(bio.pattern, bio.accent, bio.accent2)}
    clip-path: polygon(0 0, 78% 0, 100% 100%, 0 100%);
  }
  .spiral-seam { position: absolute; left: 162px; top: 0; width: 130px; height: 768px; pointer-events: none; }
  .watermark-svg { position: absolute; inset: 0; pointer-events: none; }
  #charCanvas { position: absolute; left: 10px; top: 196px; width: 262px; height: 626px; z-index: 5; }
  #petCanvas { position: absolute; left: 562px; top: 204px; width: 108px; height: 122px; z-index: 6; }
  .col-center { position: absolute; left: 318px; top: 242px; width: 244px; z-index: 6; }
  .col-right-top { position: absolute; left: ${petDataUri ? 682 : 576}px; top: 242px; width: ${petDataUri ? 236 : 342}px; z-index: 6; }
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
    margin-top: 7px; margin-bottom: 2px; letter-spacing: 0.2px; white-space: nowrap;
  }
  p {
    font-family: 'Candara', 'Trebuchet MS', sans-serif;
    font-size: 11.9px; font-weight: 700; line-height: 1.20; color: #111111;
  }
  .skullette { position: absolute; left: 260px; top: 240px; width: 50px; height: 50px; object-fit: contain; z-index: 7; }
</style>
</head>
<body>
<div class="stage">
  <div class="notebook-bg">
    <div class="ruled-lines"></div>
    <div class="left-strip"></div>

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
      ${watermarkSvg(bio.watermark, bio.accent)}
    </svg>
  </div>

  <canvas id="charCanvas" width="524" height="1252"></canvas>

  ${petDataUri ? '<canvas id="petCanvas" width="216" height="244"></canvas>' : ''}

  ${skulletteDataUri
    ? `<img class="skullette" src="${skulletteDataUri}" alt="">`
    : `<svg class="skullette" viewBox="0 0 64 64"><circle cx="32" cy="32" r="29" fill="${bio.accent}" stroke="#111" stroke-width="2"/></svg>`}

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
  const skullettePath = path.resolve(`site/assets/bio-art/${bio.slug}_skullette.png`);
  const skulletteUri = fs.existsSync(skullettePath) ? toDataUri(skullettePath) : null;
  const html = buildHtml(bio, charUri, petUri, skulletteUri);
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
