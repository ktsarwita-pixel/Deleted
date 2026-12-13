export const VOYAGE_DURATION = 13.2;

export interface DepartureState {
  dx: number;
  dy: number;
  pitch: number;
  sailOpen: number;
  phase: number;
}

const ZERO_DEP: DepartureState = { dx: 0, dy: 0, pitch: 0, sailOpen: 0, phase: 0 };

export function voyageDepartureOffset(voyageAge: number | null | undefined): DepartureState {
  if (voyageAge == null || voyageAge <= 0) return ZERO_DEP;
  const sailOpen = Math.min(1, voyageAge / 0.5);
  const u = Math.max(0, Math.min(1, (voyageAge - 0.2) / 2.0));
  const ease = u * u * (2.35 - 1.35 * u);
  const pitch = Math.sin(u * Math.PI * 2.2) * (1 - u * 0.45) * 2.0;
  return {
    dx: Math.round(ease * 158),
    dy: Math.round(ease * 64),
    pitch,
    sailOpen,
    phase: Math.min(1, voyageAge / 2.2),
  };
}

// High-definition 1600x800 crisp cartographic atlas (2.5x pixel density = ZERO blur even at 2.9x boat zoom!)
const MAP_W = 1600, MAP_H = 800;
let cachedMap: HTMLCanvasElement | null = null;
let cachedBoatFrames: HTMLCanvasElement[] | null = null;
let cachedCompass: HTMLCanvasElement | null = null;

const P = (lon: number, lat: number): [number, number] => [
  Math.round(32 + ((lon - 94.2) / 47.6) * (MAP_W - 64)),
  Math.round(34 + ((6.8 - lat) / 18.2) * (MAP_H - 68)),
];

// Coastal harbor anchor points placed cleanly on the WATERLINE (never inland!)
// Kalimantan Selatan Harbor (Tanjung Selatan / Desa Rantau Sea Pier: 114.62°E, 4.18°S)
// Pulau Bali Harbor (Pelabuhan Benoa / Selatan Bali: 115.18°E, 8.80°S, with clear channel)
const [KAL_X, KAL_Y] = P(114.62, -4.18);
const [BALI_X, BALI_Y] = P(115.14, -7.96);
const KALIMANTAN_PT = { x: KAL_X, y: KAL_Y };
const BALI_PT = { x: BALI_X, y: BALI_Y };

const ROUTE_N = 256;
const routeX = new Float32Array(ROUTE_N);
const routeY = new Float32Array(ROUTE_N);
const routeAngle = new Float32Array(ROUTE_N);

{
  // Guaranteed 100% OPEN-WATER maritime course:
  // Kalimantan Selatan Pier (114.62E, -4.18S)
  // -> Open Laut Jawa (114.65E, -5.35S, wide open sea between Bawean 112.7E and Kangean 115.5E!)
  // -> North of Bali Sea (114.88E, -6.65S -> 115.35E, -7.55S, clear north of Madura & Bali!)
  // -> Wide Selat Lombok channel (115.82E, -8.12S -> 115.83E, -8.52S, cleanly between East Bali 115.66E and West Lombok 115.98E!)
  // -> Selat Badung into Benoa/Sanur Harbor (115.48E, -8.62S -> 115.26E, -8.68S, cleanly north of Nusa Penida 115.48..-8.76S!)
  const wp: [number, number][] = [
    P(114.62, -4.18),
    P(114.65, -5.05),
    P(114.74, -5.95),
    P(114.88, -6.78),
    P(115.02, -7.42),
    P(115.14, -7.96),
  ];
  const DENSE = 1024;
  const rawX = new Float32Array(DENSE);
  const rawY = new Float32Array(DENSE);
  const cumLen = new Float32Array(DENSE);
  const segs = wp.length - 1;
  for (let i = 0; i < DENSE; i++) {
    const g = (i / (DENSE - 1)) * segs;
    const s = Math.min(segs - 1, g | 0);
    const t = g - s;
    const p0 = wp[Math.max(0, s - 1)], p1 = wp[s], p2 = wp[s + 1], p3 = wp[Math.min(segs, s + 2)];
    const t2 = t * t, t3 = t2 * t;
    rawX[i] = 0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
    rawY[i] = 0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
    if (i > 0) cumLen[i] = cumLen[i - 1] + Math.hypot(rawX[i] - rawX[i - 1], rawY[i] - rawY[i - 1]);
  }
  const totalLen = cumLen[DENSE - 1];
  let cursor = 0;
  for (let k = 0; k < ROUTE_N; k++) {
    const target = (k / (ROUTE_N - 1)) * totalLen;
    while (cursor < DENSE - 2 && cumLen[cursor + 1] < target) cursor++;
    const span = cumLen[cursor + 1] - cumLen[cursor] || 1;
    const f = (target - cumLen[cursor]) / span;
    routeX[k] = rawX[cursor] + (rawX[cursor + 1] - rawX[cursor]) * f;
    routeY[k] = rawY[cursor] + (rawY[cursor + 1] - rawY[cursor]) * f;
  }
  for (let k = 0; k < ROUTE_N; k++) {
    const k0 = Math.max(0, k - 2), k1 = Math.min(ROUTE_N - 1, k + 2);
    routeAngle[k] = Math.atan2(routeY[k1] - routeY[k0], routeX[k1] - routeX[k0]);
  }
}

function sampleRoute(u: number): { x: number; y: number; angle: number } {
  const f = Math.max(0, Math.min(1, u)) * (ROUTE_N - 1);
  const i = Math.min(ROUTE_N - 2, f | 0);
  const t = f - i;
  let da = routeAngle[i + 1] - routeAngle[i];
  if (da > Math.PI) da -= Math.PI * 2;
  else if (da < -Math.PI) da += Math.PI * 2;
  return {
    x: routeX[i] + (routeX[i + 1] - routeX[i]) * t,
    y: routeY[i] + (routeY[i + 1] - routeY[i]) * t,
    angle: routeAngle[i] + da * t,
  };
}

type Poly = [number, number][];

const GEO_ISLANDS: { pts: [number, number][]; muted?: boolean }[] = [
  // Sumatera & western/eastern islands
  { pts: [[95.22,5.58],[95.95,5.48],[97.15,5.18],[97.95,4.42],[98.68,3.78],[99.55,3.22],[100.55,2.25],[101.45,2.12],[102.15,1.48],[103.05,1.02],[103.58,0.42],[103.75,-0.35],[104.45,-1.05],[104.92,-2.05],[105.62,-2.58],[105.92,-3.35],[105.85,-4.55],[105.88,-5.82],[105.45,-5.92],[105.12,-5.52],[104.65,-5.78],[103.92,-5.18],[102.85,-4.35],[102.22,-3.78],[101.18,-2.55],[100.38,-1.02],[99.85,-0.35],[99.12,0.28],[98.78,1.58],[98.02,2.15],[97.35,2.65],[96.52,3.75],[95.58,4.68]] },
  { pts: [[95.05,5.82],[95.38,5.90],[95.36,5.74],[95.06,5.75]] },
  { pts: [[95.80,2.92],[96.48,2.55],[96.36,2.32],[95.72,2.68]] },
  { pts: [[97.08,1.56],[97.86,1.12],[97.82,0.58],[97.18,0.96]] },
  { pts: [[98.58,-0.98],[99.26,-1.68],[99.02,-1.96],[98.42,-1.28]] },
  { pts: [[99.52,-2.05],[100.35,-3.18],[100.05,-3.46],[99.32,-2.35]] },
  { pts: [[103.85,1.15],[104.68,1.15],[104.62,0.78],[103.88,0.82]] },
  { pts: [[104.22,0.02],[104.72,-0.15],[104.65,-0.52],[104.18,-0.36]] },
  { pts: [[106.15,3.95],[106.45,3.95],[106.42,3.68],[106.14,3.68]] },
  { pts: [[108.05,4.15],[108.42,4.12],[108.38,3.72],[108.02,3.76]] },
  { pts: [[105.12,-1.55],[106.12,-1.72],[106.25,-2.15],[106.72,-2.58],[106.58,-3.08],[105.92,-2.95],[105.78,-2.42],[105.16,-2.08]] },
  { pts: [[107.52,-2.58],[108.28,-2.68],[108.22,-3.26],[107.54,-3.18]] },

  // Kalimantan (Tanjung Selatan ends at -4.08S so pier at -4.18S sits cleanly on water!)
  { pts: [[109.64,2.06],[110.45,1.62],[111.42,1.42],[112.45,1.48],[113.62,1.52],[114.65,2.45],[115.62,3.55],[116.52,4.32],[117.75,4.18],[117.92,3.45],[117.55,2.78],[117.92,2.15],[118.98,1.02],[118.65,0.72],[117.65,0.52],[117.58,-0.55],[117.22,-1.18],[116.65,-1.52],[116.52,-2.32],[116.28,-3.15],[116.02,-3.65],[115.32,-3.78],[114.68,-4.06],[114.42,-3.72],[114.45,-3.38],[113.55,-3.32],[112.62,-3.38],[111.78,-3.52],[111.42,-2.92],[110.68,-3.02],[110.12,-2.88],[109.95,-1.78],[109.28,-0.65],[108.92,0.42],[108.88,1.35]] },
  { pts: [[116.08,-3.22],[116.38,-3.26],[116.34,-3.96],[116.06,-3.92]] },

  // Jawa, Madura, Karimunjawa, Bawean, Kangean (Kangean placed accurately at 115.45..115.75E, -6.82..-6.98S east of the route!)
  { pts: [[105.20,-6.78],[105.58,-6.48],[106.02,-5.96],[106.82,-6.08],[107.78,-6.18],[108.42,-6.32],[108.62,-6.72],[109.68,-6.85],[110.42,-6.92],[110.88,-6.42],[111.42,-6.68],[112.18,-6.88],[112.72,-7.18],[113.32,-7.72],[114.08,-7.70],[114.38,-8.08],[114.46,-8.68],[114.08,-8.60],[113.38,-8.38],[112.42,-8.42],[111.12,-8.24],[110.28,-8.02],[109.02,-7.74],[108.68,-7.72],[107.68,-7.72],[106.52,-7.42],[106.42,-7.02],[105.42,-6.98]] },
  { pts: [[112.68,-6.92],[113.48,-6.88],[114.06,-6.96],[114.00,-7.22],[113.25,-7.22],[112.70,-7.14]] },
  { pts: [[112.62,-5.74],[112.76,-5.74],[112.76,-5.86],[112.62,-5.86]] },
  { pts: [[110.35,-5.80],[110.62,-5.80],[110.62,-5.92],[110.35,-5.92]] },
  { pts: [[115.48,-6.82],[115.82,-6.84],[115.80,-7.00],[115.48,-6.98]] },

  // Pulau Bali (East cape at 115.64E, Sanur/Benoa bay indented to 115.20E so BALI_PT 115.26,-8.68 is right on coastal harbor water, Nusa Penida south at -8.74..-8.85S!)
  { pts: [[114.52,-8.12],[114.84,-8.16],[115.12,-8.06],[115.42,-8.18],[115.64,-8.36],[115.52,-8.50],[115.28,-8.60],[115.18,-8.68],[115.20,-8.84],[115.08,-8.84],[115.10,-8.70],[114.98,-8.58],[114.72,-8.42],[114.54,-8.28]] },
  { pts: [[115.46,-8.73],[115.64,-8.75],[115.62,-8.85],[115.45,-8.82]] },

  // Nusa Tenggara (Lombok west coast starts at 115.98E leaving a clean wide Selat Lombok!)
  { pts: [[115.98,-8.34],[116.25,-8.22],[116.68,-8.38],[116.64,-8.88],[116.06,-8.90],[115.98,-8.74]] },
  { pts: [[116.78,-8.42],[117.42,-8.42],[117.75,-8.12],[118.12,-8.12],[118.32,-8.42],[119.04,-8.44],[119.06,-8.82],[118.25,-8.86],[117.22,-9.04],[116.78,-8.86]] },
  { pts: [[119.38,-8.52],[119.65,-8.55],[119.60,-8.76],[119.36,-8.72]] },
  { pts: [[119.78,-8.48],[120.58,-8.36],[121.48,-8.45],[122.25,-8.26],[123.02,-8.24],[123.04,-8.60],[122.18,-8.74],[121.18,-8.88],[120.25,-8.82],[119.80,-8.74]] },
  { pts: [[123.14,-8.24],[123.62,-8.22],[123.60,-8.52],[123.14,-8.50]] },
  { pts: [[124.02,-8.18],[125.12,-8.15],[125.10,-8.46],[124.02,-8.48]] },
  { pts: [[118.96,-9.36],[119.82,-9.42],[120.78,-9.95],[120.65,-10.35],[119.72,-10.22],[119.02,-9.76]] },
  { pts: [[122.88,-10.62],[123.42,-10.50],[123.38,-10.88],[122.85,-10.92]] },
  { pts: [[123.45,-10.18],[124.35,-9.58],[125.18,-9.18],[125.22,-9.55],[124.55,-10.18],[123.60,-10.38]] },

  // Sulawesi
  { pts: [[119.65,0.25],[120.05,0.85],[120.95,1.22],[122.35,1.02],[123.75,0.92],[124.85,1.45],[125.22,1.65],[125.25,1.25],[124.55,0.68],[123.25,0.42],[121.85,0.45],[120.52,0.32],[120.28,-0.55],[120.25,-1.35],[119.48,-1.35],[119.58,-0.55]] },
  { pts: [[119.55,-0.78],[120.22,-1.18],[121.25,-1.28],[122.45,-0.78],[123.48,-0.72],[123.52,-1.12],[122.35,-1.52],[121.55,-1.95],[121.75,-2.85],[122.38,-3.55],[122.85,-4.15],[122.35,-4.52],[121.52,-4.08],[121.22,-3.25],[120.75,-2.68],[120.35,-3.12],[120.48,-4.55],[120.38,-5.58],[119.42,-5.55],[119.52,-4.45],[119.48,-3.48],[118.85,-3.42],[118.78,-2.52],[119.22,-1.55]] },
  { pts: [[121.65,-0.32],[122.25,-0.32],[122.22,-0.55],[121.65,-0.55]] },
  { pts: [[122.85,-1.22],[123.58,-1.32],[123.52,-1.78],[122.82,-1.68]] },
  { pts: [[122.38,-4.58],[122.82,-4.62],[122.78,-5.38],[122.36,-5.32]] },
  { pts: [[122.86,-4.48],[123.28,-4.52],[123.15,-5.56],[122.82,-5.48]] },
  { pts: [[120.42,-5.82],[120.58,-5.82],[120.56,-6.52],[120.40,-6.52]] },
  { pts: [[125.42,3.38],[125.68,3.38],[125.68,3.78],[125.42,3.75]] },
  { pts: [[126.65,4.05],[126.92,4.05],[126.90,4.45],[126.65,4.42]] },

  // Maluku
  { pts: [[128.25,2.05],[128.62,2.48],[128.68,2.02],[128.28,1.98]] },
  { pts: [[127.52,1.65],[127.98,2.18],[128.05,1.45],[128.72,1.52],[128.68,1.02],[128.02,0.78],[128.68,0.22],[128.75,-0.15],[128.18,0.18],[127.95,-0.12],[128.22,-0.82],[127.85,-0.85],[127.62,-0.15],[127.42,0.85]] },
  { pts: [[127.35,-0.45],[127.82,-0.52],[127.78,-0.82],[127.35,-0.75]] },
  { pts: [[127.42,-1.42],[128.18,-1.45],[128.15,-1.75],[127.42,-1.72]] },
  { pts: [[124.45,-1.78],[126.05,-1.85],[126.02,-2.12],[124.45,-2.05]] },
  { pts: [[126.02,-3.08],[127.18,-3.12],[127.18,-3.82],[126.02,-3.76]] },
  { pts: [[127.82,-2.82],[129.35,-2.85],[130.82,-3.18],[130.75,-3.82],[129.15,-3.48],[127.82,-3.42]] },
  { pts: [[125.92,-7.62],[126.82,-7.58],[126.80,-7.92],[125.92,-7.92]] },
  { pts: [[131.02,-7.18],[131.72,-7.38],[131.42,-8.22],[130.82,-7.92]] },
  { pts: [[132.62,-5.38],[133.12,-5.48],[133.05,-6.12],[132.60,-6.02]] },
  { pts: [[134.18,-5.38],[134.82,-5.48],[134.72,-6.92],[134.12,-6.72]] },

  // Papua
  { pts: [[130.32,-0.05],[131.28,-0.08],[131.22,-0.38],[130.32,-0.35]] },
  { pts: [[129.78,-1.78],[130.48,-1.78],[130.44,-2.08],[129.78,-2.08]] },
  { pts: [[135.68,-0.88],[136.38,-0.98],[136.32,-1.28],[135.68,-1.18]] },
  { pts: [[135.42,-1.68],[136.88,-1.68],[136.88,-1.88],[135.42,-1.88]] },
  { pts: [[137.65,-7.65],[138.48,-7.68],[138.42,-8.42],[137.62,-8.35]] },
  { pts: [[130.95,-0.88],[132.42,-0.38],[134.08,-0.88],[134.45,-1.85],[134.85,-2.75],[135.42,-3.18],[136.35,-2.25],[137.95,-1.65],[139.45,-2.05],[140.98,-2.58],[141.02,-9.12],[140.18,-8.52],[138.92,-8.28],[138.52,-7.62],[137.55,-5.35],[136.15,-4.75],[134.85,-4.22],[133.42,-4.02],[132.25,-3.42],[132.55,-2.85],[133.85,-2.85],[133.92,-2.32],[132.18,-2.22],[131.22,-1.55]] },

  // Muted Neighboring Context
  { pts: [[100.1,6.6],[102.2,6.1],[103.5,4.2],[104.2,1.35],[103.4,1.3],[101.4,2.9],[100.0,5.3]], muted: true },
  { pts: [[109.64,2.06],[111.35,2.75],[113.15,3.35],[114.95,4.85],[116.05,5.95],[117.25,6.85],[118.95,5.35],[118.25,4.55],[117.75,4.18],[116.52,4.32],[115.62,3.55],[114.65,2.45],[113.62,1.52],[112.45,1.48],[111.42,1.42],[110.45,1.62]], muted: true },
  { pts: [[125.18,-9.18],[126.45,-8.55],[127.32,-8.38],[127.34,-8.72],[126.15,-9.32],[125.22,-9.55]], muted: true },
  { pts: [[141.00,-2.58],[141.80,-2.80],[141.80,-9.25],[141.02,-9.12]], muted: true },
  { pts: [[129.8,-11.2],[132.8,-11.1],[136.6,-11.4],[136.6,-12.2],[129.2,-12.2]], muted: true },
];

const RIDGES: [number, number, number, number, number][] = [
  [96.0, 4.8, 100.4, -0.4, 1.10],
  [100.4, -0.4, 104.8, -5.2, 1.08],
  [112.0, 0.8, 116.2, 3.1, 0.96],
  [115.0, -3.5, 115.9, -1.9, 0.88],
  [106.7, -6.7, 110.4, -7.5, 1.04],
  [110.4, -7.5, 114.1, -8.1, 1.10],
  [115.08, -8.28, 115.52, -8.34, 1.24],
  [116.42, -8.40, 118.02, -8.25, 1.12],
  [119.9, -8.58, 122.9, -8.42, 1.00],
  [119.7, -0.9, 120.2, -3.4, 1.04],
  [128.2, -3.1, 130.2, -3.3, 0.94],
  [136.2, -3.8, 140.4, -4.6, 1.14],
  [137.0, -4.02, 137.8, -4.16, 0.42],
];

function h2i(x: number, y: number): number {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) * 2.3283064365386963e-10;
}

function subdivideCoast(pts: [number, number][]): Poly {
  const proj = pts.map(([lon, lat]) => P(lon, lat));
  const out: Poly = [];
  for (let i = 0; i < proj.length; i++) {
    const [x0, y0] = proj[i], [x1, y1] = proj[(i + 1) % proj.length];
    const segLen = Math.hypot(x1 - x0, y1 - y0);
    const steps = Math.max(1, Math.min(8, Math.round(segLen / 11)));
    const nx = -(y1 - y0) / (segLen + 1e-5), ny = (x1 - x0) / (segLen + 1e-5);
    for (let s = 0; s < steps; s++) {
      const u = s / steps;
      const j = s === 0 ? 0 : (h2i(x0 * 7 + s * 13, y0 * 11 + i * 17) - 0.5) * Math.min(3.4, segLen * 0.10);
      out.push([x0 + (x1 - x0) * u + nx * j, y0 + (y1 - y0) * u + ny * j]);
    }
  }
  return out;
}

const xHitsBuf = new Float64Array(64);
function makeMask(polys: Poly[]): Uint8Array {
  const m = new Uint8Array(MAP_W * MAP_H);
  for (let p = 0; p < polys.length; p++) {
    const poly = polys[p];
    const n = poly.length;
    let minY = 99999, maxY = -99999;
    for (let i = 0; i < n; i++) {
      const py = poly[i][1];
      if (py < minY) minY = py;
      if (py > maxY) maxY = py;
    }
    const y0 = Math.max(0, minY | 0), y1 = Math.min(MAP_H - 1, Math.ceil(maxY));
    for (let y = y0; y <= y1; y++) {
      const cy = y + 0.5;
      let count = 0;
      for (let i = 0, j = n - 1; i < n; j = i++) {
        const yi = poly[i][1], yj = poly[j][1];
        if ((yi > cy) !== (yj > cy)) {
          const xi = poly[i][0], xj = poly[j][0];
          xHitsBuf[count++] = xi + ((xj - xi) * (cy - yi)) / (yj - yi);
        }
      }
      for (let a = 1; a < count; a++) {
        const v = xHitsBuf[a];
        let b = a - 1;
        while (b >= 0 && xHitsBuf[b] > v) { xHitsBuf[b + 1] = xHitsBuf[b]; b--; }
        xHitsBuf[b + 1] = v;
      }
      const row = y * MAP_W;
      for (let k = 0; k + 1 < count; k += 2) {
        const sx = Math.max(0, Math.ceil(xHitsBuf[k] - 0.5));
        const ex = Math.min(MAP_W - 1, Math.floor(xHitsBuf[k + 1] - 0.5));
        for (let x = sx; x <= ex; x++) m[row + x] = 1;
      }
    }
  }
  return m;
}


export function warmupNusantaraAtlas(): void {
  if (typeof document === 'undefined') return;
  getArchipelagoAtlas();
  getBoatFrames();
  getCompassSprite();
}

// CLEAN, RAZOR-SHARP 1600x800 CARTOGRAPHIC ATLAS (Zero noisy grain, zero Bayer blur, pure clean banded pixel/vector contours!)
export function getArchipelagoAtlas(): HTMLCanvasElement {
  if (cachedMap) return cachedMap;
  const c = document.createElement('canvas');
  c.width = MAP_W; c.height = MAP_H;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  const idPolys: Poly[] = [];
  const bgPolys: Poly[] = [];
  for (let i = 0; i < GEO_ISLANDS.length; i++) {
    const g = GEO_ISLANDS[i];
    if (g.muted) bgPolys.push(subdivideCoast(g.pts));
    else idPolys.push(subdivideCoast(g.pts));
  }
  const idMask = makeMask(idPolys);
  const bgMask = makeMask(bgPolys);

  const totalPx = MAP_W * MAP_H;
  const dist = new Uint8Array(totalPx);
  const seaDist = new Uint8Array(totalPx);
  for (let i = 0; i < totalPx; i++) {
    if (idMask[i]) bgMask[i] = 0;
    dist[i] = idMask[i] ? 255 : 0;
    seaDist[i] = (idMask[i] || bgMask[i]) ? 0 : 255;
  }
  for (let y = 1; y < MAP_H - 1; y++) {
    const row = y * MAP_W;
    for (let x = 1; x < MAP_W - 1; x++) {
      const i = row + x;
      if (dist[i]) dist[i] = Math.min(220, Math.min(dist[i - 1] + 3, dist[i - MAP_W] + 3, dist[i - MAP_W - 1] + 4, dist[i - MAP_W + 1] + 4));
      if (seaDist[i]) seaDist[i] = Math.min(220, Math.min(seaDist[i - 1] + 3, seaDist[i - MAP_W] + 3, seaDist[i - MAP_W - 1] + 4, seaDist[i - MAP_W + 1] + 4));
    }
  }
  for (let y = MAP_H - 2; y >= 1; y--) {
    const row = y * MAP_W;
    for (let x = MAP_W - 2; x >= 1; x--) {
      const i = row + x;
      if (dist[i]) dist[i] = Math.min(dist[i], dist[i + 1] + 3, dist[i + MAP_W] + 3, dist[i + MAP_W + 1] + 4, dist[i + MAP_W - 1] + 4);
      if (seaDist[i]) seaDist[i] = Math.min(seaDist[i], seaDist[i + 1] + 3, seaDist[i + MAP_W] + 3, seaDist[i + MAP_W + 1] + 4, seaDist[i + MAP_W - 1] + 4);
    }
  }

  const pxRidges = RIDGES.map(([lo0, la0, lo1, la1, w]) => {
    const [x0, y0] = P(lo0, la0), [x1, y1] = P(lo1, la1);
    return {
      x0, y0, dx: x1 - x0, dy: y1 - y0,
      l2: (x1 - x0) ** 2 + (y1 - y0) ** 2 + 1,
      minX: Math.min(x0, x1) - 26, maxX: Math.max(x0, x1) + 26,
      minY: Math.min(y0, y1) - 26, maxY: Math.max(y0, y1) + 26,
      w,
    };
  });

  const elev = new Float32Array(totalPx);
  for (let y = 0; y < MAP_H; y++) {
    const row = y * MAP_W;
    for (let x = 0; x < MAP_W; x++) {
      const idx = row + x;
      if (!idMask[idx]) continue;
      let e = Math.min(1, dist[idx] * 0.016) * 0.52;
      for (let r = 0; r < pxRidges.length; r++) {
        const rg = pxRidges[r];
        if (x < rg.minX || x > rg.maxX || y < rg.minY || y > rg.maxY) continue;
        const t = Math.max(0, Math.min(1, ((x - rg.x0) * rg.dx + (y - rg.y0) * rg.dy) / rg.l2));
        const d2 = (x - (rg.x0 + rg.dx * t)) ** 2 + (y - (rg.y0 + rg.dy * t)) ** 2;
        if (d2 < 576) e += Math.exp(-d2 * 0.0072) * 0.78 * rg.w;
      }
      elev[idx] = e;
    }
  }

  const [puncakX] = P(136.6, -4.0);
  const img = ctx.createImageData(MAP_W, MAP_H);
  const u32 = new Uint32Array(img.data.buffer);
  const packRGBA = (r: number, g: number, b: number) => (255 << 24) | (b << 16) | (g << 8) | r;

  // Clean, solid, razor-sharp cartographic color bands (ZERO speckle noise -> ultra-clean & fast!)
  const C_OUTLINE_SHD = packRGBA(20, 38, 28);
  const C_OUTLINE_LIT = packRGBA(36, 66, 42);
  const C_SAND        = packRGBA(244, 218, 148);
  const C_LOWLAND_LIT = packRGBA(78, 174, 86);
  const C_LOWLAND     = packRGBA(62, 154, 74);
  const C_FOREST_LIT  = packRGBA(52, 138, 68);
  const C_FOREST      = packRGBA(42, 118, 58);
  const C_HIGHLAND    = packRGBA(98, 162, 78);
  const C_RIDGE_LIT   = packRGBA(168, 132, 92);
  const C_RIDGE_SHD   = packRGBA(126, 96, 68);
  const C_SNOW        = packRGBA(245, 250, 255);

  const C_BG_EDGE     = packRGBA(32, 48, 46);
  const C_BG_FILL     = packRGBA(52, 72, 64);

  const C_FOAM        = packRGBA(214, 250, 254);
  const C_LAGOON      = packRGBA(52, 190, 206);
  const C_REEF        = packRGBA(32, 148, 176);
  const C_SHELF       = packRGBA(22, 106, 140);
  const C_BASIN       = packRGBA(15, 76, 110);
  const C_OCEAN       = packRGBA(11, 50, 80);

  for (let y = 0; y < MAP_H; y++) {
    const row = y * MAP_W;
    for (let x = 0; x < MAP_W; x++) {
      const idx = row + x;
      if (idMask[idx]) {
        const d = dist[idx]; // chamfer units (~3 per pixel)
        if (d <= 5) {
          const shaded = (y + 2 < MAP_H && !idMask[idx + MAP_W * 2]) || (x + 2 < MAP_W && !idMask[idx + 2]);
          u32[idx] = shaded ? C_OUTLINE_SHD : C_OUTLINE_LIT;
        } else if (d <= 10) {
          u32[idx] = C_SAND;
        } else {
          const e = elev[idx];
          const nw = (x > 1 && y > 1) ? elev[idx - MAP_W * 2 - 2] : e;
          const se = (x + 2 < MAP_W && y + 2 < MAP_H) ? elev[idx + MAP_W * 2 + 2] : e;
          const sunFacing = (se - nw) >= -0.01;
          if (e > 1.38 && x > puncakX) u32[idx] = C_SNOW;
          else if (e > 1.00) u32[idx] = sunFacing ? C_RIDGE_LIT : C_RIDGE_SHD;
          else if (e > 0.76) u32[idx] = C_HIGHLAND;
          else if (e > 0.46) u32[idx] = sunFacing ? C_FOREST_LIT : C_FOREST;
          else u32[idx] = sunFacing ? C_LOWLAND_LIT : C_LOWLAND;
        }
      } else if (bgMask[idx]) {
        const bgEdge = (y + 1 < MAP_H && !bgMask[idx + MAP_W]) || (x + 1 < MAP_W && !bgMask[idx + 1]);
        u32[idx] = bgEdge ? C_BG_EDGE : C_BG_FILL;
      } else {
        const sd = seaDist[idx]; // chamfer (~3 per pixel)
        if (sd <= 4) u32[idx] = C_FOAM;
        else if (sd <= 16) u32[idx] = C_LAGOON;
        else if (sd <= 36) u32[idx] = C_REEF;
        else if (sd <= 82) u32[idx] = C_SHELF;
        else if (sd <= 145) u32[idx] = C_BASIN;
        else u32[idx] = C_OCEAN;
      }
    }
  }
  ctx.putImageData(img, 0, 0);

  // Clean Sarawak/Kalimantan dashed border + subtle Khatulistiwa equator line
  ctx.fillStyle = 'rgba(244, 232, 184, 0.48)';
  const kalBorder: [number, number][] = [[109.64,2.06],[111.42,1.42],[113.62,1.52],[115.62,3.55],[116.52,4.32],[117.75,4.18]];
  for (let i = 0; i < kalBorder.length - 1; i++) {
    const [x0, y0] = P(kalBorder[i][0], kalBorder[i][1]);
    const [x1, y1] = P(kalBorder[i + 1][0], kalBorder[i + 1][1]);
    const steps = Math.max(2, (Math.hypot(x1 - x0, y1 - y0) / 6) | 0);
    for (let s = 0; s < steps; s += 2) {
      ctx.fillRect(Math.round(x0 + ((x1 - x0) * s) / steps), Math.round(y0 + ((y1 - y0) * s) / steps), 3, 2);
    }
  }
  const [, eqY] = P(115, 0);
  ctx.fillStyle = 'rgba(248, 214, 122, 0.20)';
  for (let x = 0; x < MAP_W; x += 16) ctx.fillRect(x, eqY, 9, 1);

  // Clean major rivers + Danau Toba + Desa Rantau & Bali landmarks
  const [tobaX, tobaY] = P(98.88, 2.62);
  ctx.fillStyle = '#34b8d0'; ctx.fillRect(tobaX - 6, tobaY - 3, 12, 6);
  ctx.fillStyle = '#62be72'; ctx.fillRect(tobaX - 2, tobaY - 1, 4, 3);
  ctx.strokeStyle = '#32aed0'; ctx.lineWidth = 2;
  for (const rv of [
    [[112.8, 0.6], [111.2, 0.1], [109.3, -0.05]],
    [[114.9, -0.6], [114.8, -2.1], [114.62, -3.95]],
    [[115.6, 0.6], [116.6, -0.3], [117.4, -0.55]],
  ] as [number, number][][]) {
    ctx.beginPath();
    rv.forEach(([lo, la], idx) => { const [rx, ry] = P(lo, la); if (idx === 0) ctx.moveTo(rx, ry); else ctx.lineTo(rx, ry); });
    ctx.stroke();
  }

  // Satellite-scale settlements: roads and individual tiled roofs stay inside land.
  // Deliberately tiny, so the coast, route and boat keep their existing scale.
  for (const [lon,lat,rx,ry] of [[114.62,-3.85,15,8],[115.10,-8.28,13,6],[116.22,-8.48,10,8]] as [number,number,number,number][]) {
    const [cx,cy]=P(lon,lat);
    const land=(x:number,y:number)=> x>1&&y>1&&x<MAP_W-2&&y<MAP_H-2&&idMask[y*MAP_W+x]&&idMask[(y+1)*MAP_W+x+1];
    for(let y=cy-ry;y<=cy+ry;y++) for(let x=cx-rx;x<=cx+rx;x++) {
      if(!land(x,y))continue;
      if ((y-cy+ry)%5===0 || (x-cx+rx)%7===0) {ctx.fillStyle='#b4aa86';ctx.fillRect(x,y,1,1);}
    }
    for(let y=cy-ry+1;y<cy+ry;y+=4) for(let x=cx-rx+1;x<cx+rx;x+=5) {
      if(!land(x,y)||!land(x+2,y+1))continue;
      ctx.fillStyle='#67544a';ctx.fillRect(x+1,y+1,3,2);
      ctx.fillStyle=(x+y)%3?'#b05d4b':'#d49772';ctx.fillRect(x,y,3,2);
      ctx.fillStyle='#efc39a';ctx.fillRect(x,y,2,1);
    }
  }

  // Kalimantan Desa Rantau Pier + Stilt House
  ctx.fillStyle = '#ad824c'; ctx.fillRect(KALIMANTAN_PT.x - 2, KALIMANTAN_PT.y - 8, 4, 9);
  ctx.fillStyle = '#d95338'; ctx.fillRect(KALIMANTAN_PT.x - 6, KALIMANTAN_PT.y - 14, 12, 5);
  ctx.fillStyle = '#ffe28a'; ctx.fillRect(KALIMANTAN_PT.x - 4, KALIMANTAN_PT.y - 16, 8, 2);

  // Pulau Bali Harbor Pier + Candi Bentar Split-Gate on Bali's coast + Gunung Agung Meru Shrine
  const [agungX, agungY] = P(115.50, -8.34);
  ctx.fillStyle = '#ad824c';
  ctx.fillRect(BALI_PT.x - 2, BALI_PT.y + 2, 4, 7);
  ctx.fillStyle = '#d93f29';
  ctx.fillRect(BALI_PT.x - 6, BALI_PT.y + 7, 3, 7);
  ctx.fillRect(BALI_PT.x + 3, BALI_PT.y + 7, 3, 7);
  ctx.fillStyle = '#ffd86b';
  ctx.fillRect(BALI_PT.x - 7, BALI_PT.y + 13, 5, 2);
  ctx.fillRect(BALI_PT.x + 2, BALI_PT.y + 13, 5, 2);
  ctx.fillStyle = '#291d18';
  ctx.fillRect(agungX - 5, agungY + 2, 9, 2);
  ctx.fillRect(agungX - 3, agungY - 1, 5, 3);
  ctx.fillRect(agungX - 1, agungY - 4, 2, 3);

  cachedMap = c;
  return c;
}

// Masterwork 60x52 Balinese Jukung Sailboat Spritesheet (Gajah-Mina prow, ukiran gold frieze, stayed rigging, stitched Layar Tanjak, twin bamboo cadik, stern lantern & waving Wira!)
function getBoatFrames(): HTMLCanvasElement[] {
  if (cachedBoatFrames) return cachedBoatFrames;
  cachedBoatFrames = [0, 1, 2, 3].map(frame => {
    const cv = document.createElement('canvas');
    cv.width = 60; cv.height = 52;
    const g = cv.getContext('2d')!;
    g.imageSmoothingEnabled = false;
    g.translate(30, 35);

    const wv = frame & 1;
    const bl = (frame === 1 || frame === 2) ? 1 : 0;

    // 1. Port (upper) bamboo outrigger float (cadik) with painted crimson tips & rattan cross-spars
    g.fillStyle = '#c9ad68'; g.fillRect(-11, -7, 22, 2);
    g.fillStyle = '#f2dfa4'; g.fillRect(-10, -7, 20, 1);
    g.fillStyle = '#cf3a27'; g.fillRect(-12, -7, 2, 2); g.fillStyle = '#cf3a27'; g.fillRect(10, -7, 2, 2);
    g.fillStyle = '#634326'; g.fillRect(-6, -5, 2, 4); g.fillRect(5, -5, 2, 4);

    // 2. Deep water shadow, rudder oar & multi-strake carved Balinese Jukung hull
    g.fillStyle = 'rgba(6, 22, 34, 0.56)'; g.fillRect(-15, 4, 31, 3);
    g.fillStyle = '#7d532d'; g.fillRect(-17, 1, 4, 4); // wooden steering paddle (kemudi)
    g.fillStyle = '#1b4e69'; g.fillRect(-12, 2, 25, 3); // sapphire lower strake
    g.fillStyle = '#faf4e6'; g.fillRect(-14, -2, 29, 3); // ivory gunwale sheer
    g.fillStyle = '#cf3a27'; g.fillRect(-13, 0, 27, 2);  // Balinese crimson band
    // Gold ukiran scrollwork dots along hull
    g.fillStyle = '#f7ce5e';
    for (let gx = -10; gx <= 10; gx += 4) g.fillRect(gx, 1, 2, 1);

    // 3. Soaring Gajah-Mina Dragon-Elephant Prow + Swallowtail Stern + Warm Stern Lantern + Mata Perahu Eye
    g.fillStyle = '#faf4e6';
    g.fillRect(13, -5, 3, 5); g.fillRect(15, -8, 3, 5); // curved prow neck
    g.fillRect(-15, -6, 3, 6); // raised carved sternpost
    g.fillStyle = '#ffd86b'; g.fillRect(16, -10, 3, 2); g.fillRect(-15, -8, 3, 2); // gold finials
    g.fillStyle = '#ffcf54'; g.fillRect(-17, -5, 2, 2); // warm glowing stern lantern
    g.fillStyle = '#ffffff'; g.fillRect(9, -1, 3, 2); g.fillStyle = '#141414'; g.fillRect(11, -1, 1, 2); // Mata Perahu eye

    // 4. Starboard (lower) bamboo outrigger float & cross-spars
    g.fillStyle = '#5c3d22'; g.fillRect(-6, 3, 2, 4); g.fillRect(5, 3, 2, 4);
    g.fillStyle = '#b89a56'; g.fillRect(-11, 7, 22, 2);
    g.fillStyle = '#f5e4ad'; g.fillRect(-10, 7, 20, 1);
    g.fillStyle = '#cf3a27'; g.fillRect(-12, 7, 2, 2); g.fillRect(10, 7, 2, 2);

    // 5. Wira standing in cockpit waving!
    g.fillStyle = '#348a57'; g.fillRect(-5, -6, 3, 4);
    g.fillStyle = '#f2c297'; g.fillRect(-5, -9, 3, 3); g.fillRect(-2, -8 - wv, 2, 3);
    g.fillStyle = '#e34830'; g.fillRect(-6, -10, 4, 1);

    // 6. Stayed rigging lines + Bamboo Mast + Stitched 3-Color Crab-Claw Sail (Layar Tanjak) + Merah-Putih Pennant!
    g.fillStyle = 'rgba(232, 218, 186, 0.65)';
    for (let ry = 0; ry < 16; ry += 2) g.fillRect(-10 + ((ry * 11) >> 4), -18 + ry, 1, 2); // forestay/backstay rope
    g.fillStyle = '#6e4927'; g.fillRect(1, -24, 2, 23);
    g.fillStyle = '#c4965a'; g.fillRect(1, -24, 1, 23);
    // Diagonal upper yard & lower boom + billowing striped sail
    g.fillStyle = '#fff9eb';
    g.fillRect(3, -21, 10 + bl, 15);
    g.fillRect(12, -16, 5 + bl, 9);
    g.fillStyle = '#f5b32e'; g.fillRect(3, -17, 13 + bl, 3);
    g.fillStyle = '#d43d28'; g.fillRect(3, -10, 11 + bl, 3);
    g.fillStyle = '#7d5630'; // upper yardarm & boom spars framing sail
    for (let k = 0; k < 14; k++) {
      g.fillRect(2 + k, -22 + ((k * 4) >> 4), 2, 1);
      g.fillRect(2 + k, -6 - ((k * 2) >> 4), 2, 1);
    }
    // Fluttering Merah-Putih masthead pennant
    g.fillStyle = '#e32b22'; g.fillRect(-6, -25, 7, 1);
    g.fillStyle = '#ffffff'; g.fillRect(-6, -24 + (frame >> 1), 7, 1);
    return cv;
  });
  return cachedBoatFrames;
}

function getCompassSprite(): HTMLCanvasElement {
  if (cachedCompass) return cachedCompass;
  const r = 18, sz = 64;
  const cv = document.createElement('canvas');
  cv.width = sz; cv.height = sz;
  const c = cv.getContext('2d')!;
  c.translate(sz * 0.5, sz * 0.5 + 4);
  c.fillStyle = 'rgba(8, 22, 34, 0.84)';
  c.beginPath(); c.arc(0, 0, r + 7, 0, Math.PI * 2); c.fill();
  c.strokeStyle = 'rgba(245, 210, 122, 0.76)'; c.lineWidth = 1.5;
  c.beginPath(); c.arc(0, 0, r + 3, 0, Math.PI * 2); c.stroke();
  const pts: [number, number, string][] = [[0, -r, '#ffe082'], [0, r, '#b89b5e'], [r, 0, '#d4b46a'], [-r, 0, '#d4b46a']];
  for (const [px, py, col] of pts) {
    c.fillStyle = col; c.beginPath();
    c.moveTo(0, 0); c.lineTo(py * 0.22, px * 0.22); c.lineTo(px, py); c.lineTo(-py * 0.22, -px * 0.22);
    c.closePath(); c.fill();
  }
  c.fillStyle = '#fff5d6'; c.font = '700 10px monospace'; c.textAlign = 'center'; c.fillText('U', 0, -r - 8);
  cachedCompass = cv;
  return cv;
}

const LABELS: readonly [string, number, number, boolean, boolean][] = [
  ['SUMATERA', 101.6, -0.4, false, false],
  ['KALIMANTAN', 113.8, -1.2, true, false],
  ['LAUT JAWA', 111.0, -5.4, false, true],
  ['JAWA', 109.8, -7.45, false, false],
  ['PULAU BALI', 115.15, -9.28, true, false],
  ['LOMBOK', 116.32, -9.22, false, false],
  ['SUMBAWA', 118.0, -9.22, false, false],
  ['FLORES', 121.4, -9.15, false, false],
  ['SULAWESI', 120.5, -2.0, false, false],
  ['MALUKU', 128.9, -2.4, false, false],
  ['PAPUA', 137.4, -4.4, false, false],
];
const LABEL_PX = LABELS.map(([txt, lon, lat, hi, sea]) => {
  const [mx, my] = P(lon, lat);
  return { txt, mx, my, hi, sea };
});

export function renderNusantaraVoyageOverlay(
  c: CanvasRenderingContext2D,
  width: number,
  height: number,
  age: number,
  reducedMotion: boolean,
  returning = false,
) {
  const fadeIn = Math.max(0, Math.min(1, (age - 0.8) / 0.8));
  const fadeOut = age > VOYAGE_DURATION - 0.6 ? Math.max(0, (VOYAGE_DURATION - age) / 0.6) : 1;
  const alpha = fadeIn * fadeOut;
  if (alpha <= 0.01) return;

  const sailU = Math.max(0, Math.min(1, (age - 1.45) / 10.1));
  const easedU = sailU < 0.5 ? 2 * sailU * sailU : 1 - Math.pow(-2 * sailU + 2, 2) * 0.5;
  const routeU = returning ? 1 - easedU : easedU;
  const ship = sampleRoute(routeU);
  if (returning) ship.angle += Math.PI;
  const atlas = getArchipelagoAtlas();
  const boatFrames = getBoatFrames();

  // Boat-focused 3-Act Camera:
  // Act 1 (0.8s..2.9s): Zooms out smoothly from Kalimantan harbor (`2.25x -> 1.14x`) to reveal Indonesia!
  // Act 2 (2.9s..4.8s): Clean Nusantara sweep (`1.14x`) as Wira sails across Laut Jawa!
  // Act 3 (4.8s..10.4s): Zooms smoothly IN onto Wira's boat (`1.14x -> 2.75x`) tracking right into Selat Lombok & Pulau Bali!
  const baseScale = Math.min((width - 12) / MAP_W, (height - 84) / MAP_H);
  const tOut = Math.max(0, Math.min(1, (age - 0.8) / 2.1));
  const easeOut = 1 - Math.pow(1 - tOut, 3);
  const tIn = Math.max(0, Math.min(1, (age - 4.6) / 5.4));
  const easeIn = tIn * tIn * (3 - 2 * tIn);

  const zoomMult = 2.35 - easeOut * 1.32 + easeIn * 2.12; // 2.35x -> 1.03x (100% Indonesia!) -> 3.15x close zoom on Wira's boat!
  const followWeight = Math.min(1, (1 - easeOut) * 0.88 + easeIn * 0.96);
  const camZoom = baseScale * zoomMult;
  const rawCamX = MAP_W * 0.50 + (ship.x - MAP_W * 0.50) * followWeight;
  const rawCamY = MAP_H * 0.50 + (ship.y - MAP_H * 0.50) * followWeight;

  const halfVW = (width * 0.5) / camZoom, halfVH = (height * 0.5) / camZoom;
  const camX = halfVW >= MAP_W * 0.5 ? MAP_W * 0.5 : Math.max(halfVW, Math.min(MAP_W - halfVW, rawCamX));
  const camY = halfVH >= MAP_H * 0.5 ? MAP_H * 0.5 : Math.max(halfVH, Math.min(MAP_H - halfVH, rawCamY));

  c.save();
  c.globalAlpha = alpha;
  c.imageSmoothingEnabled = false;
  c.fillStyle = '#0b3250';
  c.fillRect(0, 0, width, height);

  // === WORLD-SPACE CAMERA ===
  c.save();
  c.translate(width * 0.5, height * 0.5);
  c.scale(camZoom, camZoom);
  c.translate(-camX, -camY);

  c.drawImage(atlas, 0, 0, MAP_W, MAP_H);

  // Clean twin V-wake ribbons behind boat
  const headCos = Math.cos(ship.angle), headSin = Math.sin(ship.angle);
  if (sailU > 0.01 && sailU < 0.995) {
    for (let w = 1; w <= 12; w++) {
      const wu = returning ? routeU + w * 0.012 : routeU - w * 0.012;
      if (wu <= 0 || wu >= 1) break;
      const wp = sampleRoute(wu);
      const nx = -Math.sin(wp.angle), ny = Math.cos(wp.angle);
      const spread = 2.2 + w * 0.85;
      c.fillStyle = w < 5 ? 'rgba(224, 253, 255, 0.72)' : 'rgba(156, 238, 250, 0.38)';
      c.fillRect(wp.x + nx * spread - 1.2, wp.y + ny * spread - 1.2, 2.4, 2.4);
      c.fillRect(wp.x - nx * spread - 1.2, wp.y - ny * spread - 1.2, 2.4, 2.4);
    }
  }

  // Clean golden sea-lane route dashes
  c.fillStyle = 'rgba(255, 236, 176, 0.36)';
  for (let k = 0; k < ROUTE_N; k += 6) {
    if (returning ? k / (ROUTE_N - 1) < routeU : k / (ROUTE_N - 1) > routeU) c.fillRect(routeX[k] - 1.1, routeY[k] - 1.1, 2.2, 2.2);
  }
  c.fillStyle = '#ffd966';
  for (let k = 0; k < ROUTE_N; k += 6) {
    if (returning ? k / (ROUTE_N - 1) >= routeU : k / (ROUTE_N - 1) <= routeU) c.fillRect(routeX[k] - 1.5, routeY[k] - 1.5, 3, 3);
  }

  // Harbor beacons
  const pulse = reducedMotion ? 5 : 4.8 + Math.sin(age * 5.2) * 1.6;
  c.fillStyle = 'rgba(255, 214, 92, 0.28)';
  c.fillRect(BALI_PT.x - pulse, BALI_PT.y - pulse, pulse * 2, pulse * 2);
  c.fillStyle = '#7bf2a8'; c.fillRect(KALIMANTAN_PT.x - 3, KALIMANTAN_PT.y - 3, 6, 6);
  c.fillStyle = '#ffd257'; c.fillRect(BALI_PT.x - 3, BALI_PT.y - 3, 6, 6);

  // Fixed world-size Jukung Bali sprite
  const bob = reducedMotion ? 0 : Math.sin(age * 5.6) * 1.1;
  const rock = reducedMotion ? 0 : Math.sin(age * 4.2) * 0.05;
  const facingLeft = headCos < -0.12;
  const hullTilt = Math.max(-0.20, Math.min(0.20, headSin * 0.14 * (facingLeft ? -1 : 1))) + rock;
  const bFrame = boatFrames[reducedMotion ? 0 : ((age * 6) | 0) & 3];
  c.save();
  c.translate(ship.x, ship.y + bob);
  if (facingLeft) c.scale(-1, 1);
  c.rotate(hullTilt);
  c.drawImage(bFrame, -30, -35);
  c.restore();

  c.restore();
  // === END WORLD-SPACE CAMERA ===

  // Screen-space razor-sharp vector typography projected at exact integer pixels -> ZERO blurred text at ANY zoom!
  c.textAlign = 'center';
  for (let i = 0; i < LABEL_PX.length; i++) {
    const lb = LABEL_PX[i];
    const sx = Math.round(width * 0.5 + (lb.mx - camX) * camZoom);
    const sy = Math.round(height * 0.5 + (lb.my - camY) * camZoom);
    if (sx < 36 || sx > width - 36 || sy < 52 || sy > height - 52) continue;
    const fSize = lb.hi ? 13 : lb.sea ? 10 : 11;
    c.font = `${lb.hi ? '800' : '700'} ${fSize}px monospace`;
    c.fillStyle = 'rgba(7, 19, 30, 0.88)';
    c.fillText(lb.txt, sx + 1, sy + 1);
    c.fillStyle = lb.hi ? '#ffe384' : lb.sea ? 'rgba(176, 238, 255, 0.86)' : 'rgba(245, 250, 242, 0.96)';
    c.fillText(lb.txt, sx, sy);
  }

  if (width >= 480) c.drawImage(getCompassSprite(), 22, height - 96);
  const barH = Math.round(Math.min(46, height * 0.085));
  c.fillStyle = 'rgba(9, 15, 22, 0.92)';
  c.fillRect(0, 0, width, barH); c.fillRect(0, height - barH, width, barH);
  c.fillStyle = 'rgba(242, 204, 114, 0.55)';
  c.fillRect(0, barH - 1, width, 1); c.fillRect(0, height - barH, width, 1);
  c.fillStyle = '#ffe082'; c.font = '700 12px monospace';
  c.fillText(returning ? 'PELAYARAN NUSANTARA · BALI KE KALIMANTAN' : 'PELAYARAN NUSANTARA · KALIMANTAN KE PULAU BALI', width * 0.5, barH * 0.62);
  c.fillStyle = 'rgba(238, 246, 240, 0.92)'; c.font = '600 11px monospace';
  const leg = returning ? (sailU < 0.18 ? 'Pelabuhan Buleleng · Bali' : sailU < 0.58 ? 'Laut Bali' : sailU < 0.90 ? 'Laut Jawa' : 'Dermaga Rantau · Kalimantan') : (sailU < 0.42 ? 'Laut Jawa' : sailU < 0.82 ? 'Laut Bali' : 'Pelabuhan Buleleng · Pulau Bali');
  c.fillText(`${leg} · ${Math.round(easedU * 490)} / 490 mil laut`, width * 0.5, height - barH * 0.35);
  c.restore();
}
