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

function drawSailingPerahu(c: CanvasRenderingContext2D, sx: number, sy: number, scale: number, headingX: number, bob: number, age: number) {
  const px = Math.max(1.5, scale);
  const R2 = (x: number, y: number, w: number, h: number, col: string) => {
    c.fillStyle = col;
    c.fillRect(Math.round(x * px), Math.round(y * px), Math.max(1, Math.round(w * px)), Math.max(1, Math.round(h * px)));
  };
  const flip = headingX < -0.1 ? -1 : 1;
  c.save(); c.translate(Math.round(sx), Math.round(sy + bob)); c.scale(flip, 1);

  // Rich V-shaped turquoise & white foam wake + bow wave crest
  const sp = ((age * 8) | 0) % 2;
  R2(-18 - sp * 2, 2, 9, 2, 'rgba(226, 253, 255, 0.9)');
  R2(-26 - sp * 2, -0.5, 7, 1.3, 'rgba(176, 244, 255, 0.68)');
  R2(-25 - sp * 2, 4.2, 7, 1.3, 'rgba(176, 244, 255, 0.68)');
  R2(8.5, 1.8 - sp * 0.8, 4.5, 2, '#ffffff');

  // Hull shadow + Carved Nusantara Jukung/Pinisi hull with Mata Perahu eye!
  R2(-9.5, 4.2, 20, 2, 'rgba(6, 22, 34, 0.58)');
  R2(-9, 1, 18, 3, '#3b2114');
  R2(-10, -1, 20, 2, '#f8f2e2');
  R2(-9, 0, 18, 2, '#d9452b');
  R2(-8, 2, 16, 1.1, '#f7ce5e');
  R2(6, -0.5, 2, 1.2, '#ffffff'); R2(6.7, -0.3, 1, 0.9, '#181818'); // Mata Perahu!
  R2(9.2, -4.5, 2, 4.5, '#f8f2e2'); R2(10, -5.8, 2.2, 2, '#ffd86b');
  R2(-11, -3.2, 2, 3.2, '#f8f2e2');

  // Bamboo outrigger float (cadik)
  R2(-7, 4.2, 14, 1.5, '#eed285'); R2(-8.2, 4.2, 2, 1.5, '#d9452b'); R2(6.5, 4.2, 2, 1.5, '#d9452b');

  // Crisp Wira standing on deck waving toward Bali!
  const wv = ((age * 5.5) | 0) % 2;
  R2(-3.2, -5.2, 2.5, 4.4, '#348a57');   // green tunic
  R2(-3.2, -7.5, 2.5, 2.4, '#f2c297');   // face
  R2(-3.5, -8.5, 3.1, 1.2, '#e34830');   // Wira headband
  R2(-0.5, -6.5 - wv, 1.5, 2.2, '#f2c297'); // waving arm

  // Tall bamboo mast + billowing striped Nusantara Layar Tanjak + Merah-Putih flag
  const bl = Math.sin(age * 4.4) * 0.85;
  R2(1, -16, 1.4, 16, '#7a4f2a');
  R2(2.3, -15, 7 + bl, 10.5, '#fff7e2');
  R2(8.8, -11.8, 3.4 + bl, 6, '#fff7e2');
  R2(2.3, -11.8, 9 + bl, 2.3, '#f5ab29');
  R2(2.3, -7, 7.2 + bl, 2.3, '#cf3a27');
  R2(-4.8, -17, 5.2, 1.3, '#e32b22');
  R2(-4.8, -15.7, 5.2, 1.3, '#ffffff');
  c.restore();
}

export function renderNusantaraVoyageOverlay(
  c: CanvasRenderingContext2D,
  width: number,
  height: number,
  age: number,
  reducedMotion: boolean,
) {
  // 0.0..1.6s: Village harbor zooms way out (`1.08 -> 0.24`) while archipelago map cross-fades in (`0.9s -> 1.9s`)
  const fadeIn = Math.max(0, Math.min(1, (age - 0.9) / 1.0));
  const fadeOut = age > VOYAGE_DURATION - 0.65 ? Math.max(0, (VOYAGE_DURATION - age) / 0.65) : 1;
  const alpha = fadeIn * fadeOut;
  if (alpha <= 0.01) return;

  const sailU = Math.max(0, Math.min(1, (age - 1.8) / 9.6));
  const easedU = sailU < 0.5 ? 4 * sailU * sailU * sailU : 1 - Math.pow(-2 * sailU + 2, 3) / 2;
  const ship = bezierVoyage(easedU);

  const atlas = getArchipelagoAtlas();
  // Exact scale where 100% of Indonesia (MAP_W=840 x MAP_H=420, Sabang to Merauke) fits inside the screen with margin!
  const fullIndonesiaScale = Math.min((width - 24) / MAP_W, (height - 96) / MAP_H);

  // Clear, unmistakable 3-phase camera zoom choreography:
  // Phase A (age 0.9 -> 2.8s): Zooms OUT from Kalimantan boat (`2.4x`) -> Full Indonesia Country (`1.0x` fullIndonesiaScale)!
  // Phase B (age 2.8 -> 7.8s — 5 FULL SECONDS!): Holds WIDE (`1.0x` fullIndonesiaScale) showing ALL of Indonesia from Sabang to Merauke while boat sails!
  // Phase C (age 7.8 -> 12.6s): Smoothly zooms IN (`1.0x -> 1.95x`) onto Wira's boat arriving at Pulau Bali!
  let zoomMult = 1.0;
  let boatFollow = 0.0; // 0 = centered on all of Indonesia, 1 = centered on Wira's boat
  if (age < 2.8) {
    const k = Math.max(0, Math.min(1, (age - 0.9) / 1.9));
    const easeOut = 1 - Math.pow(1 - k, 3); // smooth zoom-out!
    zoomMult = 2.4 - 1.4 * easeOut;         // 2.4x -> 1.0x (FULL INDONESIA!)
    boatFollow = 1 - easeOut;               // boat -> Indonesia center!
  } else if (age < 7.8) {
    zoomMult = 1.0;                         // 100% of Indonesia visible on screen!
    boatFollow = 0.0;
  } else {
    const k = Math.max(0, Math.min(1, (age - 7.8) / 3.2));
    const easeInOut = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
    zoomMult = 1.0 + 0.95 * easeInOut;      // 1.0x -> 1.95x boat arrival view!
    boatFollow = easeInOut;
  }

  const zoom = fullIndonesiaScale * zoomMult;
  const focusX = MAP_W * 0.5 + (ship.x - MAP_W * 0.5) * boatFollow;
  const focusY = MAP_H * 0.5 + (ship.y - MAP_H * 0.5) * boatFollow;

  const toScreenX = (mx: number) => width * 0.5 + (mx - focusX) * zoom;
  const toScreenY = (my: number) => height * 0.5 + (my - focusY) * zoom;

  c.save();
  c.globalAlpha = alpha;
  c.imageSmoothingEnabled = false;
  c.fillStyle = '#09243c';
  c.fillRect(0, 0, width, height);

  c.drawImage(atlas, Math.round(toScreenX(0)), Math.round(toScreenY(0)), Math.round(MAP_W * zoom), Math.round(MAP_H * zoom));

  if (!reducedMotion) {
    c.fillStyle = 'rgba(198, 248, 255, 0.52)';
    for (let i = 0; i < 48; i++) {
      const wx = 90 + ((i * 97) % 660) + Math.sin(age * 1.5 + i) * 5;
      const wy = 200 + ((i * 53) % 125);
      if ((Math.floor(age * 3.2 + i) % 3) === 0) {
        c.fillRect(toScreenX(wx) | 0, toScreenY(wy) | 0, Math.max(2, zoom * 1.3), Math.max(1, zoom * 0.7));
      }
    }
  }

  const label = (txt: string, mx: number, my: number, highlight = false, sea = false) => {
    const sx = Math.round(toScreenX(mx)), sy = Math.round(toScreenY(my));
    if (sx < -80 || sx > width + 80 || sy < 24 || sy > height - 24) return;
    const sz = Math.max(10, Math.min(18, Math.round(zoom * (highlight ? 8.5 : sea ? 6.2 : 7.2))));
    c.font = `${highlight ? '800' : '700'} ${sz}px monospace`;
    c.textAlign = 'center';
    c.fillStyle = 'rgba(6, 18, 28, 0.86)';
    c.fillText(txt, sx + 1, sy + 1);
    c.fillStyle = highlight ? '#ffe384' : sea ? 'rgba(164, 230, 250, 0.82)' : 'rgba(240, 248, 236, 0.94)';
    c.fillText(txt, sx, sy);
  };
  label('SABANG', 38, 62, false, true);
  label('SUMATERA', 120, 176);
  label('KALIMANTAN', 316, 156, true);
  label('LAUT JAWA', 282, 248, false, true);
  label('JAWA', 262, 284);
  label('SULAWESI', 446, 178);
  label('MALUKU', 548, 174);
  label('PAPUA', 706, 222);
  label('MERAUKE', 762, 292, false, true);
  label('NUSA TENGGARA', 446, 316);

  const steps = 44;
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const pt = bezierVoyage(u);
    const sx = Math.round(toScreenX(pt.x)), sy = Math.round(toScreenY(pt.y));
    const passed = u <= easedU;
    if (passed && u > easedU - 0.22) {
      c.fillStyle = 'rgba(164, 248, 255, 0.48)';
      const wDot = Math.max(4, Math.round(zoom * 3.8));
      c.fillRect(sx - (wDot >> 1), sy - (wDot >> 1), wDot, wDot);
    }
    c.fillStyle = passed ? '#ffd966' : 'rgba(255, 232, 166, 0.36)';
    const dot = Math.max(2, Math.round(zoom * (passed ? 2.5 : 1.5)));
    c.fillRect(sx - (dot >> 1), sy - (dot >> 1), dot, dot);
  }

  const kx = Math.round(toScreenX(KALIMANTAN_PT.x)), ky = Math.round(toScreenY(KALIMANTAN_PT.y));
  c.fillStyle = '#7bf2a8'; c.beginPath(); c.arc(kx, ky, Math.max(4, zoom * 3.0), 0, Math.PI * 2); c.fill();
  c.strokeStyle = 'rgba(123, 242, 168, 0.65)'; c.lineWidth = 1.5;
  c.beginPath(); c.arc(kx, ky, Math.max(7, zoom * (4.8 + (reducedMotion ? 0 : (age * 2.4) % 3.5))), 0, Math.PI * 2); c.stroke();
  label('DESA RANTAU', KALIMANTAN_PT.x, KALIMANTAN_PT.y - 11, false, true);

  const bx = Math.round(toScreenX(BALI_PT.x)), by = Math.round(toScreenY(BALI_PT.y));
  const baliPulse = reducedMotion ? 1 : 0.72 + 0.28 * Math.sin(age * 5.4);
  c.fillStyle = `rgba(255, 198, 76, ${0.38 * baliPulse})`;
  c.beginPath(); c.arc(bx, by, Math.max(10, zoom * 7.5), 0, Math.PI * 2); c.fill();
  c.fillStyle = '#ffd257'; c.beginPath(); c.arc(bx, by, Math.max(4.5, zoom * 3.2), 0, Math.PI * 2); c.fill();
  label('PULAU BALI', BALI_PT.x, BALI_PT.y + 18, true);

  if (easedU > 0.92 && !reducedMotion) {
    const kArr = (easedU - 0.92) / 0.08;
    c.fillStyle = '#ffe885';
    for (let a = 0; a < 8; a++) {
      const ang = (a / 8) * Math.PI * 2 + age * 1.4, rad = (8 + kArr * 14) * zoom;
      c.fillRect(Math.round(bx + Math.cos(ang) * rad) - 1, Math.round(by + Math.sin(ang) * rad) - 1, 3, 3);
    }
  }

  // Prominent, clearly readable Perahu Layar even at 1.0x full-Indonesia scale!
  const boatSX = toScreenX(ship.x), boatSY = toScreenY(ship.y);
  const bob = reducedMotion ? 0 : Math.sin(age * 5.4) * Math.max(1.5, zoom * 1.1);
  drawSailingPerahu(c, boatSX, boatSY, Math.max(2.0, zoom * 1.65), ship.dx, bob, age);

  if (width >= 480) drawCompassRose(c, 54, height - 68, 18);

  const barH = Math.round(Math.min(48, height * 0.09));
  c.fillStyle = 'rgba(9, 15, 22, 0.92)';
  c.fillRect(0, 0, width, barH); c.fillRect(0, height - barH, width, barH);
  c.fillStyle = 'rgba(242, 204, 114, 0.58)';
  c.fillRect(0, barH - 1, width, 1); c.fillRect(0, height - barH, width, 1);

  c.textAlign = 'center'; c.fillStyle = '#ffe082'; c.font = '700 12px monospace';
  c.fillText(
    easedU >= 0.98 ? 'BERLABUH DI PULAU BALI · NUSANTARA INDONESIA' : 'NUSANTARA INDONESIA · KALIMANTAN MENUJU PULAU BALI',
    Math.round(width * 0.5), Math.round(barH * 0.62),
  );

  const barW = Math.min(260, Math.round(width * 0.36)), bx0 = Math.round(width * 0.5 - barW * 0.5), by0 = height - barH + 8;
  c.fillStyle = 'rgba(255, 255, 255, 0.14)'; c.fillRect(bx0, by0, barW, 4);
  c.fillStyle = '#ffd563'; c.fillRect(bx0, by0, Math.round(barW * easedU), 4);

  const miles = Math.round(easedU * 490);
  c.fillStyle = 'rgba(238, 246, 240, 0.92)'; c.font = '600 11px monospace';
  const subCaption = age < 7.8
    ? `Kepulauan Indonesia (Sabang — Merauke) · ${miles} / 490 mil laut`
    : `Memasuki Selat Bali menuju Gunung Agung & Pulau Bali · ${miles} / 490 mil laut`;
  c.fillText(subCaption, Math.round(width * 0.5), height - Math.max(8, Math.round(barH * 0.24)));

  c.restore();
}
