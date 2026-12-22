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

function leftPanelSvg(bio) {
  const c1 = bio.accent, c2 = bio.accent2;
  switch (bio.pattern) {
    case 'fishnet': // Draculaura: tight black fishnet + scalloped lace + Victorian bat-frame medallion
      return `<svg class="left-panel-svg" viewBox="0 0 274 768" preserveAspectRatio="none">
        <defs>
          <linearGradient id="bgG" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ff5cc2"/><stop offset="52%" stop-color="#ec008c"/><stop offset="100%" stop-color="#a80062"/></linearGradient>
          <pattern id="pat" width="22" height="22" patternUnits="userSpaceOnUse"><path d="M0 11 L11 0 L22 11 L11 22 Z" fill="none" stroke="#140610" stroke-width="2.2"/></pattern>
        </defs>
        <rect width="274" height="768" fill="url(#bgG)"/>
        <rect width="274" height="768" fill="url(#pat)"/>
        <g opacity="0.28" fill="none" stroke="#180410" stroke-width="3">
          <ellipse cx="110" cy="190" rx="76" ry="96"/><ellipse cx="110" cy="190" rx="64" ry="84" stroke="#ffd0ec" stroke-dasharray="6,5"/>
          <path d="M110,112 C102,98 84,96 76,108 C86,108 92,114 94,122 C100,116 105,118 110,126 C115,118 120,116 126,122 C128,114 134,108 144,108 C136,96 118,98 110,112 Z" fill="#180410" stroke="none"/>
        </g>
        <path d="M196,0 Q222,28 206,56 Q230,84 212,112 Q236,140 218,168 Q242,196 224,224 Q248,252 230,280 Q254,308 236,336 Q260,364 242,392 Q264,420 246,448 Q268,476 250,504 Q270,532 254,560 Q272,588 258,616 Q274,644 260,672 Q274,700 264,728 L274,768 L274,0 Z" fill="#ff8ad0" opacity="0.72" stroke="#ffd8f0" stroke-width="2"/>
      </svg>`;
    case 'mummy': // Cleo & Nefera: crossing diagonal mummy bandage wraps + royal golden halo & hieroglyph glints
      return `<svg class="left-panel-svg" viewBox="0 0 274 768" preserveAspectRatio="none">
        <defs>
          <linearGradient id="bgG" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${c1}"/><stop offset="100%" stop-color="${bio.slug === 'cleo' ? '#a66e04' : '#005e5a'}"/></linearGradient>
          <radialGradient id="halo" cx="45%" cy="38%" r="55%"><stop offset="0%" stop-color="#fff4b8" stop-opacity="0.58"/><stop offset="65%" stop-color="#f5c438" stop-opacity="0.18"/><stop offset="100%" stop-color="#f5c438" stop-opacity="0"/></radialGradient>
        </defs>
        <rect width="274" height="768" fill="url(#bgG)"/>
        <rect width="274" height="768" fill="url(#halo)"/>
        <g stroke="${c2}" stroke-width="15" opacity="0.88">
          <line x1="-40" y1="70" x2="300" y2="-30"/><line x1="-40" y1="190" x2="300" y2="90"/>
          <line x1="-40" y1="310" x2="300" y2="210"/><line x1="-40" y1="430" x2="300" y2="330"/>
          <line x1="-40" y1="550" x2="300" y2="450"/><line x1="-40" y1="670" x2="300" y2="570"/>
          <line x1="-40" y1="790" x2="300" y2="690"/>
        </g>
        <g stroke="#fff2b0" stroke-width="5" opacity="0.62">
          <line x1="-40" y1="110" x2="300" y2="230"/><line x1="-40" y1="290" x2="300" y2="410"/>
          <line x1="-40" y1="490" x2="300" y2="610"/><line x1="-40" y1="650" x2="300" y2="770"/>
        </g>
        <g stroke="${c2}" stroke-width="6" opacity="0.68">
          <line x1="-40" y1="118" x2="300" y2="238"/><line x1="-40" y1="298" x2="300" y2="418"/>
          <line x1="-40" y1="498" x2="300" y2="618"/>
        </g>
        <g fill="#fff6c8" opacity="0.65">
          <polygon points="48,140 53,152 65,157 53,162 48,174 43,162 31,157 43,152"/>
          <polygon points="186,330 190,340 200,344 190,348 186,358 182,348 172,344 182,340"/>
          <polygon points="72,560 76,570 86,574 76,578 72,588 68,578 58,574 68,570"/>
        </g>
      </svg>`;
    case 'fishscales': // Lagoona: seafoam-aqua + translucent scales + pink hibiscus + seahorse silhouette + bubbles
      return `<svg class="left-panel-svg" viewBox="0 0 274 768" preserveAspectRatio="none">
        <defs>
          <linearGradient id="bgG" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#a8f5f0"/><stop offset="52%" stop-color="#56d8d4"/><stop offset="100%" stop-color="#1caeb4"/></linearGradient>
          <pattern id="pat" width="64" height="48" patternUnits="userSpaceOnUse"><path d="M0 24 A32 24 0 0 0 64 24 M-32 0 A32 24 0 0 0 32 0 M32 0 A32 24 0 0 0 96 0 M-32 48 A32 24 0 0 0 32 48 M32 48 A32 24 0 0 0 96 48" fill="none" stroke="#ffffff" stroke-opacity="0.52" stroke-width="2.8"/></pattern>
        </defs>
        <rect width="274" height="768" fill="url(#bgG)"/>
        <rect width="274" height="768" fill="url(#pat)"/>
        <g transform="translate(48,165) scale(1.1)" opacity="0.52">
          <g fill="#ff66b2" stroke="#ffffff" stroke-width="1.5">
            <ellipse cx="0" cy="-22" rx="14" ry="20"/><ellipse cx="21" cy="-7" rx="14" ry="20" transform="rotate(72 21 -7)"/>
            <ellipse cx="13" cy="18" rx="14" ry="20" transform="rotate(144 13 18)"/><ellipse cx="-13" cy="18" rx="14" ry="20" transform="rotate(-144 -13 18)"/>
            <ellipse cx="-21" cy="-7" rx="14" ry="20" transform="rotate(-72 -21 -7)"/>
          </g>
          <circle cx="0" cy="0" r="8" fill="#ffe048"/>
        </g>
        <path d="M182,420 C162,420 156,444 170,456 C184,468 182,492 166,506 C152,518 156,544 176,546 C192,548 196,530 184,524 C174,518 186,504 196,488 C206,472 204,436 188,424 Z" fill="#0d6e78" opacity="0.32"/>
        <g fill="#ffffff" fill-opacity="0.24" stroke="#ffffff" stroke-opacity="0.68" stroke-width="2.4">
          <circle cx="54" cy="120" r="28"/><circle cx="192" cy="210" r="24"/><circle cx="40" cy="420" r="28"/>
          <circle cx="210" cy="520" r="36"/><circle cx="72" cy="670" r="22"/><circle cx="176" cy="700" r="16"/>
        </g>
      </svg>`;
    case 'snakestripes': // Deuce: bold alternating neon-green & black vertical stripes + subtle scales
      return `<svg class="left-panel-svg" viewBox="0 0 274 768" preserveAspectRatio="none">
        <defs>
          <pattern id="pat" width="54" height="36" patternUnits="userSpaceOnUse">
            <rect width="54" height="36" fill="#111111"/>
            <rect x="0" y="0" width="28" height="36" fill="#82dc1e"/>
            <path d="M0 18 A14 14 0 0 0 28 18 M-14 0 A14 14 0 0 0 14 0 M14 0 A14 14 0 0 0 42 0" fill="none" stroke="#4a8c0a" stroke-opacity="0.45" stroke-width="2"/>
          </pattern>
        </defs>
        <rect width="274" height="768" fill="url(#pat)"/>
      </svg>`;
    case 'flames': // Holt: Crossfade multi-layered cartoon flames + subtle DJ equalizer glow
      return `<svg class="left-panel-svg" viewBox="0 0 274 768" preserveAspectRatio="none">
        <defs><linearGradient id="bgG" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#ffc000"/><stop offset="48%" stop-color="#ff5500"/><stop offset="100%" stop-color="#b81000"/></linearGradient></defs>
        <rect width="274" height="768" fill="url(#bgG)"/>
        <g fill="#ffe660" opacity="0.22">
          <rect x="18" y="140" width="18" height="90" rx="3"/><rect x="44" y="100" width="18" height="130" rx="3"/>
          <rect x="70" y="160" width="18" height="70" rx="3"/><rect x="96" y="115" width="18" height="115" rx="3"/>
          <rect x="122" y="150" width="18" height="80" rx="3"/><rect x="148" y="88" width="18" height="142" rx="3"/>
        </g>
        <path d="M-10,768 L-10,480 Q25,350 15,230 Q55,340 72,170 Q105,310 135,135 Q168,290 198,200 Q220,350 260,255 L274,768 Z" fill="#e81c00" opacity="0.68"/>
        <path d="M-10,768 L-10,590 Q38,465 42,375 Q82,485 112,340 Q150,475 186,385 Q225,515 264,425 L274,768 Z" fill="#ffdd00" opacity="0.62"/>
        <path d="M-10,768 L-10,670 Q44,575 76,625 Q120,515 158,605 Q200,525 248,615 L274,768 Z" fill="#180600" opacity="0.48"/>
      </svg>`;
    case 'pawprints': // Clawd (turquoise) & Howleen (electric blue): scattered dark + pink/white paw prints & splatter dots
      return `<svg class="left-panel-svg" viewBox="0 0 274 768" preserveAspectRatio="none">
        <defs>
          <linearGradient id="bgG" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${bio.slug === 'howleen' ? '#1fa2ff' : '#24c8c8'}"/><stop offset="100%" stop-color="${bio.slug === 'howleen' ? '#0e66c8' : '#0f8c96'}"/></linearGradient>
          <pattern id="pat" width="92" height="92" patternUnits="userSpaceOnUse">
            <g fill="${bio.slug === 'howleen' ? '#111111' : '#0b5c64'}" fill-opacity="0.62" transform="translate(8,8) rotate(-20 22 24)">
              <ellipse cx="22" cy="28" rx="10" ry="8"/><circle cx="11" cy="16" r="4"/><circle cx="19" cy="11" r="4"/><circle cx="28" cy="12" r="4"/><circle cx="35" cy="18" r="3.8"/>
            </g>
            <g fill="${bio.slug === 'howleen' ? '#ec008c' : '#ffffff'}" fill-opacity="0.48" transform="translate(46,48) rotate(18 22 24) scale(0.85)">
              <ellipse cx="22" cy="28" rx="10" ry="8"/><circle cx="11" cy="16" r="4"/><circle cx="19" cy="11" r="4"/><circle cx="28" cy="12" r="4"/><circle cx="35" cy="18" r="3.8"/>
            </g>
            <circle cx="78" cy="18" r="3.5" fill="#ffffff" opacity="0.45"/>
            <circle cx="16" cy="76" r="2.5" fill="#111111" opacity="0.35"/>
          </pattern>
        </defs>
        <rect width="274" height="768" fill="url(#bgG)"/>
        <rect width="274" height="768" fill="url(#pat)"/>
      </svg>`;
    case 'snowflakes': // Abbey: crisp icy-blue + 6-point crystalline frost snowflakes with specular glow
      return `<svg class="left-panel-svg" viewBox="0 0 274 768" preserveAspectRatio="none">
        <defs>
          <linearGradient id="bgG" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#eef9ff"/><stop offset="48%" stop-color="#b4e2fc"/><stop offset="100%" stop-color="#78c2ee"/></linearGradient>
          <g id="flake" stroke="#ffffff" stroke-width="2.6" stroke-linecap="round" fill="none">
            <line x1="0" y1="-38" x2="0" y2="38"/><line x1="-33" y1="-19" x2="33" y2="19"/><line x1="33" y1="-19" x2="-33" y2="19"/>
            <polygon points="0,-13 11,-6.5 11,6.5 0,13 -11,6.5 -11,-6.5" fill="#d8f2ff" fill-opacity="0.45"/>
            <path d="M-8,-28 L0,-20 L8,-28 M-8,28 L0,20 L8,28 M-26,-9 L-17,-10 L-20,-19 M26,9 L17,10 L20,19 M26,-9 L17,-10 L20,-19 M-26,9 L-17,10 L-20,19"/>
          </g>
        </defs>
        <rect width="274" height="768" fill="url(#bgG)"/>
        <use href="#flake" transform="translate(56,112) scale(1.48)" opacity="0.92"/>
        <use href="#flake" transform="translate(186,204) scale(1.08)" opacity="0.76"/>
        <use href="#flake" transform="translate(44,358) scale(1.62)" opacity="0.82"/>
        <use href="#flake" transform="translate(194,458) scale(1.32)" opacity="0.88"/>
        <use href="#flake" transform="translate(66,612) scale(1.52)" opacity="0.84"/>
        <use href="#flake" transform="translate(188,714) scale(1.06)" opacity="0.78"/>
      </svg>`;
    case 'tiger': // Toralei: vibrant orange-red with HUGE steep diagonal (-52deg) jagged black tiger claw-stripes
      return `<svg class="left-panel-svg" viewBox="0 0 274 768" preserveAspectRatio="none">
        <defs><linearGradient id="bgG" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ff6a14"/><stop offset="100%" stop-color="#d82800"/></linearGradient></defs>
        <rect width="274" height="768" fill="url(#bgG)"/>
        <g fill="#120908" transform="rotate(-48 137 384)">
          <path d="M-240,0 Q-60,-24 120,8 Q300,32 500,-8 L500,26 Q280,58 100,32 Q-80,8 -240,30 Z"/>
          <path d="M-240,95 Q-40,122 140,86 Q320,62 500,104 L500,136 Q300,98 120,120 Q-60,148 -240,124 Z"/>
          <path d="M-240,195 Q-60,170 120,204 Q300,228 500,188 L500,224 Q280,256 100,228 Q-80,204 -240,226 Z"/>
          <path d="M-240,295 Q-40,322 140,286 Q320,262 500,304 L500,338 Q300,300 120,322 Q-60,348 -240,324 Z"/>
          <path d="M-240,400 Q-60,375 120,408 Q300,432 500,392 L500,428 Q280,460 100,432 Q-80,408 -240,430 Z"/>
          <path d="M-240,505 Q-40,532 140,496 Q320,472 500,514 L500,548 Q300,510 120,532 Q-60,558 -240,534 Z"/>
          <path d="M-240,610 Q-60,585 120,618 Q300,642 500,602 L500,638 Q280,670 100,642 Q-80,618 -240,640 Z"/>
          <path d="M-240,715 Q-40,742 140,706 Q320,682 500,724 L500,758 Q300,720 120,742 Q-60,768 -240,744 Z"/>
        </g>
      </svg>`;
    case 'tigerlight': // Werecat Sisters: cream/white with bold orange & black curved stripes
      return `<svg class="left-panel-svg" viewBox="0 0 274 768" preserveAspectRatio="none">
        <rect width="274" height="768" fill="#f7f1e8"/>
        <g transform="rotate(-38 137 384)">
          ${Array.from({ length: 9 }, (_, i) => {
            const y = -80 + i * 105;
            return `<path d="M-240,${y} Q0,${y - 22} 240,${y + 12} L480,${y - 8} L480,${y + 20} Q220,${y + 42} -20,${y + 12} L-240,${y + 26} Z" fill="${i % 2 === 0 ? '#f26522' : '#141414'}"/>`;
          }).join('')}
        </g>
      </svg>`;
    case 'spiderweb': // Operetta: PITCH-BLACK with bold crimson-red spiderwebs & floating white music notes
      return `<svg class="left-panel-svg" viewBox="0 0 274 768" preserveAspectRatio="none">
        <rect width="274" height="768" fill="#12060b"/>
        <defs>
          <g id="web" stroke="#d81038" fill="none" stroke-width="2.4" opacity="0.88">
            <circle cx="0" cy="0" r="24"/><circle cx="0" cy="0" r="50"/><circle cx="0" cy="0" r="78"/><circle cx="0" cy="0" r="106"/>
            <line x1="0" y1="-112" x2="0" y2="112"/><line x1="-112" y1="0" x2="112" y2="0"/>
            <line x1="-80" y1="-80" x2="80" y2="80"/><line x1="80" y1="-80" x2="-80" y2="80"/>
          </g>
        </defs>
        <use href="#web" transform="translate(30,130)"/>
        <use href="#web" transform="translate(215,375)"/>
        <use href="#web" transform="translate(55,645)"/>
        <g fill="#ffffff" opacity="0.35">
          <circle cx="170" cy="180" r="9"/><rect x="176" y="136" width="5" height="44"/>
          <circle cx="70" cy="450" r="9"/><rect x="76" y="406" width="5" height="44"/>
          <circle cx="190" cy="610" r="9"/><rect x="196" y="566" width="5" height="44"/>
        </g>
      </svg>`;
    case 'gears': // Robecca: PITCH-BLACK with 3D metallic copper/bronze/gold steampunk gears, spokes & rivets
      return `<svg class="left-panel-svg" viewBox="0 0 274 768" preserveAspectRatio="none">
        <defs>
          <linearGradient id="cop1" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ffd594"/><stop offset="45%" stop-color="#c9742a"/><stop offset="100%" stop-color="#5c2c0a"/></linearGradient>
          <linearGradient id="cop2" x1="1" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#f2b866"/><stop offset="50%" stop-color="#9c5018"/><stop offset="100%" stop-color="#3d1b06"/></linearGradient>
          <g id="gear3d">
            <circle cx="0" cy="0" r="56" fill="none" stroke="url(#cop1)" stroke-width="14" stroke-dasharray="13,9"/>
            <circle cx="0" cy="0" r="46" fill="none" stroke="url(#cop2)" stroke-width="12"/>
            <circle cx="0" cy="0" r="39" fill="none" stroke="#ffd89c" stroke-width="1.8" opacity="0.75"/>
            <line x1="-38" y1="0" x2="38" y2="0" stroke="url(#cop1)" stroke-width="8"/>
            <line x1="0" y1="-38" x2="0" y2="38" stroke="url(#cop1)" stroke-width="8"/>
            <circle cx="0" cy="0" r="15" fill="url(#cop2)" stroke="#ffd89c" stroke-width="2"/>
            <circle cx="0" cy="0" r="6" fill="#0e0a08"/>
          </g>
        </defs>
        <rect width="274" height="768" fill="#0e0a08"/>
        <use href="#gear3d" transform="translate(52,128) scale(1.15)" opacity="0.92"/>
        <use href="#gear3d" transform="translate(198,242) scale(0.92) rotate(22)" opacity="0.86"/>
        <use href="#gear3d" transform="translate(64,424) scale(1.32) rotate(12)" opacity="0.88"/>
        <use href="#gear3d" transform="translate(204,562) scale(1.02) rotate(35)" opacity="0.90"/>
        <use href="#gear3d" transform="translate(76,708) scale(0.88) rotate(18)" opacity="0.88"/>
      </svg>`;
    case 'vines': // Venus: black background with bold neon-lime & hot-pink thorny vines & leaves
      return `<svg class="left-panel-svg" viewBox="0 0 274 768" preserveAspectRatio="none">
        <rect width="274" height="768" fill="#0d0d0d"/>
        <g fill="none" stroke-linecap="round">
          <path d="M24,0 Q96,120 34,250 Q-16,380 86,520 Q150,640 40,768" stroke="#7ce018" stroke-width="8"/>
          <path d="M196,0 Q116,150 218,300 Q268,440 144,580 Q92,680 210,768" stroke="#ec008c" stroke-width="6"/>
          <path d="M110,0 Q180,180 90,360 Q28,510 170,768" stroke="#62c414" stroke-width="5" opacity="0.78"/>
        </g>
        <g fill="#84e820" opacity="0.9">
          <path d="M62,135 Q108,112 114,148 Q74,162 62,135 Z"/>
          <path d="M174,295 Q224,274 228,312 Q184,324 174,295 Z"/>
          <path d="M44,475 Q92,452 98,488 Q56,502 44,475 Z"/>
          <path d="M158,645 Q206,622 212,658 Q170,672 158,645 Z"/>
        </g>
      </svg>`;
    case 'argyle': // Jackson: crisp black, white & bright-yellow diagonal argyle diamonds
      return `<svg class="left-panel-svg" viewBox="0 0 274 768" preserveAspectRatio="none">
        <defs>
          <pattern id="pat" width="68" height="88" patternUnits="userSpaceOnUse">
            <rect width="68" height="88" fill="#181818"/>
            <polygon points="34,0 68,44 34,88 0,44" fill="#f5cc14"/>
            <line x1="0" y1="0" x2="68" y2="88" stroke="#ffffff" stroke-width="2.2" stroke-dasharray="5,4"/>
            <line x1="68" y1="0" x2="0" y2="88" stroke="#ffffff" stroke-width="2.2" stroke-dasharray="5,4"/>
          </pattern>
        </defs>
        <rect width="274" height="768" fill="url(#pat)"/>
      </svg>`;
    case 'baroque': // Spectra: rich violet-purple with dark damask filigree & silver chain links
      return `<svg class="left-panel-svg" viewBox="0 0 274 768" preserveAspectRatio="none">
        <defs>
          <linearGradient id="bgG" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#8c32c8"/><stop offset="100%" stop-color="#441068"/></linearGradient>
          <pattern id="pat" width="76" height="76" patternUnits="userSpaceOnUse">
            <path d="M38,4 C54,20 68,20 72,38 C68,56 54,56 38,72 C22,56 8,56 4,38 C8,20 22,20 38,4 Z" fill="none" stroke="#1e0430" stroke-width="4" opacity="0.62"/>
            <circle cx="38" cy="38" r="12" fill="none" stroke="#d8a8ff" stroke-width="2.5" opacity="0.45"/>
          </pattern>
        </defs>
        <rect width="274" height="768" fill="url(#bgG)"/>
        <rect width="274" height="768" fill="url(#pat)"/>
      </svg>`;
    case 'wroughtiron': // Rochelle (dusty pink/grey) & Catrine (lavender/black): wrought-iron Parisian scrollwork
      return `<svg class="left-panel-svg" viewBox="0 0 274 768" preserveAspectRatio="none">
        <defs>
          <pattern id="pat" width="68" height="68" patternUnits="userSpaceOnUse">
            <rect width="68" height="68" fill="${c1}"/>
            <path d="M34,0 Q52,17 34,34 Q16,51 34,68 M0,34 Q17,16 34,34 Q51,52 68,34" fill="none" stroke="${c2}" stroke-opacity="0.62" stroke-width="3.2"/>
            <circle cx="34" cy="34" r="6" fill="${c2}" fill-opacity="0.52"/>
          </pattern>
        </defs>
        <rect width="274" height="768" fill="url(#pat)"/>
      </svg>`;
    case 'hearts': // Cupid: black & hot-pink radio-booth glow with glowing hearts
      return `<svg class="left-panel-svg" viewBox="0 0 274 768" preserveAspectRatio="none">
        <defs>
          <radialGradient id="bgG" cx="50%" cy="45%" r="65%"><stop offset="0%" stop-color="#ec008c" stop-opacity="0.72"/><stop offset="100%" stop-color="#140610"/></radialGradient>
          <pattern id="pat" width="68" height="68" patternUnits="userSpaceOnUse">
            <path d="M34,22 C27,10 10,15 10,29 C10,43 34,56 34,56 C34,56 58,43 58,29 C58,15 41,10 34,22 Z" fill="#ff3aa8" fill-opacity="0.34" stroke="#ff9ad8" stroke-opacity="0.52" stroke-width="2"/>
          </pattern>
        </defs>
        <rect width="274" height="768" fill="#140610"/>
        <rect width="274" height="768" fill="url(#bgG)"/>
        <rect width="274" height="768" fill="url(#pat)"/>
      </svg>`;
    case 'papel': // Skelita: black with marigold & hot-pink papel picado floral diamonds
      return `<svg class="left-panel-svg" viewBox="0 0 274 768" preserveAspectRatio="none">
        <defs>
          <pattern id="pat" width="72" height="72" patternUnits="userSpaceOnUse">
            <rect width="72" height="72" fill="#1a0d16"/>
            <polygon points="36,4 68,36 36,68 4,36" fill="none" stroke="#ff7a00" stroke-width="3.5"/>
            <circle cx="36" cy="36" r="13" fill="#ec008c" opacity="0.82"/>
            <circle cx="36" cy="36" r="5" fill="#ffd800"/>
          </pattern>
        </defs>
        <rect width="274" height="768" fill="url(#pat)"/>
      </svg>`;
    case 'dragonscales': // Jinafire: crimson & jade dragon scales with gold outline
      return `<svg class="left-panel-svg" viewBox="0 0 274 768" preserveAspectRatio="none">
        <defs>
          <pattern id="pat" width="56" height="44" patternUnits="userSpaceOnUse">
            <rect width="56" height="44" fill="#b80e28"/>
            <path d="M0 22 A28 22 0 0 0 56 22 M-28 0 A28 22 0 0 0 28 0 M28 0 A28 22 0 0 0 84 0" fill="#008c5c" fill-opacity="0.55" stroke="#f5c842" stroke-width="2.6"/>
          </pattern>
        </defs>
        <rect width="274" height="768" fill="url(#pat)"/>
      </svg>`;
    case 'plaid': // Frankie (cyan/black/white + stitches & heart ribbon) & Ghoulia (crimson/white crosshatch plaid)
    default:
      return `<svg class="left-panel-svg" viewBox="0 0 274 768" preserveAspectRatio="none">
        <defs>
          <pattern id="pat" width="60" height="60" patternUnits="userSpaceOnUse" patternTransform="rotate(42)">
            <rect width="60" height="60" fill="${c2}"/>
            <rect x="0" y="0" width="22" height="60" fill="${c1}" opacity="0.88"/>
            <rect x="0" y="0" width="60" height="22" fill="${c1}" opacity="0.72"/>
            <rect x="28" y="0" width="5" height="60" fill="#ffffff" opacity="0.88"/>
            <rect x="0" y="28" width="60" height="5" fill="#ffffff" opacity="0.88"/>
          </pattern>
        </defs>
        <rect width="274" height="768" fill="url(#pat)"/>
        ${bio.slug === 'frankie' ? `<path d="M188,0 L248,768" stroke="#00d8ff" stroke-width="14" opacity="0.55"/><path d="M188,0 L248,768" stroke="#111111" stroke-width="2.4" stroke-dasharray="10,8" opacity="0.85"/><path d="M52,162 C44,148 24,152 24,168 C24,184 52,200 52,200 C52,200 80,184 80,168 C80,152 60,148 52,162 Z" fill="#00d8ff" fill-opacity="0.45" stroke="#ffffff" stroke-width="2"/>` : ''}
      </svg>`;
  }
}

function foodIconSvg(slug) {
  switch (slug) {
    case 'draculaura': // Watermelon slice
      return `<svg class="food-icon" viewBox="0 0 54 36"><path d="M4,8 Q27,36 50,8 Z" fill="#ff2a5e" stroke="#111" stroke-width="2"/><path d="M4,8 Q27,39 50,8 L47,5 Q27,31 7,5 Z" fill="#2ea836"/><circle cx="20" cy="16" r="1.6" fill="#111"/><circle cx="27" cy="20" r="1.6" fill="#111"/><circle cx="34" cy="16" r="1.6" fill="#111"/></svg>`;
    case 'cleo': // Purple grapes
      return `<svg class="food-icon" viewBox="0 0 50 40"><path d="M24,4 Q30,2 34,8" stroke="#3a8a28" stroke-width="2.5" fill="none"/><g fill="#7c22a8" stroke="#320a48" stroke-width="1.3"><circle cx="18" cy="14" r="5"/><circle cx="26" cy="14" r="5"/><circle cx="34" cy="14" r="5"/><circle cx="22" cy="21" r="5"/><circle cx="30" cy="21" r="5"/><circle cx="26" cy="28" r="5"/></g></svg>`;
    case 'lagoona': // Sushi roll
      return `<svg class="food-icon" viewBox="0 0 54 34"><ellipse cx="27" cy="24" rx="22" ry="7" fill="#e8f4f6" stroke="#88a8b0" stroke-width="1.5"/><rect x="13" y="9" width="28" height="14" rx="4" fill="#1a2224"/><ellipse cx="27" cy="10" rx="14" ry="5" fill="#ffffff" stroke="#1a2224" stroke-width="1.8"/><ellipse cx="27" cy="10" rx="6" ry="2.4" fill="#ff7048"/></svg>`;
    case 'ghoulia': // Pink brain gelatin
      return `<svg class="food-icon" viewBox="0 0 54 36"><ellipse cx="27" cy="27" rx="22" ry="6" fill="#eef4f8" stroke="#99aab5" stroke-width="1.5"/><path d="M12,24 C10,12 18,7 27,9 C36,7 44,12 42,24 Z" fill="#ff7cb4" stroke="#b82068" stroke-width="1.8"/><path d="M18,16 Q22,12 26,16 Q30,12 35,16" fill="none" stroke="#c83078" stroke-width="1.6"/></svg>`;
    case 'holt': // Spicy hot wings
      return `<svg class="food-icon" viewBox="0 0 56 34"><ellipse cx="28" cy="25" rx="23" ry="6" fill="#f5f5f5" stroke="#aaa" stroke-width="1.4"/><ellipse cx="20" cy="18" rx="9" ry="5" transform="rotate(-18 20 18)" fill="#d83808" stroke="#7a1800" stroke-width="1.5"/><ellipse cx="34" cy="17" rx="9" ry="5" transform="rotate(14 34 17)" fill="#e84810" stroke="#7a1800" stroke-width="1.5"/><rect x="38" y="20" width="12" height="3.5" rx="1.5" fill="#46b830"/></svg>`;
    case 'clawd': // Raw T-bone steak
      return `<svg class="food-icon" viewBox="0 0 54 34"><path d="M8,18 C6,8 22,5 38,8 C48,10 50,22 40,27 C26,31 10,28 8,18 Z" fill="#d82028" stroke="#7a0e14" stroke-width="2"/><path d="M22,10 L24,25 M16,17 L34,16" stroke="#fff2e8" stroke-width="3" stroke-linecap="round"/></svg>`;
    case 'abbey': // Pancakes & yak cheese
      return `<svg class="food-icon" viewBox="0 0 54 36"><ellipse cx="27" cy="28" rx="22" ry="5.5" fill="#eef4f8" stroke="#99b0c0" stroke-width="1.4"/><ellipse cx="27" cy="22" rx="16" ry="5" fill="#e6a844" stroke="#9c6414" stroke-width="1.5"/><ellipse cx="27" cy="16" rx="15" ry="4.8" fill="#f2bc58" stroke="#9c6414" stroke-width="1.5"/><rect x="22" y="10" width="10" height="5" rx="1.5" fill="#fff6a8" stroke="#c8a830" stroke-width="1.2"/></svg>`;
    case 'toralei': // Purple milkshake with straw
      return `<svg class="food-icon" viewBox="0 0 42 42"><line x1="25" y1="3" x2="22" y2="14" stroke="#ec008c" stroke-width="2.5"/><path d="M12,14 L30,14 L27,36 L15,36 Z" fill="#c87cf2" stroke="#5c2080" stroke-width="1.8"/><path d="M11,14 Q21,6 31,14 Z" fill="#ffffff" stroke="#c0a8d0" stroke-width="1.4"/></svg>`;
    case 'howleen': // Hotdog
      return `<svg class="food-icon" viewBox="0 0 56 34"><ellipse cx="28" cy="19" rx="22" ry="9" transform="rotate(-12 28 19)" fill="#f0b860" stroke="#9c6218" stroke-width="1.8"/><ellipse cx="28" cy="17" rx="20" ry="4.8" transform="rotate(-12 28 17)" fill="#c84020" stroke="#781c0c" stroke-width="1.4"/><path d="M12,20 Q18,14 24,18 Q30,12 36,16 Q42,10 46,14" fill="none" stroke="#ffd800" stroke-width="2.2"/></svg>`;
    case 'cupid': // Pink frosted cupcake
      return `<svg class="food-icon" viewBox="0 0 44 40"><path d="M10,20 L34,20 L30,36 L14,36 Z" fill="#e87cb8" stroke="#881858" stroke-width="1.6"/><path d="M8,21 C8,11 16,8 22,8 C28,8 36,11 36,21 Z" fill="#ffb8e0" stroke="#c83888" stroke-width="1.6"/><circle cx="22" cy="7" r="3" fill="#ec008c"/></svg>`;
    case 'robecca': // Ginger teacup & saucer
      return `<svg class="food-icon" viewBox="0 0 52 36"><ellipse cx="24" cy="29" rx="20" ry="5" fill="#f0ebe4" stroke="#9c8a72" stroke-width="1.5"/><path d="M10,14 L38,14 Q36,28 24,28 Q12,28 10,14 Z" fill="#ffffff" stroke="#8a7458" stroke-width="1.8"/><path d="M37,16 Q45,16 44,22 Q43,26 35,25" fill="none" stroke="#8a7458" stroke-width="2"/><ellipse cx="24" cy="14" rx="13" ry="3.2" fill="#d48830"/></svg>`;
    case 'operetta': // PB & banana sandwich
      return `<svg class="food-icon" viewBox="0 0 54 34"><ellipse cx="27" cy="26" rx="22" ry="5.5" fill="#f0f0f0" stroke="#aaa" stroke-width="1.3"/><polygon points="10,22 28,10 46,22 28,27" fill="#e8b868" stroke="#946218" stroke-width="1.8"/><line x1="12" y1="20" x2="44" y2="20" stroke="#ffd844" stroke-width="2.8"/></svg>`;
    case 'venus': // Tall glass of water
      return `<svg class="food-icon" viewBox="0 0 38 42"><path d="M10,6 L28,6 L25,38 L13,38 Z" fill="#9ae8ff" stroke="#2894b8" stroke-width="1.8"/><ellipse cx="19" cy="9" rx="8.5" ry="2.5" fill="#dff9ff"/></svg>`;
    case 'rochelle': // Magenta rock candy stick
      return `<svg class="food-icon" viewBox="0 0 46 38"><line x1="8" y1="34" x2="22" y2="20" stroke="#d8c8b0" stroke-width="3" stroke-linecap="round"/><polygon points="20,16 28,6 38,12 34,24 22,26" fill="#ec008c" stroke="#8c0052" stroke-width="1.6"/></svg>`;
    case 'spectra': // Angel food cake slice
      return `<svg class="food-icon" viewBox="0 0 54 34"><ellipse cx="27" cy="26" rx="22" ry="5.5" fill="#f4eef8" stroke="#b09cc0" stroke-width="1.4"/><polygon points="12,24 26,10 42,16 42,25 12,25" fill="#fff8f0" stroke="#c890b8" stroke-width="1.6"/><polygon points="12,24 26,10 42,16 26,20" fill="#ff98d4"/></svg>`;
    case 'frankie': // Sampler plate + lightning bolt (everything she's tried so far!)
      return `<svg class="food-icon" viewBox="0 0 54 36"><ellipse cx="27" cy="26" rx="22" ry="6.5" fill="#eef9ff" stroke="#0088b8" stroke-width="1.6"/><circle cx="19" cy="20" r="6" fill="#ff66b2" stroke="#8c1854" stroke-width="1.4"/><circle cx="33" cy="21" r="6.5" fill="#ffd844" stroke="#9c7210" stroke-width="1.4"/><polygon points="29,4 21,16 26,16 23,26 34,13 28,13" fill="#00c8ff" stroke="#004a66" stroke-width="1.2"/></svg>`;
    case 'deuce': // Greek Monster Fusion gyro & olives
      return `<svg class="food-icon" viewBox="0 0 54 36"><ellipse cx="27" cy="27" rx="21" ry="5.5" fill="#f2f6ee" stroke="#7aa850" stroke-width="1.4"/><path d="M10,23 Q27,6 44,23 Q27,31 10,23 Z" fill="#f2cf88" stroke="#9c6e24" stroke-width="1.6"/><ellipse cx="27" cy="19" rx="12" ry="4.5" fill="#7ce018" stroke="#367a08" stroke-width="1.2"/><circle cx="22" cy="18" r="2.6" fill="#28182e"/><circle cx="32" cy="18" r="2.6" fill="#d82828"/></svg>`;
    case 'nefera': // Almas gold caviar tin & white truffle
      return `<svg class="food-icon" viewBox="0 0 54 36"><ellipse cx="24" cy="26" rx="17" ry="6" fill="#d49c1a" stroke="#6e4a06" stroke-width="1.6"/><rect x="7" y="16" width="34" height="10" fill="#e8b832" stroke="#6e4a06" stroke-width="1.5"/><ellipse cx="24" cy="16" rx="17" ry="5.5" fill="#22262c" stroke="#6e4a06" stroke-width="1.5"/><g fill="#586472"><circle cx="17" cy="15" r="2"/><circle cx="23" cy="14" r="2"/><circle cx="29" cy="15" r="2"/><circle cx="20" cy="18" r="2"/><circle cx="27" cy="18" r="2"/></g><circle cx="43" cy="24" r="6" fill="#f6f0dc" stroke="#a69468" stroke-width="1.4"/></svg>`;
    case 'jackson': // Steaming bowl of macaroni & cheese
      return `<svg class="food-icon" viewBox="0 0 54 36"><path d="M9,18 L45,18 Q43,32 27,32 Q11,32 9,18 Z" fill="#222222" stroke="#000" stroke-width="1.6"/><ellipse cx="27" cy="18" rx="18" ry="5.5" fill="#ffbe18" stroke="#b87800" stroke-width="1.5"/><g fill="none" stroke="#ffe466" stroke-width="2.4" stroke-linecap="round"><path d="M16,18 Q20,13 24,18"/><path d="M24,19 Q28,14 32,19"/><path d="M31,17 Q35,13 38,18"/></g><path d="M21,10 Q23,6 21,3 M29,10 Q31,6 29,3" stroke="#999" stroke-width="1.4" fill="none"/></svg>`;
    case 'werecatsisters': // Double-scoop ice cream cone
      return `<svg class="food-icon" viewBox="0 0 46 42"><polygon points="15,21 31,21 23,40" fill="#e6a852" stroke="#8c5818" stroke-width="1.6"/><circle cx="19" cy="17" r="7.5" fill="#ff8438" stroke="#a83c08" stroke-width="1.5"/><circle cx="28" cy="16" r="7.5" fill="#fff4e4" stroke="#b09c84" stroke-width="1.5"/><circle cx="23" cy="8" r="3" fill="#e01838"/></svg>`;
    case 'skelita': // Colorful Día de los Muertos Sugar Skull
      return `<svg class="food-icon" viewBox="0 0 46 42"><path d="M11,18 C11,8 35,8 35,18 C35,24 31,27 30,33 L16,33 C15,27 11,24 11,18 Z" fill="#fffaf4" stroke="#181018" stroke-width="1.8"/><circle cx="18" cy="18" r="3.6" fill="#ec008c" stroke="#181018" stroke-width="1.2"/><circle cx="28" cy="18" r="3.6" fill="#00b4d8" stroke="#181018" stroke-width="1.2"/><polygon points="23,21 21,25 25,25" fill="#ff7a00"/><line x1="18" y1="29" x2="28" y2="29" stroke="#181018" stroke-width="1.6"/><circle cx="23" cy="12" r="2.2" fill="#ffd000"/></svg>`;
    case 'jinafire': // Spicy Sichuan bowl with chopsticks & red chili
      return `<svg class="food-icon" viewBox="0 0 54 36"><path d="M9,18 L45,18 Q42,32 27,32 Q12,32 9,18 Z" fill="#c81028" stroke="#6e0614" stroke-width="1.6"/><line x1="12" y1="24" x2="42" y2="24" stroke="#f5c842" stroke-width="2"/><ellipse cx="27" cy="18" rx="18" ry="5" fill="#ffe6b0" stroke="#b87a24" stroke-width="1.4"/><path d="M18,17 Q26,12 35,16" stroke="#e01818" stroke-width="3.2" fill="none" stroke-linecap="round"/><line x1="30" y1="15" x2="48" y2="4" stroke="#22140c" stroke-width="2"/><line x1="34" y1="17" x2="50" y2="8" stroke="#22140c" stroke-width="2"/></svg>`;
    case 'catrine': // Parisian Mille-Feuille pastry
      return `<svg class="food-icon" viewBox="0 0 54 36"><ellipse cx="27" cy="29" rx="21" ry="5" fill="#f4eef8" stroke="#9c88b0" stroke-width="1.4"/><rect x="12" y="10" width="30" height="4.5" rx="1.5" fill="#f8f2ff" stroke="#8a68a8" stroke-width="1.2"/><rect x="12" y="14.5" width="30" height="4" fill="#ffe89c" stroke="#c09430" stroke-width="1"/><rect x="12" y="18.5" width="30" height="3.5" fill="#d89648" stroke="#8c5418" stroke-width="1"/><rect x="12" y="22" width="30" height="4" fill="#ffe89c" stroke="#c09430" stroke-width="1"/><rect x="12" y="26" width="30" height="3" fill="#d89648" stroke="#8c5418" stroke-width="1"/><circle cx="27" cy="8.5" r="2.8" fill="#d81858"/></svg>`;
    default:
      return '';
  }
}

function watermarkSvg(type, accent) {
  const c = accent || '#888888';
  switch (type) {
    case 'gears':
      return `<g transform="translate(745,575)" fill="none" stroke="${c}" stroke-width="10" opacity="0.16"><circle cx="60" cy="60" r="46" stroke-dasharray="14,10"/><circle cx="60" cy="60" r="20"/><circle cx="132" cy="110" r="30" stroke-dasharray="10,8"/><circle cx="132" cy="110" r="12"/></g>`;
    case 'wingedheart':
      return `<g transform="translate(730,585)" fill="${c}" opacity="0.16"><path d="M90 36 C78 14 48 20 48 44 C48 70 90 96 90 96 C90 96 132 70 132 44 C132 20 102 14 90 36 Z"/><path d="M46 46 Q10 22 4 50 Q20 62 46 66 Z M134 46 Q170 22 176 50 Q160 62 134 66 Z"/></g>`;
    case 'bats': // Draculaura: soft pink/black bat + heart watermark below Favorite Subject
      return `<g transform="translate(822,636) scale(0.82)" opacity="0.22"><path d="M40 24 C32 8 10 6 2 22 C12 20 18 28 20 38 C28 30 34 32 40 42 C46 32 52 30 60 38 C62 28 68 20 78 22 C70 6 48 8 40 24 Z" fill="#180814" stroke="#ec008c" stroke-width="2.5"/><path d="M92,16 C87,8 76,10 76,19 C76,28 92,37 92,37 C92,37 108,28 108,19 C108,10 97,8 92,16 Z" fill="#ec008c"/></g>`;
    case 'ankh':
      return `<g transform="translate(800,565)" fill="none" stroke="${c}" stroke-width="8" opacity="0.24"><ellipse cx="44" cy="34" rx="20" ry="26"/><line x1="44" y1="60" x2="44" y2="140"/><line x1="14" y1="84" x2="74" y2="84"/></g>`;
    case 'bubbles': // Lagoona: aqua bubbles + seahorse doodle
      return `<g fill="none" stroke="${c}" stroke-width="3.5" opacity="0.28"><circle cx="790" cy="610" r="26"/><circle cx="848" cy="660" r="18"/><circle cx="760" cy="675" r="12"/><circle cx="868" cy="595" r="10"/></g>`;
    case 'snowflakes':
      return `<g transform="translate(760,575)" stroke="${c}" stroke-width="5.5" stroke-linecap="round" opacity="0.22"><line x1="64" y1="8" x2="64" y2="120"/><line x1="8" y1="64" x2="120" y2="64"/><line x1="24" y1="24" x2="104" y2="104"/><line x1="104" y1="24" x2="24" y2="104"/></g>`;
    case 'paws':
      return `<g transform="translate(765,585) rotate(-12)" fill="${c}" opacity="0.18"><ellipse cx="64" cy="78" rx="34" ry="26"/><circle cx="28" cy="36" r="14"/><circle cx="52" cy="22" r="14"/><circle cx="78" cy="24" r="14"/><circle cx="100" cy="40" r="13"/></g>`;
    case 'chains':
      return `<g transform="translate(745,590) rotate(-15)" fill="none" stroke="${c}" stroke-width="8" opacity="0.18"><rect x="10" y="20" width="54" height="28" rx="14"/><rect x="48" y="34" width="54" height="28" rx="14"/><rect x="86" y="48" width="54" height="28" rx="14"/></g>`;
    case 'music':
      return `<g transform="translate(780,580)" fill="${c}" opacity="0.18"><circle cx="26" cy="96" r="16"/><rect x="38" y="24" width="8" height="72"/><circle cx="82" cy="84" r="16"/><rect x="94" y="12" width="8" height="72"/><polygon points="38,24 102,12 102,26 38,38"/></g>`;
    case 'headphones': // Holt: bold orange DJ headphones
      return `<g transform="translate(785,610) scale(0.75)" fill="none" stroke="#ff5e00" stroke-width="11" opacity="0.42"><path d="M22 86 A48 48 0 0 1 118 86"/><rect x="10" y="76" width="22" height="40" rx="8" fill="#ff5e00"/><rect x="108" y="76" width="22" height="40" rx="8" fill="#ff5e00"/></g>`;
    case 'basketball': // Deuce: neon-green basketball
      return `<g transform="translate(785,595) scale(0.85)" fill="none" stroke="#76c81e" stroke-width="5" opacity="0.32"><circle cx="56" cy="56" r="46"/><line x1="10" y1="56" x2="102" y2="56"/><line x1="56" y1="10" x2="56" y2="102"/><path d="M22 22 Q56 56 22 90 M90 22 Q56 56 90 90"/></g>`;
    case 'claws':
      return `<g transform="translate(765,585)" fill="${c}" opacity="0.18"><path d="M12 16 Q44 56 64 116 Q38 66 2 24 Z"/><path d="M44 10 Q76 50 96 112 Q70 60 34 18 Z"/><path d="M76 16 Q106 54 124 110 Q100 62 66 24 Z"/></g>`;
    case 'leaves':
      return `<g transform="translate(765,585)" fill="${c}" opacity="0.18"><path d="M20 100 Q40 20 116 14 Q100 92 20 100 Z"/><path d="M20 100 L110 20" stroke="#fff" stroke-width="3"/></g>`;
    case 'bolt':
    default:
      return `<g transform="translate(785,575) rotate(8)" fill="${c}" opacity="0.18"><polygon points="56,4 12,68 42,68 24,126 88,54 54,54"/></g>`;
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
    clip-path: polygon(0 0, 78% 0, 100% 100%, 0 100%);
    overflow: hidden;
  }
  .left-panel-svg { width: 100%; height: 100%; display: block; }
  .food-row { display: block; overflow: hidden; }
  .food-icon { float: right; width: 48px; height: 34px; margin: -4px 0 2px 6px; filter: drop-shadow(1px 2px 1.5px rgba(0, 0, 0, 0.28)); }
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
    <div class="left-strip">${leftPanelSvg(bio)}</div>

    <svg class="spiral-seam" viewBox="0 0 130 768" preserveAspectRatio="none">
      <defs>
        <linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#3a444c"/><stop offset="45%" stop-color="#d8e2e8"/><stop offset="100%" stop-color="#4e5a64"/></linearGradient>
      </defs>
      <path d="M 38,0 L 130,0 L 130,768 L 106,768 L 99,732 L 104,696 L 94,658 L 98,620 L 89,582 L 94,544 L 84,506 L 89,468 L 79,430 L 84,392 L 74,354 L 79,316 L 69,278 L 74,240 L 64,202 L 69,164 L 58,126 L 63,88 L 52,50 L 56,18 Z" fill="#ffffff"/>
      <g>
        ${Array.from({ length: 24 }, (_, i) => {
          const y = 30 + i * 31;
          const x = 44 + (i * 2.55);
          return `<circle cx="${(x + 7).toFixed(1)}" cy="${y}" r="6.2" fill="#4e6270" opacity="0.52"/><circle cx="${(x + 8.5).toFixed(1)}" cy="${y}" r="4.8" fill="#ffffff"/><path d="M ${(x - 10).toFixed(1)},${y - 3} Q ${(x - 1).toFixed(1)},${y - 10} ${(x + 9).toFixed(1)},${y - 1}" fill="none" stroke="url(#ringGrad)" stroke-width="3.2" stroke-linecap="round"/><path d="M ${(x - 9).toFixed(1)},${y + 4} Q ${(x - 1).toFixed(1)},${y - 2} ${(x + 8).toFixed(1)},${y + 3}" fill="none" stroke="#2c343a" stroke-width="1.6" opacity="0.65" stroke-linecap="round"/>`;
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
    <div class="food-row">${foodIconSvg(bio.slug)}<p>${esc(bio.favFood)}</p></div>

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
