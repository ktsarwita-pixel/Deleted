export const VOYAGE_DURATION = 13.5;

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
  // Realistic cast-off: 0..0.35s untie & unfurl sail, 0.25..2.35s smooth acceleration + gentle bow lift over harbor swell!
  const sailOpen = Math.min(1, voyageAge / 0.55);
  const u = Math.max(0, Math.min(1, (voyageAge - 0.22) / 2.05));
  const ease = u * u * (2.35 - 1.35 * u);
  const pitch = Math.sin(u * Math.PI * 2.2) * (1 - u * 0.45) * 2.2;
  return {
    dx: Math.round(ease * 158),
    dy: Math.round(ease * 64),
    pitch,
    sailOpen,
    phase: Math.min(1, voyageAge / 2.25),
  };
}

const MAP_W = 1024, MAP_H = 512;
let cachedMap: HTMLCanvasElement | null = null;
let cachedBoatFrames: HTMLCanvasElement[] | null = null;
let cachedCompass: HTMLCanvasElement | null = null;

// Accurate Mercator-like equirectangular Nusantara projection:
// lon: 94.2°E .. 141.8°E -> x = 20 .. 1004
// lat:  6.8°N .. 11.4°S  -> y = 22 .. 490
const P = (lon: number, lat: number): [number, number] => [
  Math.round(20 + ((lon - 94.2) / 47.6) * 984),
  Math.round(22 + ((6.8 - lat) / 18.2) * 468),
];

// Exact geographic coordinates:
// Desa Rantau / Banjarmasin-Martapura coast (114.55°E, 3.55°S)
// Pulau Bali — Pelabuhan Benoa / Sanur (115.23°E, 8.70°S)
const [KAL_X, KAL_Y] = P(114.55, -3.55);
const [BALI_X, BALI_Y] = P(115.23, -8.70);
const KALIMANTAN_PT = { x: KAL_X, y: KAL_Y };
const BALI_PT = { x: BALI_X, y: BALI_Y };

// Pre-baked arc-length parameterized maritime route LUT (256 samples -> O(1) lookup, constant boat speed, clears Madura & East Java cleanly through Selat Bali / Utara Bali into Sanur-Benoa!)
const ROUTE_N = 256;
const routeX = new Float32Array(ROUTE_N);
const routeY = new Float32Array(ROUTE_N);
const routeAngle = new Float32Array(ROUTE_N);

{
  // Waypoints in (lon, lat): South Kalimantan -> Laut Jawa -> East of Madura / Selat Sapudi -> North-East Bali (Amed/Karangasem) -> Selat Badung / Benoa!
  const wp: [number, number][] = [
    P(114.55, -3.55), // South Kalimantan harbor
    P(114.85, -4.65), // Java Sea south of Tanjung Selatan
    P(115.35, -5.95), // Open Laut Jawa (east of Karimunjawa/Bawean)
    P(115.55, -7.15), // Clearing East Madura / Kangean channel
    P(115.78, -7.95), // Approaching Bali Sea (north of Karangasem)
    P(115.86, -8.45), // Rounding eastern tip of Bali (Amed / Selat Lombok west edge)
    P(115.52, -8.72), // Nusa Penida / Selat Badung turquoise channel
    P(115.23, -8.70), // Benoa / Sanur Bali arrival pier!
  ];
  // Catmull-Rom spline densely sampled at 1024 pts, then re-sampled by cumulative arc-length into 256 uniform-distance points!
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

// High-accuracy real-geography Indonesian Archipelago coastlines in (lon, lat) degrees!
const GEO_ISLANDS: { pts: [number, number][]; muted?: boolean }[] = [
  // Sumatera (Aceh Besar -> Lhokseumawe -> Medan/Belawan -> Dumai -> Riau -> Jambi -> Sungsang/Banyuasin -> Lampung/Bakauheni -> Teluk Semangka -> Krui -> Bengkulu -> Padang -> Airbangis -> Sibolga -> Singkil -> Meulaboh -> Banda Aceh)
  { pts: [[95.22,5.58],[95.95,5.48],[97.15,5.18],[97.95,4.42],[98.68,3.78],[99.55,3.22],[100.55,2.25],[101.45,2.12],[102.15,1.48],[103.05,1.02],[103.58,0.42],[103.75,-0.35],[104.45,-1.05],[104.92,-2.05],[105.62,-2.58],[105.92,-3.35],[105.85,-4.55],[105.88,-5.82],[105.45,-5.92],[105.12,-5.52],[104.65,-5.78],[103.92,-5.18],[102.85,-4.35],[102.22,-3.78],[101.18,-2.55],[100.38,-1.02],[99.85,-0.35],[99.12,0.28],[98.78,1.58],[98.02,2.15],[97.35,2.65],[96.52,3.75],[95.58,4.68]] },
  { pts: [[95.05,5.82],[95.38,5.90],[95.36,5.74],[95.06,5.75]] }, // Pulau Weh (Sabang)
  { pts: [[95.80,2.92],[96.48,2.55],[96.36,2.32],[95.72,2.68]] }, // Simeulue
  { pts: [[97.08,1.56],[97.86,1.12],[97.82,0.58],[97.18,0.96]] }, // Nias
  { pts: [[98.58,-0.98],[99.26,-1.68],[99.02,-1.96],[98.42,-1.28]] }, // Siberut
  { pts: [[99.52,-2.05],[100.35,-3.18],[100.05,-3.46],[99.32,-2.35]] }, // Sipora & Pagai
  { pts: [[103.85,1.15],[104.68,1.15],[104.62,0.78],[103.88,0.82]] }, // Batam & Bintan
  { pts: [[104.22,0.02],[104.72,-0.15],[104.65,-0.52],[104.18,-0.36]] }, // Lingga & Singkep
  { pts: [[102.08,1.52],[102.62,1.42],[102.58,1.02],[102.05,1.12]] }, // Bengkalis & Rupat
  { pts: [[106.15,3.95],[106.45,3.95],[106.42,3.68],[106.14,3.68]] }, // Anambas
  { pts: [[108.05,4.15],[108.42,4.12],[108.38,3.72],[108.02,3.76]] }, // Natuna Besar
  { pts: [[105.12,-1.55],[106.12,-1.72],[106.25,-2.15],[106.72,-2.58],[106.58,-3.08],[105.92,-2.95],[105.78,-2.42],[105.16,-2.08]] }, // Bangka
  { pts: [[107.52,-2.58],[108.28,-2.68],[108.22,-3.26],[107.54,-3.18]] }, // Belitung

  // Kalimantan (Authentic Indonesian Kalimantan + Tanjung Datu -> Sambas -> Pontianak -> Sukadana -> Ketapang -> Tanjung Puting -> Teluk Sampit -> Sebangau -> Tanjung Selatan (Desa Rantau/Pelaihari) -> Pulau Laut/Kotabaru -> Balikpapan -> Delta Mahakam -> Semenanjung Mangkalihat -> Berau/Derawan -> Tarakan/Nunukan -> Kapuas Hulu/Malinau border)
  { pts: [[109.64,2.06],[110.45,1.62],[111.42,1.42],[112.45,1.48],[113.62,1.52],[114.65,2.45],[115.62,3.55],[116.52,4.32],[117.75,4.18],[117.92,3.45],[117.55,2.78],[117.92,2.15],[118.98,1.02],[118.65,0.72],[117.65,0.52],[117.58,-0.55],[117.22,-1.18],[116.65,-1.52],[116.52,-2.32],[116.28,-3.15],[116.02,-3.65],[115.32,-3.82],[114.68,-4.16],[114.42,-3.72],[114.45,-3.38],[113.55,-3.32],[112.62,-3.38],[111.78,-3.52],[111.42,-2.92],[110.68,-3.02],[110.12,-2.88],[109.95,-1.78],[109.28,-0.65],[108.92,0.42],[108.88,1.35]] },
  { pts: [[116.05,-3.22],[116.36,-3.26],[116.32,-3.98],[116.02,-3.92]] }, // Pulau Laut (Kotabaru)

  // Jawa (Ujung Kulon -> Teluk Banten -> Teluk Jakarta -> Tanjung Indramayu -> Cirebon -> Tegal -> Gunung Muria -> Rembang -> Surabaya -> Selat Madura -> Probolinggo -> Situbondo -> Banyuwangi -> Semenanjung Blambangan -> Jember -> Malang -> Pacitan -> Pantai Parangtritis -> Cilacap/Nusakambangan -> Pangandaran -> Pelabuhan Ratu)
  { pts: [[105.20,-6.78],[105.58,-6.48],[106.02,-5.96],[106.82,-6.08],[107.78,-6.18],[108.42,-6.32],[108.62,-6.72],[109.68,-6.85],[110.42,-6.92],[110.88,-6.42],[111.42,-6.68],[112.18,-6.88],[112.72,-7.18],[113.32,-7.72],[114.08,-7.70],[114.45,-8.08],[114.56,-8.72],[114.12,-8.62],[113.38,-8.38],[112.42,-8.42],[111.12,-8.24],[110.28,-8.02],[109.02,-7.74],[108.68,-7.72],[107.68,-7.72],[106.52,-7.42],[106.42,-7.02],[105.42,-6.98]] },
  { pts: [[112.68,-6.92],[113.48,-6.88],[114.12,-6.96],[114.05,-7.22],[113.25,-7.22],[112.70,-7.14]] }, // Pulau Madura
  { pts: [[112.62,-5.74],[112.76,-5.74],[112.76,-5.86],[112.62,-5.86]] }, // Pulau Bawean
  { pts: [[110.35,-5.80],[110.62,-5.80],[110.62,-5.92],[110.35,-5.92]] }, // Karimunjawa
  { pts: [[115.22,-6.82],[115.58,-6.84],[115.56,-7.02],[115.22,-7.00]] }, // Kepulauan Kangean

  // Pulau Bali (Authentic diamond + Bukit Badung peninsula silhouette: Gilimanuk -> Singaraja -> Tejakula -> Amed -> Candidasa -> Padangbai -> Sanur -> Benoa -> Uluwatu/Bukit -> Tanah Lot -> Negara!)
  { pts: [[114.43,-8.10],[114.82,-8.16],[115.12,-8.06],[115.42,-8.18],[115.71,-8.36],[115.58,-8.52],[115.32,-8.64],[115.24,-8.74],[115.24,-8.86],[115.08,-8.85],[115.14,-8.73],[115.02,-8.60],[114.72,-8.44],[114.48,-8.28]] },
  { pts: [[115.44,-8.67],[115.63,-8.71],[115.60,-8.82],[115.43,-8.78]] }, // Nusa Penida & Lembongan

  // Nusa Tenggara Barat & Timur
  { pts: [[115.84,-8.34],[116.18,-8.22],[116.68,-8.38],[116.64,-8.88],[116.02,-8.90],[115.85,-8.74]] }, // Lombok
  { pts: [[116.76,-8.42],[117.42,-8.42],[117.75,-8.12],[118.12,-8.12],[118.32,-8.42],[119.04,-8.44],[119.06,-8.82],[118.25,-8.86],[117.22,-9.04],[116.76,-8.86]] }, // Sumbawa + Gunung Tambora peninsula
  { pts: [[119.38,-8.52],[119.65,-8.55],[119.60,-8.76],[119.36,-8.72]] }, // Komodo & Rinca
  { pts: [[119.78,-8.48],[120.58,-8.36],[121.48,-8.45],[122.25,-8.26],[123.02,-8.24],[123.04,-8.60],[122.18,-8.74],[121.18,-8.88],[120.25,-8.82],[119.80,-8.74]] }, // Flores
  { pts: [[123.14,-8.24],[123.62,-8.22],[123.60,-8.52],[123.14,-8.50]] }, // Solor & Lembata
  { pts: [[124.02,-8.18],[125.12,-8.15],[125.10,-8.46],[124.02,-8.48]] }, // Pantar & Alor
  { pts: [[118.96,-9.36],[119.82,-9.42],[120.78,-9.95],[120.65,-10.35],[119.72,-10.22],[119.02,-9.76]] }, // Sumba
  { pts: [[121.72,-10.45],[122.02,-10.48],[121.98,-10.65],[121.70,-10.62]] }, // Sabu
  { pts: [[122.88,-10.62],[123.42,-10.50],[123.38,-10.88],[122.85,-10.92]] }, // Rote
  { pts: [[123.45,-10.18],[124.35,-9.58],[125.18,-9.18],[125.22,-9.55],[124.55,-10.18],[123.60,-10.38]] }, // Timor Barat (NTT)

  // Sulawesi (Crisp 4-peninsula K-shape: Minahasa/Gorontalo north arm, Balantak east arm, Kendari SE arm, Makassar/Toraja south arm + Togian + Banggai + Buton/Muna + Selayar + Sangihe/Talaud)
  { pts: [[119.65,0.25],[120.05,0.85],[120.95,1.22],[122.35,1.02],[123.75,0.92],[124.85,1.45],[125.22,1.65],[125.25,1.25],[124.55,0.68],[123.25,0.42],[121.85,0.45],[120.52,0.32],[120.28,-0.55],[120.25,-1.35],[119.48,-1.35],[119.58,-0.55]] }, // North arm (Minahasa - Gorontalo - Palu neck)
  { pts: [[119.55,-0.78],[120.22,-1.18],[121.25,-1.28],[122.45,-0.78],[123.48,-0.72],[123.52,-1.12],[122.35,-1.52],[121.55,-1.95],[121.75,-2.85],[122.38,-3.55],[122.85,-4.15],[122.35,-4.52],[121.52,-4.08],[121.22,-3.25],[120.75,-2.68],[120.35,-3.12],[120.48,-4.55],[120.38,-5.58],[119.42,-5.55],[119.52,-4.45],[119.48,-3.48],[118.85,-3.42],[118.78,-2.52],[119.22,-1.55]] }, // Central + East + SE + South arms
  { pts: [[121.65,-0.32],[122.25,-0.32],[122.22,-0.55],[121.65,-0.55]] }, // Kepulauan Togian
  { pts: [[122.85,-1.22],[123.58,-1.32],[123.52,-1.78],[122.82,-1.68]] }, // Peleng & Banggai
  { pts: [[122.38,-4.58],[122.82,-4.62],[122.78,-5.38],[122.36,-5.32]] }, // Pulau Muna
  { pts: [[122.86,-4.48],[123.28,-4.52],[123.15,-5.56],[122.82,-5.48]] }, // Pulau Buton
  { pts: [[120.42,-5.82],[120.58,-5.82],[120.56,-6.52],[120.40,-6.52]] }, // Kepulauan Selayar
  { pts: [[125.42,3.38],[125.68,3.38],[125.68,3.78],[125.42,3.75]] }, // Sangihe
  { pts: [[126.65,4.05],[126.92,4.05],[126.90,4.45],[126.65,4.42]] }, // Talaud

  // Kepulauan Maluku (Halmahera K-shape, Morotai, Ternate/Tidore, Bacan, Obi, Sula, Buru, Seram, Ambon, Banda, Kei, Aru, Tanimbar, Wetar)
  { pts: [[128.25,2.05],[128.62,2.48],[128.68,2.02],[128.28,1.98]] }, // Morotai
  { pts: [[127.52,1.65],[127.98,2.18],[128.05,1.45],[128.72,1.52],[128.68,1.02],[128.02,0.78],[128.68,0.22],[128.75,-0.15],[128.18,0.18],[127.95,-0.12],[128.22,-0.82],[127.85,-0.85],[127.62,-0.15],[127.42,0.85]] }, // Halmahera 4-arm K-silhouette!
  { pts: [[127.32,0.75],[127.48,0.75],[127.48,0.58],[127.32,0.58]] }, // Ternate & Tidore
  { pts: [[127.35,-0.45],[127.82,-0.52],[127.78,-0.82],[127.35,-0.75]] }, // Bacan
  { pts: [[127.42,-1.42],[128.18,-1.45],[128.15,-1.75],[127.42,-1.72]] }, // Obi
  { pts: [[124.45,-1.78],[126.05,-1.85],[126.02,-2.12],[124.45,-2.05]] }, // Kepulauan Sula (Taliabu & Mangole)
  { pts: [[126.02,-3.08],[127.18,-3.12],[127.18,-3.82],[126.02,-3.76]] }, // Pulau Buru
  { pts: [[127.82,-2.82],[129.35,-2.85],[130.82,-3.18],[130.75,-3.82],[129.15,-3.48],[127.82,-3.42]] }, // Pulau Seram
  { pts: [[127.92,-3.58],[128.35,-3.58],[128.35,-3.78],[127.92,-3.78]] }, // Ambon & Lease
  { pts: [[125.92,-7.62],[126.82,-7.58],[126.80,-7.92],[125.92,-7.92]] }, // Pulau Wetar
  { pts: [[131.02,-7.18],[131.72,-7.38],[131.42,-8.22],[130.82,-7.92]] }, // Kepulauan Tanimbar (Yamdena)
  { pts: [[132.62,-5.38],[133.12,-5.48],[133.05,-6.12],[132.60,-6.02]] }, // Kepulauan Kei
  { pts: [[134.18,-5.38],[134.82,-5.48],[134.72,-6.92],[134.12,-6.72]] }, // Kepulauan Aru

  // Papua (Raja Ampat, Kepala Burung / Vogelkop, Teluk Bintuni, Semenanjung Bomberai, Biak, Yapen, Teluk Cenderawasih, Pegunungan Jayawijaya, Pulau Yos Sudarso, Merauke!)
  { pts: [[130.32,-0.05],[131.28,-0.08],[131.22,-0.38],[130.32,-0.35]] }, // Waigeo (Raja Ampat)
  { pts: [[129.78,-1.78],[130.48,-1.78],[130.44,-2.08],[129.78,-2.08]] }, // Misool
  { pts: [[135.68,-0.88],[136.38,-0.98],[136.32,-1.28],[135.68,-1.18]] }, // Biak & Supiori
  { pts: [[135.42,-1.68],[136.88,-1.68],[136.88,-1.88],[135.42,-1.88]] }, // Yapen
  { pts: [[137.65,-7.65],[138.48,-7.68],[138.42,-8.42],[137.62,-8.35]] }, // Pulau Yos Sudarso (Dolak)
  { pts: [[130.95,-0.88],[132.42,-0.38],[134.08,-0.88],[134.45,-1.85],[134.85,-2.75],[135.42,-3.18],[136.35,-2.25],[137.95,-1.65],[139.45,-2.05],[140.98,-2.58],[141.02,-9.12],[140.18,-8.52],[138.92,-8.28],[138.52,-7.62],[137.55,-5.35],[136.15,-4.75],[134.85,-4.22],[133.42,-4.02],[132.25,-3.42],[132.55,-2.85],[133.85,-2.85],[133.92,-2.32],[132.18,-2.22],[131.22,-1.55]] },

  // Neighboring Context (Muted Slate-Olive so Indonesian sovereignty stands out unmistakably!)
  { pts: [[100.1,6.6],[102.2,6.1],[103.5,4.2],[104.2,1.35],[103.4,1.3],[101.4,2.9],[100.0,5.3]], muted: true }, // Semenanjung Malaya
  { pts: [[109.64,2.06],[111.35,2.75],[113.15,3.35],[114.95,4.85],[116.05,5.95],[117.25,6.85],[118.95,5.35],[118.25,4.55],[117.75,4.18],[116.52,4.32],[115.62,3.55],[114.65,2.45],[113.62,1.52],[112.45,1.48],[111.42,1.42],[110.45,1.62]], muted: true }, // Sarawak, Brunei & Sabah
  { pts: [[125.18,-9.18],[126.45,-8.55],[127.32,-8.38],[127.34,-8.72],[126.15,-9.32],[125.22,-9.55]], muted: true }, // Timor-Leste
  { pts: [[141.00,-2.58],[141.80,-2.80],[141.80,-9.25],[141.02,-9.12]], muted: true }, // PNG border strip
  { pts: [[129.8,-11.2],[132.8,-11.1],[136.6,-11.4],[136.6,-12.2],[129.2,-12.2]], muted: true }, // North Australia tip
];

// Real Indonesian Mountain Chains & Volcanic Arcs in (lon0, lat0, lon1, lat1, heightWeight)
const RIDGES: [number, number, number, number, number][] = [
  [96.0, 4.8, 100.4, -0.4, 1.12],   // Bukit Barisan Utara (Leuser - Toba - Singgalang)
  [100.4, -0.4, 104.8, -5.2, 1.10], // Bukit Barisan Selatan (Kerinci - Dempo - Seminung)
  [112.0, 0.8, 116.2, 3.1, 0.98],   // Pegunungan Kapuas Hulu - Muller - Iran (Kalimantan)
  [115.0, -3.6, 115.9, -1.9, 0.88], // Pegunungan Meratus (Kalimantan Selatan)
  [106.7, -6.7, 110.4, -7.5, 1.05], // West-Central Java Volcanoes (Gede - Slamet - Merapi)
  [110.4, -7.5, 114.2, -8.1, 1.12], // East Java Volcanoes (Lawu - Semeru - Bromo - Ijen)
  [115.08, -8.28, 115.54, -8.34, 1.28], // Pulau Bali Sacred Spine (Batukaru - Batur - Gunung Agung!)
  [116.42, -8.40, 118.02, -8.25, 1.14], // Gunung Rinjani & Gunung Tambora
  [119.9, -8.58, 122.9, -8.42, 1.02],   // Flores Volcanic Arc (Inerie - Kelimutu)
  [119.7, -0.9, 120.2, -3.4, 1.06],     // Sulawesi Quarles & Latimojong (Rantemario)
  [121.2, 0.6, 124.8, 1.3, 0.90],       // Minahasa - Klabat - Soputan
  [128.2, -3.1, 130.2, -3.3, 0.96],     // Gunung Binaiya (Seram)
  [136.2, -3.8, 140.4, -4.6, 1.16],     // Pegunungan Maoke - Jayawijaya
  [137.0, -4.02, 137.9, -4.18, 0.42],   // Puncak Jaya & Puncak Trikora glacier summits
];

// Iconic Nusantara Volcano Summits (lon, lat) for crisp pixel crater/cone highlights
const VOLCANOES: [number, number][] = [
  [101.26, -1.70], // Kerinci
  [105.42, -6.10], // Krakatau
  [110.44, -7.54], // Merapi
  [112.92, -8.11], // Semeru
  [115.51, -8.34], // Gunung Agung (Bali)
  [116.46, -8.41], // Rinjani (Lombok)
  [118.00, -8.25], // Tambora (Sumbawa)
  [127.33, 0.79],  // Gamalama (Ternate)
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

// Fast 2-octave value noise (33% fewer hash ops than 3-octave while preserving crisp pixel relief!)
function fbmFast(x: number, y: number): number {
  return vnoise(x * 0.095, y * 0.095) * 0.68 + vnoise(x * 0.26, y * 0.26) * 0.32;
}

function subdivideCoast(pts: [number, number][]): Poly {
  const proj = pts.map(([lon, lat]) => P(lon, lat));
  const out: Poly = [];
  for (let i = 0; i < proj.length; i++) {
    const [x0, y0] = proj[i], [x1, y1] = proj[(i + 1) % proj.length];
    const segLen = Math.hypot(x1 - x0, y1 - y0);
    const steps = Math.max(1, Math.min(7, Math.round(segLen / 8)));
    const nx = -(y1 - y0) / (segLen + 1e-5), ny = (x1 - x0) / (segLen + 1e-5);
    for (let s = 0; s < steps; s++) {
      const u = s / steps;
      const j = s === 0 ? 0 : (h2i(x0 * 7 + s * 13, y0 * 11 + i * 17) - 0.5) * Math.min(2.6, segLen * 0.12);
      out.push([x0 + (x1 - x0) * u + nx * j, y0 + (y1 - y0) * u + ny * j]);
    }
  }
  return out;
}

// Ultra-fast scanline row-intersection rasterizer (5x faster than per-pixel point-in-polygon!)
const xHitsBuf = new Float64Array(64);
function makeMask(polys: Poly[]): Uint8Array {
  const m = new Uint8Array(MAP_W * MAP_H);
  for (let p = 0; p < polys.length; p++) {
    const poly = polys[p];
    const n = poly.length;
    let minY = 9999, maxY = -9999;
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
      // Insertion sort tiny xHitsBuf[0..count)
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

function getArchipelagoAtlas(): HTMLCanvasElement {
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
    if (idMask[i]) bgMask[i] = 0; // Indonesian border cleanly wins at land boundaries
    dist[i] = idMask[i] ? 255 : 0;
    seaDist[i] = (idMask[i] || bgMask[i]) ? 0 : 255;
  }
  for (let y = 1; y < MAP_H - 1; y++) {
    const row = y * MAP_W;
    for (let x = 1; x < MAP_W - 1; x++) {
      const i = row + x;
      if (dist[i]) dist[i] = Math.min(150, Math.min(dist[i - 1] + 3, dist[i - MAP_W] + 3, dist[i - MAP_W - 1] + 4, dist[i - MAP_W + 1] + 4));
      if (seaDist[i]) seaDist[i] = Math.min(150, Math.min(seaDist[i - 1] + 3, seaDist[i - MAP_W] + 3, seaDist[i - MAP_W - 1] + 4, seaDist[i - MAP_W + 1] + 4));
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
  for (let i = 0; i < totalPx; i++) {
    dist[i] = (dist[i] + 1) / 3 | 0;
    seaDist[i] = (seaDist[i] + 1) / 3 | 0;
  }

  // Precompute ridge bounding boxes so elevation loop skips far ridges in O(1)!
  const pxRidges = RIDGES.map(([lo0, la0, lo1, la1, w]) => {
    const [x0, y0] = P(lo0, la0), [x1, y1] = P(lo1, la1);
    return {
      x0, y0, dx: x1 - x0, dy: y1 - y0,
      l2: (x1 - x0) ** 2 + (y1 - y0) ** 2 + 1,
      minX: Math.min(x0, x1) - 16, maxX: Math.max(x0, x1) + 16,
      minY: Math.min(y0, y1) - 16, maxY: Math.max(y0, y1) + 16,
      w,
    };
  });

  const elev = new Float32Array(totalPx);
  for (let y = 0; y < MAP_H; y++) {
    const row = y * MAP_W;
    for (let x = 0; x < MAP_W; x++) {
      const idx = row + x;
      if (!idMask[idx]) continue;
      let e = Math.min(1, dist[idx] * 0.072) * 0.45 + fbmFast(x, y) * 0.24;
      for (let r = 0; r < pxRidges.length; r++) {
        const rg = pxRidges[r];
        if (x < rg.minX || x > rg.maxX || y < rg.minY || y > rg.maxY) continue;
        const t = Math.max(0, Math.min(1, ((x - rg.x0) * rg.dx + (y - rg.y0) * rg.dy) / rg.l2));
        const d2 = (x - (rg.x0 + rg.dx * t)) ** 2 + (y - (rg.y0 + rg.dy * t)) ** 2;
        if (d2 < 225) e += Math.exp(-d2 * 0.0175) * 0.74 * rg.w;
      }
      elev[idx] = e;
    }
  }

  // Smooth Sunda Shelf (Karimata / Laut Jawa) & Sahul Shelf (Laut Arafura) centers for organic bathymetry (zero rectangular edges!)
  const [javaSeaX, javaSeaY] = P(110.2, -4.2);
  const [karimataX, karimataY] = P(106.2, -0.5);
  const [arafuraX, arafuraY] = P(136.2, -7.6);
  const [puncakX] = P(136.6, -4.0);

  const img = ctx.createImageData(MAP_W, MAP_H);
  const u32 = new Uint32Array(img.data.buffer);
  const packRGBA = (r: number, g: number, b: number) => (255 << 24) | (b << 16) | (g << 8) | r;

  for (let y = 0; y < MAP_H; y++) {
    const row = y * MAP_W;
    for (let x = 0; x < MAP_W; x++) {
      const idx = row + x;
      const n = h2i(x, y);

      if (idMask[idx]) {
        const d = dist[idx];
        if (d === 1) {
          const shaded = (y + 1 < MAP_H && !idMask[idx + MAP_W]) || (x + 1 < MAP_W && !idMask[idx + 1]);
          u32[idx] = shaded ? packRGBA(24, 39, 28) : packRGBA(46, 76, 46);
        } else if (d === 2) {
          u32[idx] = n > 0.42 ? packRGBA(246, 220, 150) : packRGBA(224, 194, 122);
        } else {
          const bayer = (((x & 1) << 1) | (y & 1)) * 0.11 - 0.165;
          const e = elev[idx] + bayer * 0.25;
          const nw = (x > 0 && y > 0) ? elev[idx - MAP_W - 1] : e;
          const se = (x + 1 < MAP_W && y + 1 < MAP_H) ? elev[idx + MAP_W + 1] : e;
          const lit = 1 + Math.max(-0.24, Math.min(0.26, (se - nw) * 2.5));

          let r = 46, g = 136, b = 66;
          if (e > 1.38 && x > puncakX) {
            r = 242; g = 249; b = 255; // Jayawijaya equatorial snowcap
          } else if (e > 1.02) {
            r = 154; g = 118; b = 82;  // Volcanic summit ridge
          } else if (e > 0.78) {
            r = 92; g = 156; b = 74;   // Montane highland moss
          } else if (e > 0.48) {
            const crown = ((x + y) & 1) === 0 && n > 0.50;
            r = crown ? 34 : 47; g = crown ? 110 : 132; b = crown ? 56 : 67; // Tropical rainforest canopy
          } else {
            r = n > 0.55 ? 70 : 58; g = n > 0.55 ? 162 : 146; b = n > 0.55 ? 80 : 71; // Lowland sawah & coastal plains
          }
          u32[idx] = packRGBA(
            Math.max(0, Math.min(255, (r * lit) | 0)),
            Math.max(0, Math.min(255, (g * lit) | 0)),
            Math.max(0, Math.min(255, (b * lit) | 0)),
          );
        }
      } else if (bgMask[idx]) {
        const bgEdge = (y + 1 < MAP_H && !bgMask[idx + MAP_W]) || (x + 1 < MAP_W && !bgMask[idx + 1]);
        u32[idx] = bgEdge ? packRGBA(30, 45, 42) : (n > 0.5 ? packRGBA(55, 76, 65) : packRGBA(49, 69, 59));
      } else {
        const sd = seaDist[idx];
        const dJava = ((x - javaSeaX) * 0.62) ** 2 + ((y - javaSeaY) * 1.35) ** 2;
        const dKari = ((x - karimataX) * 0.72) ** 2 + ((y - karimataY) * 0.82) ** 2;
        const dAraf = ((x - arafuraX) * 0.85) ** 2 + ((y - arafuraY) * 1.15) ** 2;
        const shelfBoost = (dJava < 10800 ? (1 - dJava / 10800) * 20 : 0)
          + (dKari < 9200 ? (1 - dKari / 9200) * 18 : 0)
          + (dAraf < 6800 ? (1 - dAraf / 6800) * 18 : 0);
        const waveTex = (sd < 40 || shelfBoost > 2) ? vnoise(x * 0.14, y * 0.22) * 3.6 : 1.8;
        const dEff = sd + waveTex - shelfBoost;
        if (sd === 1 && n > 0.34) {
          u32[idx] = packRGBA(218, 250, 254); // Crisp coral surf foam
        } else if (dEff < 4.5 && sd < 10) {
          u32[idx] = packRGBA(54, 188, 202);  // Turquoise coral reef lagoon
        } else if (dEff < 9.6 && sd < 20) {
          u32[idx] = packRGBA(32, 146, 172);  // Shallow island shelf
        } else if (dEff < 21.5) {
          u32[idx] = n > 0.95 ? packRGBA(40, 126, 156) : packRGBA(23, 102, 134); // Organic Sunda & Sahul continental shelf!
        } else if (dEff < 35) {
          u32[idx] = packRGBA(16, 74, 108);   // Wallacea / Banda / Flores Sea basin
        } else {
          u32[idx] = n > 0.97 ? packRGBA(15, 58, 92) : packRGBA(11, 48, 78); // Samudra Hindia & Pasifik trench
        }
      }
    }
  }
  ctx.putImageData(img, 0, 0);

  // Dashed Sarawak/Kalimantan & Timor international land border line so Kalimantan's real shape is 100% clear!
  ctx.fillStyle = 'rgba(240, 224, 172, 0.42)';
  const kalBorder: [number, number][] = [[109.64,2.06],[111.42,1.42],[113.62,1.52],[115.62,3.55],[116.52,4.32],[117.75,4.18]];
  for (let i = 0; i < kalBorder.length - 1; i++) {
    const [x0, y0] = P(kalBorder[i][0], kalBorder[i][1]);
    const [x1, y1] = P(kalBorder[i + 1][0], kalBorder[i + 1][1]);
    const steps = Math.max(2, (Math.hypot(x1 - x0, y1 - y0) / 4) | 0);
    for (let s = 0; s < steps; s += 2) {
      ctx.fillRect(Math.round(x0 + ((x1 - x0) * s) / steps), Math.round(y0 + ((y1 - y0) * s) / steps), 2, 1);
    }
  }

  // Subtle nautical graticule + Garis Khatulistiwa (0° Equator)
  const [, eqY] = P(115, 0);
  ctx.fillStyle = 'rgba(218, 240, 250, 0.06)';
  for (let gx = 102; gx < MAP_W; gx += 102) for (let y = 0; y < MAP_H; y += 6) ctx.fillRect(gx, y, 1, 3);
  for (let gy = 85; gy < MAP_H; gy += 85) for (let x = 0; x < MAP_W; x += 6) ctx.fillRect(x, gy, 3, 1);
  ctx.fillStyle = 'rgba(248, 214, 122, 0.24)';
  for (let x = 0; x < MAP_W; x += 10) ctx.fillRect(x, eqY, 6, 1);

  // Iconic Indonesian Lakes (Danau Toba + Samosir, Danau Towuti/Poso, Danau Sentani) & Major Rivers (Kapuas, Barito, Mahakam, Musi, Mamberamo)
  const [tobaX, tobaY] = P(98.88, 2.62);
  ctx.fillStyle = '#36b5cc'; ctx.fillRect(tobaX - 4, tobaY - 2, 8, 4);
  ctx.fillStyle = '#64bf70'; ctx.fillRect(tobaX - 1, tobaY - 1, 3, 2); // Pulau Samosir
  const drawRiver = (pts: [number, number][]) => {
    ctx.fillStyle = '#2fa8bf';
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, y0] = P(pts[i][0], pts[i][1]), [x1, y1] = P(pts[i + 1][0], pts[i + 1][1]);
      const st = Math.max(1, Math.hypot(x1 - x0, y1 - y0) | 0);
      for (let s = 0; s <= st; s++) ctx.fillRect(Math.round(x0 + ((x1 - x0) * s) / st), Math.round(y0 + ((y1 - y0) * s) / st), 1, 1);
    }
  };
  drawRiver([[112.8, 0.6], [111.2, 0.1], [109.3, -0.05]]); // Sungai Kapuas
  drawRiver([[114.9, -0.6], [114.8, -2.1], [114.55, -3.5]]); // Sungai Barito (Desa Rantau!)
  drawRiver([[115.6, 0.6], [116.6, -0.3], [117.4, -0.55]]);  // Sungai Mahakam
  drawRiver([[103.2, -3.2], [104.8, -2.95], [104.92, -2.1]]);// Sungai Musi

  // Volcano Crater Cones across Nusantara
  for (const [vlon, vlat] of VOLCANOES) {
    const [vx, vy] = P(vlon, vlat);
    ctx.fillStyle = '#6b4e3b'; ctx.fillRect(vx - 2, vy, 5, 2);
    ctx.fillStyle = '#967056'; ctx.fillRect(vx - 1, vy - 1, 3, 2);
    ctx.fillStyle = '#ffcf6e'; ctx.fillRect(vx, vy - 2, 1, 1);
  }

  // Cultural Pixel Landmarks:
  // 1) Desa Rantau Kalimantan Rumah Betang / Stilt Pier
  ctx.fillStyle = '#ad824c'; ctx.fillRect(KALIMANTAN_PT.x - 1, KALIMANTAN_PT.y, 4, 5);
  ctx.fillStyle = '#d95338'; ctx.fillRect(KALIMANTAN_PT.x - 4, KALIMANTAN_PT.y - 5, 7, 3);
  ctx.fillStyle = '#ffe28a'; ctx.fillRect(KALIMANTAN_PT.x - 3, KALIMANTAN_PT.y - 6, 5, 1);
  // 2) Candi Borobudur stupa silhouette in Central Java
  const [boroX, boroY] = P(110.20, -7.61);
  ctx.fillStyle = '#4a4642'; ctx.fillRect(boroX - 3, boroY, 7, 2); ctx.fillRect(boroX - 2, boroY - 1, 5, 1); ctx.fillRect(boroX, boroY - 2, 1, 1);
  // 3) Pulau Bali: Candi Bentar Split-Gate at Benoa/Sanur + Pura Ulun Danu / Besakih Meru Pagoda!
  const [agungX, agungY] = P(115.51, -8.34);
  ctx.fillStyle = '#d93f29';
  ctx.fillRect(BALI_PT.x - 4, BALI_PT.y - 6, 2, 5);
  ctx.fillRect(BALI_PT.x + 2, BALI_PT.y - 6, 2, 5);
  ctx.fillStyle = '#ffd86b';
  ctx.fillRect(BALI_PT.x - 5, BALI_PT.y - 2, 3, 1);
  ctx.fillRect(BALI_PT.x + 2, BALI_PT.y - 2, 3, 1);
  ctx.fillStyle = '#291d18';
  ctx.fillRect(agungX - 7, agungY + 2, 5, 1);
  ctx.fillRect(agungX - 6, agungY, 3, 2);
  ctx.fillRect(agungX - 5, agungY - 2, 1, 2);

  // Bake all regional & sea typography ONCE onto the cached atlas -> ZERO `fillText` calls per frame during world render!
  const bakeLabel = (txt: string, lon: number, lat: number, hi = false, sea = false) => {
    const [mx, my] = P(lon, lat);
    ctx.font = `${hi ? '800' : '700'} ${hi ? 8 : sea ? 6 : 7}px monospace`;
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(6, 18, 28, 0.88)';
    ctx.fillText(txt, mx + 1, my + 1);
    ctx.fillStyle = hi ? '#ffe384' : sea ? 'rgba(168, 236, 252, 0.84)' : 'rgba(242, 249, 238, 0.95)';
    ctx.fillText(txt, mx, my);
  };
  bakeLabel('SUMATERA', 101.6, -0.4);
  bakeLabel('KALIMANTAN', 113.8, -0.7, true);
  bakeLabel('DESA RANTAU', 114.4, -2.5, false, true);
  bakeLabel('LAUT JAWA', 111.2, -5.2, false, true);
  bakeLabel('JAWA', 109.8, -7.4);
  bakeLabel('MADURA', 113.4, -6.5, false, true);
  bakeLabel('PULAU BALI', 115.2, -9.55, true);
  bakeLabel('LOMBOK', 116.3, -9.35);
  bakeLabel('SUMBAWA', 118.0, -9.35);
  bakeLabel('FLORES', 121.4, -9.25);
  bakeLabel('SUMBA', 119.9, -10.7);
  bakeLabel('TIMOR', 124.8, -10.55);
  bakeLabel('SULAWESI', 120.5, -2.0);
  bakeLabel('HALMAHERA', 128.1, 1.0, false, true);
  bakeLabel('MALUKU', 128.9, -2.4);
  bakeLabel('PAPUA', 137.4, -4.4);
  bakeLabel('SAMUDRA HINDIA', 107.5, -10.1, false, true);

  cachedMap = c;
  return c;
}

// Pre-baked 4-frame crisp pixel-art Jukung Bali Sailboat spritesheet (36x32 each) -> 1 `drawImage` per frame!
function getBoatFrames(): HTMLCanvasElement[] {
  if (cachedBoatFrames) return cachedBoatFrames;
  cachedBoatFrames = [0, 1, 2, 3].map(frame => {
    const cv = document.createElement('canvas');
    cv.width = 36; cv.height = 32;
    const g = cv.getContext('2d')!;
    g.imageSmoothingEnabled = false;
    g.translate(18, 21);

    const wv = frame & 1;
    const bl = (frame === 1 || frame === 2) ? 1 : 0;

    // Outrigger upper bamboo float (cadik) + cross-spars
    g.fillStyle = '#d9bf7a'; g.fillRect(-6, -4, 12, 1);
    g.fillStyle = '#6e4c2e'; g.fillRect(-3, -3, 1, 3); g.fillRect(3, -3, 1, 3);

    // Waterline shadow + carved Jukung hull (Ivory, Balinese Crimson & Gold)
    g.fillStyle = 'rgba(6, 22, 34, 0.58)'; g.fillRect(-8, 3, 17, 2);
    g.fillStyle = '#3b2114'; g.fillRect(-7, 1, 15, 2);
    g.fillStyle = '#f8f2e2'; g.fillRect(-8, -1, 17, 2);
    g.fillStyle = '#d9452b'; g.fillRect(-7, 0, 15, 1);
    g.fillStyle = '#f7ce5e'; g.fillRect(-6, 1, 13, 1);
    // Protective Mata Perahu eye + soaring Gajah-Mina bow & stern finials
    g.fillStyle = '#ffffff'; g.fillRect(6, -1, 2, 1); g.fillStyle = '#181818'; g.fillRect(7, -1, 1, 1);
    g.fillStyle = '#f8f2e2'; g.fillRect(8, -4, 2, 4); g.fillRect(-9, -3, 2, 3);
    g.fillStyle = '#ffd86b'; g.fillRect(9, -5, 2, 2);
    // Lower bamboo outrigger float
    g.fillStyle = '#eed285'; g.fillRect(-6, 4, 12, 1);

    // Wira waving in cockpit (emerald vest, red headband, waving right arm)
    g.fillStyle = '#348a57'; g.fillRect(-3, -4, 2, 3);
    g.fillStyle = '#f2c297'; g.fillRect(-3, -6, 2, 2); g.fillRect(-1, -5 - wv, 1, 2);
    g.fillStyle = '#e34830'; g.fillRect(-3, -7, 3, 1);

    // Bamboo mast + Striped Layar Tanjak (Crab-Claw Sail) + Merah-Putih pennant!
    g.fillStyle = '#7a4f2a'; g.fillRect(1, -14, 1, 14);
    g.fillStyle = '#fff7e2'; g.fillRect(2, -13, 6 + bl, 9); g.fillRect(7, -10, 3 + bl, 5);
    g.fillStyle = '#f5ab29'; g.fillRect(2, -10, 8 + bl, 2);
    g.fillStyle = '#cf3a27'; g.fillRect(2, -6, 6 + bl, 2);
    g.fillStyle = '#e32b22'; g.fillRect(-3, -15, 4, 1);
    g.fillStyle = '#ffffff'; g.fillRect(-3, -14 + (frame >> 1), 4, 1);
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

export function renderNusantaraVoyageOverlay(
  c: CanvasRenderingContext2D,
  width: number,
  height: number,
  age: number,
  reducedMotion: boolean,
) {
  const fadeIn = Math.max(0, Math.min(1, (age - 0.85) / 0.85));
  const fadeOut = age > VOYAGE_DURATION - 0.65 ? Math.max(0, (VOYAGE_DURATION - age) / 0.65) : 1;
  const alpha = fadeIn * fadeOut;
  if (alpha <= 0.01) return;

  const sailU = Math.max(0, Math.min(1, (age - 1.55) / 10.2));
  // Smooth helm acceleration & gentle docking deceleration at Benoa/Sanur pier
  const easedU = sailU < 0.5 ? 2 * sailU * sailU : 1 - Math.pow(-2 * sailU + 2, 2) * 0.5;
  const ship = sampleRoute(easedU);
  const atlas = getArchipelagoAtlas();
  const boatFrames = getBoatFrames();

  // Seamless 3-Act Camera Choreography (fixed world-size boat & map — NEVER resizing the boat sprite!):
  // Act 1 (0.85s .. 3.1s): Smoothly zooms OUT from Kalimantan coast (`1.52x -> 1.02x`) continuing the harbor camera pull-back!
  // Act 2 (3.1s .. 5.6s): Wide panoramic Nusantara view (`1.02x`) showing ALL OF INDONESIA from Sabang to Merauke!
  // Act 3 (5.6s .. 10.8s): Gently glides toward Wira's boat (`1.02x -> 1.68x` max) into Pulau Bali!
  const baseScale = Math.min((width - 14) / MAP_W, (height - 88) / MAP_H);
  const tOut = Math.max(0, Math.min(1, (age - 0.85) / 2.25));
  const easeOut = 1 - Math.pow(1 - tOut, 3);
  const tIn = Math.max(0, Math.min(1, (age - 5.4) / 4.8));
  const easeIn = tIn * tIn * (3 - 2 * tIn);

  const zoomMult = 1.52 - easeOut * 0.50 + easeIn * 0.66; // 1.52 -> 1.02 (full Indonesia!) -> 1.68 (Bali arrival!)
  const followWeight = (1 - easeOut) * 0.78 + easeIn * 0.88;
  const camZoom = baseScale * zoomMult;
  const rawCamX = MAP_W * 0.50 + (ship.x - MAP_W * 0.50) * followWeight;
  const rawCamY = MAP_H * 0.50 + (ship.y - MAP_H * 0.50) * followWeight;

  const halfVW = (width * 0.5) / camZoom, halfVH = (height * 0.5) / camZoom;
  const camX = halfVW >= MAP_W * 0.5 ? MAP_W * 0.5 : Math.max(halfVW, Math.min(MAP_W - halfVW, rawCamX));
  const camY = halfVH >= MAP_H * 0.5 ? MAP_H * 0.5 : Math.max(halfVH, Math.min(MAP_H - halfVH, rawCamY));

  c.save();
  c.globalAlpha = alpha;
  c.imageSmoothingEnabled = false;
  c.fillStyle = '#0b304e';
  c.fillRect(0, 0, width, height);

  // === TRUE WORLD-SPACE CAMERA MATRIX ===
  c.save();
  c.translate(width * 0.5, height * 0.5);
  c.scale(camZoom, camZoom);
  c.translate(-camX, -camY);

  c.drawImage(atlas, 0, 0, MAP_W, MAP_H);

  // Sparkling equatorial sea glints (batched single fillStyle!)
  if (!reducedMotion) {
    c.fillStyle = 'rgba(208, 250, 255, 0.55)';
    const tick = (age * 3) | 0;
    for (let i = 0; i < 36; i++) {
      if (((tick + i) % 3) !== 0) continue;
      const wx = 120 + ((i * 97) % 760);
      const wy = 225 + ((i * 53) % 215);
      c.fillRect(wx, wy, 2, 1);
    }
  }

  // Twin V-shaped turquoise/white Kelvin wake ribbons + dashed golden maritime chart course!
  const headCos = Math.cos(ship.angle), headSin = Math.sin(ship.angle);
  if (sailU > 0.01 && sailU < 0.995) {
    for (let w = 1; w <= 12; w++) {
      const wu = Math.max(0, easedU - w * 0.013);
      if (wu <= 0) break;
      const wp = sampleRoute(wu);
      const nx = -Math.sin(wp.angle), ny = Math.cos(wp.angle);
      const spread = 1.4 + w * 0.55;
      const fade = (1 - w / 13) * 0.65;
      c.fillStyle = `rgba(204, 252, 255, ${fade.toFixed(2)})`;
      c.fillRect(wp.x + nx * spread - 0.8, wp.y + ny * spread - 0.8, 1.7, 1.7);
      c.fillRect(wp.x - nx * spread - 0.8, wp.y - ny * spread - 0.8, 1.7, 1.7);
    }
  }

  // Golden maritime route dots (O(1) table lookup!)
  c.fillStyle = 'rgba(255, 232, 166, 0.34)';
  for (let k = 0; k < ROUTE_N; k += 5) {
    const u = k / (ROUTE_N - 1);
    if (u > easedU) c.fillRect(routeX[k] - 0.7, routeY[k] - 0.7, 1.4, 1.4);
  }
  c.fillStyle = '#ffd966';
  for (let k = 0; k < ROUTE_N; k += 5) {
    const u = k / (ROUTE_N - 1);
    if (u <= easedU) c.fillRect(routeX[k] - 1, routeY[k] - 1, 2, 2);
  }

  // Origin & Bali arrival harbor beacons (with gentle golden pulse on Bali!)
  const pulse = reducedMotion ? 3.5 : 3.2 + Math.sin(age * 5.2) * 1.1;
  c.fillStyle = 'rgba(255, 214, 92, 0.28)';
  c.fillRect(BALI_PT.x - pulse, BALI_PT.y - pulse, pulse * 2, pulse * 2);
  c.fillStyle = '#7bf2a8'; c.fillRect(KALIMANTAN_PT.x - 2, KALIMANTAN_PT.y - 2, 4, 4);
  c.fillStyle = '#ffd257'; c.fillRect(BALI_PT.x - 2, BALI_PT.y - 2, 4, 4);

  // Bow foam splash + Pre-baked fixed world-size Jukung Bali sprite following subtle wave pitch & course tack!
  const bob = reducedMotion ? 0 : Math.sin(age * 5.6) * 0.8;
  const rock = reducedMotion ? 0 : Math.sin(age * 4.2) * 0.055;
  const facingLeft = headCos < -0.15;
  // Gentle nautical tilt toward course direction without turning boat upside-down!
  const hullTilt = Math.max(-0.22, Math.min(0.22, headSin * 0.16 * (facingLeft ? -1 : 1))) + rock;
  if (!reducedMotion && sailU > 0.01 && sailU < 0.99) {
    c.fillStyle = '#ffffff';
    c.fillRect(ship.x + headCos * 8 - 1, ship.y + headSin * 8 + bob, 2.4, 1.5);
  }
  const bFrame = boatFrames[reducedMotion ? 0 : ((age * 6) | 0) & 3];
  c.save();
  c.translate(ship.x, ship.y + bob);
  if (facingLeft) c.scale(-1, 1);
  c.rotate(hullTilt);
  c.drawImage(bFrame, -18, -21);
  c.restore();

  // Gentle migrating white monsoon trade-wind cloud wisps drifting across high altitudes
  if (!reducedMotion) {
    c.fillStyle = 'rgba(255, 255, 255, 0.14)';
    for (let cl = 0; cl < 5; cl++) {
      const cx = ((180 + cl * 195 + age * 6.5) % (MAP_W - 80)) + 40;
      const cy = 78 + ((cl * 83) % 290);
      c.fillRect(cx, cy, 26, 3);
      c.fillRect(cx + 5, cy - 2, 16, 2);
    }
  }

  c.restore();
  // === END WORLD-SPACE CAMERA MATRIX ===

  if (width >= 480) c.drawImage(getCompassSprite(), 22, height - 96);
  const barH = Math.round(Math.min(46, height * 0.085));
  c.fillStyle = 'rgba(9, 15, 22, 0.92)';
  c.fillRect(0, 0, width, barH); c.fillRect(0, height - barH, width, barH);
  c.fillStyle = 'rgba(242, 204, 114, 0.55)';
  c.fillRect(0, barH - 1, width, 1); c.fillRect(0, height - barH, width, 1);
  c.textAlign = 'center'; c.fillStyle = '#ffe082'; c.font = '700 12px monospace';
  c.fillText('PELAYARAN NUSANTARA · KALIMANTAN KE PULAU BALI', width * 0.5, barH * 0.62);
  c.fillStyle = 'rgba(238, 246, 240, 0.92)'; c.font = '600 11px monospace';
  const leg = sailU < 0.35 ? 'Laut Jawa' : sailU < 0.72 ? 'Selat Kangean & Laut Bali' : 'Selat Badung · Pelabuhan Bali';
  c.fillText(`${leg} · ${Math.round(easedU * 490)} / 490 mil laut`, width * 0.5, height - barH * 0.35);
  c.restore();
}
