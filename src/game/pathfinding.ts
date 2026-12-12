import type { SceneType } from '../types/gameTypes';
import type { Point } from './model';
import { BALI_SIZE, JAKARTA_SIZE, canStand, HOUSE_SIZE, VILLAGE_SIZE } from '../canvas/worldData';

const CELL = 16;
const MAX_W = Math.ceil(VILLAGE_SIZE.width / CELL) + 2;   // 170
const MAX_H = Math.ceil(VILLAGE_SIZE.height / CELL) + 2;  // 87
const GRID_N = MAX_W * MAX_H;

// Pre-baked walkability grids (1 byte lookup instead of repeated polygon/obstacle math per A* expansion!)
const gridCache: Partial<Record<SceneType, Uint8Array>> = {};
function getWalkGrid(scene: SceneType): Uint8Array {
  let g = gridCache[scene];
  if (g) return g;
  g = new Uint8Array(GRID_N);
  const size = scene === 'house' ? HOUSE_SIZE : scene === 'bali' ? BALI_SIZE : scene === 'jakarta' ? JAKARTA_SIZE : VILLAGE_SIZE;
  const maxX = Math.floor(size.width / CELL);
  const maxY = Math.floor(size.height / CELL);
  for (let y = 0; y <= maxY; y++) {
    const row = y * MAX_W;
    const py = y * CELL;
    for (let x = 0; x <= maxX; x++) {
      g[row + x] = canStand(scene, x * CELL, py) ? 1 : 0;
    }
  }
  gridCache[scene] = g;
  return g;
}

// Reusable zero-allocation A* buffers + generation stamp (eliminates Map/Set/String/Array splice GC!)
const gScore = new Float32Array(GRID_N);
const fScore = new Float32Array(GRID_N);
const parentIdx = new Int32Array(GRID_N);
const seenGen = new Uint32Array(GRID_N);
const closedGen = new Uint32Array(GRID_N);
const heap = new Int32Array(GRID_N);
const heapPos = new Int32Array(GRID_N);
let currentGen = 1;

export function findPath(scene: SceneType, start: Point, end: Point): Point[] {
  const walk = getWalkGrid(scene);
  const valid = (x: number, y: number) => x >= 0 && y >= 0 && x < MAX_W && y < MAX_H && walk[y * MAX_W + x] === 1;

  const sx = Math.round(start.x / CELL), sy = Math.round(start.y / CELL);
  let ex = Math.round(end.x / CELL), ey = Math.round(end.y / CELL);
  if (sx < 0 || sy < 0 || sx >= MAX_W || sy >= MAX_H) return [];

  if (!valid(ex, ey)) {
    let best = Infinity, bx = -1, by = -1;
    for (let r = 1; r <= 16 && bx < 0; r++) {
      for (let x = ex - r; x <= ex + r; x++) {
        for (let y = ey - r; y <= ey + r; y++) {
          if (!valid(x, y)) continue;
          const d = Math.hypot(x * CELL - end.x, y * CELL - end.y);
          if (d < best) { best = d; bx = x; by = y; }
        }
      }
    }
    if (bx < 0) return [];
    ex = bx; ey = by;
  }

  if (++currentGen >= 0xfffffff0) {
    seenGen.fill(0); closedGen.fill(0); currentGen = 1;
  }
  const gen = currentGen;

  let heapLen = 0;
  const pushOrDecrease = (id: number, f: number) => {
    let i = seenGen[id] === gen ? heapPos[id] : -1;
    if (i < 0) {
      i = heapLen++;
      heap[i] = id;
      heapPos[id] = i;
    }
    while (i > 0) {
      const p = (i - 1) >> 1;
      const pid = heap[p];
      if (fScore[pid] <= f) break;
      heap[i] = pid; heapPos[pid] = i;
      i = p;
    }
    heap[i] = id; heapPos[id] = i;
  };
  const popMin = (): number => {
    const top = heap[0];
    heapPos[top] = -1;
    const last = heap[--heapLen];
    if (heapLen > 0) {
      const lf = fScore[last];
      let i = 0;
      const half = heapLen >> 1;
      while (i < half) {
        let c = (i << 1) + 1;
        const r = c + 1;
        if (r < heapLen && fScore[heap[r]] < fScore[heap[c]]) c = r;
        if (lf <= fScore[heap[c]]) break;
        heap[i] = heap[c]; heapPos[heap[c]] = i;
        i = c;
      }
      heap[i] = last; heapPos[last] = i;
    }
    return top;
  };

  const startId = sy * MAX_W + sx;
  const goalId = ey * MAX_W + ex;
  seenGen[startId] = gen;
  gScore[startId] = 0;
  fScore[startId] = Math.hypot(ex - sx, ey - sy);
  parentIdx[startId] = -1;
  heapPos[startId] = -1;
  pushOrDecrease(startId, fScore[startId]);

  let steps = 0;
  while (heapLen > 0 && steps++ < 18000) {
    const cur = popMin();
    if (cur === goalId) {
      const rev: Point[] = [];
      let n = cur;
      while (n >= 0 && parentIdx[n] >= 0) {
        const nx = n % MAX_W, ny = (n / MAX_W) | 0;
        rev.push({ x: nx * CELL, y: ny * CELL });
        n = parentIdx[n];
      }
      rev.reverse();
      if (canStand(scene, end.x, end.y) && Math.hypot(ex * CELL - end.x, ey * CELL - end.y) < CELL) rev.push(end);
      return rev;
    }
    if (closedGen[cur] === gen) continue;
    closedGen[cur] = gen;
    const cx = cur % MAX_W, cy = (cur / MAX_W) | 0;
    const baseG = gScore[cur];

    for (let dy = -1; dy <= 1; dy++) {
      const ny = cy + dy;
      if (ny < 0 || ny >= MAX_H) continue;
      const row = ny * MAX_W;
      for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const nx = cx + dx;
        if (nx < 0 || nx >= MAX_W) continue;
        const nid = row + nx;
        if (closedGen[nid] === gen || walk[nid] === 0) continue;
        if (dx && dy && (walk[cy * MAX_W + nx] === 0 || walk[ny * MAX_W + cx] === 0)) continue;
        const ng = baseG + (dx && dy ? Math.SQRT2 : 1);
        if (seenGen[nid] === gen && ng >= gScore[nid]) continue;
        if (seenGen[nid] !== gen) { seenGen[nid] = gen; heapPos[nid] = -1; }
        gScore[nid] = ng;
        parentIdx[nid] = cur;
        // Octile heuristic (faster & tighter than hypot!)
        const adx = Math.abs(ex - nx), ady = Math.abs(ey - ny);
        const h = adx > ady ? adx + 0.41421356 * ady : ady + 0.41421356 * adx;
        const nf = ng + h;
        fScore[nid] = nf;
        pushOrDecrease(nid, nf);
      }
    }
  }
  return [];
}
