/**
 * build-section-swfs.mjs — Génère les 6 vrais SWF Flash 9 HD 2x des onglets du menu principal
 * (FEARBOOK, REGISTRATION, ACADEMICS, ATHLETICS, THE ARTS, STUDENT LOUNGE)
 * à partir des vraies captures et visuels officiels 2011-2013 archivés dans site/assets/section-art/.
 *
 * Usage:
 *   node tools/build-section-swfs.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { findChrome } from './render-bio-hd.mjs';

const ART = path.resolve('site/assets/section-art');

function uri(file) {
  const p = path.join(ART, file);
  const buf = fs.readFileSync(p);
  const h = buf.subarray(0, 4).toString('hex');
  const mime = h === '89504e47' ? 'image/png' : h === '52494646' ? 'image/webp' : 'image/jpeg';
  return `data:${mime};base64,${buf.toString('base64')}`;
}

const COMMON_CSS = `
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 974px; height: 844px; overflow: hidden; background: #000000;
    -webkit-font-smoothing: antialiased;
    font-family: 'Candara', 'Trebuchet MS', sans-serif;
  }
  .canvas {
    position: relative; width: 974px; height: 844px;
    background: radial-gradient(ellipse at 50% 35%, #2b1238 0%, #14081c 70%, #09030d 100%);
    overflow: hidden;
  }
  /* Subtle gothic brick & cobweb texture matching 2012-2013 Monster High campus */
  .bricks {
    position: absolute; inset: 0; opacity: 0.14;
    background-image:
      linear-gradient(335deg, #000 23px, transparent 23px),
      linear-gradient(155deg, #000 23px, transparent 23px),
      linear-gradient(335deg, #000 23px, transparent 23px),
      linear-gradient(155deg, #000 23px, transparent 23px);
    background-size: 58px 58px;
    background-position: 0 2px, 4px 35px, 29px 31px, 34px 6px;
  }
  .ribbon-title {
    position: absolute; left: 26px; top: 204px; z-index: 10;
    background: #ec008c; color: #fff; padding: 6px 26px 5px 18px;
    font-family: 'Franklin Gothic Demi Cond', 'Arial Narrow', Impact, sans-serif;
    font-size: 25px; letter-spacing: 0.8px; text-transform: uppercase;
    transform: rotate(-2.2deg);
    border: 2.5px solid #000; box-shadow: 4px 4px 0 #000;
  }
  .blue-tag {
    display: inline-block; background: #00a8e1; color: #000;
    font-family: 'Franklin Gothic Demi Cond', 'Arial Narrow', Impact, sans-serif;
    font-size: 16px; font-weight: 900; padding: 4px 14px;
    border: 2px solid #000; text-transform: uppercase; letter-spacing: 0.5px;
    box-shadow: 3px 3px 0 #000;
  }
  .card-frame {
    background: #fff; border: 3px solid #000; box-shadow: 6px 6px 0 rgba(0,0,0,0.65);
  }
`;

function buildPageHtml(id) {
  if (id === 'fearbook') {
    return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${COMMON_CSS}
      .fb-wrap { position: absolute; left: 10px; top: 200px; width: 954px; height: 634px; display: flex; align-items: center; justify-content: center; }
      .fb-img { width: 954px; height: 634px; object-fit: cover; border: 3px solid #000; box-shadow: 0 8px 24px rgba(0,0,0,0.8); }
    </style></head><body><div class="canvas"><div class="bricks"></div>
      <div class="fb-wrap"><img class="fb-img" src="${uri('fb_cp56.jpg')}"></div>
    </div></body></html>`;
  }

  if (id === 'registration') {
    return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${COMMON_CSS}
      .reg-wrap { position: absolute; left: 10px; top: 196px; width: 954px; height: 640px; display: flex; align-items: center; justify-content: center; background: #0e0a12; }
      .reg-img { width: 954px; height: 640px; object-fit: cover; object-position: center top; border: 2px solid #000; }
    </style></head><body><div class="canvas"><div class="bricks"></div>
      <div class="reg-wrap"><img class="reg-img" src="${uri('goreientation.jpg')}"></div>
    </div></body></html>`;
  }

  if (id === 'academics') {
    return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${COMMON_CSS}
      .cork {
        position: absolute; left: 22px; top: 214px; width: 930px; height: 610px;
        background: linear-gradient(135deg, #2e193d 0%, #1d1029 100%);
        border: 4px solid #000; box-shadow: inset 0 0 40px rgba(0,0,0,0.7);
        padding: 46px 24px 20px;
      }
      .staff-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 18px; }
      .staff-card { background: #fff; border: 3px solid #000; box-shadow: 5px 5px 0 #000; overflow: hidden; }
      .staff-card img { width: 100%; height: 325px; object-fit: cover; object-position: top; display: block; }
      .courses-bar {
        margin-top: 18px; background: #100816; border: 2.5px solid #00a8e1;
        padding: 12px 18px; color: #fff; display: flex; justify-content: space-between; align-items: center;
      }
      .courses-bar h3 {
        font-family: 'Franklin Gothic Demi Cond', Impact, sans-serif; color: #ec008c;
        font-size: 20px; letter-spacing: 0.6px; margin-bottom: 4px;
      }
      .course-pills { display: flex; flex-wrap: wrap; gap: 8px; max-width: 640px; }
      .pill { background: #221330; border: 1.5px solid #ec008c; color: #fff; font-size: 12.5px; font-weight: 700; padding: 3px 10px; }
    </style></head><body><div class="canvas"><div class="bricks"></div>
      <div class="ribbon-title">ACADEMICS &amp; STAFF CREDENTIALS</div>
      <div class="cork">
        <div class="staff-grid">
          <div class="staff-card" style="transform:rotate(-1deg)"><img src="${uri('hackington.jpg')}"></div>
          <div class="staff-card" style="transform:rotate(0.7deg)"><img src="${uri('kindergrubber.jpg')}"></div>
          <div class="staff-card" style="transform:rotate(-0.6deg)"><img src="${uri('mummy.jpg')}"></div>
        </div>
        <div class="courses-bar">
          <div>
            <h3>MONSTER HIGH™ CURRICULUM</h3>
            <div style="font-size:12px;color:#ccc">Official Scaremester Course Catalog</div>
          </div>
          <div class="course-pills">
            <span class="pill">Mad Science</span><span class="pill">Home Ick</span><span class="pill">Biteology</span>
            <span class="pill">Dead Languages</span><span class="pill">Physical Deaducation</span><span class="pill">Monster Literature</span>
            <span class="pill">Dragonology</span><span class="pill">Clawculus</span>
          </div>
        </div>
      </div>
    </div></body></html>`;
  }

  if (id === 'athletics') {
    return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${COMMON_CSS}
      .gym {
        position: absolute; left: 22px; top: 214px; width: 930px; height: 610px;
        background: linear-gradient(180deg, #1b2421 0%, #121714 100%);
        border: 4px solid #000; display: grid; grid-template-columns: 310px 1fr; gap: 22px;
        padding: 44px 24px 22px;
      }
      .coach-box { background: #1f2a24; border: 3px solid #000; box-shadow: 6px 6px 0 #000; overflow: hidden; }
      .coach-box img { width: 100%; height: 536px; object-fit: cover; object-position: top; display: block; }
      .board { display: flex; flex-direction: column; gap: 16px; }
      .chalk {
        background: #172b1f; border: 5px solid #6b4423; box-shadow: 5px 5px 0 #000;
        padding: 18px 22px; color: #f2f5f0;
      }
      .chalk h3 {
        font-family: 'Franklin Gothic Demi Cond', Impact, sans-serif; color: #70e000;
        font-size: 24px; margin-bottom: 8px; letter-spacing: 0.5px;
      }
      .chalk p { font-size: 14px; line-height: 1.45; color: #e2ece4; }
      .teams { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
      .team-card { background: #fff; color: #111; border: 3px solid #000; box-shadow: 5px 5px 0 #000; padding: 14px 16px; }
      .team-card h4 { font-family: 'Franklin Gothic Demi Cond', Impact, sans-serif; color: #ec008c; font-size: 20px; margin-bottom: 4px; }
      .team-card p { font-size: 13px; line-height: 1.35; font-weight: 700; }
    </style></head><body><div class="canvas"><div class="bricks"></div>
      <div class="ribbon-title">MONSTER HIGH™ ATHLETICS</div>
      <div class="gym">
        <div class="coach-box"><img src="${uri('igor.jpg')}"></div>
        <div class="board">
          <div class="chalk">
            <h3>COACH IGOR — PHYSICAL DEDUCATION</h3>
            <p>"You can't hide from fitness! Whether you're shooting hoops on the Casketball court, tearing up the Skulltimate Roller Maze, or cheering with the Fearleading Squad, every monster reports to the gym!"</p>
          </div>
          <div class="teams">
            <div class="team-card">
              <h4>FEARLEADING SQUAD</h4>
              <p>Captain: Cleo de Nile™<br>Members: Frankie Stein™, Draculaura™, Clawdeen Wolf™, Ghoulia Yelps™, Lagoona Blue™.</p>
            </div>
            <div class="team-card">
              <h4>CASKETBALL TEAM</h4>
              <p>Star Players: Deuce Gorgon™, Clawd Wolf™, Manny Taur™.<br>Play Casketball Queen in the Games tab!</p>
            </div>
            <div class="team-card">
              <h4>SKULLTIMATE ROLLER MAZE</h4>
              <p>High-speed underground labyrinth racing! Defend the Monster High™ crest.</p>
            </div>
            <div class="team-card">
              <h4>SWIM TEAM</h4>
              <p>Captain: Lagoona Blue™ &amp; Gil Webber™.<br>Pool Rules: No electric monsters in the deep end!</p>
            </div>
          </div>
        </div>
      </div>
    </div></body></html>`;
  }

  if (id === 'arts') {
    return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${COMMON_CSS}
      .arts-wrap {
        position: absolute; left: 22px; top: 214px; width: 930px; height: 610px;
        background: #14081d; border: 4px solid #000; padding: 44px 20px 18px;
        display: grid; grid-template-columns: 1.35fr 1fr; gap: 18px;
      }
      .sheet { background: #fff; border: 3px solid #000; box-shadow: 6px 6px 0 #000; overflow: hidden; }
      .sheet img { width: 100%; height: 540px; object-fit: cover; object-position: top; display: block; }
    </style></head><body><div class="canvas"><div class="bricks"></div>
      <div class="ribbon-title">THE ARTS — OFFICIAL MUSIC &amp; LYRICS</div>
      <div class="arts-wrap">
        <div class="sheet"><img src="${uri('fright_song.jpg')}"></div>
        <div class="sheet"><img src="${uri('we_are_mh.jpg')}"></div>
      </div>
    </div></body></html>`;
  }

  // lounge
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${COMMON_CSS}
    .lounge-wrap {
      position: absolute; left: 22px; top: 214px; width: 930px; height: 610px;
      background: linear-gradient(135deg, #240c30 0%, #12061a 100%);
      border: 4px solid #000; padding: 46px 22px 20px;
      display: grid; grid-template-columns: 1fr 1fr; grid-template-rows: 1fr 1fr; gap: 18px;
    }
    .promo {
      position: relative; background: #000; border: 3px solid #000;
      box-shadow: 6px 6px 0 rgba(0,0,0,0.75); overflow: hidden;
    }
    .promo img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .promo-label {
      position: absolute; left: 10px; bottom: 10px; background: #ec008c; color: #fff;
      font-family: 'Franklin Gothic Demi Cond', Impact, sans-serif; font-size: 18px;
      padding: 3px 12px; border: 2px solid #000; box-shadow: 3px 3px 0 #000;
    }
    .radio-card {
      background: #fff; border: 3px solid #000; box-shadow: 6px 6px 0 rgba(0,0,0,0.75);
      display: flex; align-items: center; gap: 14px; padding: 14px;
    }
    .radio-card img { width: 175px; height: 160px; object-fit: contain; flex-shrink: 0; }
    .radio-card h3 { font-family: 'Franklin Gothic Demi Cond', Impact, sans-serif; color: #ec008c; font-size: 22px; margin-bottom: 6px; }
    .radio-card p { font-size: 13px; font-weight: 700; color: #111; line-height: 1.35; }
  </style></head><body><div class="canvas"><div class="bricks"></div>
    <div class="ribbon-title">STUDENT LOUNGE</div>
    <div class="lounge-wrap">
      <div class="promo">
        <img src="${uri('sweet1600.jpg')}">
        <div class="promo-label">DRACULAURA'S SWEET 1600</div>
      </div>
      <div class="promo">
        <img src="${uri('catacombs.jpg')}">
        <div class="promo-label">CREEPTASTIC CATACOMBS</div>
      </div>
      <div class="radio-card" style="grid-column: span 2;">
        <img src="${uri('radio_cupid.jpg')}">
        <div>
          <h3>ON THE AIR WITH C.A. CUPID™</h3>
          <p>Tune in to Monster High's late-night advice radio show! Got a crush on a normie, a freaky flaw crisis, or BFF drama in the creepateria? C.A. Cupid™ is live from the catacombs studio with killer relationship advice — plus explore the Digital Fearbook and Teen Scream Magazine right from the Student Lounge!</p>
        </div>
      </div>
    </div>
  </div></body></html>`;
}

const SECTIONS = ['fearbook', 'registration', 'academics', 'athletics', 'arts', 'lounge'];
const chrome = findChrome();

for (const id of SECTIONS) {
  const tmpHtml = path.join(ART, `${id}.tmp.html`);
  const tmpPng = path.join(ART, `${id}_hd.png`);
  const outSwf = path.resolve(`site/assets/en-US/pages/${id}/${id}_content.swf`);

  fs.writeFileSync(tmpHtml, buildPageHtml(id), 'utf8');
  try {
    execFileSync(chrome, [
      '--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
      '--window-size=974,844', '--force-device-scale-factor=2',
      '--virtual-time-budget=2000',
      `--screenshot=${tmpPng}`,
      'file:///' + tmpHtml.replace(/\\/g, '/'),
    ], { stdio: 'pipe' });
  } finally {
    fs.rmSync(tmpHtml, { force: true });
  }

  execFileSync(process.execPath, [
    path.resolve('tools/build-bio-swf.mjs'),
    '--out', outSwf,
    '--image', tmpPng,
    '--clean',
    '--width', '974',
  ], { stdio: 'pipe' });

  fs.rmSync(tmpPng, { force: true });
  console.log(`[OK] ${id.padEnd(14)} => ${Math.round(fs.statSync(outSwf).size / 1024)} KB`);
}
