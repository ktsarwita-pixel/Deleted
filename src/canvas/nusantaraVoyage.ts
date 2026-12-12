export const VOYAGE_DURATION = 13.4;

/**
 * Shared departure trajectory for Act I (0..2.5s) in village harbor world-space.
 * Used identically by `drawPlayer` (character, shadow, bucket, emote), `drawBaliHarborBoat`,
 * the Y-depth sort queue, and `engine.updateCamera` so Wira NEVER detaches, clips, or leaves a ghost shadow/bucket behind!
 */
export function voyageDepartureOffset(voyageAge: number | null | undefined): { dx: number; dy: number; phase: number } {
  if (voyageAge == null || voyageAge <= 0) return { dx: 0, dy: 0, phase: 0 };
  // 0.00..0.38s: Wira settles onto teak cockpit & faces bow while gangplank retracts & sail unfurls!
  // 0.38..2.50s: Smooth ease-in cubic glide east-southeast out into the open Java Sea!
  const u = Math.max(0, Math.min(1, (voyageAge - 0.35) / 2.15));
  const ease = u * u * (2.2 - 1.2 * u);
  return {
    dx: Math.round(ease * 156),
    dy: Math.round(ease * 74),
    phase: Math.min(1, voyageAge / 2.5),
  };
}

const MAP_W = 800;
const MAP_H = 400;
let cachedMap: HTMLCanvasElement | null = null;

// Kalimantan Selatan (Dermaga Desa Rantau) -> Laut Jawa -> Selat Madura/Bali -> Pelabuhan Pulau Bali
const KALIMANTAN_PT = { x: 326, y: 198 };
const BALI_PT = { x: 337, y: 284 };

function bezierVoyage(u: number): { x: number; y: number; dx: number; dy: number } {
  const t = Math.max(0, Math.min(1, u));
  const mt = 1 - t;
  const p0x = KALIMANTAN_PT.x, p0y = KALIMANTAN_PT.y;
  const p1x = 362, p1y = 228;
  const p2x = 360, p2y = 264;
  const p3x = BALI_PT.x, p3y = BALI_PT.y;

  const x = mt * mt * mt * p0x + 3 * mt * mt * t * p1x + 3 * mt * t * t * p2x + t * t * t * p3x;
  const y = mt * mt * mt * p0y + 3 * mt * mt * t * p1y + 3 * mt * t * t * p2y + t * t * t * p3y;
  const dx = 3 * mt * mt * (p1x - p0x) + 6 * mt * t * (p2x - p1x) + 3 * t * t * (p3x - p2x);
  const dy = 3 * mt * mt * (p1y - p0y) + 6 * mt * t * (p2y - p1y) + 3 * t * t * (p3y - p2y);
  return { x, y, dx, dy };
}

type Poly = [number, number][];

const SUMATRA: Poly = [
  [38, 76], [56, 82], [82, 104], [112, 132], [140, 164], [166, 196], [186, 230],
  [176, 246], [154, 240], [128, 214], [102, 184], [74, 150], [50, 118], [32, 88],
];
const WEST_SUMATRA_ISLANDS: Poly[] = [
  [[38, 126], [46, 132], [44, 142], [36, 136]], // Nias
  [[66, 168], [76, 178], [72, 188], [62, 178]], // Siberut / Mentawai
  [[152, 136], [164, 138], [162, 146], [150, 144]], // Kepulauan Riau / Batam
  [[184, 196], [200, 200], [198, 214], [182, 208]], // Bangka
  [[210, 204], [224, 206], [222, 218], [208, 215]], // Belitung
];
const JAWA: Poly = [
  [188, 258], [216, 260], [250, 264], [286, 268], [318, 272], [325, 282],
  [304, 286], [266, 282], [226, 277], [194, 272], [180, 264],
];
const MADURA_KARIMUN: Poly[] = [
  [[304, 260], [326, 262], [324, 268], [303, 267]], // Madura
  [[258, 244], [266, 244], [265, 248], [258, 248]], // Karimunjawa
];
const BALI_ISLAND: Poly = [
  [329, 276], [342, 274], [349, 281], [343, 289], [336, 292], [330, 285],
];
const NUSA_PENIDA: Poly = [[343, 290], [348, 290], [347, 294], [342, 293]];
const NUSA_TENGGARA: Poly[] = [
  [[354, 277], [367, 277], [368, 288], [354, 288]], // Lombok
  [[372, 278], [400, 278], [402, 289], [374, 289]], // Sumbawa
  [[408, 281], [416, 282], [415, 289], [407, 288]], // Komodo
  [[420, 279], [462, 278], [464, 287], [422, 289]], // Flores
  [[416, 298], [442, 300], [439, 310], [414, 306]], // Sumba
  [[468, 280], [492, 279], [490, 287], [468, 287]], // Alor & Solor
  [[466, 296], [508, 286], [514, 296], [472, 308]], // Timor
  [[460, 311], [470, 311], [469, 316], [459, 315]], // Pulau Rote (southernmost!)
];
const KALIMANTAN: Poly = [
  [242, 134], [278, 118], [322, 102], [358, 94], [374, 112], [366, 138],
  [380, 158], [368, 184], [352, 202], [326, 205], [296, 200], [266, 194],
  [242, 176], [232, 154],
];
const SULAWESI: Poly[] = [
  [[416, 128], [474, 120], [486, 128], [468, 136], [432, 142], [428, 166], [414, 166]],
  [[414, 162], [462, 156], [470, 166], [440, 174], [456, 208], [444, 218], [426, 190], [422, 226], [406, 226], [408, 178]],
  [[450, 218], [458, 218], [457, 230], [449, 228]], // Buton
  [[480, 96], [486, 96], [485, 108], [479, 106]],  // Sangir / Miangas (northernmost!)
];
const MALUKU: Poly[] = [
  [[508, 112], [524, 110], [530, 138], [518, 156], [506, 144]], // Halmahera
  [[496, 180], [514, 180], [514, 192], [495, 191]],             // Buru
  [[520, 178], [554, 180], [556, 192], [522, 191]],             // Seram
  [[556, 228], [568, 232], [564, 250], [553, 245]],             // Kei
  [[580, 228], [594, 230], [592, 256], [579, 252]],             // Aru
];
const PAPUA: Poly = [
  [574, 156], [602, 146], [626, 154], [620, 172], [644, 166], [684, 172],
  [732, 184], [762, 198], [762, 268], [728, 268], [708, 248], [680, 240],
  [648, 218], [618, 196], [592, 182], [572, 172],
];
const RAJA_AMPAT: Poly[] = [
  [[556, 148], [566, 148], [565, 155], [555, 154]],
  [[560, 160], [568, 161], [567, 167], [559, 166]],
];

const MALAYSIA_NORTH: Poly[] = [
  [[108, 62], [144, 82], [166, 118], [154, 128], [122, 104], [96, 72]],
  [[252, 134], [316, 102], [358, 94], [340, 114], [292, 130]],
];
const AUSTRALIA_TIP: Poly = [[450, 366], [548, 352], [634, 364], [668, 398], [426, 398]];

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
  // 1) Outer turquoise coral reef / shallow lagoon fringe
  for (const p of polys) {
    fillPixelPoly(ctx, p, muted ? '#154e68' : '#1d7a91', -4, 0);
    fillPixelPoly(ctx, p, muted ? '#154e68' : '#1d7a91', 4, 0);
    fillPixelPoly(ctx, p, muted ? '#154e68' : '#1d7a91', 0, -3);
    fillPixelPoly(ctx, p, muted ? '#154e68' : '#2694a6', 0, 4);
  }
  // 2) Sunlit Nusantara golden coastline & cliff shadow
  for (const p of polys) {
    fillPixelPoly(ctx, p, muted ? '#4b5748' : '#8c6d3f', 0, 2);
    fillPixelPoly(ctx, p, muted ? '#5c6652' : '#f0d794', 0, 0);
  }
  // 3) Layered rainforest canopy + central volcanic/mountain spine
  for (const p of polys) {
    let cx = 0, cy = 0;
    for (const [x, y] of p) { cx += x; cy += y; }
    cx /= p.length; cy /= p.length;
    const inner: Poly = p.map(([x, y]) => [cx + (x - cx) * 0.88, cy + (y - cy) * 0.86]);
    const core: Poly = p.map(([x, y]) => [cx + (x - cx) * 0.64, cy + (y - cy) * 0.62]);
    const highland: Poly = p.map(([x, y]) => [cx + (x - cx) * 0.36, cy + (y - cy) * 0.34 - 1]);
    fillPixelPoly(ctx, inner, muted ? '#394f43' : '#3d8e4b');
    fillPixelPoly(ctx, core, muted ? '#2f4339' : '#266b3a');
    fillPixelPoly(ctx, highland, muted ? '#46584c' : '#5aa650');
  }
}

function getArchipelagoAtlas(): HTMLCanvasElement {
  if (cachedMap) return cachedMap;
  const c = document.createElement('canvas');
  c.width = MAP_W;
  c.height = MAP_H;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  // Multi-band Indian & Pacific Ocean deep sapphire bathymetry
  for (let y = 0; y < MAP_H; y += 2) {
    const v = y / MAP_H;
    ctx.fillStyle = v < 0.2 ? '#0a2942' : v < 0.45 ? '#0e3756' : v < 0.76 ? '#114062' : '#082238';
    ctx.fillRect(0, y, MAP_W, 2);
  }

  // Sunda Shelf (Laut Jawa, Selat Karimata, Selat Makassar) & Sahul Shelf (Laut Arafura)
  const shelf = (cx: number, cy: number, rx: number, ry: number, col: string) => {
    ctx.fillStyle = col;
    for (let y = Math.max(0, (cy - ry) | 0); y < Math.min(MAP_H, cy + ry); y += 2) {
      for (let x = Math.max(0, (cx - rx) | 0); x < Math.min(MAP_W, cx + rx); x += 2) {
        const dx = (x - cx) / rx, dy = (y - cy) / ry;
        if (dx * dx + dy * dy + (h2i(x, y) - 0.5) * 0.16 < 1) ctx.fillRect(x, y, 2, 2);
      }
    }
  };
  shelf(264, 210, 164, 92, '#155574');
  shelf(298, 228, 118, 60, '#1b6d8c');
  shelf(656, 246, 108, 70, '#155574');

  // Nautical rhumb lines + graticule + Khatulistiwa (Equator)
  for (let y = 0; y < MAP_H; y += 2) {
    for (let x = 0; x < MAP_W; x += 2) {
      if (h2i(x * 3, y * 5) > 0.968) {
        ctx.fillStyle = 'rgba(162, 232, 248, 0.12)';
        ctx.fillRect(x, y, 2, 2);
      }
    }
  }
  ctx.fillStyle = 'rgba(214, 236, 245, 0.075)';
  for (let gx = 80; gx < MAP_W; gx += 80) for (let y = 0; y < MAP_H; y += 6) ctx.fillRect(gx, y, 1, 3);
  for (let gy = 68; gy < MAP_H; gy += 68) for (let x = 0; x < MAP_W; x += 6) ctx.fillRect(x, gy, 3, 1);
  ctx.fillStyle = 'rgba(246, 212, 122, 0.24)';
  for (let x = 0; x < MAP_W; x += 10) ctx.fillRect(x, 158, 6, 1);

  bakeIslandGroup(ctx, MALAYSIA_NORTH, true);
  bakeIslandGroup(ctx, [AUSTRALIA_TIP], true);

  // Full Republic of Indonesia (Sabang -> Merauke, Miangas -> Rote)
  bakeIslandGroup(ctx, [
    SUMATRA, ...WEST_SUMATRA_ISLANDS, JAWA, ...MADURA_KARIMUN,
    BALI_ISLAND, NUSA_PENIDA, ...NUSA_TENGGARA,
    KALIMANTAN, ...SULAWESI, ...MALUKU, PAPUA, ...RAJA_AMPAT,
  ], false);

  // Danau Toba + Kalimantan great rivers (Kapuas, Kahayan/Barito -> Desa Rantau, Mahakam)
  ctx.fillStyle = '#2998ad';
  ctx.fillRect(84, 118, 8, 5);
  for (let i = 0; i < 20; i++) {
    ctx.fillRect(324 + ((i * 0.25) | 0), 160 + i * 2, 2, 2);
    ctx.fillRect(252 + i * 2, 156 + ((Math.sin(i * 0.45) * 2) | 0), 2, 2);
    ctx.fillRect(342 + i, 148 + ((i * 0.4) | 0), 2, 2);
  }

  // Volcanic & Alpine Peaks across Nusantara
  const peak = (px: number, py: number, snow = false, sacred = false) => {
    ctx.fillStyle = '#5c4b3b'; ctx.fillRect(px - 4, py, 8, 4);
    ctx.fillStyle = '#7f6851'; ctx.fillRect(px - 3, py - 2, 6, 3);
    ctx.fillStyle = snow ? '#f4fbff' : sacred ? '#ffd56b' : '#df9f54';
    ctx.fillRect(px - 1, py - 4, 3, 2);
  };
  peak(104, 152); peak(148, 198);           // Kerinci & Dempo (Sumatera)
  peak(248, 271); peak(306, 276);           // Merapi & Semeru (Jawa)
  peak(340, 279, false, true);              // Gunung Agung (Pulau Bali!)
  peak(361, 281);                           // Gunung Rinjani (Lombok)
  peak(314, 134);                           // Bukit Raya (Kalimantan)
  peak(424, 168);                           // Latimojong (Sulawesi)
  peak(672, 198, true); peak(694, 204, true); // Puncak Jaya / Carstensz Pyramid (Papua)

  // Tiny pixel Candi Bentar split-gate silhouette on Pulau Bali!
  ctx.fillStyle = '#d9452c';
  ctx.fillRect(333, 276, 2, 5);
  ctx.fillRect(338, 276, 2, 5);
  ctx.fillStyle = '#ffd86b';
  ctx.fillRect(332, 280, 3, 1);
  ctx.fillRect(338, 280, 3, 1);

  cachedMap = c;
  return c;
}

function drawCompassRose(c: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  c.save();
  c.translate(cx, cy);
  c.fillStyle = 'rgba(8, 22, 34, 0.78)';
  c.beginPath(); c.arc(0, 0, r + 7, 0, Math.PI * 2); c.fill();
  c.strokeStyle = 'rgba(245, 210, 122, 0.72)';
  c.lineWidth = 1.5;
  c.beginPath(); c.arc(0, 0, r + 3, 0, Math.PI * 2); c.stroke();
  const pts: [number, number, string][] = [[0, -r, '#ffe082'], [0, r, '#b89b5e'], [r, 0, '#d4b46a'], [-r, 0, '#d4b46a']];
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
  age: number,
) {
  const px = Math.max(1.2, scale);
  const R2 = (x: number, y: number, w: number, h: number, col: string) => {
    c.fillStyle = col;
    c.fillRect(Math.round(x * px), Math.round(y * px), Math.max(1, Math.round(w * px)), Math.max(1, Math.round(h * px)));
  };
  const flip = headingX < -0.08 ? -1 : 1;
  c.save();
  c.translate(Math.round(sx), Math.round(sy + bob));
  c.scale(flip, 1);

  // Expanding turquoise & white bow spray + twin stern wake ribbons
  const spray = ((age * 8) | 0) % 2;
  R2(-16 - spray * 2, 2, 8, 2, 'rgba(224, 252, 255, 0.88)');
  R2(-23 - spray * 2, 0, 6, 1, 'rgba(182, 245, 255, 0.65)');
  R2(-22 - spray * 2, 4, 6, 1, 'rgba(182, 245, 255, 0.65)');
  R2(8, 2 - spray, 4, 2, '#ffffff'); // crisp bow splash!

  // Ocean hull shadow
  R2(-9, 4, 19, 2, 'rgba(7, 25, 38, 0.55)');

  // Carved Nusantara Jukung/Pinisi hull (ivory sheer, Balinese crimson & gold leaf)
  R2(-9, 1, 18, 3, '#3b2114');
  R2(-10, -1, 20, 2, '#f7f0de');
  R2(-9, 0, 18, 2, '#d9452b');
  R2(-8, 2, 16, 1, '#f5cc5c');
  // Soaring Gajah-Mina Balinese prow & stern finials
  R2(9, -4, 2, 4, '#f7f0de');
  R2(10, -5, 2, 2, '#ffd86b');
  R2(-11, -3, 2, 3, '#f7f0de');

  // Golden bamboo outrigger float (cadik)
  R2(-7, 4, 14, 1.4, '#ecd084');
  R2(-8, 4, 2, 1.4, '#d9452b');
  R2(6, 4, 2, 1.4, '#d9452b');

  // Tiny Wira standing proudly at the bow waving!
  const waveY = ((age * 5) | 0) % 2;
  R2(-3, -5, 2.2, 4, '#348a57');   // Wira's green tunic
  R2(-3, -7, 2.2, 2.2, '#f0c095'); // face
  R2(-3.2, -7.8, 2.8, 1.2, '#e04832'); // signature headband
  R2(-0.6, -6 - waveY, 1.4, 2, '#f0c095'); // waving hand!

  // Tall bamboo mast + billowing striped Nusantara Layar Tanjak sail
  const billow = Math.sin(age * 4.2) * 0.8;
  R2(1, -15, 1.3, 15, '#784e2a');
  R2(2.2, -14, 6.5 + billow, 10, '#fff6df');
  R2(8.2, -11, 3.2 + billow, 5.5, '#fff6df');
  R2(2.2, -11, 8.5 + billow, 2.2, '#f5ab29');
  R2(2.2, -6.5, 6.8 + billow, 2.2, '#cf3a27');
  // Fluttering Merah-Putih Indonesian flag at masthead!
  R2(-4.5, -16, 5, 1.2, '#e32b22');
  R2(-4.5, -14.8, 5, 1.2, '#ffffff');

  c.restore();
}

export function renderNusantaraVoyageOverlay(
  c: CanvasRenderingContext2D,
  width: number,
  height: number,
  age: number,
  reducedMotion: boolean,
) {
  // Smooth cross-dissolve AFTER Wira & boat glide off Dermaga Rantau (`1.45s -> 2.65s`)
  const fadeIn = Math.max(0, Math.min(1, (age - 1.45) / 1.2));
  const fadeOut = age > VOYAGE_DURATION - 0.7 ? Math.max(0, (VOYAGE_DURATION - age) / 0.7) : 1;
  const alpha = fadeIn * fadeOut;
  if (alpha <= 0.01) return;

  const sailU = Math.max(0, Math.min(1, (age - 2.45) / 8.1));
  const easedU = sailU < 0.5 ? 4 * sailU * sailU * sailU : 1 - Math.pow(-2 * sailU + 2, 3) / 2;
  const ship = bezierVoyage(easedU);

  // Camera choreography on map: starts zoomed near Kalimantan coast, pulls out so ENTIRE Indonesia
  // (Sabang to Merauke, Miangas to Rote) fills the frame, then gently frames Bali & Gunung Agung at arrival!
  const introPull = Math.max(0, 1 - Math.min(1, (age - 1.4) / 2.2));
  const easeIntro = introPull * introPull;
  const arrivalZoom = age > 10.6 ? Math.min(1, (age - 10.6) / 1.8) : 0;
  const smoothArrive = arrivalZoom * arrivalZoom * (3 - 2 * arrivalZoom);

  const atlas = getArchipelagoAtlas();
  const containScale = Math.min(width / MAP_W, (height - 76) / MAP_H) * 0.99;
  const zoom = containScale * (1 + easeIntro * 0.85 + smoothArrive * 0.36);

  const focusX = MAP_W * 0.5 + (KALIMANTAN_PT.x - MAP_W * 0.5) * easeIntro * 0.78 + (BALI_PT.x - MAP_W * 0.5) * smoothArrive * 0.45;
  const focusY = MAP_H * 0.52 + (KALIMANTAN_PT.y - MAP_H * 0.52) * easeIntro * 0.78 + (BALI_PT.y - MAP_H * 0.52) * smoothArrive * 0.45;

  const toScreenX = (mx: number) => width * 0.5 + (mx - focusX) * zoom;
  const toScreenY = (my: number) => height * 0.5 + (my - focusY) * zoom;

  c.save();
  c.globalAlpha = alpha;
  c.imageSmoothingEnabled = false;

  // Deep ocean surround + warm tropical horizon glow
  c.fillStyle = '#082136';
  c.fillRect(0, 0, width, height);

  const drawW = Math.round(MAP_W * zoom);
  const drawH = Math.round(MAP_H * zoom);
  const drawX = Math.round(toScreenX(0));
  const drawY = Math.round(toScreenY(0));
  c.drawImage(atlas, drawX, drawY, drawW, drawH);

  // Sparkling sun-glints across Laut Jawa, Selat Makassar & Laut Banda
  if (!reducedMotion) {
    c.fillStyle = 'rgba(196, 248, 255, 0.52)';
    for (let i = 0; i < 44; i++) {
      const wx = 100 + ((i * 91) % 600) + Math.sin(age * 1.5 + i) * 5;
      const wy = 205 + ((i * 53) % 110);
      if ((Math.floor(age * 3.2 + i) % 3) === 0) {
        c.fillRect(toScreenX(wx) | 0, toScreenY(wy) | 0, Math.max(2, zoom * 1.6), Math.max(1, zoom * 0.8));
      }
    }
  }

  // Island & Sea Labels across all of Indonesia
  const label = (txt: string, mx: number, my: number, highlight = false, sea = false) => {
    const sx = Math.round(toScreenX(mx));
    const sy = Math.round(toScreenY(my));
    const sz = Math.max(9, Math.round(zoom * (highlight ? 7.2 : sea ? 5.0 : 5.8)));
    c.font = `${highlight ? '800' : '700'} ${sz}px monospace`;
    c.textAlign = 'center';
    c.fillStyle = 'rgba(6, 18, 28, 0.82)';
    c.fillText(txt, sx + 1, sy + 1);
    c.fillStyle = highlight ? '#ffe384' : sea ? 'rgba(158, 224, 245, 0.72)' : 'rgba(238, 247, 234, 0.88)';
    c.fillText(txt, sx, sy);
  };
  label('SABANG', 38, 68, false, true);
  label('SUMATERA', 114, 170);
  label('KALIMANTAN', 308, 154, true);
  label('LAUT JAWA', 268, 244, false, true);
  label('JAWA', 252, 276);
  label('SULAWESI', 432, 174);
  label('MALUKU', 532, 170);
  label('PAPUA', 682, 214);
  label('MERAUKE', 744, 282, false, true);
  label('NUSA TENGGARA', 432, 306);

  // Maritime sea-lane dots + glowing turquoise wake behind sailed segment
  const steps = 40;
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const pt = bezierVoyage(u);
    const sx = Math.round(toScreenX(pt.x));
    const sy = Math.round(toScreenY(pt.y));
    const passed = u <= easedU;
    if (passed && u > easedU - 0.18) {
      c.fillStyle = 'rgba(164, 248, 255, 0.42)';
      const wDot = Math.max(3, Math.round(zoom * 3.1));
      c.fillRect(sx - (wDot >> 1), sy - (wDot >> 1), wDot, wDot);
    }
    c.fillStyle = passed ? '#ffd966' : 'rgba(255, 232, 166, 0.28)';
    const dot = Math.max(2, Math.round(zoom * (passed ? 2.0 : 1.2)));
    c.fillRect(sx - (dot >> 1), sy - (dot >> 1), dot, dot);
  }

  // Departure Beacon: Desa Rantau, Kalimantan Selatan
  const kx = Math.round(toScreenX(KALIMANTAN_PT.x));
  const ky = Math.round(toScreenY(KALIMANTAN_PT.y));
  c.fillStyle = '#7bf2a8';
  c.beginPath(); c.arc(kx, ky, Math.max(3.5, zoom * 2.5), 0, Math.PI * 2); c.fill();
  c.strokeStyle = 'rgba(123, 242, 168, 0.58)';
  c.lineWidth = 1.5;
  c.beginPath(); c.arc(kx, ky, Math.max(6, zoom * (4 + (reducedMotion ? 0 : (age * 2.4) % 3.5))), 0, Math.PI * 2); c.stroke();
  label('DESA RANTAU', KALIMANTAN_PT.x, KALIMANTAN_PT.y - 9, false, true);

  // Arrival Beacon: Pulau Bali & Gunung Agung
  const bx = Math.round(toScreenX(BALI_PT.x));
  const by = Math.round(toScreenY(BALI_PT.y));
  const baliPulse = reducedMotion ? 1 : 0.72 + 0.28 * Math.sin(age * 5.4);
  c.fillStyle = `rgba(255, 198, 76, ${0.34 * baliPulse})`;
  c.beginPath(); c.arc(bx, by, Math.max(9, zoom * 6.8), 0, Math.PI * 2); c.fill();
  c.fillStyle = '#ffd257';
  c.beginPath(); c.arc(bx, by, Math.max(4, zoom * 2.8), 0, Math.PI * 2); c.fill();
  label('PULAU BALI', BALI_PT.x, BALI_PT.y + 16, true);

  // Celebratory golden firework/sunburst sparkles over Bali upon arrival (`easedU > 0.94`)
  if (easedU > 0.94 && !reducedMotion) {
    const kArr = (easedU - 0.94) / 0.06;
    c.fillStyle = '#ffe885';
    for (let a = 0; a < 8; a++) {
      const ang = (a / 8) * Math.PI * 2 + age * 1.4;
      const rad = (8 + kArr * 14) * zoom;
      c.fillRect(Math.round(bx + Math.cos(ang) * rad) - 1, Math.round(by + Math.sin(ang) * rad) - 1, 3, 3);
    }
  }

  // Escorting V-flock of white sea terns + drifting cumulus clouds
  if (!reducedMotion) {
    const birdBaseX = ship.x + 14 + Math.sin(age * 1.8) * 6;
    const birdBaseY = ship.y - 16 + Math.cos(age * 2.1) * 4;
    c.fillStyle = '#f5fbff';
    for (let b = 0; b < 3; b++) {
      const flap = ((Math.floor(age * 9 + b) % 2) === 0) ? -1 : 1;
      const bsx = Math.round(toScreenX(birdBaseX - b * 5));
      const bsy = Math.round(toScreenY(birdBaseY + (b === 1 ? -3 : 2)));
      c.fillRect(bsx - 2, bsy + flap, 2, 1);
      c.fillRect(bsx, bsy, 2, 1);
      c.fillRect(bsx + 2, bsy + flap, 2, 1);
    }

    c.fillStyle = 'rgba(255, 255, 255, 0.20)';
    const clouds: [number, number, number][] = [[182, 124, 28], [392, 218, 24], [584, 142, 32], [234, 232, 20]];
    for (let ci = 0; ci < clouds.length; ci++) {
      const [cx0, cy0, cw] = clouds[ci];
      const cx = toScreenX(cx0 + Math.sin(age * 0.25 + ci) * 8 + age * 1.8);
      const cy = toScreenY(cy0);
      c.fillRect(cx | 0, cy | 0, Math.round(cw * zoom), Math.round(4.5 * zoom));
      c.fillRect((cx + 4 * zoom) | 0, (cy - 2.5 * zoom) | 0, Math.round((cw - 8) * zoom), Math.round(3 * zoom));
    }
  }

  // Animated Nusantara Perahu Layar with Wira waving on deck!
  const boatSX = toScreenX(ship.x);
  const boatSY = toScreenY(ship.y);
  const bob = reducedMotion ? 0 : Math.sin(age * 5.4) * Math.max(1.4, zoom * 1.0);
  drawSailingPerahu(c, boatSX, boatSY, Math.max(1.45, zoom * 1.18), ship.dx, bob, age);

  if (width >= 480) {
    drawCompassRose(c, 54, height - 68, 18);
  }

  // Letterbox Header + Progress Bar + Nautical Telemetry
  const barH = Math.round(Math.min(48, height * 0.09));
  c.fillStyle = 'rgba(9, 15, 22, 0.92)';
  c.fillRect(0, 0, width, barH);
  c.fillRect(0, height - barH, width, barH);
  c.fillStyle = 'rgba(242, 204, 114, 0.58)';
  c.fillRect(0, barH - 1, width, 1);
  c.fillRect(0, height - barH, width, 1);

  c.textAlign = 'center';
  c.fillStyle = '#ffe082';
  c.font = '700 12px monospace';
  const statusTitle = easedU >= 0.98
    ? 'PELABUHAN PULAU BALI · PETA KEPULAUAN INDONESIA'
    : 'KEPULAUAN INDONESIA · PELAYARAN KALIMANTAN KE PULAU BALI';
  c.fillText(statusTitle, Math.round(width * 0.5), Math.round(barH * 0.62));

  // Sleek route progress bar in bottom letterbox
  const barW = Math.min(260, Math.round(width * 0.36));
  const bx0 = Math.round(width * 0.5 - barW * 0.5);
  const by0 = height - barH + 8;
  c.fillStyle = 'rgba(255, 255, 255, 0.14)';
  c.fillRect(bx0, by0, barW, 4);
  c.fillStyle = '#ffd563';
  c.fillRect(bx0, by0, Math.round(barW * easedU), 4);

  const miles = Math.round(easedU * 490);
  c.fillStyle = 'rgba(238, 246, 240, 0.92)';
  c.font = '600 11px monospace';
  const subCaption = easedU < 0.22
    ? `Berangkat dari Dermaga Desa Rantau, Kalimantan Selatan · ${miles} / 490 mil laut`
    : easedU < 0.85
      ? `Menyeberangi Laut Jawa menuju Selat Bali · ${miles} / 490 mil laut`
      : 'Gunung Agung & Candi Bentar menyambut — Selamat tiba di Pulau Bali, Wira!';
  c.fillText(subCaption, Math.round(width * 0.5), height - Math.max(8, Math.round(barH * 0.24)));

  c.restore();
}
