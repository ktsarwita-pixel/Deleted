export const VOYAGE_DURATION = 13.2;

export function voyageDepartureOffset(voyageAge: number | null | undefined): { dx: number; dy: number; phase: number } {
  if (voyageAge == null || voyageAge <= 0) return { dx: 0, dy: 0, phase: 0 };
  const u = Math.max(0, Math.min(1, (voyageAge - 0.32) / 2.1));
  const ease = u * u * (2.2 - 1.2 * u);
  return { dx: Math.round(ease * 138), dy: Math.round(ease * 62), phase: Math.min(1, voyageAge / 2.4) };
}

const MAP_W = 840, MAP_H = 420;
let cachedMap: HTMLCanvasElement | null = null;

const KALIMANTAN_PT = { x: 334, y: 207 };
const BALI_PT = { x: 350, y: 294 };

function bezierVoyage(u: number) {
  const t = Math.max(0, Math.min(1, u)), mt = 1 - t;
  const p0x = KALIMANTAN_PT.x, p0y = KALIMANTAN_PT.y, p1x = 372, p1y = 236, p2x = 374, p2y = 274, p3x = BALI_PT.x, p3y = BALI_PT.y;
  return {
    x: mt*mt*mt*p0x + 3*mt*mt*t*p1x + 3*mt*t*t*p2x + t*t*t*p3x,
    y: mt*mt*mt*p0y + 3*mt*mt*t*p1y + 3*mt*t*t*p2y + t*t*t*p3y,
    dx: 3*mt*mt*(p1x-p0x) + 6*mt*t*(p2x-p1x) + 3*t*t*(p3x-p2x),
    dy: 3*mt*mt*(p1y-p0y) + 6*mt*t*(p2y-p1y) + 3*t*t*(p3y-p2y),
  };
}

type Poly = [number, number][];
// Detailed multi-cape Nusantara island polygons
const ISLANDS: { poly: Poly; muted?: boolean }[] = [
  // Sumatera (Aceh tip -> Toba highlands -> Riau coast -> Lampung bays)
  { poly: [[34,74],[46,74],[62,88],[82,102],[98,118],[122,136],[142,158],[164,178],[178,198],[192,222],[196,242],[186,252],[174,248],[162,238],[144,222],[122,198],[102,174],[82,152],[62,126],[44,102],[32,84]] },
  { poly: [[28,70],[34,70],[33,74],[28,73]] }, // Weh / Sabang
  { poly: [[40,126],[48,134],[46,144],[38,136]] }, // Nias
  { poly: [[64,166],[74,178],[70,188],[60,176]] }, // Mentawai
  { poly: [[80,194],[88,204],[85,212],[77,202]] }, // Enggano / Pagai
  { poly: [[156,138],[168,140],[166,148],[154,146]] }, // Batam / Bintan
  { poly: [[192,202],[208,206],[210,218],[198,220],[190,212]] }, // Bangka
  { poly: [[218,210],[230,212],[229,222],[217,220]] }, // Belitung
  // Kalimantan (West Borneo -> Tanjung Puting -> Teluk Sampit -> Banjarmasin/Rantau -> Mahakam -> Mangkalihat -> Tarakan)
  { poly: [[246,142],[258,128],[284,118],[312,108],[342,96],[368,90],[382,98],[378,114],[372,126],[386,138],[394,146],[380,154],[378,172],[368,190],[356,206],[342,210],[328,208],[316,202],[302,208],[288,202],[276,204],[264,194],[252,182],[240,164]] },
  // Jawa (Ujung Kulon -> Jakarta Bay -> Muria -> Surabaya -> Blambangan) + Madura + Karimunjawa
  { poly: [[192,266],[208,264],[224,268],[248,269],[268,265],[284,272],[306,274],[328,278],[338,284],[335,292],[318,292],[292,288],[262,284],[232,281],[204,277],[188,272]] },
  { poly: [[312,268],[334,269],[333,275],[311,274]] }, // Madura
  { poly: [[266,252],[274,252],[273,256],[265,256]] }, // Karimunjawa
  // Pulau Bali (Gilimanuk -> Singaraja -> Gunung Agung -> Sanur/Benoa -> Bukit Uluwatu!) + Nusa Penida
  { poly: [[341,283],[351,280],[361,285],[360,292],[353,296],[351,300],[347,299],[347,294],[342,289]] },
  { poly: [[356,296],[361,296],[360,300],[355,299]] }, // Nusa Penida
  // Nusa Tenggara (Lombok, Sumbawa, Komodo, Flores, Sumba, Alor, Timor, Rote)
  { poly: [[366,284],[378,283],[380,294],[367,295]] }, // Lombok
  { poly: [[384,285],[398,283],[414,286],[416,295],[398,296],[385,294]] }, // Sumbawa
  { poly: [[420,288],[426,288],[425,294],[419,293]] }, // Komodo
  { poly: [[430,286],[454,285],[476,284],[478,293],[454,295],[431,294]] }, // Flores
  { poly: [[426,306],[446,306],[456,312],[450,318],[428,314]] }, // Sumba
  { poly: [[482,286],[504,285],[503,292],[482,292]] }, // Solor & Alor
  { poly: [[482,304],[508,296],[528,292],[532,301],[506,310],[486,315]] }, // Timor
  { poly: [[474,318],[483,318],[482,323],[473,322]] }, // Rote
  // Sulawesi (4 distinct orchid arms + Buton + Selayar + Sangir)
  { poly: [[428,134],[456,128],[486,124],[502,130],[494,138],[468,140],[442,146],[438,168],[424,168],[422,146]] },
  { poly: [[424,164],[456,160],[482,160],[486,169],[458,176],[446,182],[470,210],[460,222],[442,196],[434,194],[436,232],[420,234],[418,198],[418,174]] },
  { poly: [[464,222],[472,222],[471,234],[463,232]] }, // Buton
  { poly: [[428,238],[432,238],[432,248],[428,248]] }, // Selayar
  { poly: [[496,100],[502,100],[501,112],[495,110]] }, // Sangir / Miangas
  // Maluku (Halmahera K-shape, Ternate, Buru, Seram, Kei, Aru)
  { poly: [[524,116],[538,112],[544,126],[534,136],[544,148],[534,160],[524,148],[520,132]] },
  { poly: [[512,186],[530,185],[531,197],[511,196]] }, // Buru
  { poly: [[538,184],[562,184],[576,189],[574,198],[548,197],[537,194]] }, // Seram
  { poly: [[574,234],[584,238],[581,254],[572,250]] }, // Kei
  { poly: [[598,234],[612,236],[610,262],[597,258]] }, // Aru
  // Papua (Raja Ampat, Kepala Burung, Bomberai, Teluk Cenderawasih, Pegunungan Tengah, Merauke)
  { poly: [[572,152],[582,152],[581,159],[571,158]] }, // Waigeo (Raja Ampat)
  { poly: [[575,164],[584,165],[583,172],[574,171]] }, // Misool
  { poly: [[590,160],[618,150],[644,158],[638,176],[620,178],[628,188],[658,174],[698,178],[746,190],[788,204],[788,278],[754,278],[736,258],[706,250],[672,226],[640,204],[610,196],[598,186],[612,180],[592,174]] },
  { poly: [[648,164],[664,164],[663,170],[647,169]] }, // Biak & Yapen
  // Muted Neighbor Context
  { poly: [[112,64],[148,84],[172,122],[160,132],[126,106],[98,74]], muted: true },
  { poly: [[256,140],[318,108],[368,90],[350,114],[298,134]], muted: true },
  { poly: [[466,382],[568,368],[658,380],[692,418],[442,418]], muted: true },
];

function h2i(x: number, y: number): number {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) * 2.3283064365386963e-10;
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

  const idPolys = ISLANDS.filter(g => !g.muted).map(g => g.poly);
  const bgPolys = ISLANDS.filter(g => g.muted).map(g => g.poly);
  const idMask = makeMask(idPolys);
  const bgMask = makeMask(bgPolys);

  // Compute pixel distance-to-sea (0..18) for organic elevation bands, beaches, dark crisp pixel outlines & turquoise coral reefs!
  const dist = new Uint8Array(MAP_W * MAP_H);
  const reef = new Uint8Array(MAP_W * MAP_H);
  for (let i = 0; i < idMask.length; i++) dist[i] = idMask[i] ? 255 : 0;
  for (let y = 1; y < MAP_H - 1; y++) {
    for (let x = 1; x < MAP_W - 1; x++) {
      const idx = y * MAP_W + x;
      if (dist[idx]) {
        const mn = Math.min(dist[idx - 1], dist[idx - MAP_W], dist[idx - MAP_W - 1], dist[idx - MAP_W + 1]);
        dist[idx] = Math.min(40, mn + 1);
      }
    }
  }
  for (let y = MAP_H - 2; y >= 1; y--) {
    for (let x = MAP_W - 2; x >= 1; x--) {
      const idx = y * MAP_W + x;
      if (dist[idx]) {
        const mn = Math.min(dist[idx + 1], dist[idx + MAP_W], dist[idx + MAP_W + 1], dist[idx + MAP_W - 1]);
        if (mn + 1 < dist[idx]) dist[idx] = mn + 1;
      }
    }
  }
  // Coral reef distance (1..7 px offshore around Indonesian islands)
  for (let y = 6; y < MAP_H - 6; y++) {
    for (let x = 6; x < MAP_W - 6; x++) {
      const idx = y * MAP_W + x;
      if (idMask[idx] || bgMask[idx]) continue;
      let best = 9;
      for (let dy = -6; dy <= 6; dy += 2) {
        for (let dx = -6; dx <= 6; dx += 2) {
          if (idMask[(y + dy) * MAP_W + (x + dx)]) {
            const d = Math.abs(dx) + Math.abs(dy);
            if (d < best) best = d;
          }
        }
      }
      if (best < 9) reef[idx] = best;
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
      const bayer = ((x & 1) + ((y & 1) << 1)) * 0.25;

      if (idMask[idx]) {
        const d = dist[idx];
        // Crisp pixel-art dark coastal outline + sunlit south cliff shadow
        const southSea = y + 1 < MAP_H && !idMask[idx + MAP_W];
        if (d === 1) {
          if (southSea) setRGB(idx, 38, 52, 36);
          else setRGB(idx, 48, 72, 46);
        } else if (d === 2) {
          // Warm Nusantara golden sandy beach rim!
          setRGB(idx, n > 0.45 ? 242 : 226, n > 0.45 ? 216 : 196, n > 0.45 ? 146 : 122);
        } else if (d <= 5) {
          // Lush coastal palm & peat lowland green with Bayer pixel dithering
          const lush = d + bayer > 4.1;
          setRGB(idx, lush ? 56 : 74, lush ? 142 : 162, lush ? 74 : 82);
        } else if (d <= 11) {
          // Deep emerald tropical rainforest canopy with organic tree-crown stipple
          const canopy = n > 0.62;
          setRGB(idx, canopy ? 36 : 46, canopy ? 108 : 126, canopy ? 58 : 66);
        } else if (d <= 17) {
          // Misty montane highland olive-emerald
          setRGB(idx, n > 0.5 ? 78 : 64, n > 0.5 ? 146 : 128, n > 0.5 ? 76 : 64);
        } else {
          // Volcanic / central mountain ridge terracotta-ochre
          setRGB(idx, n > 0.5 ? 138 : 116, n > 0.5 ? 114 : 96, n > 0.5 ? 78 : 66);
        }
      } else if (bgMask[idx]) {
        setRGB(idx, n > 0.5 ? 54 : 48, n > 0.5 ? 76 : 68, n > 0.5 ? 64 : 58);
      } else {
        // Ocean bathymetry + Sunda/Sahul shelf + turquoise coral reef lagoons!
        const rf = reef[idx];
        const dsx = (x - 285) / 175, dsy = (y - 222) / 96;
        const dahx = (x - 684) / 118, dahy = (y - 256) / 76;
        const inShelf = (dsx * dsx + dsy * dsy + (n - 0.5) * 0.12 < 1) || (dahx * dahx + dahy * dahy + (n - 0.5) * 0.12 < 1);
        if (rf > 0 && rf <= 3) {
          setRGB(idx, n > 0.35 ? 56 : 42, n > 0.35 ? 178 : 154, n > 0.35 ? 192 : 174);
        } else if (rf > 3) {
          setRGB(idx, 29, 126, 152);
        } else if (inShelf) {
          setRGB(idx, n > 0.92 ? 36 : 22, n > 0.92 ? 116 : 92, n > 0.92 ? 144 : 122);
        } else {
          const deep = y < 86 || y > 324;
          setRGB(idx, deep ? 11 : 15, deep ? 42 : 58, deep ? 68 : 92);
        }
      }
    }
  }
  ctx.putImageData(img, 0, 0);

  // Graticule + Khatulistiwa equator line
  ctx.fillStyle = 'rgba(218, 240, 250, 0.07)';
  for (let gx = 84; gx < MAP_W; gx += 84) for (let y = 0; y < MAP_H; y += 6) ctx.fillRect(gx, y, 1, 3);
  for (let gy = 70; gy < MAP_H; gy += 70) for (let x = 0; x < MAP_W; x += 6) ctx.fillRect(x, gy, 3, 1);
  ctx.fillStyle = 'rgba(248, 214, 122, 0.24)';
  for (let x = 0; x < MAP_W; x += 10) ctx.fillRect(x, 166, 6, 1);

  // Hand-crafted pixel landmarks: Danau Toba, Kalimantan Rivers, Volcano Craters, Bali Pura & Candi Bentar, Papua Snow Peaks!
  ctx.fillStyle = '#33a8bf';
  ctx.fillRect(86, 122, 9, 5); ctx.fillStyle = '#58b368'; ctx.fillRect(89, 124, 3, 2); // Danau Toba + Pulau Samosir!
  ctx.fillStyle = '#2da0b8';
  for (let i = 0; i < 22; i++) {
    ctx.fillRect(332 + ((Math.sin(i * 0.35) * 2) | 0), 164 + i * 2, 2, 2); // Sungai Kahayan/Barito -> Desa Rantau!
    ctx.fillRect(256 + i * 2, 162 + ((Math.sin(i * 0.4) * 2) | 0), 2, 2);  // Sungai Kapuas
    ctx.fillRect(352 + i, 152 + ((i * 0.45) | 0), 2, 2);                   // Sungai Mahakam
  }

  // Pixel-art 3D shaded volcanoes & snow peaks
  const volcano = (vx: number, vy: number, snow = false, agung = false) => {
    ctx.fillStyle = '#3e3026'; ctx.fillRect(vx - 5, vy + 1, 10, 3);
    ctx.fillStyle = '#6b533e'; ctx.fillRect(vx - 4, vy - 1, 8, 3);
    ctx.fillStyle = '#917255'; ctx.fillRect(vx - 3, vy - 3, 5, 2);
    ctx.fillStyle = snow ? '#f2fbff' : agung ? '#ffd86b' : '#e69d4c';
    ctx.fillRect(vx - 1, vy - 5, 3, 2);
    if (!snow) { ctx.fillStyle = '#d94826'; ctx.fillRect(vx, vy - 5, 1, 1); }
  };
  volcano(72, 114); volcano(112, 162); volcano(158, 210); // Leuser, Kerinci, Dempo
  volcano(218, 274); volcano(262, 276); volcano(318, 282); // Gede, Merapi, Semeru/Bromo
  volcano(353, 285, false, true); // Gunung Agung (Bali!)
  volcano(373, 287); volcano(402, 288); volcano(458, 289); // Rinjani, Tambora, Kelimutu
  volcano(322, 140); volcano(436, 176); // Bukit Raya, Latimojong
  volcano(702, 206, true); volcano(724, 212, true); // Puncak Jaya & Mandala (Papua)

  // Desa Rantau Harbor Pier & Stilt Roof miniature on South Kalimantan coast!
  ctx.fillStyle = '#ad824c'; ctx.fillRect(332, 205, 5, 6);
  ctx.fillStyle = '#d95338'; ctx.fillRect(329, 200, 6, 3);
  ctx.fillStyle = '#ffe28a'; ctx.fillRect(330, 199, 4, 1);

  // Pulau Bali Meru Pagoda Roof + Candi Bentar Split-Gate miniature!
  ctx.fillStyle = '#d93f29';
  ctx.fillRect(344, 285, 2, 6); ctx.fillRect(349, 285, 2, 6);
  ctx.fillStyle = '#ffd86b';
  ctx.fillRect(343, 290, 3, 1); ctx.fillRect(349, 290, 3, 1);
  // 3-tier Pura Besakih / Ulun Danu Meru spire
  ctx.fillStyle = '#291d18';
  ctx.fillRect(354, 288, 5, 2); ctx.fillRect(355, 286, 3, 2); ctx.fillRect(356, 284, 1, 2);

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
  c.fillStyle = '#f8f2e2'; c.fillRect(7.2, -3.5, 1.6, 3.5); c.fillRect(-8.8, -2.5, 1.6, 2.5);
  c.fillStyle = '#ffd86b'; c.fillRect(7.8, -4.5, 1.8, 1.5);
  c.fillStyle = '#eed285'; c.fillRect(-5.5, 3.2, 11, 1.2);

  // Fixed-size Wira in world space
  const wv = ((age * 5.5) | 0) % 2;
  c.fillStyle = '#348a57'; c.fillRect(-2.5, -4.2, 2, 3.5);
  c.fillStyle = '#f2c297'; c.fillRect(-2.5, -6, 2, 1.9); c.fillRect(-0.4, -5.2 - wv * 0.8, 1.2, 1.8);
  c.fillStyle = '#e34830'; c.fillRect(-2.8, -6.8, 2.5, 1);

  // Fixed-size Mast & Sail in world space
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

  const sailU = Math.max(0, Math.min(1, (age - 1.6) / 9.8));
  const easedU = sailU < 0.5 ? 4 * sailU * sailU * sailU : 1 - Math.pow(-2 * sailU + 2, 3) / 2;
  const ship = bezierVoyage(easedU);
  const atlas = getArchipelagoAtlas();

  // TRUE 2D CAMERA MATRIX (`c.translate` + `c.scale(camZoom, camZoom)`):
  // Everything (Indonesia map, trail, beacons, boat) has ONE fixed world size and scales SOLELY via the camera!
  const fullIndonesiaScale = Math.min((width - 20) / MAP_W, (height - 92) / MAP_H);

  // Camera starts closely zoomed (`4.2x`) right on the boat at Kalimantan -> zooms OUT (`1.0x`) to reveal all Indonesia -> zooms IN (`4.6x`) right onto the boat arriving at Bali!
  let zoomMult = 1.0;
  let followBoat = 0.0;
  if (age < 3.4) {
    const k = Math.max(0, Math.min(1, (age - 0.85) / 2.55));
    const ease = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
    zoomMult = 4.2 - 3.2 * ease; // 4.2x on boat -> 1.0x full Indonesia!
    followBoat = 1 - ease;
  } else if (age < 7.4) {
    zoomMult = 1.0;              // Full Indonesia visible!
    followBoat = 0.0;
  } else {
    const k = Math.max(0, Math.min(1, (age - 7.4) / 3.4));
    const ease = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
    zoomMult = 1.0 + 3.6 * ease; // 1.0x -> 4.6x true camera zoom onto the boat at Bali!
    followBoat = ease;
  }

  const camZoom = fullIndonesiaScale * zoomMult;
  const camX = MAP_W * 0.5 + (ship.x - MAP_W * 0.5) * followBoat;
  const camY = MAP_H * 0.5 + (ship.y - MAP_H * 0.5) * followBoat;

  c.save();
  c.globalAlpha = alpha;
  c.imageSmoothingEnabled = false;
  c.fillStyle = '#09243c';
  c.fillRect(0, 0, width, height);

  // === BEGIN WORLD-SPACE CAMERA TRANSFORM ===
  c.save();
  c.translate(width * 0.5, height * 0.5);
  c.scale(camZoom, camZoom);
  c.translate(-camX, -camY);

  c.drawImage(atlas, 0, 0, MAP_W, MAP_H);

  // Route dots in world space
  for (let i = 0; i <= 44; i++) {
    const u = i / 44, pt = bezierVoyage(u), passed = u <= easedU;
    c.fillStyle = passed ? '#ffd966' : 'rgba(255, 232, 166, 0.34)';
    const d = passed ? 2.0 : 1.2;
    c.fillRect(pt.x - d * 0.5, pt.y - d * 0.5, d, d);
  }

  // Origin & Bali beacons in world space
  c.fillStyle = '#7bf2a8'; c.beginPath(); c.arc(KALIMANTAN_PT.x, KALIMANTAN_PT.y, 2.4, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#ffd257'; c.beginPath(); c.arc(BALI_PT.x, BALI_PT.y, 2.6, 0, Math.PI * 2); c.fill();

  // Boat in pure world space (NEVER artificially resized — scales ONLY with camera zoom!)
  const bob = reducedMotion ? 0 : Math.sin(age * 5.4) * 0.9;
  drawSailingPerahuWorld(c, ship.x, ship.y, ship.dx, bob, age);

  // World-space island names
  const wLabel = (txt: string, mx: number, my: number, hi = false) => {
    c.font = `${hi ? '800' : '700'} ${hi ? 7 : 6}px monospace`;
    c.textAlign = 'center';
    c.fillStyle = 'rgba(6, 18, 28, 0.85)'; c.fillText(txt, mx + 0.6, my + 0.6);
    c.fillStyle = hi ? '#ffe384' : 'rgba(240, 248, 236, 0.92)'; c.fillText(txt, mx, my);
  };
  wLabel('SUMATERA', 120, 176); wLabel('KALIMANTAN', 316, 156, true); wLabel('JAWA', 262, 284);
  wLabel('PULAU BALI', BALI_PT.x, BALI_PT.y + 11, true); wLabel('SULAWESI', 446, 178);
  wLabel('MALUKU', 548, 174); wLabel('PAPUA', 706, 222); wLabel('NUSA TENGGARA', 446, 316);

  c.restore();
  // === END WORLD-SPACE CAMERA TRANSFORM ===

  if (width >= 480) drawCompassRose(c, 54, height - 68, 18);
  const barH = Math.round(Math.min(46, height * 0.085));
  c.fillStyle = 'rgba(9, 15, 22, 0.92)';
  c.fillRect(0, 0, width, barH); c.fillRect(0, height - barH, width, barH);
  c.textAlign = 'center'; c.fillStyle = '#ffe082'; c.font = '700 12px monospace';
  c.fillText('PELAYARAN NUSANTARA · KALIMANTAN KE PULAU BALI', width * 0.5, barH * 0.62);
  c.fillStyle = 'rgba(238, 246, 240, 0.92)'; c.font = '600 11px monospace';
  c.fillText(`${Math.round(easedU * 490)} / 490 mil laut`, width * 0.5, height - barH * 0.35);
  c.restore();
}
