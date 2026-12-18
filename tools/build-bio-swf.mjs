/**
 * build-bio-swf.mjs — Génère un vrai fichier Flash 9 (.swf) de fiche étudiante Monster High G1
 * en clonant l'architecture native de mh_clawdeen.swf (com.mh.BaseProfile, back_btn, sons,
 * handshake shell.swf) et en injectant la capture haute définition authentique de la fiche
 * en PNG lossless (Tag 21) ou JPEG+alpha optimisé (Tag 35 DefineBitsJPEG3, --jpeg3) dans profile_mc.
 *
 * Usage:
 *   node tools/build-bio-swf.mjs --slug frankie --image <chemin.png> [--y 214] [--width 974]
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { execFileSync } from 'node:child_process';

const BASE_SWF = path.resolve('site/assets/en-US/pages/bios_clawdeen/mh_clawdeen.swf');

class BitWriter {
  constructor() {
    this.bytes = [];
    this.cur = 0;
    this.bits = 0;
  }
  writeBits(val, n) {
    for (let i = n - 1; i >= 0; i--) {
      this.cur = (this.cur << 1) | ((val >>> i) & 1);
      this.bits++;
      if (this.bits === 8) {
        this.bytes.push(this.cur);
        this.cur = 0;
        this.bits = 0;
      }
    }
  }
  writeSBits(val, n) {
    this.writeBits(val & ((1 << n) - 1), n);
  }
  align() {
    if (this.bits > 0) {
      this.bytes.push(this.cur << (8 - this.bits));
      this.cur = 0;
      this.bits = 0;
    }
  }
  toBuffer() {
    this.align();
    return Buffer.from(this.bytes);
  }
}

function signedBitsNeeded(...vals) {
  let maxBits = 1;
  for (const v of vals) {
    let bits = 1;
    if (v > 0) bits = Math.floor(Math.log2(v)) + 2;
    else if (v < 0) bits = Math.floor(Math.log2(-v - 1 || 1)) + 2;
    if (v === -1) bits = 2;
    if (bits > maxBits) maxBits = bits;
  }
  return maxBits;
}

function encodeRect(xmin, xmax, ymin, ymax) {
  const bw = new BitWriter();
  const n = signedBitsNeeded(xmin, xmax, ymin, ymax);
  bw.writeBits(n, 5);
  bw.writeSBits(xmin, n);
  bw.writeSBits(xmax, n);
  bw.writeSBits(ymin, n);
  bw.writeSBits(ymax, n);
  return bw.toBuffer();
}

function encodeMatrix({ scaleX = 1, scaleY = 1, tx = 0, ty = 0 }) {
  const bw = new BitWriter();
  const hasScale = scaleX !== 1 || scaleY !== 1;
  bw.writeBits(hasScale ? 1 : 0, 1);
  if (hasScale) {
    const sx = Math.round(scaleX * 65536);
    const sy = Math.round(scaleY * 65536);
    const n = signedBitsNeeded(sx, sy);
    bw.writeBits(n, 5);
    bw.writeSBits(sx, n);
    bw.writeSBits(sy, n);
  }
  bw.writeBits(0, 1); // HasRotate = 0
  const txT = Math.round(tx * 20);
  const tyT = Math.round(ty * 20);
  if (txT === 0 && tyT === 0) {
    bw.writeBits(0, 5);
  } else {
    const n = signedBitsNeeded(txT, tyT);
    bw.writeBits(n, 5);
    bw.writeSBits(txT, n);
    bw.writeSBits(tyT, n);
  }
  return bw.toBuffer();
}

function makeTag(code, payload) {
  if (payload.length < 0x3f && code !== 21 && code !== 35 && code !== 36) {
    const hdr = Buffer.alloc(2);
    hdr.writeUInt16LE((code << 6) | payload.length, 0);
    return Buffer.concat([hdr, payload]);
  }
  const hdr = Buffer.alloc(6);
  hdr.writeUInt16LE((code << 6) | 0x3f, 0);
  hdr.writeUInt32LE(payload.length, 2);
  return Buffer.concat([hdr, payload]);
}

function buildDefineBitsPNG(charId, pngBuf) {
  const idBuf = Buffer.alloc(2);
  idBuf.writeUInt16LE(charId, 0);
  return makeTag(21, Buffer.concat([idBuf, pngBuf]));
}

function buildDefineBitsJPEG3(charId, pngPath) {
  // Convertit le PNG RGBA 2x (1948x1688) en JPEG 4:2:0 (luma 2x nette + chroma 1:1) + masque alpha zlib -> Tag 35 DefineBitsJPEG3 (< 450 Ko garanti)
  const py = `
import sys, zlib
from io import BytesIO
from PIL import Image
im = Image.open(sys.argv[1]).convert('RGBA')
rgb = Image.new('RGB', im.size, (0, 0, 0))
rgb.paste(im, mask=im.split()[3])
alpha_z = zlib.compress(im.split()[3].tobytes(), level=9)
jpeg_bytes = b''
for q in (80, 75, 70, 65):
    jb = BytesIO()
    rgb.save(jb, format='JPEG', quality=q, subsampling=2, optimize=True)
    jpeg_bytes = jb.getvalue()
    if len(jpeg_bytes) + len(alpha_z) <= 395000:
        break
sys.stdout.buffer.write(len(jpeg_bytes).to_bytes(4, 'little') + jpeg_bytes + alpha_z)
`;
  const packed = execFileSync('python', ['-c', py, pngPath], { maxBuffer: 20 * 1024 * 1024 });
  const jpegLen = packed.readUInt32LE(0);
  const jpegAndAlpha = packed.subarray(4);
  const hdr = Buffer.alloc(6);
  hdr.writeUInt16LE(charId, 0);
  hdr.writeUInt32LE(jpegLen, 2);
  return makeTag(35, Buffer.concat([hdr, jpegAndAlpha]));
}

function buildBitmapRectShape(shapeId, bitmapId, widthPx, heightPx) {
  const wT = Math.round(widthPx * 20);
  const hT = Math.round(heightPx * 20);

  const idBuf = Buffer.alloc(2);
  idBuf.writeUInt16LE(shapeId, 0);
  const bounds = encodeRect(0, wT, 0, hT);

  // FillStyleArray: 1 clipped smoothed bitmap fill (0x41)
  const fillHdr = Buffer.alloc(4);
  fillHdr[0] = 1; // FillStyleCount
  fillHdr[1] = 0x41; // Clipped bitmap fill (smoothed)
  fillHdr.writeUInt16LE(bitmapId, 2);
  const bmpMatrix = encodeMatrix({ scaleX: 20, scaleY: 20, tx: 0, ty: 0 });
  const lineCount = Buffer.from([0x00]); // LineStyleCount = 0

  // SHAPE records
  const bw = new BitWriter();
  bw.writeBits(1, 4); // NumFillBits = 1
  bw.writeBits(0, 4); // NumLineBits = 0

  // StyleChangeRecord: MoveTo(0, 0), FillStyle0 = 1
  bw.writeBits(0, 1); // TypeFlag = 0
  bw.writeBits(0, 1); // StateNewStyles
  bw.writeBits(0, 1); // StateLineStyle
  bw.writeBits(0, 1); // StateFillStyle1
  bw.writeBits(1, 1); // StateFillStyle0
  bw.writeBits(1, 1); // StateMoveTo
  bw.writeBits(0, 5); // MoveBits = 0 (0, 0)
  bw.writeBits(1, 1); // FillStyle0 = 1

  // Helper: StraightEdgeRecord (horizontal or vertical)
  const writeEdge = (vert, delta) => {
    const n = Math.max(2, signedBitsNeeded(delta));
    bw.writeBits(1, 1); // TypeFlag = 1 (Edge)
    bw.writeBits(1, 1); // StraightFlag = 1
    bw.writeBits(n - 2, 4); // NumBits - 2
    bw.writeBits(0, 1); // GeneralLineFlag = 0
    bw.writeBits(vert ? 1 : 0, 1); // VertLineFlag
    bw.writeSBits(delta, n);
  };
  writeEdge(false, wT);  // top: (0,0) -> (w,0)
  writeEdge(true, hT);   // right: (w,0) -> (w,h)
  writeEdge(false, -wT); // bottom: (w,h) -> (0,h)
  writeEdge(true, -hT);  // left: (0,h) -> (0,0)

  // EndShapeRecord
  bw.writeBits(0, 6);

  return makeTag(2, Buffer.concat([idBuf, bounds, fillHdr, bmpMatrix, lineCount, bw.toBuffer()]));
}

function buildPlaceObject2(depth, charId, matrix) {
  const flags = 0x02 | 0x04; // HasCharacter | HasMatrix
  const hdr = Buffer.alloc(5);
  hdr[0] = flags;
  hdr.writeUInt16LE(depth, 1);
  hdr.writeUInt16LE(charId, 3);
  return makeTag(26, Buffer.concat([hdr, encodeMatrix(matrix)]));
}

function buildPlaceBackBtn(depth, charId, matrix) {
  // Flags: HasCharacter (0x02) | HasMatrix (0x04) | HasRatio (0x10) | HasName (0x20) = 0x36
  const hdr = Buffer.alloc(5);
  hdr[0] = 0x36;
  hdr.writeUInt16LE(depth, 1);
  hdr.writeUInt16LE(charId, 3);
  const mat = encodeMatrix(matrix);
  const ratio = Buffer.alloc(2);
  ratio.writeUInt16LE(1, 0);
  const name = Buffer.from('back_btn\0', 'ascii');
  return makeTag(26, Buffer.concat([hdr, mat, ratio, name]));
}

function parsePngDimensions(buf) {
  if (buf.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a') {
    throw new Error('Image source invalide (PNG attendu)');
  }
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

function patchProfileSwf(baseSwfPath, pngPath, outSwfPath, { yOffset = 214, targetWidth = 974, backX = 6, backY = 792, backScale = 1.12, hd = false, clean = false, jpeg3 = false } = {}) {
  const raw = fs.readFileSync(baseSwfPath);
  const sig = raw.subarray(0, 3).toString('ascii');
  const ver = raw[3];
  const body = sig === 'CWS' ? zlib.inflateSync(raw.subarray(8)) : raw.subarray(8);

  // Skip SWF header RECT + fps(2) + frameCount(2)
  const nbits = body[0] >> 3;
  const rectBytes = Math.ceil((5 + nbits * 4) / 8);
  const headerPrefix = body.subarray(0, rectBytes + 4);

  const pngBuf = fs.readFileSync(pngPath);
  const { width, height } = parsePngDimensions(pngBuf);
  const scale = targetWidth / width;

  const BITMAP_ID = 200;
  const SHAPE_ID = 201;
  const bmpTag = jpeg3 ? buildDefineBitsJPEG3(BITMAP_ID, pngPath) : buildDefineBitsPNG(BITMAP_ID, pngBuf);
  const shapeTag = buildBitmapRectShape(SHAPE_ID, BITMAP_ID, width, height);
  // In --clean mode (full sections like Fearbook/Lounge), place at depth 279 over everything;
  // in --hd bio mode, place at depth 100 (BELOW native vector findonline_mc=117 & back_btn=281).
  const placeDepth = clean ? 279 : hd ? 100 : 279;
  const placeY = (hd || clean) ? 0 : yOffset;
  const placeTag = buildPlaceObject2(placeDepth, SHAPE_ID, { scaleX: scale, scaleY: scale, tx: 0, ty: placeY });

  // Walk top-level tags, inject bmpTag + shapeTag right before Sprite 95 (profile_mc)
  const outTags = [];
  let offset = rectBytes + 4;
  let injected = false;
  while (offset < body.length) {
    const start = offset;
    const hdr = body.readUInt16LE(offset);
    offset += 2;
    const code = hdr >> 6;
    let len = hdr & 0x3f;
    if (len === 0x3f) {
      len = body.readUInt32LE(offset);
      offset += 4;
    }
    const data = body.subarray(offset, offset + len);
    offset += len;

    if ((hd || clean) && (code === 21 || code === 35)) {
      // Purge les 2 bitmaps inutilisés de Clawdeen (~200 Ko économisés par SWF)
      continue;
    } else if (code === 39 && data.readUInt16LE(0) === 95) {
      outTags.push(bmpTag, shapeTag);

      // Keep only named native AS3 clips (findonline_mc=117, friendscontainer_mc=277) + white bg=1 if not hd
      const spritePrefix = data.subarray(0, 4);
      const subTags = [];
      let so = 4;
      let placed = false;
      const keepDepths = (hd || clean) ? new Set([117, 277]) : new Set([1, 117, 277]);
      while (so < data.length) {
        const sStart = so;
        const sh = data.readUInt16LE(so);
        so += 2;
        const sc = sh >> 6;
        let sl = sh & 0x3f;
        if (sl === 0x3f) {
          sl = data.readUInt32LE(so);
          so += 4;
        }
        const sPayload = data.subarray(so, so + sl);
        so += sl;
        if (sc === 1 && !placed) {
          subTags.push(placeTag);
          placed = true;
        }
        if (sc === 26 || sc === 70) {
          const depth = sPayload.readUInt16LE(sc === 70 ? 2 : 1);
          if (!keepDepths.has(depth)) continue;
          if (clean && depth === 117) {
            // Move findonline_mc off-stage in --clean mode so it never peeks below y=844
            const hdr117 = Buffer.alloc(5);
            hdr117[0] = 0x26; // HasCharacter | HasMatrix | HasName
            hdr117.writeUInt16LE(117, 1);
            hdr117.writeUInt16LE(87, 3);
            subTags.push(makeTag(26, Buffer.concat([hdr117, encodeMatrix({ scaleX: 0.01, scaleY: 0.01, tx: -500, ty: -500 }), Buffer.from('findonline_mc\0', 'ascii')])));
            continue;
          }
        }
        subTags.push(data.subarray(sStart, so));
        if (sc === 0) break;
      }
      outTags.push(makeTag(39, Buffer.concat([spritePrefix, ...subTags])));
      injected = true;
    } else if (clean && code === 26 && data.length >= 5 && data.readUInt16LE(3) === 100) {
      // Move back_btn off-stage in --clean mode (keeps AS3 reference valid without showing a floating Back button)
      outTags.push(buildPlaceBackBtn(281, 100, { scaleX: 0.01, scaleY: 0.01, tx: -500, ty: -500 }));
    } else if (!hd && !clean && code === 26 && data.length >= 5 && data.readUInt16LE(3) === 100) {
      // Reposition real interactive back_btn cleanly over the baked-in Back button (screenshot mode only)
      outTags.push(buildPlaceBackBtn(281, 100, { scaleX: backScale, scaleY: backScale, tx: backX, ty: backY }));
    } else {
      outTags.push(body.subarray(start, offset));
    }
    if (code === 0) break;
  }

  if (!injected) throw new Error('Sprite 95 (profile_mc) introuvable dans le SWF de base');

  const newBody = Buffer.concat([headerPrefix, ...outTags]);
  const compressed = zlib.deflateSync(newBody);
  const swfHdr = Buffer.alloc(8);
  swfHdr.write('CWS', 0, 'ascii');
  swfHdr[3] = ver;
  swfHdr.writeUInt32LE(8 + newBody.length, 4);

  fs.mkdirSync(path.dirname(outSwfPath), { recursive: true });
  fs.writeFileSync(outSwfPath, Buffer.concat([swfHdr, compressed]));

  // Preserve existing native Mattel <data><settings> config.xml + friends_box.swf if present
  const configPath = path.join(path.dirname(outSwfPath), 'config.xml');
  if (!fs.existsSync(configPath)) {
    fs.writeFileSync(
      configPath,
      `<?xml version="1.0" encoding="utf-8" ?>\n<data>\n\t<settings>\n\t\t<findOnlineURL>/games</findOnlineURL>\n\t\t<biosURL>/bios</biosURL>\n\t\t<friendsBoxURL>friends_box.swf</friendsBoxURL>\n\t\t<friendsBoxPosition x="0" y="0" />\n\t\t<friends />\n\t</settings>\n</data>\n`,
      'utf8'
    );
  }
  const fbSrc = path.join(path.dirname(baseSwfPath), 'friends_box.swf');
  const fbDst = path.join(path.dirname(outSwfPath), 'friends_box.swf');
  if (!clean && fs.existsSync(fbSrc) && !fs.existsSync(fbDst)) {
    fs.copyFileSync(fbSrc, fbDst);
  }

  return {
    outSwfPath,
    configPath,
    pngDims: `${width}x${height}`,
    scale: +scale.toFixed(4),
    yOffset: placeY,
    hd,
    clean,
    swfBytes: 8 + compressed.length,
  };
}

// CLI
const args = process.argv.slice(2);
const getArg = (flag, fallback) => {
  const i = args.indexOf(flag);
  return i !== -1 && args[i + 1] ? args[i + 1] : fallback;
};
const slug = getArg('--slug', null);
const img = getArg('--image', null);
const customOut = getArg('--out', null);
const yOffset = Number(getArg('--y', '214'));
const targetWidth = Number(getArg('--width', '974'));
const backX = Number(getArg('--back-x', '6'));
const backY = Number(getArg('--back-y', '792'));
const backScale = Number(getArg('--back-scale', '1.12'));
const hd = args.includes('--hd');
const clean = args.includes('--clean');
const jpeg3 = args.includes('--jpeg3');

if ((!slug && !customOut) || !img) {
  console.error('Usage: node tools/build-bio-swf.mjs --slug <slug>|--out <out.swf> --image <path.png> [--hd] [--clean] [--jpeg3]');
  process.exit(1);
}

const outPath = customOut ? path.resolve(customOut) : path.resolve(`site/assets/en-US/pages/bios_${slug}/mh_${slug}.swf`);
const info = patchProfileSwf(BASE_SWF, path.resolve(img), outPath, { yOffset, targetWidth, backX, backY, backScale, hd, clean, jpeg3 });
console.log('Generated SWF:', info);
