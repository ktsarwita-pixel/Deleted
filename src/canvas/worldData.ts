import { suakaStreamSpan } from './water';
import type { CollectibleItem, DialogueMessage, FireHotspot, SceneType } from '../types/gameTypes';
import type { Interaction, Point } from '../game/model';

export const HOUSE_SIZE = { width: 880, height: 620 };
/** Village + peat forest + the eastern Suaka Gambut sanctuary (widened 1960 -> 2680). */
export const VILLAGE_SIZE = { width: 2680, height: 1360 };
export const LOMBOK_SIZE = { width: 1440, height: 760 };
export const BALI_SIZE = { width: 1440, height: 760 };

export const INITIAL_COLLECTIBLES: CollectibleItem[] = [
  { id: 'savings', scene: 'house', x: 660, y: 356, name: 'Tabungan di meja', rupiahValue: 12000, collected: false, description: 'Tabungan Wira', iconType: 'celengan' },
  { id: 'wallet', scene: 'house', x: 204, y: 176, name: 'Dompet di lemari', rupiahValue: 10000, collected: false, description: 'Uang simpanan Wira', iconType: 'dompet' },
  { id: 'rattan', scene: 'village', x: 345, y: 390, name: 'Upah kerajinan rotan', rupiahValue: 8000, collected: false, description: 'Upah kerajinan Wira', iconType: 'rotan' },
  { id: 'aid', scene: 'village', x: 770, y: 295, name: 'Bantuan posko', rupiahValue: 12000, collected: false, description: 'Bantuan perlengkapan', iconType: 'bantuan' },
];

// 10 organically distributed Kalimantan peat-clearing hotspots across West Edge, Central Canal Basin & Deep Dipterocarp Forest
export const INITIAL_FIRE_HOTSPOTS: FireHotspot[] = [
  [1072, 206], [1024, 424], [1082, 684], [1234, 286], [1248, 566],
  [1484, 218], [1518, 742], [1658, 392], [1788, 254], [1776, 636],
].map(([x, y], i) => ({ id: `fire_${i + 1}`, x, y, intensity: 10, maxIntensity: 10, label: `Titik api ${i + 1}` }));

export const HOUSE_INTERACTIONS: Interaction[] = [
  { id: 'exit', kind: 'exit', x: 440, y: 530, stand: { x: 440, y: 518 }, radius: 62, label: 'Keluar rumah' },
  { id: 'savings', kind: 'collect', x: 660, y: 356, stand: { x: 574, y: 367 }, radius: 98, label: 'Ambil tabungan' },
  { id: 'wallet', kind: 'collect', x: 204, y: 176, stand: { x: 254, y: 207 }, radius: 76, label: 'Ambil dompet' },
  { id: 'radio', kind: 'radio', x: 638, y: 224, stand: { x: 628, y: 291 }, radius: 88, label: 'Dengarkan radio' },
  { id: 'window', kind: 'window', x: 454, y: 128, stand: { x: 454, y: 203 }, radius: 94, label: 'Lihat ke luar jendela' },
];

export const VILLAGE_INTERACTIONS: Interaction[] = [
  { id: 'home', kind: 'home', x: 210, y: 260, stand: { x: 210, y: 293 }, radius: 54, label: 'Masuk rumah' },
  { id: 'shop', kind: 'shop', x: 565, y: 230, stand: { x: 565, y: 281 }, radius: 93, label: 'Buka Warung Budi' },
  { id: 'lake', kind: 'lake', x: 442, y: 598, stand: { x: 442, y: 610 }, radius: 96, label: 'Timba air danau' },
  { id: 'canal', kind: 'lake', x: 1382, y: 500, stand: { x: 1382, y: 500 }, radius: 84, label: 'Timba air kanal sekat bakar' },
  { id: 'stream', kind: 'lake', x: 2276, y: 298, stand: { x: 2272, y: 298 }, radius: 88, label: 'Timba air sungai gambut' },
  { id: 'boat', kind: 'boat', x: 512, y: 1204, stand: { x: 444, y: 1204 }, radius: 118, label: 'Perahu ke Pulau Bali' },
  { id: 'chief', kind: 'chief', x: 825, y: 269, stand: { x: 825, y: 312 }, radius: 68, label: 'Bicara dengan Pak RT' },
];

export const BALI_INTERACTIONS: Interaction[] = [
  { id: 'bali_shop', kind: 'bali_shop', x: 880, y: 392, stand: { x: 880, y: 418 }, radius: 96, label: 'Posko Donasi Perbaikan Jalan' },
  { id: 'bali_road', kind: 'bali_road', x: 560, y: 478, stand: { x: 560, y: 462 }, radius: 94, label: 'Periksa jalan kota yang rusak' },
  { id: 'bali_boat', kind: 'bali_boat', x: 268, y: 176, stand: { x: 250, y: 196 }, radius: 98, label: 'Kembali berlayar ke Kalimantan' },
];

export const LOMBOK_INTERACTIONS: Interaction[] = [
  { id: 'lombok_boat', kind: 'lombok_boat', x: 270, y: 195, stand: { x: 270, y: 202 }, radius: 75, label: 'Berlayar kembali ke Bali' },
  { id:'lombok_shop', kind:'lombok_shop', x:770, y:393, stand:{x:770,y:393}, radius:65, label:'Jual stroberi di Strawberry Wira' },
  ...[180,450,750,1050,1270].map((x,i) => ({ id:`strawberry_${i}`, kind:'lombok_farm' as const, x, y:625, stand:{x,y:625}, radius:75, label:'Petik stroberi di kebun lama' })),
];

// Ground contact points shared by rendering and collision. Decorative canopies do not block walking.
export const BALI_DECORS: { kind: 'tree' | 'palm' | 'penjor' | 'bench' | 'wall' | 'planter' | 'stall'; x: number; y: number; size: number }[] = [
  ...([[138,358,1.05],[362,356,1],[678,362,1.08],[1012,360,1],[214,624,1.12],[642,636,1.06],[964,628,1.1]] as [number,number,number][]).map(([x,y,size]) => ({kind:'tree' as const,x,y,size})),
  ...([[60,376],[1374,374],[742,391],[1352,703]] as [number,number][]).map(([x,y]) => ({kind:'palm' as const,x,y,size:1})),
  ...([[751,390],[1240,390]] as [number,number][]).map(([x,y]) => ({kind:'penjor' as const,x,y,size:1})),
  ...([90,1260].map(x => ({kind:'bench' as const,x,y:401,size:28}))),
  // Continuous red-brick garden walls, with wide aligned entrances to each street and house path.
  ...([[54,348,92],[1260,350,128],[600,397,52],
       [62,600,208],[600,600,148],[820,600,98],[946,600,98],[1332,600,48],
       [62,746,240],[390,746,288],[760,746,288],[1144,746,240]] as [number,number,number][])
    .map(([x,y,size]) => ({kind:'wall' as const,x,y,size})),
  ...([[282,680],[586,710],[771,662],[930,670]] as [number,number][]).map(([x,y]) => ({kind:'planter' as const,x,y,size:22})),
  ...([[826,701],[1020,708]] as [number,number][]).map(([x,y]) => ({kind:'stall' as const,x,y,size:50})),
];

const BALI_OBSTACLES = [
  { x: 166, y: 268, w: 44, h: 42 },  // West Candi Bentar tower
  { x: 290, y: 268, w: 44, h: 42 },  // East Candi Bentar tower
  { x: 424, y: 274, w: 170, h: 128 },// West Balinese Bale
  { x: 798, y: 274, w: 164, h: 126 },// Posko Donasi Shop building
  { x: 1052, y: 268, w: 178, h: 132 },// Pura Meru courtyard
  { x: 390, y: 564, w: 172, h: 116 },
  { x: 1140, y: 564, w: 172, h: 116 },
];

export const CUTSCENE: { camera: Point; zoom?: number; dialogue: DialogueMessage }[] = [
  { camera: { x: 240, y: 296 }, zoom: 1.12, dialogue: { speaker: 'Wira', role: 'Warga Desa Rantau', portrait: 'wira', text: 'Uhuk... Asapnya tebal sekali. Apa yang terjadi di luar rumah?' } },
  { camera: { x: 610, y: 262 }, zoom: 1.08, dialogue: { speaker: 'Pak Budi', role: 'Pemilik warung', portrait: 'budi', text: 'Ambil perlengkapan di warungku, Wira! Ember air Rp 12.000,00, dan ada ember besar serta sepatu baru untuk mempercepat langkahmu.' } },
  { camera: { x: 1240, y: 420 }, zoom: 0.98, dialogue: { speaker: 'Pak RT Daman', role: 'Ketua RT', portrait: 'pak_rt', text: 'Ada karhutla di hutan gambut! Timba air di danau, kanal sekat bakar, atau aliran Suaka Gambut di timur untuk memadamkan semua titik api.' } },
  { camera: { x: 2180, y: 342 }, zoom: 0.96, dialogue: { speaker: 'Wira', role: 'Warga Desa Rantau', portrait: 'wira', text: 'Suaka Gambut di timur harus kita jaga! Setelah 100% api padam, aku juga bisa mengunjungi dermaga laut selatan menuju Pulau Bali.' } },
];

const HOUSE_OBSTACLES = [
  { x: 134, y: 212, w: 117, h: 159 },
  { x: 580, y: 203, w: 153, h: 66 },
  { x: 604, y: 335, w: 120, h: 74 },
  { x: 133, y: 424, w: 64, h: 67 },
  { x: 654, y: 464, w: 87, h: 43 },
];

const VILLAGE_OBSTACLES = [
  { x: 112, y: 80, w: 196, h: 175 },
  { x: 459, y: 90, w: 207, h: 154 },
  { x: 752, y: 145, w: 144, h: 101 },
  // solid yard decoration: fences, well, cart, coop, bicycle, lakeside bench & ranger equipment rack
  { x: 38, y: 286, w: 126, h: 22 },
  { x: 688, y: 440, w: 114, h: 20 },
  { x: 350, y: 398, w: 44, h: 40 },
  { x: 680, y: 376, w: 52, h: 28 },
  { x: 80, y: 340, w: 50, h: 34 },
  { x: 890, y: 232, w: 40, h: 22 },
  { x: 944, y: 214, w: 46, h: 24 }, // ranger karhutla tool rack
  { x: 268, y: 486, w: 60, h: 15 }, // northern lakeside kayu ulin bench
  { x: 252, y: 798, w: 60, h: 16 }, // southern lakeside kayu ulin bench
  { x: 704, y: 618, w: 76, h: 36 }, // saung tepi danau lakeside pavilion
  // --- Suaka Gambut sanctuary & Southern Harbor Buildings ---
  { x: 2044, y: 794, w: 138, h: 28 }, // fallen dipterocarp nurse giant south of the sanctuary loop
  { x: 1974, y: 204, w: 124, h: 90 }, // Balai Jaga Suaka Gambut (left sanctuary entrance station)
  { x: 2416, y: 560, w: 126, h: 88 }, // Stasiun Riset & Konservasi Gambut (east sanctuary research lodge)
  { x: 2592, y: 298, w: 58, h: 30 },  // granite outcrop at the far eastern rim (clear of watchtower loop)
  { x: 2178, y: 512, w: 34, h: 26 },  // carved patrol marker stones beside west-bank boardwalk
  { x: 2598, y: 726, w: 52, h: 28 },  // mossy boulder on the far bank of the trail
  { x: 2438, y: 142, w: 92, h: 54 },  // Menara Pantau Suaka (architectural Kalimantan fire-watch tower)
  { x: 256, y: 938, w: 112, h: 68 },  // Paviliun Dermaga Nusantara (harbor ticket house)
  { x: 154, y: 876, w: 56, h: 30 },   // southern homestead lumbung padi granary
];

export interface PathRibbon {
  points: [number, number][];
  halfWidth: number;
  forest?: boolean;
}

// Single source of truth for the unified continuous path network across the full 2680x1020 world!
export const UNIFIED_PATH_RIBBONS: PathRibbon[] = [
  // 1) Continuous Village Lakeside, Saung Artisan Terrace & Kebun Warga Loop (West Main Road <-> South Shore <-> East Saung <-> Pier Road)
  {
    halfWidth: 13,
    points: [
      [212, 334], [196, 396], [164, 468], [144, 556], [142, 650],
      [154, 748], [196, 816], [260, 834], [370, 836], [486, 834],
      [596, 832], [696, 820], [776, 774], [806, 696], [806, 598],
      [778, 512], [694, 480], [596, 474], [512, 472], [450, 470],
    ],
  },
  // Courtyard branch into Saung Tepi Danau
  {
    halfWidth: 10,
    points: [[806, 668], [774, 670], [742, 666]],
  },
  // Courtyard branch into Southern Lumbung Padi threshing yard
  {
    halfWidth: 10,
    points: [[218, 824], [204, 858], [184, 868]],
  },
  // 2) Continuous South Kebun <-> West Peat Basin Connector (links Village Loop straight into the Forest Trunk!)
  {
    halfWidth: 12,
    forest: true,
    points: [
      [696, 820], [792, 824], [878, 820], [952, 818], [1026, 796],
      [1024, 704], [1046, 616], [1070, 540], [1076, 462], [1068, 382], [1062, 316],
    ],
  },
  // 3) Main Kalimantan Ranger Trunk (East Village Road -> West Peat Basin -> Kanal Sekat Bakar Bridge)
  {
    halfWidth: 14,
    forest: true,
    points: [
      [964, 315], [1012, 310], [1062, 316], [1120, 336], [1184, 352],
      [1236, 386], [1284, 444], [1320, 492], [1346, 500],
    ],
  },
  // 4) Continuous Central Dipterocarp -> Suaka Gambut Stream Bridge Main Road (wide, smooth, zero gap!)
  {
    halfWidth: 15,
    forest: true,
    points: [
      [1418, 500], [1462, 490], [1506, 446], [1548, 410], [1614, 386],
      [1668, 336], [1724, 304], [1788, 316], [1846, 346], [1918, 350],
      [2036, 350], [2132, 352], [2208, 352], [2266, 352],
    ],
  },
  // 5) Continuous East Suaka Gambut Conservation Loop (East Patrol Bridge -> Arboretum -> Stasiun Riset Plaza -> South Bridge!)
  {
    halfWidth: 14.5,
    forest: true,
    points: [
      [2334, 352], [2388, 354], [2454, 366], [2526, 388], [2572, 434],
      [2588, 508], [2588, 592], [2568, 668], [2512, 704], [2436, 728], [2376, 740], [2336, 742],
    ],
  },
  // 6) Continuous Southeast Peat Hollow Loop (rejoins Suaka Main Road smoothly at 1846,346 — zero dead-end!)
  {
    halfWidth: 12.5,
    forest: true,
    points: [
      [1454, 496], [1480, 552], [1502, 622], [1532, 684], [1596, 698],
      [1672, 668], [1736, 608], [1804, 536], [1830, 438], [1846, 346],
    ],
  },
  // 7) Suaka Gambut Stream Scooping-Bay Spur (connects road directly onto the timber dock ramp at 2231,314!)
  {
    halfWidth: 12,
    forest: true,
    points: [[2208, 352], [2224, 334], [2231, 314]],
  },
  // 8) Suaka Gambut West-Bank Loop Road (links Balai Jaga Junction -> Raised Peat Boardwalks -> Southern Conservation Bridge!)
  {
    halfWidth: 14,
    forest: true,
    points: [
      [2036, 350], [2068, 426], [2114, 508], [2138, 590],
      [2162, 668], [2208, 724], [2264, 742],
    ],
  },
  // 9) Suaka Gambut Northern Menara Pantau Scenic Loop (sweeps smoothly up from East Bridge, across the cobblestone watchtower plaza, and back down the eastern ridge — zero dead-end!)
  {
    halfWidth: 14,
    forest: true,
    points: [
      [2382, 354], [2390, 308], [2412, 262], [2446, 236], [2484, 232],
      [2522, 238], [2550, 268], [2558, 318], [2546, 364], [2526, 388],
    ],
  },
  // 10) Southern Harbor Road (branches off South Lakeside Loop -> Paviliun Dermaga -> Ocean Harbor Pier!)
  {
    halfWidth: 15.5,
    points: [
      [420, 836], [420, 896], [420, 962], [420, 1026], [420, 1080],
    ],
  },
  // 11) Scenic Golden Beach Promenade & Paviliun Dermaga Courtyard Link
  {
    halfWidth: 12.5,
    points: [
      [226, 1044], [312, 1046], [420, 1054], [526, 1052], [624, 1042],
    ],
  },
];

export function sampleSplinePoints(pts: [number, number][], step = 2.2): [number, number][] {
  if (pts.length < 2) return pts.slice();
  const out: [number, number][] = [];
  const ext: [number, number][] = [pts[0], ...pts, pts[pts.length - 1]];
  for (let i = 1; i < ext.length - 2; i++) {
    const p0 = ext[i - 1], p1 = ext[i], p2 = ext[i + 1], p3 = ext[i + 2];
    const seg = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
    const n = Math.max(2, Math.ceil(seg / step));
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      const x = 0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
      const y = 0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
      out.push([x, y]);
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

let cachedTrailFlat: Float32Array | null = null;
export function isOnUnifiedPath(x: number, y: number, pad = 10): boolean {
  if (!cachedTrailFlat) {
    const tmp: number[] = [];
    for (const r of UNIFIED_PATH_RIBBONS) {
      const pts = sampleSplinePoints(r.points, 6);
      for (let i = 0; i < pts.length; i++) tmp.push(pts[i][0], pts[i][1], r.halfWidth);
    }
    cachedTrailFlat = new Float32Array(tmp);
  }
  const arr = cachedTrailFlat;
  for (let i = 0, n = arr.length; i < n; i += 3) {
    const lim = arr[i + 2] + pad;
    const dx = x - arr[i];
    if (dx > lim || dx < -lim) continue;
    const dy = (y - arr[i + 1]) * 1.25;
    if (dx * dx + dy * dy < lim * lim) return true;
  }
  return false;
}

export function canStand(scene: SceneType, x: number, y: number): boolean {
  if (scene === 'lombok') {
    if (x < 56 || x > 1384 || y < 126 || y > 712 || (y < 228 && !(x >= 238 && x <= 302))) return false;
    for (let bx = 70; bx < 1440; bx += 210) if (x > bx - 12 && x < bx + 152 && y > 344 && y < 377) return false;
    return true;
  }
  if (scene === 'bali') {
    if (x < 56 || x > BALI_SIZE.width - 56 || y < 126 || y > BALI_SIZE.height - 48) return false;
    // Bali Sea northern water (only wooden Pelabuhan Singaraja pier x=220..280 is walkable north of beach y=214!)
    if (y < 214 && !((x >= 222 && x <= 278 && y >= 132) || (x >= 1070 && x <= 1132 && y >= 132))) return false;
    for (let i = 0; i < BALI_OBSTACLES.length; i++) {
      const r = BALI_OBSTACLES[i];
      if (x > r.x - 8 && x < r.x + r.w + 8 && y > r.y && y < r.y + r.h + 8) return false;
    }
    for (const d of BALI_DECORS) {
      // Small footprints leave the canopy walkable and keep paths open.
      const left = d.kind === 'tree' ? d.x - 11 : d.kind === 'palm' ? d.x - 7 : d.kind === 'penjor' ? d.x - 3 : d.x - 2;
      const right = d.kind === 'tree' ? d.x + 11 : d.kind === 'palm' ? d.x + 7 : d.kind === 'penjor' ? d.x + 3 : d.x + d.size + 2;
      const depth = d.kind === 'tree' || d.kind === 'palm' ? 10 : d.kind === 'penjor' ? 5 : 9;
      if (x > left - 6 && x < right + 6 && y > d.y - depth && y < d.y + 6) return false;
    }
    return true;
  }
  if (scene === 'house') {
    if (x < 129 || x > 751 || y < 194 || y > 523) return false;
    for (let i = 0; i < HOUSE_OBSTACLES.length; i++) {
      const r = HOUSE_OBSTACLES[i];
      if (x > r.x - 9 && x < r.x + r.w + 9 && y > r.y - 5 && y < r.y + r.h + 7) return false;
    }
    return true;
  }
  if (x < 34 || x > VILLAGE_SIZE.width - 38 || y < 68 || y > 1324) return false;
  // Forest & Suaka southern mangrove/cliff treeline east of the coastal beach (x >= 1040)
  if (x >= 1040 && y > 982) return false;
  // Southern Ocean open water (sandy beach walkable down to y=1104; Ocean Harbor Pier walkable out to y=1228!)
  if (y > 1104 && !(x >= 394 && x <= 446 && y <= 1228)) return false;
  // Danau Rantau open water (pier walkable)
  if (x > 174 && x < 684 && y > 532 && y < 766 && !(x > 418 && x < 467 && y < 625)) return false;
  // Forest Sekat Bakar peat canal (ironwood footbridge at y=476..524 walkable!)
  if (x > 1344 && x < 1420 && y > 388 && y < 626 && !(y >= 476 && y <= 524)) return false;
  // Suaka Gambut river & flared coastal estuary all the way into the Southern Ocean (y=118..1112)!
  if (y > 118 && y <= 1112) {
    const [sx0, sx1] = suakaStreamSpan(y);
    if (x > sx0 - 12 && x < sx1 + 12 && !(
      (y >= 326 && y <= 378) ||
      (x <= 2282 && y >= 285 && y <= 312) ||
      (y >= 726 && y <= 758)
    )) return false;
  }
  for (let i = 0; i < VILLAGE_OBSTACLES.length; i++) {
    const r = VILLAGE_OBSTACLES[i];
    if (x > r.x - 8 && x < r.x + r.w + 8 && y > r.y && y < r.y + r.h + 10) return false;
  }
  return true;
}
