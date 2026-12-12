/* Lake geometry, water masking and surface effects shared by the renderer. */

/** Wooden jetty deck. Wira walks on top of it; ripples must never cross it. */
export const PIER = { x0: 405, x1: 479, y0: 504, y1: 634 };
/** The narrow strip Wira can actually stand on. */
export const PIER_WALK = { x0: 418, x1: 467, y1: 625 };
/** Open water bounds (inside the shoreline, before the deck is subtracted). */
export const WATER = { x0: 202, x1: 650, y0: 549, y1: 734 };
export const CANAL = { x0: 1350, x1: 1414, y0: 394, y1: 620 };
export const CANAL_BRIDGE = { x0: 1340, x1: 1424, y0: 476, y1: 524 };
/** Eastern Suaka Gambut stream (Sungai Sebuku): the far side of the expanded map. */
export const STREAM = { x0: 2270, x1: 2330, y0: 128, y1: 1126 };
/** Exact smooth S-meander + flared coastal estuary span [x0, x1] for the Suaka River (y=124..1180). */
function computeSuakaStreamSpan(y: number): [number, number] {
  const meander = Math.round(Math.sin(y * 0.017) * 3.5 + Math.cos(y * 0.041) * 1.5);
  let flare = 0;
  if (y > 936) {
    const u = Math.min(1, (y - 936) / 184);
    // Smooth cubic Hermite flare opening gracefully into the Java Sea
    flare = Math.round((u * u * (3 - 2 * u)) * 44);
  }
  return [2270 + meander - flare, 2330 + meander + flare];
}

const STREAM_SPAN_LUT = new Int16Array(1400 * 2);
const STREAM_SPAN_OUT: [number, number] = [0, 0];
for (let y = 0; y < 1400; y++) {
  const [x0, x1] = computeSuakaStreamSpan(y);
  STREAM_SPAN_LUT[y * 2] = x0;
  STREAM_SPAN_LUT[y * 2 + 1] = x1;
}
export function suakaStreamSpan(y: number): [number, number] {
  const iy = y <= 0 ? 0 : y >= 1399 ? 1399 : (y | 0);
  STREAM_SPAN_OUT[0] = STREAM_SPAN_LUT[iy * 2];
  STREAM_SPAN_LUT[iy * 2 + 1];
  STREAM_SPAN_OUT[1] = STREAM_SPAN_LUT[iy * 2 + 1];
  return STREAM_SPAN_OUT;
}

/** Kayu ulin patrol footbridge. The deck is walkable; the water under it is not. */
export const STREAM_BRIDGE = { x0: 2250, x1: 2350, y0: 326, y1: 380 };
/** Stilted kayu ulin scooping dock jutting out over the west bank of the Suaka stream. */
export const SUAKA_DOCK = { x0: 2218, x1: 2286, y0: 281, y1: 314 };
/** Southern river lookout deck jutting over the west bank of the Suaka stream. */
export const SUAKA_LOOKOUT = { x0: 2236, x1: 2344, y0: 724, y1: 760 };
/** Southern Kalimantan Ocean & Harbor Pier leading to the Bali boat. */
export const OCEAN = { x0: 0, x1: 2680, y0: 1112, y1: 1360 };
export const OCEAN_DOCK = { x0: 382, x1: 458, y0: 1076, y1: 1238 };
/** Pilings driven into the lake bed: ripples radiate from these, not the deck. */
export const PIER_POSTS: [number, number][] = [
  [406, 552], [478, 552], [406, 586], [478, 586], [406, 620], [478, 620],
];

export const onPier = (x: number, y: number) =>
  (x > PIER_WALK.x0 - 14 && x < PIER_WALK.x1 + 14 && y > PIER.y0 - 4 && y < PIER_WALK.y1 + 10) ||
  (x >= CANAL_BRIDGE.x0 && x <= CANAL_BRIDGE.x1 && y >= CANAL_BRIDGE.y0 && y <= CANAL_BRIDGE.y1) ||
  (x >= STREAM_BRIDGE.x0 && x <= STREAM_BRIDGE.x1 && y >= STREAM_BRIDGE.y0 && y <= STREAM_BRIDGE.y1) ||
  (x >= SUAKA_DOCK.x0 && x <= SUAKA_DOCK.x1 && y >= SUAKA_DOCK.y0 && y <= 350) ||
  (x >= SUAKA_LOOKOUT.x0 && x <= SUAKA_LOOKOUT.x1 && y >= SUAKA_LOOKOUT.y0 && y <= SUAKA_LOOKOUT.y1) ||
  (x >= OCEAN_DOCK.x0 && x <= OCEAN_DOCK.x1 && y >= OCEAN_DOCK.y0 && y <= OCEAN_DOCK.y1);

export const inDeck = (x: number, y: number) =>
  x >= PIER.x0 - 2 && x <= PIER.x1 + 2 && y >= PIER.y0 - 2 && y <= PIER.y1 + 2;

/** True only for visible open water: shoreline inset, deck excluded. */
export function isCanalWater(x: number, y: number) {
  if (x < CANAL.x0 || x > CANAL.x1 || y < CANAL.y0 || y > CANAL.y1) return false;
  if (y >= CANAL_BRIDGE.y0 - 2 && y <= CANAL_BRIDGE.y1 + 2) return false;
  return true;
}

export function isStreamWater(x: number, y: number) {
  if (y < STREAM.y0 || y > STREAM.y1) return false;
  const [sx0, sx1] = suakaStreamSpan(y);
  if (x < sx0 + 2 || x > sx1 - 2) return false;
  if (y >= STREAM_BRIDGE.y0 - 2 && y <= STREAM_BRIDGE.y1 + 2) return false;
  if (x <= SUAKA_DOCK.x1 + 2 && y >= SUAKA_DOCK.y0 - 2 && y <= SUAKA_DOCK.y1 + 2) return false;
  if (y >= SUAKA_LOOKOUT.y0 - 2 && y <= SUAKA_LOOKOUT.y1 + 2) return false;
  return true;
}

export function isOceanWater(x: number, y: number) {
  if (x < OCEAN.x0 || x > OCEAN.x1 || y < OCEAN.y0 || y > OCEAN.y1) return false;
  if (x >= OCEAN_DOCK.x0 - 2 && x <= OCEAN_DOCK.x1 + 2 && y >= OCEAN_DOCK.y0 - 2 && y <= OCEAN_DOCK.y1 + 2) return false;
  return true;
}

export function isWater(x: number, y: number) {
  if (isCanalWater(x, y)) return true;
  if (isStreamWater(x, y)) return true;
  if (x < WATER.x0 || x > WATER.x1 || y < WATER.y0 || y > WATER.y1) return false;
  // the shoreline steps in at the corners
  if (y < WATER.y0 + 12 && (x < WATER.x0 + 18 || x > WATER.x1 - 20)) return false;
  if (y > WATER.y1 - 14 && (x < WATER.x0 + 26 || x > WATER.x1 - 34)) return false;
  return !inDeck(x, y);
}

/** Small lake fish only jump when both the launch and landing water are open. */
export function fishJumpStaysInWater(x: number, y: number, direction: -1 | 1, distance = 36) {
  const tx = x + distance * direction, mx = x + distance * 0.5 * direction;
  return isWater(x, y) && isWater(mx, y) && isWater(tx, y);
}

/** Traces the open-water region so ripples can be clipped to it exactly. */
export function clipWater(c: CanvasRenderingContext2D) {
  const { x0, x1, y0, y1 } = WATER;
  c.beginPath();
  c.moveTo(x0 + 18, y0);
  c.lineTo(x1 - 20, y0);
  c.lineTo(x1 - 20, y0 + 12);
  c.lineTo(x1, y0 + 12);
  c.lineTo(x1, y1 - 14);
  c.lineTo(x1 - 34, y1 - 14);
  c.lineTo(x1 - 34, y1);
  c.lineTo(x0 + 26, y1);
  c.lineTo(x0 + 26, y1 - 14);
  c.lineTo(x0, y1 - 14);
  c.lineTo(x0, y0 + 12);
  c.lineTo(x0 + 18, y0 + 12);
  c.closePath();
  // Subtract the deck as an even-odd hole. It MUST be clamped to the water
  // rectangle: any part of the hole outside the outer path would flip to
  // *filled* under the even-odd rule and paint rings onto dry land.
  const hx0 = Math.max(x0, PIER.x0 - 2), hx1 = Math.min(x1, PIER.x1 + 2);
  const hy0 = Math.max(y0, PIER.y0 - 2), hy1 = Math.min(y1, PIER.y1 + 2);
  if (hx1 > hx0 && hy1 > hy0) {
    c.moveTo(hx0, hy0);
    c.lineTo(hx0, hy1);
    c.lineTo(hx1, hy1);
    c.lineTo(hx1, hy0);
    c.closePath();
  }
  c.clip('evenodd');
}

/** Nearest piling waterline on each side of the deck, at the walker's depth. */
export function pierRippleSpots(x: number, y: number): [number, number][] {
  const spots: [number, number][] = [];
  // the shore end of the jetty is over land: no water to disturb there
  if (y + 4 < WATER.y0) return spots;
  const wy = Math.min(PIER.y1 + 6, y + 4);
  const left = PIER.x0 - 7, right = PIER.x1 + 7;
  const bias = (x - (PIER.x0 + PIER.x1) / 2) / ((PIER.x1 - PIER.x0) / 2);
  spots.push([left, wy + 2]);
  spots.push([right, wy + 2]);
  // the nearer edge gets a second, tighter ring so the splash reads directional
  if (bias < -0.15) spots.push([left - 5, wy - 3]);
  else if (bias > 0.15) spots.push([right + 5, wy - 3]);
  return spots.filter(([sx, sy]) => isWater(sx, sy));
}

/** Vertical reflections of the jetty posts, wobbling on the surface. */
export function drawPierReflections(c: CanvasRenderingContext2D, t: number, snap: (v: number) => number) {
  const prev = c.globalAlpha;
  for (const [px, py] of PIER_POSTS) {
    if (py < WATER.y0) continue;
    for (let i = 0; i < 9; i++) {
      const wob = Math.round(Math.sin(t * 2.1 + i * 0.7 + px * 0.1) * (1 + i * 0.32)) * 2;
      c.globalAlpha = prev * (0.3 - i * 0.03);
      c.fillStyle = i % 3 === 0 ? '#2d4a4f' : '#37585c';
      c.fillRect(snap(px - 2 + wob), snap(py + 4 + i * 3), 5, 3);
    }
  }
  // the deck itself casts a soft dark band along its waterline
  c.globalAlpha = prev * 0.22;
  c.fillStyle = '#1d3438';
  c.fillRect(snap(PIER.x0 - 5), snap(PIER.y1 + 2), PIER.x1 - PIER.x0 + 10, 7);
  c.globalAlpha = prev;
}

/** Foam that laps against the jetty piles and the north shoreline. */
export function drawPierFoam(c: CanvasRenderingContext2D, t: number, windDir: number, snap: (v: number) => number) {
  const prev = c.globalAlpha;
  for (const [px, py] of PIER_POSTS) {
    if (py < WATER.y0 + 2) continue;
    const pulse = Math.sin(t * 2.4 + px * 0.2 + py * 0.1);
    c.globalAlpha = prev * (0.34 + pulse * 0.2);
    c.fillStyle = '#cfeee6';
    const w = 9 + Math.round(pulse * 2) * 2;
    c.fillRect(snap(px - w / 2), snap(py + 3), w, 2);
    c.globalAlpha = prev * (0.2 + pulse * 0.12);
    c.fillRect(snap(px - w / 2 - 2), snap(py + 6), w + 4, 2);
  }
  // a slow travelling swell line hugging the deck edges
  for (let i = 0; i < 7; i++) {
    const yy = WATER.y0 + 10 + i * 22;
    if (yy > PIER.y1 + 8) break;
    const off = Math.round(Math.sin(t * 1.7 - i * 0.8) * 2 + windDir * 2) * 2;
    c.globalAlpha = prev * 0.26;
    c.fillStyle = '#a9dcd6';
    c.fillRect(snap(PIER.x0 - 14 + off), snap(yy), 10, 2);
    c.fillRect(snap(PIER.x1 + 5 - off), snap(yy + 6), 10, 2);
  }
  c.globalAlpha = prev;
}
