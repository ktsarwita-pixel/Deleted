export const VOYAGE_DURATION = 12.6;

const MAP_W = 640;
const MAP_H = 320;
let cachedMap: HTMLCanvasElement | null = null;

// Kalimantan Selatan (Dermaga Rantau) -> Java Sea -> Bali Strait -> Pulau Bali
const KALIMANTAN_PT = { x: 266, y: 158 };
const BALI_PT = { x: 269, y: 229 };

function bezierVoyage(u: number): { x: number; y: number; dx: number; dy: number } {
  const t = Math.max(0, Math.min(1, u));
  const mt = 1 - t;
  // Curved maritime path around East Java & Madura into Selat Bali / Benoa
  const p0x = KALIMANTAN_PT.x, p0y = KALIMANTAN_PT.y;
  const p1x = 292, p1y = 186;
  const p2x = 286, p2y = 212;
  const p3x = BALI_PT.x, p3y = BALI_PT.y;

  const x = mt * mt * mt * p0x + 3 * mt * mt * t * p1x + 3 * mt * t * t * p2x + t * t * t * p3x;
  const y = mt * mt * mt * p0y + 3 * mt * mt * t * p1y + 3 * mt * t * t * p2y + t * t * t * p3y;
  const dx = 3 * mt * mt * (p1x - p0x) + 6 * mt * t * (p2x - p1x) + 3 * t * t * (p3x - p2x);
  const dy = 3 * mt * mt * (p1y - p0y) + 6 * mt * t * (p2y - p1y) + 3 * t * t * (p3y - p2y);
  return { x, y, dx, dy };
}

type Poly = [number, number][];

const SUMATRA: Poly = [
  [36, 68], [52, 74], [74, 92], [96, 114], [118, 138], [136, 162], [150, 186],
  [142, 198], [124, 192], [104, 172], [84, 148], [62, 122], [44, 96], [30, 76],
];
const BANGKA_BELITUNG: Poly[] = [
  [[150, 158], [162, 162], [160, 172], [148, 168]],
  [[170, 164], [180, 166], [178, 174], [169, 172]],
];
const JAWA: Poly = [
  [152, 206], [176, 208], [204, 212], [232, 215], [256, 218], [260, 226],
  [242, 229], [212, 226], [182, 222], [156, 217], [146, 211],
];
const MADURA: Poly = [[244, 209], [260, 210], [259, 215], [243, 214]];
const BALI_ISLAND: Poly = [
  [263, 221], [273, 220], [278, 225], [273, 231], [268, 233], [264, 228],
];
const NUSA_TENGGARA: Poly[] = [
  [[282, 222], [292, 222], [293, 230], [282, 230]], // Lombok
  [[297, 223], [318, 223], [320, 231], [298, 231]], // Sumbawa
  [[325, 225], [332, 226], [331, 231], [324, 230]], // Komodo
  [[335, 224], [368, 223], [370, 230], [336, 231]], // Flores
  [[332, 238], [352, 240], [350, 248], [330, 245]], // Sumba
  [[374, 225], [392, 224], [390, 230], [374, 230]], // Alor/Solor
  [[372, 237], [404, 230], [408, 237], [376, 246]], // Timor
];
const KALIMANTAN: Poly = [
  [196, 108], [224, 96], [258, 84], [286, 78], [298, 92], [292, 112],
  [302, 128], [294, 148], [282, 162], [262, 164], [238, 160], [214, 156],
  [196, 142], [188, 124],
];
const SULAWESI: Poly[] = [
  // North arm (Minahasa) + Central core
  [[332, 104], [378, 98], [388, 104], [374, 110], [344, 114], [342, 134], [330, 134]],
  // East & Southeast & South (Makassar) arms
  [[330, 130], [368, 126], [374, 134], [350, 140], [364, 166], [354, 174], [340, 152], [336, 180], [324, 180], [326, 142]],
];
const MALUKU: Poly[] = [
  [[406, 92], [418, 90], [422, 112], [414, 126], [404, 116]], // Halmahera
  [[396, 144], [410, 144], [410, 154], [395, 153]],           // Buru
  [[415, 143], [442, 144], [444, 154], [416, 153]],           // Seram
  [[444, 182], [454, 186], [451, 200], [442, 196]],           // Kei / Aru W
  [[464, 182], [474, 184], [473, 204], [463, 202]],           // Aru
];
const PAPUA: Poly = [
  [460, 126], [482, 118], [500, 124], [496, 138], [514, 134], [546, 138],
  [584, 148], [608, 158], [608, 214], [582, 214], [566, 198], [544, 192],
  [518, 174], [494, 156], [474, 146], [458, 138],
];

// Neighboring context landmasses (faded)
const MALAYSIA_NORTH: Poly[] = [
  [[88, 52], [116, 68], [134, 96], [124, 104], [98, 84], [78, 60]], // Peninsular
  [[204, 108], [254, 84], [286, 78], [272, 94], [234, 106]],        // Sarawak/Sabah border tint
];
const AUSTRALIA_TIP: Poly = [[360, 294], [438, 282], [506, 292], [534, 318], [340, 318]];

function h2i(x: number, y: number): number {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) * 2.3283064365386963e-10;
}

function fillPixelPoly(ctx: CanvasRenderingContext2D, poly: Poly, col: string, ox = 0, oy = 0) {
  ctx.fillStyle = col;
  let minX = 9999, maxX = -9999, minY = 9999, maxY = -9999;
  for (let i = 0; i < poly.length; i++) {
    const px = poly[i][0] + ox, py = poly[i][1] + oy;
    if (px < minX) minX = px;
    if (px > maxX) maxX = px;
    if (py < minY) minY = py;
    if (py > maxY) maxY = py;
  }
  const x0 = Math.max(0, minX | 0), x1 = Math.min(MAP_W - 1, Math.ceil(maxX));
  const y0 = Math.max(0, minY | 0), y1 = Math.min(MAP_H - 1, Math.ceil(maxY));
  for (let y = y0; y <= y1; y += 2) {
    for (let x = x0; x <= x1; x += 2) {
      let inside = false;
      const cx = x + 1, cy = y + 1;
      for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const xi = poly[i][0] + ox, yi = poly[i][1] + oy;
        const xj = poly[j][0] + ox, yj = poly[j][1] + oy;
        if (((yi > cy) !== (yj > cy)) && (cx < ((xj - xi) * (cy - yi)) / (yj - yi + 1e-6) + xi)) {
          inside = !inside;
        }
      }
      if (inside) ctx.fillRect(x, y, 2, 2);
    }
  }
}

function bakeIslandGroup(ctx: CanvasRenderingContext2D, polys: Poly[], muted = false) {
  // 1) Turquoise coral reef / Sunda shelf halo
  for (const p of polys) {
    fillPixelPoly(ctx, p, muted ? '#17546e' : '#1f7c8e', -3, 0);
    fillPixelPoly(ctx, p, muted ? '#17546e' : '#1f7c8e', 3, 0);
    fillPixelPoly(ctx, p, muted ? '#17546e' : '#1f7c8e', 0, -2);
    fillPixelPoly(ctx, p, muted ? '#17546e' : '#258f9c', 0, 3);
  }
  // 2) Warm golden sand beach rim
  for (const p of polys) {
    fillPixelPoly(ctx, p, muted ? '#5c6652' : '#dfc27d', 0, 1);
    fillPixelPoly(ctx, p, muted ? '#5c6652' : '#ecd493', 0, 0);
  }
  // 3) Lush tropical lowland & interior rainforest
  for (const p of polys) {
    // Shrink slightly toward centroid for coastal sand border
    let cx = 0, cy = 0;
    for (const [x, y] of p) { cx += x; cy += y; }
    cx /= p.length; cy /= p.length;
    const inner: Poly = p.map(([x, y]) => [cx + (x - cx) * 0.88, cy + (y - cy) * 0.86]);
    const core: Poly = p.map(([x, y]) => [cx + (x - cx) * 0.62, cy + (y - cy) * 0.60]);
    const ridge: Poly = p.map(([x, y]) => [cx + (x - cx) * 0.34, cy + (y - cy) * 0.32 - 1]);
    fillPixelPoly(ctx, inner, muted ? '#394f43' : '#3a8648');
    fillPixelPoly(ctx, core, muted ? '#2f4339' : '#27683a');
    fillPixelPoly(ctx, ridge, muted ? '#46584c' : '#539c4c');
  }
}

function getArchipelagoAtlas(): HTMLCanvasElement {
  if (cachedMap) return cachedMap;
  const c = document.createElement('canvas');
  c.width = MAP_W;
  c.height = MAP_H;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  // Deep Indian & Pacific Ocean bathymetry bands
  for (let y = 0; y < MAP_H; y += 2) {
    const v = y / MAP_H;
    ctx.fillStyle = v < 0.24 ? '#0c2f4a' : v < 0.72 ? '#103c5c' : '#09253c';
    ctx.fillRect(0, y, MAP_W, 2);
  }

  // Sunda & Sahul shallow turquoise continental shelves
  const shelf = (cx: number, cy: number, rx: number, ry: number, col: string) => {
    ctx.fillStyle = col;
    for (let y = Math.max(0, (cy - ry) | 0); y < Math.min(MAP_H, cy + ry); y += 2) {
      for (let x = Math.max(0, (cx - rx) | 0); x < Math.min(MAP_W, cx + rx); x += 2) {
        const dx = (x - cx) / rx, dy = (y - cy) / ry;
        if (dx * dx + dy * dy + (h2i(x, y) - 0.5) * 0.14 < 1) ctx.fillRect(x, y, 2, 2);
      }
    }
  };
  shelf(210, 168, 128, 72, '#155472'); // Sunda Shelf / Java Sea
  shelf(238, 182, 92, 48, '#1a6884');  // Inner Laut Jawa
  shelf(526, 198, 86, 56, '#155472');  // Arafura / Sahul Shelf

  // Subtle pixel ocean texture & latitude/longitude graticule
  for (let y = 0; y < MAP_H; y += 2) {
    for (let x = 0; x < MAP_W; x += 2) {
      const r = h2i(x * 3, y * 5);
      if (r > 0.965) {
        ctx.fillStyle = 'rgba(155, 226, 242, 0.12)';
        ctx.fillRect(x, y, 2, 2);
      }
    }
  }
  ctx.fillStyle = 'rgba(214, 236, 245, 0.08)';
  for (let gx = 64; gx < MAP_W; gx += 64) for (let y = 0; y < MAP_H; y += 6) ctx.fillRect(gx, y, 1, 3);
  for (let gy = 56; gy < MAP_H; gy += 56) for (let x = 0; x < MAP_W; x += 6) ctx.fillRect(x, gy, 3, 1);
  // Equator line (Garis Khatulistiwa)
  ctx.fillStyle = 'rgba(246, 212, 122, 0.22)';
  for (let x = 0; x < MAP_W; x += 8) ctx.fillRect(x, 126, 5, 1);

  // Neighboring lands (muted cartographic olive)
  bakeIslandGroup(ctx, MALAYSIA_NORTH, true);
  bakeIslandGroup(ctx, [AUSTRALIA_TIP], true);

  // Full Indonesian Archipelago (Sabang -> Merauke!)
  bakeIslandGroup(ctx, [
    SUMATRA, ...BANGKA_BELITUNG, JAWA, MADURA, BALI_ISLAND,
    ...NUSA_TENGGARA, KALIMANTAN, ...SULAWESI, ...MALUKU, PAPUA,
  ], false);

  // Major Kalimantan rivers (Sungai Barito, Kahayan, Kapuas, Mahakam) + Danau Toba
  ctx.fillStyle = '#2994a8';
  ctx.fillRect(68, 96, 6, 4); // Danau Toba
  for (let i = 0; i < 16; i++) {
    ctx.fillRect(262 + ((i * 0.3) | 0), 130 + i * 2, 2, 2); // Sungai Barito -> Dermaga Rantau
    ctx.fillRect(202 + i * 2, 126 + ((Math.sin(i * 0.5) * 2) | 0), 2, 2); // Sungai Kapuas
    ctx.fillRect(274 + i, 120 + ((i * 0.4) | 0), 2, 2); // Sungai Mahakam
  }

  // Iconic Indonesian Mountain Peaks (Bukit Barisan, Semeru, Gunung Agung Bali, Rinjani, Puncak Jaya snowcap!)
  const peak = (px: number, py: number, snow = false) => {
    ctx.fillStyle = '#5c4b3b'; ctx.fillRect(px - 3, py, 6, 3);
    ctx.fillStyle = '#7c6650'; ctx.fillRect(px - 2, py - 2, 4, 2);
    ctx.fillStyle = snow ? '#f4fbff' : '#d99b52'; ctx.fillRect(px - 1, py - 3, 2, 2);
  };
  peak(84, 122); peak(118, 158); // Bukit Barisan
  peak(198, 217); peak(244, 221); // Merapi & Semeru
  peak(271, 224);                 // Gunung Agung (Pulau Bali!)
  peak(287, 225);                 // Gunung Rinjani (Lombok)
  peak(252, 108);                 // Pegunungan Muller/Schwaner (Kalimantan)
  peak(538, 158, true); peak(554, 162, true); // Puncak Jaya Wijaya (Papua)

  cachedMap = c;
  return c;
}

function drawCompassRose(c: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  c.save();
  c.translate(cx, cy);
  c.fillStyle = 'rgba(10, 26, 38, 0.72)';
  c.beginPath(); c.arc(0, 0, r + 6, 0, Math.PI * 2); c.fill();
  c.strokeStyle = 'rgba(242, 208, 124, 0.65)';
  c.lineWidth = 1.5;
  c.beginPath(); c.arc(0, 0, r + 2, 0, Math.PI * 2); c.stroke();
  // 4 cardinal points
  const pts: [number, number, string][] = [[0, -r, '#f7d87c'], [0, r, '#b89b5e'], [r, 0, '#b89b5e'], [-r, 0, '#b89b5e']];
  for (const [px, py, col] of pts) {
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(py * 0.22, px * 0.22);
    c.lineTo(px, py);
    c.lineTo(-py * 0.22, -px * 0.22);
    c.closePath();
    c.fill();
  }
  c.fillStyle = '#fff5d6';
  c.font = '700 10px monospace';
  c.textAlign = 'center';
  c.fillText('U', 0, -r - 8);
  c.restore();
}

function drawSailingPerahu(
  c: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  scale: number,
  headingX: number,
  bob: number,
) {
  const px = Math.max(1, Math.round(scale));
  const flip = headingX < -0.05 ? -1 : 1;
  c.save();
  c.translate(Math.round(sx), Math.round(sy + bob));
  c.scale(flip, 1);

  // Turquoise & white V-wake foam behind hull
  c.fillStyle = 'rgba(224, 252, 255, 0.82)';
  c.fillRect(-13 * px, 2 * px, 6 * px, 2 * px);
  c.fillRect(-18 * px, 0, 4 * px, px);
  c.fillRect(-17 * px, 4 * px, 4 * px, px);

  // Carved Nusantara teak & crimson-gold Jukung/Pinisi hull
  c.fillStyle = '#3b2114';
  c.fillRect(-8 * px, px, 16 * px, 4 * px);
  c.fillStyle = '#d94b2b';
  c.fillRect(-9 * px, 0, 18 * px, 2 * px);
  c.fillStyle = '#f5d26b';
  c.fillRect(-8 * px, px, 16 * px, px);
  // Curved Balinese prow & stern finials
  c.fillStyle = '#f5d26b';
  c.fillRect(8 * px, -3 * px, 2 * px, 4 * px);
  c.fillRect(-10 * px, -2 * px, 2 * px, 3 * px);

  // Bamboo outrigger float
  c.fillStyle = '#e7c97a';
  c.fillRect(-6 * px, 4 * px, 12 * px, px);

  // Tiny Wira silhouette in red/amber headband aboard deck!
  c.fillStyle = '#2a1a14';
  c.fillRect(-2 * px, -4 * px, 2 * px, 4 * px);
  c.fillStyle = '#388e5a';
  c.fillRect(-2 * px, -2 * px, 2 * px, 2 * px);
  c.fillStyle = '#f25c3b';
  c.fillRect(-2 * px, -4 * px, 3 * px, px);

  // Mast + billowing Nusantara Layar Tanjak triangular sail (ivory, saffron & crimson stripes)
  c.fillStyle = '#6e4726';
  c.fillRect(0, -13 * px, px, 13 * px);
  c.fillStyle = '#fff5dc';
  c.fillRect(px, -12 * px, 6 * px, 9 * px);
  c.fillRect(7 * px, -9 * px, 3 * px, 5 * px);
  c.fillStyle = '#f5a623';
  c.fillRect(px, -9 * px, 8 * px, 2 * px);
  c.fillStyle = '#c93824';
  c.fillRect(px, -5 * px, 6 * px, 2 * px);
  // Red-white Merah Putih pennant fluttering at masthead!
  c.fillStyle = '#e03124';
  c.fillRect(-4 * px, -14 * px, 4 * px, px);
  c.fillStyle = '#ffffff';
  c.fillRect(-4 * px, -13 * px, 4 * px, px);

  c.restore();
}

export function renderNusantaraVoyageOverlay(
  c: CanvasRenderingContext2D,
  width: number,
  height: number,
  age: number,
  reducedMotion: boolean,
) {
  // Phase timeline (total 12.6s):
  // 0.0..2.1s: Village harbor camera zooms way out while map cross-fades in (`mapAlpha`: 0 -> 1 over 1.05..2.25s)
  // 2.1..10.2s: Full Indonesia country visible; boat sails along curved route Kalimantan -> Bali
  // 10.2..12.0s: Gentle arrival focus toward Bali / Gunung Agung + golden arrival banner
  // 12.0..12.6s: Smooth cross-fade back to gameplay
  const fadeIn = Math.max(0, Math.min(1, (age - 1.05) / 1.2));
  const fadeOut = age > VOYAGE_DURATION - 0.65 ? Math.max(0, (VOYAGE_DURATION - age) / 0.65) : 1;
  const alpha = fadeIn * fadeOut;
  if (alpha <= 0.01) return;

  const sailU = Math.max(0, Math.min(1, (age - 2.15) / 7.6));
  // Smooth ease-in-out cubic for natural departure & Bali harbor docking
  const easedU = sailU < 0.5 ? 4 * sailU * sailU * sailU : 1 - Math.pow(-2 * sailU + 2, 3) / 2;
  const ship = bezierVoyage(easedU);

  // Subtle camera framing: starts centered on Kalimantan during cross-dissolve, reveals ALL of Indonesia, then gently nods toward Bali at arrival
  const introPull = Math.max(0, 1 - Math.min(1, (age - 1.0) / 2.1));
  const arrivalZoom = age > 9.8 ? Math.min(1, (age - 9.8) / 1.8) : 0;
  const smoothArrive = arrivalZoom * arrivalZoom * (3 - 2 * arrivalZoom);

  const atlas = getArchipelagoAtlas();
  const fitScale = Math.max(width / MAP_W, height / MAP_H) * 0.96;
  const containScale = Math.min(width / MAP_W, height / MAP_H) * 0.98;
  // Guarantee ENTIRE Indonesia (Sabang to Merauke) is 100% visible on screen during the main voyage!
  const baseMapScale = Math.max(containScale, Math.min(fitScale, containScale * 1.04));
  const zoom = baseMapScale * (1 + introPull * 0.65 + smoothArrive * 0.34);

  const focusX = MAP_W * 0.5 + (KALIMANTAN_PT.x - MAP_W * 0.5) * introPull * 0.65 + (BALI_PT.x - MAP_W * 0.5) * smoothArrive * 0.42;
  const focusY = MAP_H * 0.52 + (KALIMANTAN_PT.y - MAP_H * 0.52) * introPull * 0.65 + (BALI_PT.y - MAP_H * 0.52) * smoothArrive * 0.42;

  const toScreenX = (mx: number) => width * 0.5 + (mx - focusX) * zoom;
  const toScreenY = (my: number) => height * 0.5 + (my - focusY) * zoom;

  c.save();
  c.globalAlpha = alpha;
  c.imageSmoothingEnabled = false;

  // Deep ocean backdrop around letterboxed map edges
  c.fillStyle = '#082135';
  c.fillRect(0, 0, width, height);

  // Draw baked Nusantara Archipelago pixel-art map
  const drawW = Math.round(MAP_W * zoom);
  const drawH = Math.round(MAP_H * zoom);
  const drawX = Math.round(toScreenX(0));
  const drawY = Math.round(toScreenY(0));
  c.drawImage(atlas, drawX, drawY, drawW, drawH);

  // Animated sparkling waves across Laut Jawa, Selat Makassar & Laut Banda
  if (!reducedMotion) {
    c.fillStyle = 'rgba(186, 245, 255, 0.48)';
    for (let i = 0; i < 38; i++) {
      const wx = 90 + ((i * 73) % 470) + Math.sin(age * 1.4 + i) * 4;
      const wy = 165 + ((i * 41) % 86);
      const sx = toScreenX(wx), sy = toScreenY(wy);
      if (((Math.floor(age * 3 + i) % 3) === 0)) c.fillRect(sx | 0, sy | 0, Math.max(2, zoom * 1.4), Math.max(1, zoom * 0.7));
    }
  }

  // Regional Island Labels across Nusantara so the whole country reads clearly
  const label = (txt: string, mx: number, my: number, highlight = false) => {
    const sx = Math.round(toScreenX(mx));
    const sy = Math.round(toScreenY(my));
    c.font = `${highlight ? '800' : '700'} ${Math.max(9, Math.round(zoom * (highlight ? 5.8 : 4.6)))}px monospace`;
    c.textAlign = 'center';
    c.fillStyle = 'rgba(7, 20, 30, 0.78)';
    c.fillText(txt, sx + 1, sy + 1);
    c.fillStyle = highlight ? '#ffe38a' : 'rgba(236, 245, 232, 0.82)';
    c.fillText(txt, sx, sy);
  };
  label('SUMATERA', 92, 138);
  label('KALIMANTAN', 248, 126, true);
  label('JAWA', 206, 222);
  label('SULAWESI', 346, 138);
  label('MALUKU', 424, 136);
  label('PAPUA', 548, 168);
  label('NUSA TENGGARA', 344, 244);

  // Dotted maritime chart route (full planned course faint + sailed course bright gold)
  const steps = 34;
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const pt = bezierVoyage(u);
    const sx = Math.round(toScreenX(pt.x));
    const sy = Math.round(toScreenY(pt.y));
    const passed = u <= easedU;
    c.fillStyle = passed ? '#ffd86b' : 'rgba(255, 232, 166, 0.28)';
    const dot = Math.max(2, Math.round(zoom * (passed ? 1.7 : 1.1)));
    c.fillRect(sx - (dot >> 1), sy - (dot >> 1), dot, dot);
  }

  // Origin Port Beacon: Dermaga Desa Rantau (Kalimantan Selatan)
  const kx = Math.round(toScreenX(KALIMANTAN_PT.x));
  const ky = Math.round(toScreenY(KALIMANTAN_PT.y));
  c.fillStyle = '#7bf2a8';
  c.beginPath(); c.arc(kx, ky, Math.max(3, zoom * 2.1), 0, Math.PI * 2); c.fill();
  c.strokeStyle = 'rgba(123, 242, 168, 0.55)';
  c.lineWidth = 1.5;
  c.beginPath(); c.arc(kx, ky, Math.max(6, zoom * (3.5 + (reducedMotion ? 0 : (age * 2.2) % 3))), 0, Math.PI * 2); c.stroke();

  // Destination Port Beacon: Pulau Bali (Gunung Agung & Pelabuhan Bali)
  const bx = Math.round(toScreenX(BALI_PT.x));
  const by = Math.round(toScreenY(BALI_PT.y));
  const baliPulse = reducedMotion ? 1 : 0.75 + 0.25 * Math.sin(age * 5.2);
  c.fillStyle = `rgba(255, 196, 77, ${0.32 * baliPulse})`;
  c.beginPath(); c.arc(bx, by, Math.max(8, zoom * 5.6), 0, Math.PI * 2); c.fill();
  c.fillStyle = '#ffcf56';
  c.beginPath(); c.arc(bx, by, Math.max(3.5, zoom * 2.3), 0, Math.PI * 2); c.fill();
  label('PULAU BALI', BALI_PT.x, BALI_PT.y + 13, true);

  // Drifting high-altitude cumulus puffs across the archipelago
  if (!reducedMotion) {
    c.fillStyle = 'rgba(255, 255, 255, 0.22)';
    const clouds: [number, number, number][] = [[148, 102, 22], [308, 178, 18], [462, 114, 25], [198, 188, 16]];
    for (let ci = 0; ci < clouds.length; ci++) {
      const [cx0, cy0, cw] = clouds[ci];
      const cx = toScreenX(cx0 + Math.sin(age * 0.25 + ci) * 8 + age * 1.6);
      const cy = toScreenY(cy0);
      c.fillRect(cx | 0, cy | 0, Math.round(cw * zoom), Math.round(4 * zoom));
      c.fillRect((cx + 3 * zoom) | 0, (cy - 2 * zoom) | 0, Math.round((cw - 6) * zoom), Math.round(3 * zoom));
    }
  }

  // Animated Nusantara Sailboat (Kalimantan -> Bali)
  const boatSX = toScreenX(ship.x);
  const boatSY = toScreenY(ship.y);
  const bob = reducedMotion ? 0 : Math.sin(age * 5.4) * Math.max(1.2, zoom * 0.8);
  drawSailingPerahu(c, boatSX, boatSY, Math.max(1.35, zoom * 0.92), ship.dx, bob);

  // Ornate Compass Rose (bottom-left ocean corner)
  if (width >= 480) {
    drawCompassRose(c, 54, height - 66, 18);
  }

  // Cinematic Letterbox Bars + Nusantara Voyage Telemetry Banner
  const barH = Math.round(Math.min(46, height * 0.085));
  c.fillStyle = 'rgba(10, 16, 22, 0.9)';
  c.fillRect(0, 0, width, barH);
  c.fillRect(0, height - barH, width, barH);
  c.fillStyle = 'rgba(242, 204, 114, 0.55)';
  c.fillRect(0, barH - 1, width, 1);
  c.fillRect(0, height - barH, width, 1);

  c.textAlign = 'center';
  c.fillStyle = '#f6d883';
  c.font = '700 12px monospace';
  const statusTitle = easedU >= 0.98
    ? 'BERLABUH DI PULAU BALI · NUSANTARA INDONESIA'
    : 'PELAYARAN NUSANTARA · KALIMANTAN SELATAN MENUJU PULAU BALI';
  c.fillText(statusTitle, Math.round(width * 0.5), Math.round(barH * 0.62));

  // Progress & Nautical Miles footer inside bottom letterbox
  const miles = Math.round(easedU * 490);
  c.fillStyle = 'rgba(235, 243, 238, 0.88)';
  c.font = '600 11px monospace';
  const subCaption = easedU < 0.25
    ? `Meninggalkan Dermaga Desa Rantau, Kalimantan · ${miles} / 490 mil laut`
    : easedU < 0.82
      ? `Menyeberangi Laut Jawa menuju Selat Bali · ${miles} / 490 mil laut`
      : 'Gunung Agung terlihat di cakrawala — Selamat datang di Pulau Bali, Wira!';
  c.fillText(subCaption, Math.round(width * 0.5), Math.round(height - barH * 0.36));

  c.restore();
}
