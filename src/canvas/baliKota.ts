import { R, poly, hash } from './backgrounds';
import type { Wind } from './physics';
import { drawTree } from './trees';

export const BALI_CUTSCENE_DURATION = 9.2;

let cachedBaliBg: HTMLCanvasElement | null = null;

// Five-by-seven bitmap lettering keeps every sign crisp and independent of web-font loading.
const SIGN_GLYPHS: Record<string, string[]> = {
 A:['01110','10001','10001','11111','10001','10001','10001'], B:['11110','10001','10001','11110','10001','10001','11110'],
 D:['11110','10001','10001','10001','10001','10001','11110'], E:['11111','10000','10000','11110','10000','10000','11111'],
 G:['01111','10000','10000','10111','10001','10001','01110'], I:['111','010','010','010','010','010','111'],
 J:['00111','00010','00010','00010','10010','10010','01100'], K:['10001','10010','10100','11000','10100','10010','10001'],
 L:['10000','10000','10000','10000','10000','10000','11111'], N:['10001','11001','11001','10101','10011','10011','10001'],
 O:['01110','10001','10001','10001','10001','10001','01110'], P:['11110','10001','10001','11110','10000','10000','10000'],
 R:['11110','10001','10001','11110','10100','10010','10001'], S:['01111','10000','10000','01110','00001','00001','11110'],
 T:['11111','00100','00100','00100','00100','00100','00100'], U:['10001','10001','10001','10001','10001','10001','01110'],
 ' ':['000','000','000','000','000','000','000'],
};
function pixelSignText(c: CanvasRenderingContext2D, text: string, cx: number, y: number, color: string) {
  const glyphs = [...text].map(ch => SIGN_GLYPHS[ch] || SIGN_GLYPHS[' ']);
  const width = glyphs.reduce((sum, glyph) => sum + glyph[0].length + 1, -1);
  let x = Math.round(cx - width / 2);
  for (const glyph of glyphs) {
    glyph.forEach((row, yy) => [...row].forEach((pixel, xx) => { if (pixel === '1') R(c, x + xx, y + yy, 1, 1, color); }));
    x += glyph[0].length + 1;
  }
}

function drawFrangipaniTree(c: CanvasRenderingContext2D, x: number, y: number, scale = 1) {
  // Use the same layered, outlined pixel-tree sprites as the Kalimantan mainland.
  drawTree(c, x, y, scale * 0.8);
  for (let i = 0; i < 13; i++) {
    const dx = Math.round((hash(i, x) - .5) * 48 * scale);
    const dy = Math.round((-47 - hash(i, y) * 29) * scale);
    R(c, x + dx, y + dy, 3, 3, '#fff4d6');
    R(c, x + dx + 1, y + dy + 1, 1, 1, '#eac45d');
  }
}

// Balinese tiled house, drawn from deliberately stepped, outlined pixels.
function drawBaliHouse(c: CanvasRenderingContext2D, x: number, y: number, variant: number) {
  R(c, x - 8, y + 3, 188, 12, '#30452e');
  R(c, x, y - 86, 172, 92, '#453329');
  R(c, x + 5, y - 80, 162, 80, variant ? '#d6ba98' : '#ddd0ab');
  R(c, x + 5, y - 80, 162, 5, '#a99172');
  R(c, x + 6, y - 75, 6, 62, '#e8d8b7');
  R(c, x + 153, y - 75, 10, 62, '#ba9f7b');
  for (let i = 0; i < 42; i++) {
    const dx = 11 + Math.floor(hash(i, x) * 150), dy = 14 + Math.floor(hash(i, y) * 56);
    R(c, x + dx, y - dy, 2 + i % 3, 1, i % 2 ? '#d2bc9a' : '#e8d8b8');
  }
  R(c, x + 5, y - 12, 162, 12, '#8b7861');
  for (let row = 0; row < 9; row++) {
    const inset = (8 - row) * 5;
    R(c, x - 12 + inset, y - 126 + row * 6, 196 - inset * 2, 7, row % 2 ? '#9d442d' : '#b65537');
    for (let tile = x - 8 + inset + (row % 2) * 6; tile < x + 178 - inset; tile += 12) {
      R(c, tile, y - 124 + row * 6, 8, 1, '#dc8052');
      R(c, tile + 8, y - 123 + row * 6, 1, 3, '#783528');
    }
  }
  // Individually lit clay tiles, ridge caps and carved roof finials.
  for (let row = 0; row < 8; row++) {
    const inset = (8 - row) * 5;
    for (let tx = x - 9 + inset + (row % 2) * 6; tx < x + 174 - inset; tx += 12) {
      R(c, tx, y - 126 + row * 6, 9, 1, row % 2 ? '#e08457' : '#cc6b46');
      R(c, tx + 1, y - 125 + row * 6, 7, 1, '#bf6040');
      R(c, tx + 9, y - 124 + row * 6, 1, 3, '#743927');
    }
  }
  for (const fx of [x + 28, x + 141]) {
    R(c, fx - 2, y - 130, 6, 5, '#6e3d29'); R(c, fx - 1, y - 133, 4, 4, '#cb9357');
    R(c, fx, y - 135, 2, 3, '#ecd091');
  }
  R(c, x + 27, y - 127, 118, 4, '#70402c');
  R(c, x - 13, y - 74, 198, 5, '#5a3425');
  R(c, x - 12, y - 77, 196, 3, '#e4b15d');
  for (const wx of [x + 19, x + 119]) {
    R(c, wx - 4, y - 60, 38, 43, '#61442f');
    R(c, wx, y - 56, 30, 34, '#779693');
    R(c, wx + 3, y - 53, 9, 9, '#b9d3c4');
    R(c, wx + 14, y - 56, 3, 34, '#634933');
    R(c, wx, y - 42, 30, 3, '#634933');
    R(c, wx - 5, y - 17, 40, 4, '#b78c60');
  }
  R(c, x + 66, y - 62, 41, 62, '#4b3326');
  R(c, x + 70, y - 58, 33, 58, '#82593a');
  R(c, x + 73, y - 55, 12, 22, '#a6784c');
  R(c, x + 89, y - 55, 11, 22, '#a6784c');
  R(c, x + 97, y - 30, 2, 3, '#f5cb76');
  R(c, x + 59, y, 55, 5, '#c0ab87');
  for (let xx = x + 9; xx < x + 163; xx += 21) R(c, xx, y - 9, 18, 1, '#ab9880');
  for (const px of [x - 3, x + 162]) {
    R(c, px, y - 13, 12, 13, '#ac5639'); R(c, px - 2, y - 15, 16, 3, '#d88b59');
    R(c, px + 2, y - 23, 8, 9, '#56804a'); R(c, px, y - 26, 12, 5, '#76a85a');
    R(c, px + 5, y - 27, 3, 3, '#ffefc8');
  }  // Carved timber pillars, masonry, wood panels and planted window boxes.
  for (const px of [x + 7, x + 158]) {
    R(c, px, y - 71, 7, 60, '#7b5238'); R(c, px + 1, y - 70, 2, 56, '#c59a67');
    R(c, px - 2, y - 14, 11, 4, '#6b4a35'); R(c, px - 2, y - 72, 11, 3, '#e2bb7c');
  }
  for (let yy = y - 10; yy < y; yy += 4) for (let xx = x + 12 + (yy % 2) * 4; xx < x + 155; xx += 13)
    R(c, xx, yy, 10, 1, '#c4ae8e');
  for (const wx of [x + 19, x + 119]) {
    R(c, wx - 4, y - 18, 38, 5, '#785039'); R(c, wx - 3, y - 19, 36, 2, '#d5a468');
    for (let dx = 1; dx < 29; dx += 7) {
      R(c, wx + dx, y - 23, 5, 4, '#568449'); R(c, wx + dx + 1, y - 24, 2, 2, dx % 2 ? '#f1d8a7' : '#d47b5f');
    }
    R(c, wx + 2, y - 54, 7, 1, '#f4e7c8');
  }
  R(c, x + 72, y - 27, 29, 1, '#c59257');
  R(c, x + 72, y - 11, 29, 1, '#593e2e');
  R(c, x + 57, y + 4, 59, 4, '#756553'); R(c, x + 53, y + 8, 67, 3, '#bdac8d');
  drawOffering(c, x + 106, y - 6);

}

function drawCandiBentar(c: CanvasRenderingContext2D, cx: number, baseY: number) {
  // Iconic Balinese Red-Brick Majapahit Split Gateway (Gapura Candi Bentar) flanking harbor avenue!
  for (const side of [-1, 1]) {
    const gx = side < 0 ? cx - 78 : cx + 44;
    // Ground shadow
    R(c, gx - 4, baseY - 4, 42, 10, 'rgba(12, 18, 15, 0.34)');
    // Stepped sandstone & carved red-terracotta tower tiers
    R(c, gx, baseY - 16, 34, 16, '#8c3322');
    R(c, gx + 2, baseY - 14, 30, 3, '#d9a84e');
    for (let tier = 0; tier < 6; tier++) {
      const tw = 30 - tier * 4;
      const tx = side < 0 ? gx + (30 - tw) : gx + 4;
      const ty = baseY - 28 - tier * 12;
      R(c, tx, ty, tw, 12, tier % 2 === 0 ? '#b84028' : '#9e341f');
      R(c, tx, ty, tw, 2, '#e06346');
      R(c, tx + 2, ty + 4, Math.max(4, tw - 4), 2, '#eab95b'); // Balinese gold sandstone trim
    }
    // Layered brick joints, sandstone cornices and tiny guardian reliefs.
    for (let tier = 0; tier < 6; tier++) {
      const tw = 30 - tier * 4, tx = side < 0 ? gx + (30 - tw) : gx + 4;
      const ty = baseY - 28 - tier * 12;
      for (let bx = tx + 2; bx < tx + tw - 2; bx += 7) {
        R(c, bx, ty + 8, 5, 1, '#d46a49'); R(c, bx + 5, ty + 8, 1, 3, '#713222');
      }
      R(c, tx - 1, ty + 10, tw + 2, 2, '#713822');
      if (tw > 12) { R(c, tx + 4, ty + 3, 2, 3, '#f2c476'); R(c, tx + tw - 6, ty + 3, 2, 3, '#f2c476'); }
    }
    R(c, gx - 2, baseY - 20, 38, 4, '#613526'); R(c, gx - 1, baseY - 20, 36, 1, '#f1b975');
    // Poleng black-and-white sacred guardian cloth wrapped at base!
    for (let py = 0; py < 3; py++) {
      for (let px = 0; px < 8; px++) {
        R(c, gx + 3 + px * 3, baseY - 12 + py * 3, 3, 3, (px + py) % 2 === 0 ? '#f5f2eb' : '#1f2124');
      }
    }
  }
}

function drawPuraMeru(c: CanvasRenderingContext2D, x: number, y: number) {
  // Traditional 3-tier thatched ijuk Balinese Pura Meru courtyard shrine
  R(c, x - 38, y - 6, 76, 12, 'rgba(10, 18, 14, 0.30)');
  R(c, x - 32, y - 24, 64, 24, '#9c3a27');
  R(c, x - 34, y - 26, 68, 4, '#d9a74a');
  R(c, x - 18, y - 44, 36, 20, '#593b28');
  for (const [w, ty] of [[72, y - 52], [54, y - 70], [36, y - 86]] as [number, number][]) {
    poly(c, [[x - w * 0.5, ty + 12], [x - w * 0.32, ty], [x + w * 0.32, ty], [x + w * 0.5, ty + 12]], '#26211f');
    R(c, x - w * 0.5, ty + 11, w, 2, '#c99b42');
  }
  // Dark layered thatch, overhanging fringe, gold trim and carved stone base.
  for (const [w, ty] of [[72, y - 52], [54, y - 70], [36, y - 86]] as [number, number][]) {
    for (let row = 3; row < 11; row += 3) {
      const inset = Math.round((11 - row) * w * .015);
      for (let xx = x - w / 2 + inset + row % 4; xx < x + w / 2 - inset - 2; xx += 5) {
        R(c, xx, ty + row, 3, 1, row % 2 ? '#594b38' : '#3b342b');
      }
    }
    for (let xx = x - w / 2 + 2; xx < x + w / 2 - 2; xx += 4) R(c, xx, ty + 13, 2, 2, '#3b3025');
  }
  for (let xx = x - 29; xx < x + 28; xx += 8) {
    R(c, xx, y - 19, 5, 2, '#d29756'); R(c, xx + 1, y - 13, 3, 3, '#6b3024');
    R(c, xx, y - 6, 5, 1, '#dfae6b');
  }
  R(c, x - 2, y - 94, 4, 8, '#f5c84c');
}

function drawBrokenRoadPothole(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, puddle: boolean) {
  // Broken asphalt uses stepped, irregular silhouettes rather than rectangular boxes.
  const cx = x + w / 2, cy = y + h / 2;
  const shape = (inset: number, color: string) => {
    for (let yy = inset; yy < h - inset; yy += 2) {
      const dy = Math.abs((yy - h / 2) / (h / 2));
      const edge = Math.floor((1 - Math.sqrt(Math.max(0, 1 - dy * dy))) * w * .32 / 2) * 2;
      const wobble = ((yy * 7 + Math.floor(x)) % 7 < 3 ? 2 : 0);
      const left = x + edge + inset + wobble;
      const right = x + w - edge - inset - ((yy % 6 === 0) ? 3 : 0);
      if (right > left) R(c, left, y + yy, right - left, 2, color);
    }
  };
  shape(0, '#292e2d'); shape(3, '#7c7060'); shape(5, '#4d3b30'); shape(7, puddle ? '#456d74' : '#342b28');
  if (puddle) {
    R(c, cx - w * .22, cy - 3, w * .38, 2, '#86b4b6');
    R(c, cx + w * .08, cy + 2, w * .12, 1, '#9dc7c4');
  }
  // Branching fissures and scattered aggregate around the crater.
  for (const [sx, sy, dx, dy] of [[x+3,y+4,-1,-1],[x+w-4,y+5,1,-1],[x+8,y+h-3,-1,1],[x+w-9,y+h-2,1,1]] as [number,number,number,number][]) {
    for (let i = 0; i < 4; i++) { R(c, sx + dx * i * 3, sy + dy * i * 2, 4, 1, '#2d302e'); }
  }
  for (let i = 0; i < 7; i++) {
    const gx = x - 7 + Math.floor(hash(i, x) * (w + 14)), gy = y - 4 + Math.floor(hash(i, y) * (h + 8));
    R(c, gx, gy, 2 + i % 3, 1, i % 2 ? '#888073' : '#3b3c39');
  }
}

// Small reusable hand-drawn details, all aligned to the world pixel grid.
function drawOffering(c: CanvasRenderingContext2D, x: number, y: number) {
  R(c, x, y + 3, 11, 3, '#684b31');
  R(c, x + 1, y + 1, 9, 3, '#d2a766');
  R(c, x + 1, y, 3, 2, '#edcc42'); R(c, x + 5, y, 3, 2, '#f4e8d4');
  R(c, x + 8, y, 2, 2, '#dd704d'); R(c, x + 5, y - 3, 1, 4, '#634e3b');
}

function drawPalm(c: CanvasRenderingContext2D, x: number, y: number) {
  R(c, x - 14, y, 30, 4, '#425f40');
  for (let row = 0; row < 11; row++) {
    const bend = Math.round(row * 0.5);
    R(c, x - 3 - bend, y - 7 - row * 7, 8, 8, row % 2 ? '#8e6946' : '#a27b50');
    R(c, x - 1 - bend, y - 7 - row * 7, 2, 7, '#c49a65');
  }
  const tx = x - 8, ty = y - 83;
  for (const dir of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      R(c, tx + dir * i * 6 - (dir < 0 ? 6 : 0), ty + i * 3, 9, 4, i % 2 ? '#315f3d' : '#3e7445');
      R(c, tx + dir * i * 6 - (dir < 0 ? 5 : 0), ty + i * 3 + 4, 4, 6, '#4d854e');
      R(c, tx + dir * i * 6 - (dir < 0 ? 5 : 0), ty + i * 3, 6, 1, '#80a85e');
    }
  }
  R(c, tx - 8, ty - 5, 17, 5, '#50814a');
  R(c, tx - 5, ty + 2, 4, 4, '#ad864c'); R(c, tx + 1, ty + 3, 4, 4, '#8a693f');
}

function drawStoneLantern(c: CanvasRenderingContext2D, x: number, y: number) {
  R(c, x - 11, y, 22, 4, '#465746');
  R(c, x - 8, y - 4, 16, 4, '#786d5b'); R(c, x - 4, y - 18, 8, 14, '#a1957c');
  R(c, x - 8, y - 20, 16, 4, '#62594d');
  R(c, x - 7, y - 33, 14, 13, '#9c8c73'); R(c, x - 4, y - 30, 8, 7, '#4a4940');
  R(c, x - 2, y - 28, 4, 4, '#e8c777');
  R(c, x - 11, y - 36, 22, 4, '#675d4f'); R(c, x - 6, y - 39, 12, 3, '#a7977d');
  R(c, x - 2, y - 42, 4, 3, '#6d604f');
}

function drawRoadDrain(c: CanvasRenderingContext2D, x: number, y: number) {
  R(c, x, y, 31, 7, '#554d45'); R(c, x + 2, y + 1, 27, 5, '#343a36');
  for (let dx = 4; dx < 28; dx += 5) R(c, x + dx, y + 1, 2, 5, '#8c8879');
}

function drawCourtyardWall(c: CanvasRenderingContext2D, x: number, y: number, width: number) {
  R(c, x, y + 21, width, 4, '#3d5036');
  R(c, x, y, width, 22, '#a64c34');
  R(c, x, y, width, 4, '#d0875d'); R(c, x, y + 19, width, 3, '#7a3d2c');
  for (let row = 0; row < 3; row++) for (let dx = 3 + (row % 2) * 8; dx < width - 4; dx += 16) {
    R(c, x + dx, y + 6 + row * 5, 12, 1, '#c16c49');
    R(c, x + dx + 12, y + 7 + row * 5, 1, 3, '#833e2c');
  }
  for (let dx = 0; dx < width; dx += 44) {
    R(c, x + dx, y - 5, 7, 28, '#86412e'); R(c, x + dx - 2, y - 7, 11, 4, '#d29a61');
    R(c, x + dx + 2, y - 10, 3, 3, '#e9c37a');
  }
}

function drawSawhorseBarrier(c: CanvasRenderingContext2D, x: number, y: number) {
  R(c, x - 2, y + 10, 36, 4, 'rgba(0,0,0,0.28)');
  R(c, x + 2, y - 4, 3, 16, '#7a5230');
  R(c, x + 27, y - 4, 3, 16, '#7a5230');
  R(c, x, y - 6, 32, 6, '#f2efe6');
  for (let sx = 0; sx < 32; sx += 8) R(c, x + sx, y - 6, 4, 6, '#e0482d');
}

function drawTrafficCone(c: CanvasRenderingContext2D, x: number, y: number) {
  R(c, x - 5, y + 2, 10, 3, 'rgba(0,0,0,0.28)');
  R(c, x - 5, y, 10, 3, '#d94e28');
  R(c, x - 3, y - 7, 6, 7, '#f26430');
  R(c, x - 3, y - 4, 6, 2, '#faf6eb');
  R(c, x - 2, y - 11, 4, 4, '#f26430');
}

export function getBaliBackground(width: number, height: number): HTMLCanvasElement {
  if (cachedBaliBg) return cachedBaliBg;
  const cv = document.createElement('canvas');
  cv.width = width; cv.height = height;
  const c = cv.getContext('2d')!;
  c.imageSmoothingEnabled = false;

  // Bali Sea: many narrow color steps, animated-looking pixel ripples and shallow-water shoals.
  const seaPalette = ['#24617a','#286a80','#2d7488','#32828f','#3b9099','#459fa3','#56ada9','#6ab9af','#83c7bc','#a2d9cb'];
  for (let y = 0; y < 194; y += 4) {
    const idx = Math.min(seaPalette.length - 1, Math.floor(y / 20));
    R(c, 0, y, width, 4, seaPalette[idx]);
  }
  for (let i = 0; i < 1500; i++) {
    const x = Math.floor(hash(i, 201) * width), y = Math.floor(hash(i, 202) * 190);
    const shallow = y > 125;
    const tone = i % 4 === 0 ? (shallow ? '#b4ddd0' : '#6298a0') : i % 4 === 1 ? (shallow ? '#66b1ae' : '#2c7181') : (shallow ? '#84c8bd' : '#3d8290');
    R(c, x, y, 2 + (i % 6) * 2, 1, tone);
    if (i % 9 === 0) R(c, x + 4, y + 2, 8 + i % 7, 1, tone);
  }
  for (let x = 0; x < width; x += 32) {
    const y = 185 + Math.floor(hash(x, 5) * 5);
    R(c, x, y, 22 + Math.floor(hash(x, 6) * 10), 2, '#d1eee1');
    R(c, x + 5, y + 3, 13, 1, '#edf4d9');
  }

  // Golden North Bali Beach Sand (y = 195..248)
  R(c, 0, 194, width, 54, '#d8c195');
  for (let x = 0; x < width; x += 20) {
    const wave = Math.floor(hash(x, 235) * 5);
    R(c, x, 194 + wave, 20, 3, '#eef0d5');
    R(c, x + 3, 199 + wave, 10, 1, '#f4e5bc');
    R(c, x, 240 + wave, 20, 8, '#c2ae80');
  }

  // Kayu Ulin & Carved Stone Pelabuhan Buleleng Harbor Pier (x = 216..284, y = 96..252)
  for (let py = 104; py <= 236; py += 22) {
    R(c, 212, py, 6, 18, '#3b2818');
    R(c, 282, py, 6, 18, '#3b2818');
  }
  R(c, 216, 96, 68, 158, '#6e4f32');
  for (let py = 100; py < 252; py += 6) {
    R(c, 218, py, 64, 4, ((py / 6) | 0) % 2 === 0 ? '#a87e4f' : '#966e42');
  }
  R(c, 216, 96, 4, 158, '#cfa56e');
  R(c, 280, 96, 4, 158, '#cfa56e');
  // Pilings and rope rail define the pier edges without blocking its walking lane.
  for (let py = 106; py < 248; py += 24) {
    for (const px of [211, 282]) {
      R(c, px - 2, py + 1, 8, 12, '#5c4530'); R(c, px - 1, py, 6, 3, '#e0b77c');
      R(c, px, py + 5, 4, 2, '#d0ad74');
    }
  }
  R(c, 214, 113, 2, 112, '#d3b37f'); R(c, 283, 113, 2, 112, '#d3b37f');


  // 2. Kota Singaraja Lush Courtyard Grass, Stone Pavements & Terracotta Sidewalks (y = 248..height)
  R(c, 0, 248, width, height - 248, '#648b55');
  // The same earthy, stippled ground palette used in the Kalimantan village.
  for (let y = 250; y < height; y += 8) for (let x = 0; x < width; x += 8) {
    const v = hash(x * 0.13, y * 0.13);
    if (v > .46) R(c, x, y, v > .84 ? 6 : 4, 2, v > .84 ? '#819b62' : '#547b48');
  }
  for (let i = 0; i < 240; i++) {
    const gx = Math.round(hash(i, 1) * (width - 16)) + 8;
    const gy = 256 + Math.round(hash(i, 2) * (height - 270));
    R(c, gx, gy, 6, 3, i % 2 === 0 ? '#4f8f46' : '#70b562');
  }

  // Irregular meadow patches and inset clusters, avoiding a flat single-color lawn.
  for (let i = 0; i < 230; i++) {
    const x = Math.floor(hash(i, 211) * width), y = 253 + Math.floor(hash(i, 212) * (height - 260));
    const col = i % 3 === 0 ? '#78985c' : i % 3 === 1 ? '#5d804d' : '#6e9256';
    const w = 12 + Math.floor(hash(i, 213) * 28);
    R(c, x + 3, y, w - 6, 2, col); R(c, x, y + 2, w, 3, col); R(c, x + 4, y + 5, w - 8, 2, col);
    if (i % 4 === 0) { R(c, x + 7, y - 2, 2, 3, '#476e41'); R(c, x + 9, y - 1, 3, 1, '#93a96d'); }
  }

  // Harbor Avenue Paving leading from Pier through Candi Bentar to Main Street (x = 212..288, y = 248..430)
  R(c, 208, 248, 84, 186, '#9c9284');
  for (let py = 252; py < 430; py += 14) {
    for (let px = 214; px < 284; px += 18) {
      R(c, px, py, 16, 12, ((px + py) % 4 === 0) ? '#b5aa9a' : '#aba090');
    }
  }

  // 3. KOTA SINGARAJA MAIN ROAD (`y = 426..542`) — VISIBLY BROKEN, CRACKED & FULL OF POTHOLES!
  // Terracotta Balinese brick sidewalks north & south of the road
  R(c, 74, 404, 1320, 22, '#b86c4f');
  R(c, 74, 422, 1320, 4, '#d9cbb8');
  R(c, 74, 542, 1320, 22, '#b86c4f');
  R(c, 74, 542, 1320, 4, '#d9cbb8');
  // Weathered grey-charcoal city asphalt
  R(c, 74, 426, 1320, 116, '#4f4d4a');
  for (let i = 0; i < 520; i++) {
    const x = 76 + Math.floor(hash(i, 221) * 1314), y = 428 + Math.floor(hash(i, 222) * 112);
    R(c, x, y, 2 + (i % 4) * 2, 1, i % 3 === 0 ? '#66625b' : i % 3 === 1 ? '#454641' : '#595752');
  }
  // Old, uneven asphalt patches tell the story of years of wear.
  for (const [x, y, w] of [[160,449,70],[366,494,32],[588,437,45],[798,510,32],[1072,449,72],[1190,505,65]] as [number,number,number][]) {
    R(c, x + 3, y, w - 6, 2, '#575650'); R(c, x, y + 2, w, 8, '#575650'); R(c, x + 4, y + 10, w - 9, 2, '#575650');
  }
  // Faded broken center lane dashes
  for (let rx = 96; rx < 1360; rx += 46) {
    if (rx > 410 && rx < 470) continue; // wiped out by huge pothole!
    if (rx > 690 && rx < 755) continue;
    R(c, rx, 482, 24, 4, '#cfc49b');
  }

  // Major Broken Road Craters, Cracks, Flooded Potholes, Barriers & Cones!
  drawBrokenRoadPothole(c, 298, 456, 46, 26, true);
  drawBrokenRoadPothole(c, 412, 472, 62, 34, true);
  drawBrokenRoadPothole(c, 536, 440, 44, 24, false);
  drawBrokenRoadPothole(c, 618, 494, 52, 28, true);
  drawBrokenRoadPothole(c, 712, 454, 66, 36, true);
  drawBrokenRoadPothole(c, 846, 488, 48, 26, false);
  drawBrokenRoadPothole(c, 988, 456, 56, 30, true);
  drawSawhorseBarrier(c, 382, 438);
  drawSawhorseBarrier(c, 688, 512);
  drawTrafficCone(c, 288, 452);
  drawTrafficCone(c, 482, 502);
  drawTrafficCone(c, 608, 492);
  drawTrafficCone(c, 786, 482);
  drawTrafficCone(c, 904, 510);

  // 4. Traditional Balinese Bale Shophouse Row & Courtyard Walls along North Boulevard
  // West Balinese Bale Warung Kopi (decorative)
  R(c, 430, 294, 156, 108, '#38291e');
  R(c, 436, 306, 144, 96, '#dfd3be');
  poly(c, [[418, 312], [456, 268], [560, 268], [598, 312]], '#b5462b');
  R(c, 418, 310, 180, 5, '#e3b454');
  R(c, 456, 344, 42, 58, '#5c3f28');
  R(c, 516, 344, 44, 34, '#6e8c96');

  // THE EMPTY SHOP (Ruko Tua Kosong -> Posko Donasi Perbaikan Jalan!) at x = 804..956, y = 278..404
  R(c, 796, 394, 168, 14, 'rgba(12, 18, 14, 0.32)');
  // Stone plinth + weathered cream plaster walls
  R(c, 804, 304, 152, 98, '#cfc3ae');
  R(c, 804, 388, 152, 14, '#7d6f61');
  // Traditional Balinese terracotta tile roof with carved ridge finials
  poly(c, [[790, 312], [830, 264], [930, 264], [970, 312]], '#a63e26');
  poly(c, [[798, 310], [834, 270], [926, 270], [962, 310]], '#c24d31');
  R(c, 830, 262, 100, 4, '#e6b856');
  R(c, 790, 310, 180, 5, '#e6b856');
  // Shuttered wooden shopfront & open counter alcove
  R(c, 824, 336, 52, 54, '#543b26');
  for (let sy = 340; sy < 388; sy += 6) R(c, 827, sy, 46, 4, '#6e4e34');
  R(c, 890, 336, 46, 64, '#422e1e');
  R(c, 894, 340, 38, 58, '#5e422b');
  // Empty wooden crates beside the shop
  R(c, 774, 376, 24, 22, '#9e7848'); R(c, 774, 376, 24, 3, '#cfa870');

  // Eastern Pura Meru Courtyard
  R(c, 1054, 268, 174, 128, '#8c3b28');
  R(c, 1060, 274, 162, 116, '#6ca85e');
  drawPuraMeru(c, 1140, 366);

  // Residential neighborhood south of the boulevard: tiled homes, gardens and paths.
  // Stone footpaths tie the houses into the same continuous town as the main road.
  // Each entrance connects around its building to the road, instead of ending at a wall.
  for (const [px, door] of [[350, 476], [1100, 1226]] as [number, number][]) {
    R(c, px - 22, 562, 44, 140, '#867f6d');
    R(c, px - 22, 682, door - px + 24, 20, '#867f6d');
    for (let yy = 564; yy < 702; yy += 10) for (let xx = px - 20; xx < px + 20; xx += 12)
      R(c, xx + ((yy / 10 | 0) % 2) * 3, yy, 10, 8, (xx + yy) % 3 ? '#b0a992' : '#c5bba0');
    for (let xx = px; xx < door; xx += 12) {
      R(c, xx, 684, 10, 8, '#b7ad95'); R(c, xx + 5, 694, 10, 6, '#c5bba0');
    }
  }
  drawBaliHouse(c, 390, 680, 0);
  drawBaliHouse(c, 1140, 680, 1);
  // Layered garden hedges, fences, planters and small roadside stalls.
  for (const [x, y, len] of [[64, 584, 182], [752, 581, 168], [1250, 584, 130]] as [number, number, number][]) {
    R(c, x, y + 7, len, 7, '#45603a');
    for (let dx = 0; dx < len; dx += 14) {
      R(c, x + dx, y, 13, 11, dx % 28 ? '#54834b' : '#609250');
      R(c, x + dx + 2, y - 2, 8, 3, '#82aa67');
      if (dx % 42 === 0) R(c, x + dx + 6, y, 2, 2, '#f4e3ca');
    }
  }
  for (const x of [66, 680, 1000, 1332]) {
    R(c, x, 623, 4, 29, '#604a35'); R(c, x + 44, 623, 4, 29, '#604a35');
    R(c, x - 3, 627, 54, 4, '#bc9462'); R(c, x - 3, 640, 54, 4, '#bc9462');
    for (let dx = 1; dx < 49; dx += 8) R(c, x + dx, 621, 4, 28, '#a37a4c');
  }
  // Dense paving, shrubs and little offering baskets add fine pixel detail.
  for (let i = 0; i < 90; i++) {
    const x = 70 + Math.floor(hash(i, 113) * 1300), y = 574 + Math.floor(hash(i, 114) * 174);
    if ((x > 330 && x < 580) || (x > 1110 && x < 1330)) continue;
    const col = i % 3 === 0 ? '#9ab37a' : i % 3 === 1 ? '#476e42' : '#71965b';
    R(c, x, y, 5, 2, col); R(c, x + 2, y - 2, 2, 3, col);
  }

  // Garden precincts, stone lamps, Balinese offerings and coastal palms.
  drawCourtyardWall(c, 54, 324, 92);
  drawCourtyardWall(c, 1260, 326, 128);
  drawCourtyardWall(c, 600, 373, 52);
  drawStoneLantern(c, 1068, 387); drawStoneLantern(c, 1210, 387);
  drawPalm(c, 60, 376); drawPalm(c, 1374, 374);
  drawPalm(c, 742, 391); drawPalm(c, 1352, 703);
  drawOffering(c, 1069, 391); drawOffering(c, 1201, 391); drawOffering(c, 812, 398);
  // A small roadside produce cart with a striped awning and baskets.
  R(c, 1301, 366, 70, 5, '#40523a');
  R(c, 1306, 330, 4, 36, '#654631'); R(c, 1357, 330, 4, 36, '#654631');
  R(c, 1301, 333, 65, 7, '#e6d3a8');
  for (let x = 1301; x < 1365; x += 16) R(c, x, 333, 8, 7, '#b95036');
  R(c, 1304, 351, 60, 14, '#795337'); R(c, 1302, 349, 64, 4, '#c49962');
  for (let x = 1310; x < 1357; x += 11) {
    R(c, x, 342, 9, 7, '#b7814c'); R(c, x + 1, 340, 3, 3, '#e4b64e');
    R(c, x + 5, 341, 3, 3, '#7b9b4d');
  }
  // Painted fishing boats and coiled rope on the beach, away from the playable pier.
  for (const x of [110, 1190]) {
    R(c, x, 225, 67, 7, '#68402e'); R(c, x + 4, 226, 59, 4, '#bd593d');
    R(c, x + 7, 230, 52, 2, '#e8c873'); R(c, x + 12, 219, 3, 7, '#94704b');
    R(c, x + 51, 219, 3, 7, '#94704b'); R(c, x + 8, 218, 49, 2, '#e6d5a7');
    R(c, x + 27, 215, 2, 5, '#6a4b2e');
  }
  for (const x of [170, 1110]) {
    R(c, x, 234, 15, 4, '#a78355'); R(c, x + 2, 233, 11, 1, '#f2deb0');
    R(c, x + 3, 235, 8, 1, '#dfbd7c');
  }

  // Candi Bentar Harbor Gateway & Frangipani Trees
  drawCandiBentar(c, 250, 304);
  drawFrangipaniTree(c, 138, 358, 1.05);
  drawFrangipaniTree(c, 362, 356, 1.0);
  drawFrangipaniTree(c, 678, 362, 1.08);
  drawFrangipaniTree(c, 1012, 360, 1.0);
  drawFrangipaniTree(c, 214, 624, 1.12);
  drawFrangipaniTree(c, 642, 636, 1.06);
  drawFrangipaniTree(c, 964, 628, 1.1);

  // Hand-placed pixel details: tilework, weathering and street furniture.
  // Roof shingles follow the stepped roof silhouette rather than floating outside it.
  for (const [left, right, top] of [[418, 598, 268], [790, 970, 264]] as [number, number, number][]) {
    for (let row = 1; row <= 5; row++) {
      const yy = top + row * 7;
      const inset = Math.max(0, 40 - row * 7);
      for (let xx = left + inset + (row % 2) * 6; xx < right - inset - 6; xx += 12) {
        R(c, xx, yy, 8, 1, row % 2 ? '#e0754d' : '#893521');
        R(c, xx + 8, yy + 1, 1, 3, '#963820');
      }
    }
  }
  // Masonry and curb joints give the street the same hand-built texture as the mainland.
  for (let x = 78; x < 1390; x += 18) {
    R(c, x, 408, 1, 10, '#96503b'); R(c, x + 9, 548, 1, 10, '#96503b');
    R(c, x + 4, 405, 10, 1, '#d18b65'); R(c, x, 557, 10, 1, '#d18b65');
  }
  for (let i = 0; i < 180; i++) {
    const x = 80 + Math.floor(hash(i, 71) * 1300), y = 429 + Math.floor(hash(i, 72) * 110);
    R(c, x, y, i % 3 === 0 ? 3 : 2, 1, i % 2 ? '#66635c' : '#3e3d3a');
  }
  // Harbor sand pebbles and foam break up the flat water bands.
  for (let i = 0; i < 95; i++) {
    const x = Math.floor(hash(i, 81) * width), y = 10 + Math.floor(hash(i, 82) * 174);
    if (x > 200 && x < 420 && y > 70) continue;
    R(c, x, y, 5 + (i % 4) * 3, 1, i % 2 ? '#54b3c0' : '#2b8ca5');
  }
  for (let i = 0; i < 95; i++) {
    const x = Math.floor(hash(i, 91) * width), y = 199 + Math.floor(hash(i, 92) * 46);
    if (x > 205 && x < 292) continue;
    R(c, x, y, 2 + i % 3, 1, i % 2 ? '#d6b97d' : '#fff0bd');
  }
  // Shop timber framing, stonework, windows and terracotta pots.
  for (const x of [805, 949]) { R(c, x, 314, 5, 74, '#a78b6d'); R(c, x + 1, 314, 1, 74, '#e6d4b9'); }
  for (let y = 391; y < 402; y += 5) for (let x = 807 + (y % 2) * 5; x < 950; x += 16) R(c, x, y, 14, 1, '#a99b87');
  R(c, 891, 338, 44, 3, '#ba9060'); R(c, 890, 386, 46, 3, '#ba9060');
  R(c, 921, 360, 2, 3, '#e4c678');
  for (const x of [786, 962]) {
    R(c, x, 389, 13, 11, '#a6452e'); R(c, x - 1, 388, 15, 3, '#d9794e');
    R(c, x + 3, 378, 7, 11, '#3d8246'); R(c, x, 380, 12, 5, '#60a953');
    R(c, x + 5, 377, 3, 3, '#f7e8d1');
  }
  // Wooden benches and pixel street lamps along the promenade, clear of the path.
  for (const x of [90, 1260]) {
    R(c, x, 379, 3, 22, '#4a392c'); R(c, x + 25, 379, 3, 22, '#4a392c');
    R(c, x - 2, 375, 32, 5, '#ad754a'); R(c, x - 2, 383, 32, 4, '#8a5d3c');
  }
  for (const x of [326, 1210]) {
    R(c, x, 347, 4, 50, '#423b35'); R(c, x - 3, 392, 10, 5, '#726458');
    R(c, x - 4, 342, 12, 8, '#40362e'); R(c, x - 2, 343, 8, 5, '#f6d485');
    R(c, x - 5, 340, 14, 3, '#423b35');
  }

  // Brickwork, temple ornament and richer old-town storefront details.
  for (let y = 270; y < 312; y += 7) {
    for (const gx of [173, 294]) {
      const inset = Math.floor((312 - y) / 12) * 3;
      for (let x = gx + inset; x < gx + 31 - inset; x += 9) {
        R(c, x, y, 7, 1, '#e07b54'); R(c, x + 7, y + 1, 1, 3, '#7e3020');
      }
    }
  }
  // Carved temple roof fringe and shrine pillars.
  for (const [half, y] of [[35, 313], [26, 295], [17, 279]] as [number,number][]) {
    for (let x = 1140 - half + 3; x < 1140 + half - 2; x += 4) {
      R(c, x, y, 2, 2, '#a98b54'); R(c, x, y + 2, 1, 2, '#514332');
    }
  }
  R(c, 1115, 326, 4, 33, '#70513a'); R(c, 1161, 326, 4, 33, '#70513a');
  R(c, 1117, 328, 2, 29, '#d8b46f'); R(c, 1163, 328, 2, 29, '#d8b46f');
  for (let y = 342; y < 359; y += 5) for (let x = 1119; x < 1160; x += 7) R(c, x, y, 3, 1, '#c19a57');
  // Carved beams and colorful coffee-warung windows and counter.
  R(c, 434, 315, 148, 5, '#624332'); R(c, 440, 320, 5, 79, '#a47951');
  R(c, 572, 320, 5, 79, '#a47951');
  R(c, 453, 340, 48, 4, '#bd9465'); R(c, 460, 348, 34, 44, '#78563a');
  R(c, 463, 351, 12, 19, '#a67b4d'); R(c, 478, 351, 12, 19, '#a67b4d');
  R(c, 489, 376, 2, 3, '#f5db89');
  R(c, 512, 340, 52, 42, '#654934'); R(c, 516, 344, 44, 34, '#77948c');
  R(c, 519, 347, 15, 10, '#c3d2b8'); R(c, 536, 344, 4, 34, '#73543a');
  R(c, 516, 359, 44, 3, '#73543a'); R(c, 509, 381, 58, 5, '#bd9060');
  for (const x of [525, 538, 551]) { R(c, x, 375, 7, 6, '#ae6945'); R(c, x + 2, 371, 3, 4, '#5c9758'); }
  for (const x of [438, 568]) { R(c, x, 385, 10, 14, '#a35b3d'); R(c, x - 1, 384, 12, 3, '#ce8d62'); R(c, x + 2, 377, 7, 7, '#628c50'); }
  // Road drains, repairs and fine branching cracks remain visible in both cutscene and free roam.
  for (const x of [125, 514, 800, 1110, 1300]) { drawRoadDrain(c, x, 422); drawRoadDrain(c, x + 18, 542); }
  for (const [x, y] of [[188, 457], [357, 512], [580, 471], [817, 450], [937, 519], [1093, 477], [1238, 506]] as [number, number][]) {
    for (let i = 0; i < 5; i++) R(c, x + i * 4, y + (i % 2) * 2, 5, 1, '#343431');
    R(c, x + 8, y + 2, 1, 6, '#343431'); R(c, x + 15, y - 4, 1, 5, '#343431');
    R(c, x + 3, y + 3, 6, 1, '#77736a');
  }
  // Stone shrine courtyard floor and gold-red ornament remain distinct from the street.
  for (let x = 1080; x < 1204; x += 16) {
    R(c, x, 375, 14, 2, '#b9a383'); R(c, x + 7, 378, 1, 8, '#d2bd97');
  }
  R(c, 1105, 362, 70, 4, '#d0ad6f');
  drawOffering(c, 1107, 382); drawOffering(c, 1160, 382);

  // Shop and warung carved eave brackets and individual roof-edge tile ends.
  for (const [left, right, y] of [[418, 598, 310], [790, 970, 310]] as [number,number,number][]) {
    R(c, left + 2, y + 5, right - left - 4, 3, '#654431');
    for (let x = left + 7; x < right - 4; x += 10) {
      R(c, x, y - 2, 7, 2, '#e7905a'); R(c, x + 7, y - 1, 2, 3, '#7d3728');
      R(c, x + 1, y + 5, 3, 3, '#b87d4f');
    }
    for (const x of [left + 20, right - 23]) {
      R(c, x, y + 7, 6, 8, '#79513a'); R(c, x + 1, y + 8, 2, 5, '#d4a66d');
    }
  }
  // Shop shutters: slats, ironwork and aged wood grain below the sign.
  for (let y = 340; y < 386; y += 6) {
    R(c, 828, y, 44, 1, '#a5784d'); R(c, 828, y + 4, 44, 1, '#493329');
    R(c, 831 + ((y * 7) % 28), y + 2, 8, 1, '#86613d');
  }
  for (const y of [347, 372]) { R(c, 825, y, 4, 3, '#292d29'); R(c, 869, y, 4, 3, '#292d29'); }
  R(c, 897, 345, 30, 1, '#a77b51'); R(c, 897, 374, 30, 1, '#a77b51');
  R(c, 899, 347, 2, 25, '#9c714b'); R(c, 925, 347, 2, 25, '#463323');
  // Bolts, planks, tie ropes and posts on the harbour pier.
  for (let y = 103; y < 244; y += 12) {
    R(c, 221, y, 2, 2, '#483d2c'); R(c, 277, y, 2, 2, '#483d2c');
    R(c, 230 + (y % 3) * 5, y + 2, 19, 1, '#c79d6b');
    R(c, 255, y + 4, 13, 1, '#765439');
  }
  for (const y of [105, 154, 203]) {
    for (const x of [210, 283]) {
      R(c, x, y, 7, 9, '#493526'); R(c, x + 1, y, 4, 2, '#e1bd81');
      R(c, x + 1, y + 4, 5, 2, '#bd9b68');
    }
  }
  // More variation in garden decorations: baskets, flowerbeds and stone edging.
  for (const [x,y] of [[72,604],[748,604],[1280,604],[615,379],[1280,390]] as [number,number][]) {
    R(c, x, y, 30, 7, '#385c39'); R(c, x + 2, y + 5, 26, 2, '#bba67a');
    for (let dx = 2; dx < 29; dx += 5) {
      R(c, x + dx, y - 2, 4, 6, '#729b55'); R(c, x + dx + 1, y - 3, 2, 2, dx % 2 ? '#f4dfbf' : '#e59880');
    }
  }

  cachedBaliBg = cv;
  return cv;
}

/**
 * Dynamic Shop Sign + Donation Table on the Kota Singaraja Shopfront (`x=880, y=322`)!
 * Before replacement: crooked faded plank `"TOKO KOSONG"`.
 * After replacement (`replaced === true`): gleaming emerald-and-gold Balinese carved board
 * `"POSKO DONASI JALAN"` + red-white bunting + active wooden `KOTAK DONASI` table!
 */
export function drawBaliShopSignAndBooth(
  c: CanvasRenderingContext2D,
  replaced: boolean,
  t: number,
  wind: Wind,
  motion: boolean,
) {
  const cx = 880, sy = 318;
  if (!replaced) {
    // Flat, pixel-aligned sign: both lines fit within the wooden frame.
    R(c, cx - 58, sy - 14, 116, 27, '#39291e');
    R(c, cx - 55, sy - 11, 110, 21, '#7d6954');
    R(c, cx - 55, sy - 11, 110, 2, '#b39b7a');
    pixelSignText(c, 'TOKO KOSONG', cx, sy - 7, '#f1e7ce');
    pixelSignText(c, 'TUTUP', cx, sy + 2, '#f1e7ce');
    return;
  }

  // REPLACED STATE: Gleaming Emerald & Balinese Gold Carved Signboard + Festive Bunting + Donation Box!
  const sway = motion ? Math.sin(t * 2.6) * 0.6 : 0;
  // Festive Merah-Putih & Gold triangular bunting strung across the shop eaves!
  for (let i = 0; i < 9; i++) {
    const bx = 802 + i * 18;
    const sag = Math.round(Math.sin((i / 8) * Math.PI) * 5 + sway);
    poly(c, [[bx, 313 + sag], [bx + 12, 313 + sag], [bx + 6, 322 + sag]], i % 2 === 0 ? '#e03c28' : '#ffd859');
  }

  // Grand carved signboard: "DONASI PERBAIKAN JALAN"
  R(c, cx - 72, sy - 16, 144, 28, '#1a2e22');
  R(c, cx - 70, sy - 14, 140, 24, '#246b43');
  R(c, cx - 70, sy - 14, 140, 3, '#f5c84c');
  R(c, cx - 70, sy + 7, 140, 3, '#f5c84c');
  // Gold corner Balinese lotus ornaments
  R(c, cx - 68, sy - 12, 5, 5, '#ffe28a');
  R(c, cx + 63, sy - 12, 5, 5, '#ffe28a');
  pixelSignText(c, 'BUKA DONASI', cx, sy - 10, '#fff1b2');
  pixelSignText(c, 'PERBAIKAN JALAN', cx, sy, '#fff1b2');

  // Wooden Community Donation Table & Glass-Front Kotak Donasi in front of shop (`x=926, y=396`)
  R(c, 904, 404, 46, 6, 'rgba(0,0,0,0.28)');
  R(c, 906, 386, 42, 18, '#8c6239');
  R(c, 904, 384, 46, 5, '#cfa16b');
  // Poleng cloth runner on donation table
  R(c, 916, 386, 22, 14, '#f5f2eb');
  R(c, 916, 386, 7, 7, '#1f2124'); R(c, 930, 386, 8, 7, '#1f2124'); R(c, 923, 393, 7, 7, '#1f2124');
  // Kotak Donasi box with golden coin slot & warm glow!
  R(c, 915, 370, 24, 15, '#2b5e3b');
  R(c, 916, 371, 22, 13, '#3c8554');
  R(c, 915, 370, 24, 2, '#ffd859');
  R(c, 923, 371, 8, 1, '#1a1a1a'); // coin slot
  R(c, 919, 376, 16, 6, '#aef0d2'); // donation notes visible inside!
  if (motion) {
    c.globalAlpha = 0.25 + 0.12 * Math.sin(t * 3.8 + wind.gust);
    R(c, cx - 74, sy - 18, 148, 2, '#ffe891');
    c.globalAlpha = 1;
  }
}

/** Ambient city sprites stay on the pixel grid and respect reduced motion. */
export function drawBaliAmbient(c: CanvasRenderingContext2D, t: number, motion: boolean, donated: boolean) {
  // Two penjor-inspired decorative banners placed beside, never over, the shop sign.
  for (const [x, y, phase] of [[751, 390, 0], [1240, 390, 2]] as [number,number,number][]) {
    R(c, x, y - 61, 2, 61, '#765638'); R(c, x - 2, y - 3, 6, 3, '#5a4933');
    for (let i = 0; i < 6; i++) {
      const drift = motion ? Math.round(Math.sin(t * 2 + phase + i * .6) * (i / 3)) : 0;
      R(c, x + i * 3, y - 62 - i + drift, 4, 2, '#b9985e');
      if (i > 2) R(c, x + i * 3, y - 60 - i + drift, 2, 6, '#eed59b');
    }
    const flap = motion ? Math.round(Math.sin(t * 3 + phase) * 2) : 0;
    R(c, x + 16 + flap, y - 60, 6, 6, '#f2e3b9'); R(c, x + 17 + flap, y - 54, 4, 6, '#d4ad67');
    R(c, x + 18 + flap, y - 48, 2, 3, '#e5d5aa');
  }
  // Short shoreline highlights, not a distracting row across the screen.
  if (motion) {
    for (let i = 0; i < 18; i++) {
      const x = 30 + i * 78 + Math.round(Math.sin(t * 1.3 + i) * 4);
      if (x > 200 && x < 420) continue;
      const y = 177 + i % 3 * 4;
      R(c, x, y, 9 + (i % 3) * 4, 1, '#ecf7df');
    }
    for (let i = 0; i < 4; i++) {
      const x = 80 + i * 370 + Math.round(Math.sin(t * 1.7 + i * 4) * 15);
      const y = 575 + i % 2 * 24 + Math.round(Math.sin(t * 3 + i) * 3);
      R(c, x, y, 2, 2, '#f4dca1'); R(c, x + 3, y + ((t * 4 | 0) % 2), 2, 2, '#edd3a4');
    }
    if (donated && (Math.sin(t * 2.3) > .3)) {
      R(c, 939, 367, 2, 6, '#fff0a8'); R(c, 937, 369, 6, 2, '#fff0a8');
    }
  }
}

/**
 * Moored Masterwork Balinese Jukung Boat at Pelabuhan Singaraja (`x=296, y=154`)
 */
export function drawBaliPierBoat(c: CanvasRenderingContext2D, t: number, _wind: Wind, motion: boolean) {
  const bob = motion ? Math.round(Math.sin(t * 2.2) * 2) : 0;
  const bx = 294, by = 156 + bob;

  // Water shadow & turquoise hull ripples
  c.globalAlpha = 0.36; R(c, bx - 4, by + 7, 118, 12, '#0b2633');
  c.globalAlpha = 0.56;
  const lap = motion ? Math.round(Math.sin(t * 2.8) * 2) : 0;
  R(c, bx + 6 + lap, by + 14, 34, 2, '#d8fcf9');
  R(c, bx + 64 - lap, by + 14, 34, 2, '#d8fcf9');
  c.globalAlpha = 1;

  // Northern cadik outrigger + rattan lashings
  R(c, bx + 14, by - 25, 82, 4, '#d9bf7a');
  R(c, bx + 16, by - 24, 78, 2, '#f5e4b0');
  R(c, bx + 12, by - 24, 4, 3, '#cf3a27'); R(c, bx + 94, by - 24, 4, 3, '#cf3a27');
  for (const sx of [bx + 28, bx + 72]) {
    R(c, sx, by - 23, 3, 28, '#6e4c2e');
    R(c, sx - 1, by - 24, 5, 2, '#3b2414'); // rattan lashing knot
  }

  // Carved hull & Gajah-Mina dragon-elephant prow
  R(c, bx + 2, by - 9, 102, 16, '#47311e');
  poly(c, [[bx - 2, by - 3], [bx + 108, by - 3], [bx + 98, by + 11], [bx + 6, by + 11]], '#faf4e6');
  R(c, bx + 4, by, 98, 3, '#cf3a27');
  for (let gx = bx + 8; gx < bx + 96; gx += 8) R(c, gx, by + 3, 5, 2, '#f5c84c'); // gold ukiran Bali frieze!
  R(c, bx + 7, by + 5, 92, 4, '#1f6482');
  // Carved Gajah-Mina bow + Mata Perahu eye + stern lantern
  poly(c, [[bx + 100, by - 9], [bx + 116, by - 24], [bx + 120, by - 21], [bx + 106, by - 3]], '#faf4e6');
  R(c, bx + 115, by - 27, 6, 4, '#f5c84c');
  R(c, bx + 92, by - 1, 6, 4, '#ffffff'); R(c, bx + 94, by, 3, 2, '#181818');
  R(c, bx - 3, by - 18, 6, 15, '#faf4e6'); R(c, bx - 4, by - 21, 6, 3, '#f5c84c');
  R(c, bx - 7, by - 14, 4, 5, '#ffcf5c'); // warm harbor stern lantern

  // Mast + neatly furled striped Layar Tanjak + fluttering Merah-Putih pennant
  const mx = bx + 58;
  R(c, mx - 2, by - 76, 4, 72, '#785330'); R(c, mx - 2, by - 76, 2, 72, '#c79a5e');
  for (let s = 0; s < 5; s++) {
    const wv = motion ? Math.round(Math.sin(t * 5.6 - s * 0.8) * (0.6 + s * 0.25)) : 0;
    R(c, mx + 2 + s * 3, by - 76 + wv, 3, 3, s < 3 ? '#e03826' : '#ffffff');
  }
  for (let k = 0; k < 16; k++) {
    const sx = mx - 18 + k * 3, sy = by - 34 - Math.round(k * 1.45);
    R(c, sx, sy, 4, 2, '#7d5934');
    R(c, sx, sy + 2, 4, 4, k % 3 === 0 ? '#f5c34b' : k % 3 === 1 ? '#faf4e2' : '#cf3a27');
  }

  // Southern cadik outrigger
  R(c, bx + 14, by + 19, 82, 5, '#b89b58');
  R(c, bx + 16, by + 18, 78, 3, '#f0daa0');
  R(c, bx + 12, by + 19, 4, 3, '#cf3a27'); R(c, bx + 94, by + 19, 4, 3, '#cf3a27');
}
