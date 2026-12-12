export const VOYAGE_DURATION = 13.0;

export function voyageDepartureOffset(voyageAge: number | null | undefined): { dx: number; dy: number; phase: number } {
  if (voyageAge == null || voyageAge <= 0) return { dx: 0, dy: 0, phase: 0 };
  const u = Math.max(0, Math.min(1, (voyageAge - 0.30) / 2.0));
  const ease = u * u * (2.2 - 1.2 * u);
  return { dx: Math.round(ease * 134), dy: Math.round(ease * 58), phase: Math.min(1, voyageAge / 2.3) };
}

const MAP_W = 960, MAP_H = 480;
let cachedMap: HTMLCanvasElement | null = null;

// Accurate geographic lon/lat -> pixel mapping (94E..142E -> x=24..936, 7N..11.5S -> y=24..456)
// Kalimantan Selatan (Desa Rantau ~114.6E, 3.4S) -> (415, 266)
// Pulau Bali (Benoa/Sanur ~115.2E, 8.6S) -> (427, 388)
const KALIMANTAN_PT = { x: 414, y: 264 };
const BALI_PT = { x: 427, y: 386 };

function bezierVoyage(u: number) {
  const t = Math.max(0, Math.min(1, u)), mt = 1 - t;
  // Realistic maritime course: South Kalimantan -> Java Sea -> rounding East Java/Madura -> Selat Bali -> South Bali!
  const p0x = KALIMANTAN_PT.x, p0y = KALIMANTAN_PT.y;
  const p1x = 446, p1y = 304;
  const p2x = 444, p2y = 354;
  const p3x = BALI_PT.x, p3y = BALI_PT.y;
  return {
    x: mt*mt*mt*p0x + 3*mt*mt*t*p1x + 3*mt*t*t*p2x + t*t*t*p3x,
    y: mt*mt*mt*p0y + 3*mt*mt*t*p1y + 3*mt*t*t*p2y + t*t*t*p3y,
    dx: 3*mt*mt*(p1x-p0x) + 6*mt*t*(p2x-p1x) + 3*t*t*(p3x-p2x),
    dy: 3*mt*mt*(p1y-p0y) + 6*mt*t*(p2y-p1y) + 3*t*t*(p3y-p2y),
  };
}

// Project real (lon, lat) degrees into 960x480 Nusantara pixel space!
const P = (lon: number, lat: number): [number, number] => [
  Math.round(24 + ((lon - 94.5) / 47.0) * 912),
  Math.round(28 + ((6.8 - lat) / 18.2) * 424),
];

type Poly = [number, number][];

// High-precision real-geography Nusantara island polygons in (lon, lat)!
const GEO_ISLANDS: { pts: [number, number][]; muted?: boolean }[] = [
  // Sumatera (Banda Aceh 95.3E,5.6N -> Medan -> Riau -> Palembang -> Lampung 105.8E,5.9S -> Bengkulu -> Padang -> Sibolga -> Meulaboh)
  { pts: [[95.2,5.6],[96.2,5.3],[97.5,5.2],[98.2,4.2],[98.8,3.6],[99.8,3.0],[100.8,2.1],[101.8,1.5],[102.9,1.1],[103.6,0.4],[104.4,-0.8],[104.9,-1.9],[105.8,-2.8],[105.9,-4.3],[105.8,-5.8],[105.2,-5.9],[104.5,-5.5],[103.8,-4.9],[102.3,-3.8],[101.1,-2.5],[100.3,-1.0],[99.1,0.3],[98.5,1.6],[97.5,2.4],[96.4,3.6],[95.5,4.6]] },
  { pts: [[95.0,5.8],[95.4,5.9],[95.4,5.7],[95.0,5.7]] }, // Sabang / Weh
  { pts: [[97.1,1.6],[97.9,1.2],[97.8,0.6],[97.0,1.1]] }, // Nias
  { pts: [[98.6,-1.0],[99.3,-1.7],[99.0,-2.0],[98.4,-1.3]] }, // Siberut
  { pts: [[99.5,-2.1],[100.3,-3.2],[100.0,-3.5],[99.3,-2.4]] }, // Sipora & Pagai
  { pts: [[103.9,1.1],[104.7,1.1],[104.6,0.7],[103.9,0.8]] }, // Batam & Bintan
  { pts: [[105.2,-1.6],[106.2,-1.8],[106.7,-2.6],[106.5,-3.1],[105.8,-2.9],[105.2,-2.1]] }, // Bangka
  { pts: [[107.5,-2.6],[108.3,-2.7],[108.2,-3.3],[107.5,-3.2]] }, // Belitung
  // Kalimantan (Full Borneo Indonesian provinces + realistic capes: Sambas, Pontianak, Ketapang, Tanjung Puting, Sampit, Banjarmasin/Rantau, Meratus, Balikpapan, Mahakam, Mangkalihat, Berau, Nunukan)
  { pts: [[108.9,1.4],[109.6,2.0],[110.5,1.6],[111.8,1.5],[113.4,1.6],[115.2,3.2],[116.5,4.3],[117.8,4.2],[117.9,3.3],[117.6,2.4],[118.0,1.8],[119.0,1.0],[118.4,0.6],[117.6,0.1],[117.5,-0.8],[116.8,-1.5],[116.5,-2.4],[116.3,-3.4],[115.9,-3.8],[114.6,-4.1],[114.3,-3.4],[113.3,-3.3],[112.5,-3.4],[111.7,-3.5],[111.1,-3.0],[110.1,-2.9],[109.9,-1.7],[109.2,-0.5],[108.9,0.5]] },
  // Jawa (Ujung Kulon -> Banten -> Jakarta -> Cirebon -> Pekalongan -> Muria -> Surabaya -> Probolinggo -> Banyuwangi -> Blambangan -> Malang -> Jogja -> Cilacap -> Pelabuhan Ratu)
  { pts: [[105.2,-6.8],[106.0,-6.0],[106.9,-6.1],[107.8,-6.2],[108.6,-6.7],[109.7,-6.8],[110.4,-6.9],[110.9,-6.4],[111.6,-6.7],[112.7,-7.1],[113.5,-7.7],[114.4,-8.1],[114.5,-8.7],[113.7,-8.5],[112.5,-8.4],[111.1,-8.2],[110.3,-8.0],[109.0,-7.7],[107.7,-7.7],[106.4,-7.4],[105.4,-7.0]] },
  { pts: [[112.7,-6.9],[114.1,-6.9],[114.0,-7.2],[112.7,-7.2]] }, // Madura
  { pts: [[110.3,-5.8],[110.7,-5.8],[110.7,-6.0],[110.3,-6.0]] }, // Karimunjawa
  // Pulau Bali (Gilimanuk 114.4E,8.15S -> Buleleng/Singaraja -> Amed -> Karangasem -> Sanur/Benoa -> Bukit Uluwatu -> Tabanan -> Negara!)
  { pts: [[114.43,-8.15],[114.85,-8.18],[115.12,-8.08],[115.52,-8.28],[115.71,-8.42],[115.55,-8.66],[115.24,-8.74],[115.23,-8.85],[115.08,-8.84],[115.14,-8.72],[114.95,-8.58],[114.62,-8.42]] },
  { pts: [[115.45,-8.68],[115.63,-8.72],[115.60,-8.82],[115.44,-8.78]] }, // Nusa Penida & Lembongan
  // Nusa Tenggara (Lombok, Sumbawa, Komodo, Flores, Sumba, Solor/Alor, Timor, Rote)
  { pts: [[115.82,-8.35],[116.32,-8.24],[116.68,-8.45],[116.62,-8.88],[116.05,-8.90],[115.84,-8.74]] }, // Lombok
  { pts: [[116.75,-8.42],[117.45,-8.38],[118.02,-8.14],[118.35,-8.36],[119.02,-8.45],[119.05,-8.82],[118.22,-8.86],[117.20,-9.02],[116.76,-8.86]] }, // Sumbawa + Tambora neck
  { pts: [[119.38,-8.52],[119.62,-8.55],[119.58,-8.76],[119.36,-8.72]] }, // Komodo & Rinca
  { pts: [[119.78,-8.48],[120.65,-8.38],[121.55,-8.42],[122.35,-8.28],[123.02,-8.26],[123.05,-8.62],[122.15,-8.74],[121.18,-8.88],[120.25,-8.82],[119.80,-8.74]] }, // Flores
  { pts: [[118.95,-9.38],[119.85,-9.42],[120.78,-9.95],[120.65,-10.35],[119.75,-10.22],[119.02,-9.76]] }, // Sumba
  { pts: [[123.15,-8.25],[124.15,-8.18],[125.12,-8.15],[125.10,-8.46],[124.05,-8.52],[123.16,-8.50]] }, // Lembata, Pantar & Alor
  { pts: [[123.45,-10.18],[124.45,-9.55],[125.65,-8.95],[127.25,-8.38],[127.32,-8.72],[125.85,-9.45],[124.65,-10.15],[123.62,-10.38]] }, // Timor
  { pts: [[122.90,-10.65],[123.42,-10.52],[123.38,-10.88],[122.86,-10.92]] }, // Pulau Rote
  // Sulawesi (Authentic 4-arm K-silhouette + Buton/Muna + Banggai + Selayar + Sangir)
  { pts: [[119.8,0.6],[120.6,1.2],[122.2,1.0],[123.8,0.9],[125.1,1.6],[125.2,1.2],[124.2,0.5],[122.0,0.4],[120.5,0.2],[120.1,-0.9],[119.5,-0.9]] }, // Minahasa north arm
  { pts: [[119.4,-0.8],[120.4,-1.2],[121.6,-1.1],[123.4,-0.7],[123.5,-1.2],[121.9,-1.8],[121.5,-2.4],[122.4,-3.6],[122.9,-4.3],[122.2,-4.6],[121.4,-3.9],[120.8,-2.8],[120.4,-3.2],[120.5,-4.8],[120.3,-5.6],[119.4,-5.5],[119.5,-4.2],[118.9,-3.5],[118.8,-2.4],[119.3,-1.5]] },
  { pts: [[122.5,-4.5],[123.2,-4.5],[123.1,-5.5],[122.5,-5.4]] }, // Muna & Buton
  { pts: [[120.4,-5.8],[120.6,-5.8],[120.6,-6.5],[120.4,-6.5]] }, // Selayar
  { pts: [[125.4,3.4],[125.7,3.4],[125.7,3.8],[125.4,3.7]] }, // Sangihe
  // Maluku (Halmahera, Morotai, Buru, Seram, Kei, Aru, Yamdena)
  { pts: [[127.5,1.8],[128.0,2.2],[128.0,1.4],[128.7,1.5],[128.6,0.9],[128.0,0.7],[128.5,-0.2],[128.1,-0.8],[127.7,-0.2],[127.4,0.8]] }, // Halmahera
  { pts: [[126.0,-3.1],[127.2,-3.1],[127.2,-3.8],[126.0,-3.7]] }, // Buru
  { pts: [[127.8,-2.8],[129.4,-2.9],[130.8,-3.2],[130.7,-3.8],[129.1,-3.5],[127.8,-3.4]] }, // Seram
  { pts: [[131.0,-7.2],[131.7,-7.4],[131.4,-8.2],[130.8,-7.9]] }, // Tanimbar / Yamdena
  { pts: [[132.6,-5.4],[133.1,-5.5],[133.0,-6.1],[132.6,-6.0]] }, // Kei
  { pts: [[134.2,-5.4],[134.8,-5.5],[134.7,-6.9],[134.1,-6.7]] }, // Aru
  // Papua (Waigeo, Misool, Kepala Burung, Bomberai, Biak, Yapen, Teluk Cenderawasih, Jayawijaya, Digul/Yos Sudarso, Merauke)
  { pts: [[130.3,-0.1],[131.3,-0.1],[131.2,-0.4],[130.3,-0.4]] }, // Waigeo (Raja Ampat)
  { pts: [[129.8,-1.8],[130.5,-1.8],[130.4,-2.1],[129.8,-2.1]] }, // Misool
  { pts: [[135.7,-0.9],[136.4,-1.0],[136.3,-1.3],[135.7,-1.2]] }, // Biak
  { pts: [[135.4,-1.7],[136.9,-1.7],[136.9,-1.9],[135.4,-1.9]] }, // Yapen
  { pts: [[131.0,-0.8],[132.5,-0.4],[134.1,-0.9],[134.2,-1.9],[133.6,-2.4],[132.2,-2.2],[132.5,-2.7],[133.9,-2.9],[134.7,-3.5],[135.3,-3.2],[136.4,-2.2],[138.2,-1.7],[140.8,-2.5],[141.0,-9.1],[140.2,-8.5],[138.8,-8.3],[137.8,-8.4],[138.4,-7.5],[137.5,-5.2],[135.2,-4.4],[133.4,-4.0],[132.0,-3.2],[131.4,-1.6]] },
  // Neighboring Context (Muted Cartographic Slate-Olive)
  { pts: [[100.2,6.4],[102.2,6.0],[103.5,4.2],[104.2,1.4],[103.4,1.3],[101.4,2.9],[100.1,5.2]], muted: true }, // Peninsular Malaysia
  { pts: [[109.6,2.0],[111.5,2.8],[113.9,4.5],[115.5,5.9],[117.2,6.8],[118.8,5.4],[117.8,4.2],[116.5,4.3],[115.2,3.2],[113.4,1.6],[111.8,1.5],[110.5,1.6]], muted: true }, // Sarawak/Sabah/Brunei
  { pts: [[125.6,-8.95],[127.25,-8.38],[127.32,-8.72],[125.85,-9.45]], muted: true },
  { pts: [[129.0,-11.2],[132.5,-11.1],[136.8,-11.5],[136.8,-12.5],[128.0,-12.5]], muted: true }, // North Australia tip
];

// Mountain Ridges in (lon0, lat0, lon1, lat1, heightWeight) for genuine 3D pixel hillshading!
const RIDGES: [number, number, number, number, number][] = [
  [96.2, 4.6, 104.6, -5.0, 1.1],   // Bukit Barisan (Sumatera)
  [112.2, 0.8, 116.2, 2.8, 0.95],  // Pegunungan Muller-Iran (Kalimantan)
  [115.2, -3.5, 116.0, -2.0, 0.85],// Pegunungan Meratus (Kalimantan Selatan!)
  [106.8, -6.8, 114.1, -8.1, 1.05],// Volcanic Spine of Java
  [115.1, -8.3, 115.6, -8.35, 1.25],// Bali Batukaru - Batur - Gunung Agung!
  [116.4, -8.4, 122.5, -8.4, 1.0], // Rinjani - Tambora - Flores volcanic arc
  [119.8, -1.2, 120.3, -3.4, 1.0], // Sulawesi Quarles/Latimojong
  [136.0, -3.8, 140.5, -4.6, 1.35],// Pegunungan Jayawijaya (Papua Snow Range)
];

function h2i(x: number, y: number): number {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) * 2.3283064365386963e-10;
}

function vnoise(x: number, y: number): number {
  const ix = Math.floor(x), iy = Math.floor(y);
  const fx = x - ix, fy = y - iy;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = h2i(ix, iy), b = h2i(ix + 1, iy), c = h2i(ix, iy + 1), d = h2i(ix + 1, iy + 1);
  return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
}

function fbm(x: number, y: number): number {
  return vnoise(x * 0.09, y * 0.09) * 0.6 + vnoise(x * 0.23, y * 0.23) * 0.3 + vnoise(x * 0.51, y * 0.51) * 0.1;
}

function subdivideCoast(pts: [number, number][]): Poly {
  // Project & subdivide long segments with subtle deterministic coastal organic jitter so zero straight polygon edges appear!
  const proj = pts.map(([lon, lat]) => P(lon, lat));
  const out: Poly = [];
  for (let i = 0; i < proj.length; i++) {
    const [x0, y0] = proj[i], [x1, y1] = proj[(i + 1) % proj.length];
    const segLen = Math.hypot(x1 - x0, y1 - y0);
    const steps = Math.max(1, Math.min(8, Math.round(segLen / 9)));
    const nx = -(y1 - y0) / (segLen + 1e-5), ny = (x1 - x0) / (segLen + 1e-5);
    for (let s = 0; s < steps; s++) {
      const u = s / steps;
      const j = s === 0 ? 0 : (h2i(x0 * 7 + s * 13, y0 * 11 + i * 17) - 0.5) * Math.min(3.2, segLen * 0.14);
      out.push([x0 + (x1 - x0) * u + nx * j, y0 + (y1 - y0) * u + ny * j]);
    }
  }
  return out;
}

function makeMask(polys: Poly[]): Uint8Array {
  const m = new Uint8Array(MAP_W * MAP_H);
  for (const poly of polys) {
    let minX = 9999, maxX = -9999, minY = 9999, maxY = -9999;
    for (const [px, py] of poly) {
      if (px < minX) minX = px; if (px > maxX) maxX = px;
      if (py < minY) minY = py; if (py > maxY) maxY = py;
    }
    const x0 = Math.max(0, minX | 0), x1 = Math.min(MAP_W - 1, Math.ceil(maxX));
    const y0 = Math.max(0, minY | 0), y1 = Math.min(MAP_H - 1, Math.ceil(maxY));
    for (let y = y0; y <= y1; y++) {
      const cy = y + 0.5;
      for (let x = x0; x <= x1; x++) {
        let ins = false;
        const cx = x + 0.5;
        for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
          const xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1];
          if (((yi > cy) !== (yj > cy)) && (cx < ((xj - xi) * (cy - yi)) / (yj - yi + 1e-6) + xi)) ins = !ins;
        }
        if (ins) m[y * MAP_W + x] = 1;
      }
    }
  }
  return m;
}

function getArchipelagoAtlas(): HTMLCanvasElement {
  if (cachedMap) return cachedMap;
  const c = document.createElement('canvas');
  c.width = MAP_W; c.height = MAP_H;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  const idPolys = GEO_ISLANDS.filter(g => !g.muted).map(g => subdivideCoast(g.pts));
  const bgPolys = GEO_ISLANDS.filter(g => g.muted).map(g => subdivideCoast(g.pts));
  const idMask = makeMask(idPolys);
  const bgMask = makeMask(bgPolys);

  // Distance field from sea + elevation map with mountain ridges for directional NW pixel relief shading!
  const dist = new Uint8Array(MAP_W * MAP_H);
  const seaDist = new Uint8Array(MAP_W * MAP_H);
  for (let i = 0; i < idMask.length; i++) {
    dist[i] = idMask[i] ? 255 : 0;
    seaDist[i] = (idMask[i] || bgMask[i]) ? 0 : 255;
  }
  for (let y = 1; y < MAP_H - 1; y++) {
    for (let x = 1; x < MAP_W - 1; x++) {
      const i = y * MAP_W + x;
      if (dist[i]) dist[i] = Math.min(48, Math.min(dist[i - 1], dist[i - MAP_W], dist[i - MAP_W - 1], dist[i - MAP_W + 1]) + 1);
      if (seaDist[i]) seaDist[i] = Math.min(48, Math.min(seaDist[i - 1], seaDist[i - MAP_W], seaDist[i - MAP_W - 1], seaDist[i - MAP_W + 1]) + 1);
    }
  }
  for (let y = MAP_H - 2; y >= 1; y--) {
    for (let x = MAP_W - 2; x >= 1; x--) {
      const i = y * MAP_W + x;
      if (dist[i]) dist[i] = Math.min(dist[i], Math.min(dist[i + 1], dist[i + MAP_W], dist[i + MAP_W + 1], dist[i + MAP_W - 1]) + 1);
      if (seaDist[i]) seaDist[i] = Math.min(seaDist[i], Math.min(seaDist[i + 1], seaDist[i + MAP_W], seaDist[i + MAP_W + 1], seaDist[i + MAP_W - 1]) + 1);
    }
  }

  // Project mountain ridges to pixel segments & compute continuous elevation field `elev`
  const pxRidges = RIDGES.map(([lo0, la0, lo1, la1, w]) => {
    const [x0, y0] = P(lo0, la0), [x1, y1] = P(lo1, la1);
    return { x0, y0, dx: x1 - x0, dy: y1 - y0, l2: (x1 - x0) ** 2 + (y1 - y0) ** 2 + 1, w };
  });

  const elev = new Float32Array(MAP_W * MAP_H);
  for (let y = 0; y < MAP_H; y++) {
    for (let x = 0; x < MAP_W; x++) {
      const idx = y * MAP_W + x;
      if (!idMask[idx]) continue;
      let e = Math.min(1, dist[idx] / 14) * 0.45 + fbm(x, y) * 0.24;
      for (let r = 0; r < pxRidges.length; r++) {
        const rg = pxRidges[r];
        const t = Math.max(0, Math.min(1, ((x - rg.x0) * rg.dx + (y - rg.y0) * rg.dy) / rg.l2));
        const d2 = (x - (rg.x0 + rg.dx * t)) ** 2 + (y - (rg.y0 + rg.dy * t)) ** 2;
        if (d2 < 225) e += Math.exp(-d2 / 58) * 0.72 * rg.w;
      }
      elev[idx] = e;
    }
  }

  const img = ctx.createImageData(MAP_W, MAP_H);
  const px = img.data;
  const setRGB = (i: number, r: number, g: number, b: number) => {
    const o = i << 2; px[o] = r; px[o + 1] = g; px[o + 2] = b; px[o + 3] = 255;
  };

  for (let y = 0; y < MAP_H; y++) {
    for (let x = 0; x < MAP_W; x++) {
      const idx = y * MAP_W + x;
      const n = h2i(x, y);
      const bayer = (((x & 1) << 1) | (y & 1)) * 0.12 - 0.18;

      if (idMask[idx]) {
        const d = dist[idx];
        const southCoast = y + 1 < MAP_H && !idMask[idx + MAP_W];
        const eastCoast = x + 1 < MAP_W && !idMask[idx + 1];
        if (d === 1) {
          // Crisp hand-inked dark pixel coastline (warmer dark umber on shaded SE cliff edges!)
          if (southCoast || eastCoast) setRGB(idx, 28, 42, 30);
          else setRGB(idx, 46, 74, 46);
        } else if (d === 2) {
          // Sunlit golden Nusantara beach sand
          setRGB(idx, n > 0.4 ? 244 : 224, n > 0.4 ? 218 : 194, n > 0.4 ? 148 : 120);
        } else {
          // Directional NW sun hillshade from elevation gradient!
          const e = elev[idx] + bayer * 0.28;
          const nw = (x > 0 && y > 0) ? elev[idx - MAP_W - 1] : e;
          const se = (x + 1 < MAP_W && y + 1 < MAP_H) ? elev[idx + MAP_W + 1] : e;
          const shade = Math.max(-0.22, Math.min(0.24, (se - nw) * 2.4)); // positive when NW slope faces sun? Wait: if SE is higher than NW, slope faces NW (lit!), so `se - nw > 0` = sunlit!
          const lit = 1 + shade;

          let r = 46, g = 134, b = 66;
          if (e > 1.28 && x > 740) {
            // Papua Puncak Jaya equatorial glacier snowcap!
            r = 240; g = 248; b = 255;
          } else if (e > 1.02) {
            // Volcanic / alpine summit rock & crater rim
            r = 152; g = 118; b = 82;
          } else if (e > 0.78) {
            // Montane cloud-forest moss & highland ridge
            r = 92; g = 154; b = 74;
          } else if (e > 0.48) {
            // Dense Borneo/Sumatra emerald rainforest canopy with pixel tree-crown clusters
            const crown = ((x + y) & 1) === 0 && n > 0.52;
            r = crown ? 34 : 46; g = crown ? 108 : 128; b = crown ? 56 : 66;
          } else {
            // Fertile emerald lowland / sawah rice-terrace green
            r = n > 0.55 ? 68 : 56; g = n > 0.55 ? 158 : 144; b = n > 0.55 ? 78 : 70;
          }
          setRGB(
            idx,
            Math.max(0, Math.min(255, Math.round(r * lit))),
            Math.max(0, Math.min(255, Math.round(g * lit))),
            Math.max(0, Math.min(255, Math.round(b * lit))),
          );
        }
      } else if (bgMask[idx]) {
        const bgEdge = (y + 1 < MAP_H && !bgMask[idx + MAP_W]) || (x + 1 < MAP_W && !bgMask[idx + 1]);
        if (bgEdge) setRGB(idx, 32, 48, 44);
        else setRGB(idx, n > 0.5 ? 56 : 50, n > 0.5 ? 78 : 70, n > 0.5 ? 66 : 60);
      } else {
        // Multi-band turquoise coral lagoon -> Sunda/Sahul continental shelf -> deep Indian Ocean trench!
        const sd = seaDist[idx];
        const waveTex = fbm(x * 1.4, y * 2.2) * 3.5;
        const dEff = sd + waveTex;
        if (sd === 1 && n > 0.35) {
          // Crisp white pixel surf foam kissing island beaches!
          setRGB(idx, 212, 248, 252);
        } else if (dEff < 4.5) {
          setRGB(idx, 52, 184, 198); // shallow coral turquoise
        } else if (dEff < 9.5) {
          setRGB(idx, 32, 142, 168); // coastal lagoon
        } else if (dEff < 22 || (x > 160 && x < 470 && y > 150 && y < 385)) {
          // Sunda Shelf / Java Sea rich cerulean
          setRGB(idx, n > 0.94 ? 38 : 22, n > 0.94 ? 122 : 98, n > 0.94 ? 152 : 130);
        } else if (dEff < 36) {
          setRGB(idx, 16, 72, 106);
        } else {
          setRGB(idx, 11, 48, 78);
        }
      }
    }
  }
  ctx.putImageData(img, 0, 0);

  // Subtle nautical graticule + Khatulistiwa equator
  const [, eqY] = P(115, 0);
  ctx.fillStyle = 'rgba(218, 240, 250, 0.065)';
  for (let gx = 96; gx < MAP_W; gx += 96) for (let y = 0; y < MAP_H; y += 6) ctx.fillRect(gx, y, 1, 3);
  for (let gy = 80; gy < MAP_H; gy += 80) for (let x = 0; x < MAP_W; x += 6) ctx.fillRect(x, gy, 3, 1);
  ctx.fillStyle = 'rgba(248, 214, 122, 0.22)';
  for (let x = 0; x < MAP_W; x += 10) ctx.fillRect(x, eqY, 6, 1);

  // Major Indonesian Rivers & Danau Toba
  const [tobaX, tobaY] = P(98.8, 2.6);
  ctx.fillStyle = '#35b2c9'; ctx.fillRect(tobaX - 4, tobaY - 2, 8, 4);
  ctx.fillStyle = '#62bd6e'; ctx.fillRect(tobaX - 1, tobaY - 1, 3, 2); // Pulau Samosir
  ctx.fillStyle = '#2fa6bd';
  for (let i = 0; i < 24; i++) {
    ctx.fillRect(KALIMANTAN_PT.x - 2 + ((Math.sin(i * 0.35) * 2) | 0), KALIMANTAN_PT.y - 46 + i * 2, 2, 2); // Barito/Kahayan
    ctx.fillRect(KALIMANTAN_PT.x - 82 + i * 2, KALIMANTAN_PT.y - 68 + ((Math.sin(i * 0.4) * 2) | 0), 2, 2); // Kapuas
    ctx.fillRect(KALIMANTAN_PT.x + 36 + i, KALIMANTAN_PT.y - 66 + ((i * 0.3) | 0), 2, 2); // Mahakam
  }

  // Pixel Cultural Miniature Sprites on Kalimantan, Java & Bali!
  // 1) Desa Rantau Kalimantan Stilt House + Ulin Harbor Pier
  ctx.fillStyle = '#ad824c'; ctx.fillRect(KALIMANTAN_PT.x - 1, KALIMANTAN_PT.y, 4, 6);
  ctx.fillStyle = '#d95338'; ctx.fillRect(KALIMANTAN_PT.x - 4, KALIMANTAN_PT.y - 5, 7, 3);
  ctx.fillStyle = '#ffe28a'; ctx.fillRect(KALIMANTAN_PT.x - 3, KALIMANTAN_PT.y - 6, 5, 1);

  // 2) Pulau Bali: Gunung Agung Sacred Volcano + 3-Tier Pura Meru Pagoda + Candi Bentar Split-Gate!
  const [agungX, agungY] = P(115.5, -8.34);
  ctx.fillStyle = '#594233'; ctx.fillRect(agungX - 4, agungY, 8, 3);
  ctx.fillStyle = '#826149'; ctx.fillRect(agungX - 3, agungY - 2, 6, 2);
  ctx.fillStyle = '#ffd86b'; ctx.fillRect(agungX - 1, agungY - 4, 3, 2);
  // Candi Bentar at Bali arrival harbor
  ctx.fillStyle = '#d93f29';
  ctx.fillRect(BALI_PT.x - 4, BALI_PT.y - 6, 2, 5);
  ctx.fillRect(BALI_PT.x + 2, BALI_PT.y - 6, 2, 5);
  ctx.fillStyle = '#ffd86b';
  ctx.fillRect(BALI_PT.x - 5, BALI_PT.y - 2, 3, 1);
  ctx.fillRect(BALI_PT.x + 2, BALI_PT.y - 2, 3, 1);
  // Pura Ulun Danu / Besakih Meru tiers
  ctx.fillStyle = '#291d18';
  ctx.fillRect(agungX - 7, agungY + 2, 5, 1);
  ctx.fillRect(agungX - 6, agungY, 3, 2);
  ctx.fillRect(agungX - 5, agungY - 2, 1, 2);

  cachedMap = c;
  return c;
}

function drawCompassRose(c: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  c.save(); c.translate(cx, cy);
  c.fillStyle = 'rgba(8, 22, 34, 0.8)';
  c.beginPath(); c.arc(0, 0, r + 7, 0, Math.PI * 2); c.fill();
  c.strokeStyle = 'rgba(245, 210, 122, 0.72)'; c.lineWidth = 1.5;
  c.beginPath(); c.arc(0, 0, r + 3, 0, Math.PI * 2); c.stroke();
  const pts: [number, number, string][] = [[0, -r, '#ffe082'], [0, r, '#b89b5e'], [r, 0, '#d4b46a'], [-r, 0, '#d4b46a']];
  for (const [px, py, col] of pts) {
    c.fillStyle = col; c.beginPath();
    c.moveTo(0, 0); c.lineTo(py * 0.22, px * 0.22); c.lineTo(px, py); c.lineTo(-py * 0.22, -px * 0.22);
    c.closePath(); c.fill();
  }
  c.fillStyle = '#fff5d6'; c.font = '700 10px monospace'; c.textAlign = 'center'; c.fillText('U', 0, -r - 8);
  c.restore();
}

function drawSailingPerahuWorld(c: CanvasRenderingContext2D, wx: number, wy: number, headingX: number, bob: number, age: number) {
  const flip = headingX < -0.1 ? -1 : 1;
  c.save();
  c.translate(wx, wy + bob);
  c.scale(flip, 1);

  const sp = ((age * 8) | 0) % 2;
  c.fillStyle = 'rgba(226, 253, 255, 0.9)'; c.fillRect(-15 - sp * 2, 1.5, 8, 1.5);
  c.fillStyle = 'rgba(176, 244, 255, 0.68)'; c.fillRect(-21 - sp * 2, 0, 5, 1); c.fillRect(-20 - sp * 2, 3.2, 5, 1);
  c.fillStyle = '#ffffff'; c.fillRect(7, 1.2 - sp * 0.6, 3.5, 1.5);

  c.fillStyle = 'rgba(6, 22, 34, 0.58)'; c.fillRect(-8, 3.2, 16, 1.5);
  c.fillStyle = '#3b2114'; c.fillRect(-7, 0.8, 14, 2.4);
  c.fillStyle = '#f8f2e2'; c.fillRect(-8, -0.8, 16, 1.6);
  c.fillStyle = '#d9452b'; c.fillRect(-7, 0, 14, 1.6);
  c.fillStyle = '#f7ce5e'; c.fillRect(-6.5, 1.6, 13, 0.9);
  c.fillStyle = '#ffffff'; c.fillRect(5, -0.4, 1.6, 1); c.fillStyle = '#181818'; c.fillRect(5.6, -0.3, 0.8, 0.8);
  c.fillStyle = '#f8f2e2'; c.fillRect(7.2, -3.5, 1.6, 3.5); c.fillRect(-8.8, -2.5, 1.6, 2.5);
  c.fillStyle = '#ffd86b'; c.fillRect(7.8, -4.5, 1.8, 1.5);
  c.fillStyle = '#eed285'; c.fillRect(-5.5, 3.2, 11, 1.2);

  // Fixed world-size Wira waving on deck
  const wv = ((age * 5.5) | 0) % 2;
  c.fillStyle = '#348a57'; c.fillRect(-2.5, -4.2, 2, 3.5);
  c.fillStyle = '#f2c297'; c.fillRect(-2.5, -6, 2, 1.9); c.fillRect(-0.4, -5.2 - wv * 0.8, 1.2, 1.8);
  c.fillStyle = '#e34830'; c.fillRect(-2.8, -6.8, 2.5, 1);

  const bl = Math.sin(age * 4.4) * 0.6;
  c.fillStyle = '#7a4f2a'; c.fillRect(0.8, -13, 1.1, 13);
  c.fillStyle = '#fff7e2'; c.fillRect(1.9, -12, 5.5 + bl, 8.5); c.fillRect(7, -9.5, 2.6 + bl, 4.8);
  c.fillStyle = '#f5ab29'; c.fillRect(1.9, -9.5, 7 + bl, 1.8);
  c.fillStyle = '#cf3a27'; c.fillRect(1.9, -5.6, 5.6 + bl, 1.8);
  c.fillStyle = '#e32b22'; c.fillRect(-3.8, -13.8, 4.2, 1);
  c.fillStyle = '#ffffff'; c.fillRect(-3.8, -12.8, 4.2, 1);
  c.restore();
}

export function renderNusantaraVoyageOverlay(
  c: CanvasRenderingContext2D,
  width: number,
  height: number,
  age: number,
  reducedMotion: boolean,
) {
  const fadeIn = Math.max(0, Math.min(1, (age - 0.85) / 0.9));
  const fadeOut = age > VOYAGE_DURATION - 0.6 ? Math.max(0, (VOYAGE_DURATION - age) / 0.6) : 1;
  const alpha = fadeIn * fadeOut;
  if (alpha <= 0.01) return;

  const sailU = Math.max(0, Math.min(1, (age - 1.55) / 9.8));
  const easedU = sailU < 0.5 ? 4 * sailU * sailU * sailU : 1 - Math.pow(-2 * sailU + 2, 3) / 2;
  const ship = bezierVoyage(easedU);
  const atlas = getArchipelagoAtlas();

  // Gentle Boat-Focused True Camera Matrix (`c.scale(camZoom, camZoom)`):
  // - Doesn't zoom out excessively (`min 1.55x` instead of tiny `1.0x` or extreme `4.6x`!)
  // - Stays closely anchored on Wira's boat (`followBoat = 0.72..1.0`) while showing Kalimantan, Sumatera, Jawa, Bali, Lombok & Sulawesi around the boat!
  const baseScale = Math.min((width - 20) / MAP_W, (height - 92) / MAP_H);
  const midCurve = Math.sin(Math.min(1, Math.max(0, (age - 1.2) / 9.8)) * Math.PI); // 0 -> 1 -> 0
  const zoomMult = 2.55 - midCurve * 0.95; // Gently breathes: 2.55x on boat -> 1.60x mid-Java-Sea -> 2.55x on boat at Bali!
  const followBoat = 1.0 - midCurve * 0.24; // Always 76%–100% locked onto Wira's boat!

  const camZoom = baseScale * zoomMult;
  const rawCamX = MAP_W * 0.46 + (ship.x - MAP_W * 0.46) * followBoat;
  const rawCamY = MAP_H * 0.54 + (ship.y - MAP_H * 0.54) * followBoat;

  // Clamp camera inside map bounds so ocean fills 100% of viewport
  const halfVW = (width * 0.5) / camZoom, halfVH = (height * 0.5) / camZoom;
  const camX = halfVW >= MAP_W * 0.5 ? MAP_W * 0.5 : Math.max(halfVW, Math.min(MAP_W - halfVW, rawCamX));
  const camY = halfVH >= MAP_H * 0.5 ? MAP_H * 0.5 : Math.max(halfVH, Math.min(MAP_H - halfVH, rawCamY));

  c.save();
  c.globalAlpha = alpha;
  c.imageSmoothingEnabled = false;
  c.fillStyle = '#0b304e';
  c.fillRect(0, 0, width, height);

  // === TRUE WORLD-SPACE CAMERA TRANSFORM ===
  c.save();
  c.translate(width * 0.5, height * 0.5);
  c.scale(camZoom, camZoom);
  c.translate(-camX, -camY);

  c.drawImage(atlas, 0, 0, MAP_W, MAP_H);

  // Animated sparkling sea glints in world space
  if (!reducedMotion) {
    c.fillStyle = 'rgba(206, 250, 255, 0.55)';
    for (let i = 0; i < 42; i++) {
      const wx = 140 + ((i * 89) % 660) + Math.sin(age * 1.4 + i) * 4;
      const wy = 230 + ((i * 47) % 190);
      if ((Math.floor(age * 3 + i) % 3) === 0) c.fillRect(wx, wy, 2, 1);
    }
  }

  // Golden maritime route & wake foam in world space
  for (let i = 0; i <= 44; i++) {
    const u = i / 44, pt = bezierVoyage(u), passed = u <= easedU;
    if (passed && u > easedU - 0.18) {
      c.fillStyle = 'rgba(172, 248, 255, 0.45)';
      c.fillRect(pt.x - 2, pt.y - 2, 4, 4);
    }
    c.fillStyle = passed ? '#ffd966' : 'rgba(255, 232, 166, 0.36)';
    const d = passed ? 2.1 : 1.3;
    c.fillRect(pt.x - d * 0.5, pt.y - d * 0.5, d, d);
  }

  // Origin & Bali beacons in world space
  c.fillStyle = '#7bf2a8'; c.beginPath(); c.arc(KALIMANTAN_PT.x, KALIMANTAN_PT.y, 2.3, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#ffd257'; c.beginPath(); c.arc(BALI_PT.x, BALI_PT.y, 2.5, 0, Math.PI * 2); c.fill();

  // Fixed world-size boat (never artificially resized!)
  const bob = reducedMotion ? 0 : Math.sin(age * 5.4) * 0.85;
  drawSailingPerahuWorld(c, ship.x, ship.y, ship.dx, bob, age);

  // Crisp world-space regional labels
  const wLabel = (txt: string, lon: number, lat: number, hi = false, sea = false) => {
    const [mx, my] = P(lon, lat);
    c.font = `${hi ? '800' : '700'} ${hi ? 7.5 : sea ? 5.5 : 6.5}px monospace`;
    c.textAlign = 'center';
    c.fillStyle = 'rgba(6, 18, 28, 0.86)'; c.fillText(txt, mx + 0.6, my + 0.6);
    c.fillStyle = hi ? '#ffe384' : sea ? 'rgba(170, 234, 252, 0.82)' : 'rgba(242, 249, 238, 0.94)';
    c.fillText(txt, mx, my);
  };
  wLabel('SUMATERA', 101.8, -0.5);
  wLabel('KALIMANTAN', 114.2, -0.8, true);
  wLabel('DESA RANTAU', 114.5, -2.8, false, true);
  wLabel('LAUT JAWA', 111.5, -5.3, false, true);
  wLabel('JAWA', 110.2, -7.5);
  wLabel('PULAU BALI', 115.2, -9.4, true);
  wLabel('LOMBOK', 116.3, -9.3);
  wLabel('SUMBAWA', 118.0, -9.3);
  wLabel('SULAWESI', 120.6, -2.0);
  wLabel('MALUKU', 128.8, -2.2);
  wLabel('PAPUA', 137.5, -4.5);

  c.restore();
  // === END WORLD-SPACE CAMERA TRANSFORM ===

  if (width >= 480) drawCompassRose(c, 54, height - 68, 18);
  const barH = Math.round(Math.min(46, height * 0.085));
  c.fillStyle = 'rgba(9, 15, 22, 0.92)';
  c.fillRect(0, 0, width, barH); c.fillRect(0, height - barH, width, barH);
  c.fillStyle = 'rgba(242, 204, 114, 0.55)';
  c.fillRect(0, barH - 1, width, 1); c.fillRect(0, height - barH, width, 1);
  c.textAlign = 'center'; c.fillStyle = '#ffe082'; c.font = '700 12px monospace';
  c.fillText('PELAYARAN NUSANTARA · KALIMANTAN KE PULAU BALI', width * 0.5, barH * 0.62);
  c.fillStyle = 'rgba(238, 246, 240, 0.92)'; c.font = '600 11px monospace';
  c.fillText(`${Math.round(easedU * 490)} / 490 mil laut`, width * 0.5, height - barH * 0.35);
  c.restore();
}
