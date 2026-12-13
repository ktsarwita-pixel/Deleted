import { renderRinjaniRescue, renderRinjaniMission, renderRinjaniDream } from './rinjaniRescue';
import { drawLombokDock, renderLombok, renderModernVoyage } from './lombokHarbor';
import { drawRoadTools, drawRoadToolGrip, drawRoadMaterials, drawRoadRoller, drawRoadCar, drawRepairedRoad } from './baliRoadWork';
import { BALI_DECORS } from './worldData';
import { FILL_DURATION, type GameWorld, type Viewport } from '../game/model';
import type { CollectibleItem, Direction, FireHotspot, PlayerState, SceneType } from '../types/gameTypes';
import { getBackground, hash, poly, R, text } from './backgrounds';
import { createDoorRig, drawHouseBackDoors, drawHouseFrontDoor, drawVillageDoors, updateDoors, type DoorRig } from './doors';
import { drawEmoteGround, drawEmoteOverlay, emoteHopOffset, emoteVisual } from './emotes';
import {
  catSprite, chickenSprite, drawBucketLive, drawCharacter, drawShadow,
  handPoint, resetRigs, type FrameSpec, type MotionInfo, type Pose, type Who,
} from './sprites';
import { canopyCenter, drawProp, drawTree } from './trees';
import { FxSystem } from './fx';
import { canStand, CUTSCENE, INITIAL_FIRE_HOTSPOTS, isOnUnifiedPath } from './worldData';
import { DropletField, Pendulum, RippleField, Spring, windAt, windAtFast, type Wind } from './physics';
import { renderNusantaraVoyageOverlay, voyageDepartureOffset, warmupNusantaraAtlas } from './nusantaraVoyage';
import { drawBaliAmbient, drawBaliDecor, drawBaliHouse, drawBaliPierBoat, drawBaliShopSignAndBooth } from './baliKota';
import { drawPierFoam, drawPierReflections, fishJumpStaysInWater, isOceanWater, isStreamWater, isWater, OCEAN, OCEAN_DOCK, onPier, pierRippleSpots, PIER, STREAM, STREAM_BRIDGE, suakaStreamSpan } from './water';
import { drawFireGround, drawFirePit, fireLightRadius } from './fire';
import { drawScreenAtmosphere, drawWorldCanopySmoke, drawWorldGroundFog } from './fog';
import { bumpSign, drawSign, type SignStyle } from './signs';
import { drawWorldDecor, getSunbeamSprite, VILLAGE_DECORS, warmupDecorations } from './decorations';

export interface RenderOptions { preview?: boolean }

const VILLAGE_TREES: [number, number, number][] = [
  // village & southern lakeside meadow shade trees
  [57, 219, 1.2], [358, 196, 1.05], [78, 427, 1.3], [106, 690, 1], [721, 512, 1.05], [842, 642, 1.15], [352, 470, 0.9],
  [118, 876, 1.18], [338, 868, 1.05], [748, 898, 1.22], [866, 788, 1.12], [878, 944, 1.28],
  // western peat forest stand
  [1132, 142, 1.12], [1268, 154, 1.28], [986, 266, 1.05], [1142, 244, 0.96], [1312, 232, 1.1],
  [1118, 412, 1.08], [1298, 368, 1.18], [1154, 512, 1.15], [992, 566, 1.04], [1306, 588, 1.22],
  [1182, 678, 1.2], [992, 764, 1.12], [1148, 834, 1.25], [1288, 782, 1.15], [1048, 918, 1.3], [1246, 928, 1.22],
  // central canal rim & eastern dipterocarp sanctuary
  [1392, 156, 1.18], [1388, 326, 1.1], [1448, 358, 1.16], [1454, 648, 1.24], [1384, 728, 1.2], [1416, 896, 1.3],
  [1586, 148, 1.26], [1718, 152, 1.34], [1874, 178, 1.28], [1564, 318, 1.12], [1868, 328, 1.32],
  [1546, 518, 1.22], [1748, 488, 1.28], [1882, 496, 1.35], [1638, 648, 1.16], [1884, 686, 1.3],
  [1594, 846, 1.26], [1738, 858, 1.32], [1872, 892, 1.36],
  // Suaka Gambut sanctuary: walkable clearings framing Balai Jaga, Menara Pantau, Stasiun Riset & river bridges
  [1922, 214, 1.24], [2088, 116, 1.28], [2154, 208, 1.16], [2238, 136, 1.28],
  [2356, 150, 1.26], [2612, 112, 1.34], [2602, 196, 1.22], [2648, 256, 1.28],
  [1992, 464, 1.2], [2062, 584, 1.24], [2216, 616, 1.16], [2384, 514, 1.2],
  [2474, 464, 1.22], [2646, 528, 1.34],
  [2008, 706, 1.28], [2104, 884, 1.3], [2200, 900, 1.2], [2362, 852, 1.28],
  [2468, 892, 1.34], [2582, 832, 1.26], [2650, 912, 1.3], [2382, 628, 1.14],
];
const LAKE = { x0: 210, x1: 640, y0: 556, y1: 728 };
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const snap = (v: number) => Math.round(v / 2) * 2;
/** Crisp 2px pixel ellipse ring, drawn without antialiased paths. */
function pixelEllipse(c: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number, color: string, alpha: number) {
  if (alpha <= 0.01) return;
  const prev = c.globalAlpha;
  c.globalAlpha = prev * alpha;
  c.fillStyle = color;
  const steps = Math.max(12, Math.round(rx * 2.4));
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    c.fillRect(snap(cx + Math.cos(a) * rx), snap(cy + Math.sin(a) * ry), 2, 2);
  }
  c.globalAlpha = prev;
}
// A relaxed walking pace: one planted footstep about every 58 world pixels.
const STEP_DISTANCE = 58;
const GAIT_DISTANCE = 104;

interface SignDef { id: string; x: number; y: number; depth: number; style: SignStyle }

/** Layered wooden signage, mounted on posts or hung from chains. */
const VILLAGE_SIGNS: SignDef[] = [
  { id: 'shop-board', x: 565, y: 112, depth: 144, style: { label: 'WARUNG BUDI', kind: 'board', icon: 'shop', w: 88, h: 19, paint: '#5c3626', ink: '#fff1cf', scale: 1.45 } },
  { id: 'shop-open', x: 490, y: 151, depth: 206, style: { label: 'BUKA', kind: 'hanging', w: 38, h: 18, paint: '#275943', ink: '#fff4d4', lantern: true, scale: 1.35 } },
  { id: 'posko', x: 825, y: 132, depth: 193, style: { label: 'POSKO', kind: 'board', icon: 'shield', w: 52, h: 19, paint: '#34523b', ink: '#fff3d1', scale: 1.45 } },
  { id: 'home', x: 210, y: 144, depth: 174, style: { label: 'RUMAH WIRA', kind: 'board', icon: 'home', w: 82, h: 19, paint: '#6e4429', ink: '#fff2cf', scale: 1.38 } },
  { id: 'lake', x: 522, y: 500, depth: 500, style: { label: 'DANAU', sub: 'ISI AIR', kind: 'post', posts: 2, icon: 'drop', dirArrow: 'down', w: 68, h: 29, paint: '#274f57', ink: '#effcf5', scale: 1.38 } },
  { id: 'boat', x: 506, y: 1058, depth: 1058, style: { label: 'DERMAGA', sub: 'KE BALI', kind: 'post', posts: 2, dirArrow: 'down', w: 74, h: 29, paint: '#235366', ink: '#fff6dc', scale: 1.38 } },
  { id: 'forest', x: 884, y: 410, depth: 410, style: { label: 'HUTAN', sub: 'AWAS API', kind: 'post', posts: 1, icon: 'flame', dirArrow: 'right', warn: true, w: 78, h: 29, paint: '#523822', ink: '#fff2c7', scale: 1.42 } },
  { id: 'canal', x: 1252, y: 452, depth: 452, style: { label: 'KANAL', sub: 'ISI AIR', kind: 'post', posts: 1, icon: 'drop', dirArrow: 'right', w: 78, h: 29, paint: '#274f57', ink: '#effcf5', scale: 1.36 } },
  { id: 'suaka', x: 2036, y: 196, depth: 294, style: { label: 'BALAI SUAKA', kind: 'board', icon: 'shield', w: 88, h: 19, paint: '#2d593c', ink: '#f5f9de', scale: 1.38 } },
  { id: 'pantau', x: 2484, y: 108, depth: 197, style: { label: 'MENARA PANTAU', kind: 'board', icon: 'flame', w: 98, h: 18, paint: '#2b573e', ink: '#fff4d6', scale: 1.3 } },
  { id: 'riset', x: 2480, y: 552, depth: 648, style: { label: 'STASIUN RISET', kind: 'board', icon: 'shield', w: 96, h: 19, paint: '#2c5445', ink: '#f4f9e2', scale: 1.36 } },
  { id: 'loket', x: 312, y: 932, depth: 1008, style: { label: 'SYAHBANDAR', kind: 'board', icon: 'shop', w: 86, h: 19, paint: '#264d63', ink: '#fff5d8', scale: 1.34 } },
  { id: 'stream', x: 2234, y: 268, depth: 268, style: { label: 'SUNGAI', sub: 'ISI AIR', kind: 'post', posts: 1, icon: 'drop', dirArrow: 'right', w: 68, h: 29, paint: '#27515a', ink: '#eefcf5', scale: 1.34 } },
  { id: 'menara', x: 2082, y: 484, depth: 490, style: { label: 'JALUR GAMBUT', kind: 'post', posts: 1, icon: 'drop', dirArrow: 'down', w: 88, h: 26, paint: '#355438', ink: '#f2f8d8', scale: 1.3 } },
];
const HOUSE_SIGNS: SignDef[] = [
  { id: 'exit', x: 351, y: 511, depth: 534, style: { label: 'KELUAR', kind: 'board', icon: 'exit', w: 56, h: 19, paint: '#634729', ink: '#fff2c9', scale: 1.32 } },
  { id: 'radio-tag', x: 640, y: 250, depth: 263, style: { label: 'RADIO', kind: 'board', icon: 'radio', w: 48, h: 19, paint: '#344944', ink: '#eefcf2', scale: 1.28 } },
];

interface Hen { x: number; y: number; tx: number; ty: number; wait: number; face: 1 | -1; dist: number; rooster?: boolean }
interface Mem {
  scene: SceneType; time: number; dt: number; collected: Set<string>; fires: Map<string, number>; fireVisual: Map<string, number>;
  water: number; step: number; progress: number; stillSince: number; cough: number;
  shakeX: Spring; shakeY: Spring; nextFish: number; treeState: Map<number, { burnt: boolean; since: number }>;
  pend: Pendulum; pendVel: number; slosh: number; vx: number; vy: number; pvx: number; speed: number; lean: number;
  ripples: RippleField; droplets: DropletField; pourNext: number; splashNext: number; steamNext: number;
  bumped: Map<string, number>; catTail: Spring; wind: Wind; lastX: number; lastY: number;
  propBurn: Map<number, number>; wasPierInWater: boolean; wetSteps: number;
  fillSplashAt: number; fillBubbleNext: number; fillDripNext: number; fillRippleNext: number; fillOverflowAt: number; fillSettleAt: number;
  doors: DoorRig;
  patrols: Record<'bu_sari' | 'manggala', { u: number; forward: boolean; dwell: number; dist: number; nearHold: boolean }>;
  jumpShadows: { ox: number; oy: number; tx: number; dir: -1 | 1; dySwim: number; t0: number; tJump: number; tLand: number; tEnd: number; seed: number; jumped: boolean; landed: boolean }[];
}
let mem: Mem | null = null;
let pending: { at: number; run: () => void }[] = [];
let hens: Hen[] = [];
let tufts: { x: number; y: number; color: string; bloomAt: number }[] | null = null;
let vignette: { w: number; h: number; c: HTMLCanvasElement } | null = null;
const activeFiresBuf: FireHotspot[] = [];
let cutsceneBarsBlend = 0;
let fireGlowSprite: HTMLCanvasElement | null = null;

function getFireGlowSprite(): HTMLCanvasElement {
  if (fireGlowSprite) return fireGlowSprite;
  const c = document.createElement('canvas'); c.width = 96; c.height = 96;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(48, 48, 2, 48, 48, 48);
  g.addColorStop(0, 'rgba(255,220,125,0.46)');
  g.addColorStop(0.28, 'rgba(255,152,54,0.28)');
  g.addColorStop(0.65, 'rgba(235,96,32,0.11)');
  g.addColorStop(1, 'rgba(210,70,24,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 96, 96);
  fireGlowSprite = c;
  return c;
}
const fx = new FxSystem();

// Pre-baked 18x22 grass & wildflower tuft sprites (1 drawImage per tuft instead of 8 fillRects!)
const tuftSpriteCache = new Map<string, HTMLCanvasElement>();
function getTuftSprite(lean: number, flatten: number, bloomColor: string | null): HTMLCanvasElement {
  const key = `${lean}|${flatten}|${bloomColor ?? ''}`;
  const hit = tuftSpriteCache.get(key);
  if (hit) return hit;
  const c = document.createElement('canvas'); c.width = 18; c.height = 22;
  const ctx = c.getContext('2d')!; ctx.imageSmoothingEnabled = false;
  const ox = 9, oy = 20;
  const midLean = lean >> 1;
  R(ctx, ox - 4, oy - 6 + flatten, 2, 6 - flatten, '#4b6d3b');
  R(ctx, ox, oy - 8 + flatten, 2, 8 - flatten, '#567a42');
  R(ctx, ox + 4, oy - 5 + flatten, 2, 5 - flatten, '#4b6d3b');
  R(ctx, ox - 4 + midLean, oy - 8 + flatten, 2, 2, '#86a058');
  R(ctx, ox + midLean, oy - 10 + flatten, 4, 2, '#9db564');
  if (bloomColor) {
    R(ctx, ox + midLean, oy - 12 + flatten, 2, 4, '#567a42');
    R(ctx, ox - 2 + lean, oy - 14 + flatten, 6, 2, bloomColor);
    R(ctx, ox + lean, oy - 16 + flatten, 2, 6, bloomColor);
    R(ctx, ox + lean, oy - 14 + flatten, 2, 2, '#e3a13c');
  }
  tuftSpriteCache.set(key, c);
  return c;
}

// Pre-baked 8-frame Suaka Estuary River-to-Ocean Current & Sandspit Surf Sprite (1 drawImage blit/frame, 0 allocs!)
const ESTUARY_FRAMES: HTMLCanvasElement[] = [];
function getEstuarySprite(frame: number): HTMLCanvasElement {
  const idx = ((frame % 8) + 8) % 8;
  if (ESTUARY_FRAMES[idx]) return ESTUARY_FRAMES[idx];
  const W = 96, H = 72;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const ctx = c.getContext('2d')!; ctx.imageSmoothingEnabled = false;
  const ph = idx / 8;
  const P = (x: number, y: number, w: number, h: number, col: string, a = 1) => {
    ctx.globalAlpha = a; ctx.fillStyle = col; ctx.fillRect(Math.round(x), Math.round(y), w, h);
  };
  const lanes = [-0.68, -0.36, 0, 0.36, 0.68];
  for (let li = 0; li < lanes.length; li++) {
    const lane = lanes[li];
    for (let k = 0; k < 4; k++) {
      const u = (ph + k * 0.25 + Math.abs(lane) * 0.14) % 1;
      const wy = 4 + u * 58;
      const halfSpan = 16 + (u * u * (3 - 2 * u)) * 21;
      const wx = 48 + lane * halfSpan + Math.sin(u * 6.28 + li) * 1.4;
      const alpha = Math.sin(u * Math.PI) * 0.58;
      const col = u < 0.35 ? '#7edcd6' : u < 0.72 ? '#bcf7f2' : '#e6fffd';
      P(wx - 1, wy, 2, 5, col, alpha);
      if (u > 0.3 && u < 0.85) P(wx, wy + 1, 1, 3, '#ffffff', alpha * 0.75);
    }
  }
  const surfRun = Math.sin(ph * Math.PI * 2);
  for (let s = 0; s < 7; s++) {
    const su = s / 6;
    const sy = Math.round(35 - Math.sin(su * Math.PI * 0.85) * 5 - surfRun * 1.5);
    const lx = 10 + s * 2.5;
    const rx = 84 - s * 2.5;
    P(lx, sy, 3, 1, '#ebfffc', 0.48 + (1 - su) * 0.3);
    P(rx, sy, 3, 1, '#ebfffc', 0.48 + (1 - su) * 0.3);
    P(lx + 1, sy + 1, 2, 1, '#9cebe4', 0.32);
    P(rx - 1, sy + 1, 2, 1, '#9cebe4', 0.32);
  }
  for (let b = 0; b < 3; b++) {
    const bu = (ph + b / 3) % 1;
    const by = 40 + bu * 22;
    const rad = 12 + bu * 18;
    const ba = Math.sin(bu * Math.PI) * 0.45;
    for (let a = -5; a <= 5; a++) {
      const bx = 48 + a * (rad / 5.5);
      const arcY = by + (1 - (a * a) / 25) * 3.5;
      P(bx, arcY, 2, 1, Math.abs(a) < 3 ? '#e8fffd' : '#a8f0ea', ba);
    }
  }
  ctx.globalAlpha = 1;
  ESTUARY_FRAMES[idx] = c;
  return c;
}

// Reusable zero-allocation depth-sort command pool (eliminates ~200 closure allocations every frame!)
// kind: 0=collectible, 1=player, 2=sign, 3=cat, 4=houseFrontDoor, 5=villageDoors, 6=tree, 7=prop, 8=npcStatic, 9=npcPatrol, 10=hen, 11=fire, 12=decor
interface SortSlot { y: number; kind: number; idx: number; a: number; b: number; cFlag: boolean }
const sortPool: SortSlot[] = [];
const sortOrder: number[] = [];
let sortCount = 0;
function resetSortQueue() { sortCount = 0; }
function pushSort(y: number, kind: number, idx = 0, a = 0, b = 0, cFlag = false) {
  let slot = sortPool[sortCount];
  if (!slot) {
    slot = { y: 0, kind: 0, idx: 0, a: 0, b: 0, cFlag: false };
    sortPool[sortCount] = slot;
  }
  slot.y = y; slot.kind = kind; slot.idx = idx; slot.a = a; slot.b = b; slot.cFlag = cFlag;
  sortOrder[sortCount] = sortCount;
  sortCount++;
}

const progressOf = (w: GameWorld) => {
  let out = 0;
  for (let i = 0; i < w.fires.length; i++) if (w.fires[i].intensity === 0) out += 10;
  return out;
};

function freshMem(w: GameWorld, prevDoors?: DoorRig): Mem {
  const doors = prevDoors ?? createDoorRig(w.scene);
  if (prevDoors && prevDoors.scene !== w.scene) updateDoors(doors, w, 0.016);
  return {
    scene: w.scene, time: w.time, dt: 0,
    collected: new Set(w.collectibles.filter(c => c.collected).map(c => c.id)),
    fires: new Map(w.fires.map(f => [f.id, f.intensity])),
    fireVisual: new Map(w.fires.map(f => [f.id, f.intensity / f.maxIntensity])),
    water: w.player.waterUnits, step: Math.floor(w.player.animFrame / STEP_DISTANCE), progress: progressOf(w),
    stillSince: w.time, cough: -1, shakeX: new Spring(320, 15), shakeY: new Spring(320, 15),
    nextFish: w.time + 1.6, treeState: new Map(), pend: new Pendulum(0.34, 1.9, 11), pendVel: 0, slosh: 0,
    vx: 0, vy: 0, pvx: 0, speed: 0, lean: 0, ripples: new RippleField(), droplets: new DropletField(),
    pourNext: 0, splashNext: 0, steamNext: 0, bumped: new Map(), catTail: new Spring(190, 7),
    wind: windAt(w.player.x, w.player.y, w.time), lastX: w.player.x, lastY: w.player.y, propBurn: new Map(),
    wasPierInWater: false, wetSteps: 0,
    fillSplashAt: -1, fillBubbleNext: 0, fillDripNext: 0, fillRippleNext: 0, fillOverflowAt: -1, fillSettleAt: -1, jumpShadows: [],
    doors,
    patrols: {
      bu_sari: { u: 0.25, forward: true, dwell: 0, dist: 0, nearHold: false },
      manggala: { u: 0.65, forward: false, dwell: 0, dist: 0, nearHold: false },
    },
  };
}

function getTufts() {
  if (tufts) return tufts;
  tufts = [];
  const colors = ['#f1d36e', '#f3f0e4', '#eaa0b4', '#c9a6e6'];
  for (let i = 0; tufts.length < 118 && i < 1800; i++) {
    const x = 40 + hash(i, 1.7) * 886, y = 80 + hash(i, 9.1) * 880;
    const onRoad = (x > 165 && x < 1005 && y > 244 && y < 356) || (x > 396 && x < 490 && y > 310 && y < 646);
    const nearLake = x > 168 && x < 692 && y > 510 && y < 786;
    const nearYard =
      (x > 308 && x < 434 && y > 218 && y < 258) ||
      (x > 350 && x < 398 && y > 336 && y < 446) ||
      (x > 708 && x < 790 && y > 528 && y < 678) ||
      (x > 130 && x < 246 && y > 850 && y < 928) || (x > 246 && x < 434 && y > 904 && y < 1066) ||
      (x > 462 && x < 756 && y > 844 && y < 918);
    if (onRoad || nearLake || nearYard || isOnUnifiedPath(x, y, 8) || !canStand('village', x, y) || (x > 450 && x < 690 && y < 280)) continue;
    tufts.push({ x: snap(x), y: snap(y), color: colors[i % 4], bloomAt: (i % 10) * 10 });
  }
  return tufts;
}

type PropKind = 'fern' | 'sapling' | 'banana' | 'bush';
interface ForestProp { x: number; y: number; kind: PropKind; scale: number }
let forestProps: ForestProp[] | null = null;

/** Ferns, saplings and banana plants across the expanded 1020x1020 Kalimantan forest. */
function getForestProps() {
  if (forestProps) return forestProps;
  forestProps = [];
  const kinds: PropKind[] = ['fern', 'bush', 'sapling', 'fern', 'banana', 'bush'];
  for (let i = 0; forestProps.length < 128 && i < 2200; i++) {
    const x = 954 + hash(i, 3.3) * 1706, y = 104 + hash(i, 7.7) * 844;
    if (INITIAL_FIRE_HOTSPOTS.some(f => Math.hypot(f.x - x, f.y - y) < 38)) continue;
    if (x > 1324 && x < 1438 && y > 140 && y < 824) continue; // keep full Sekat Bakar watershed & bridge clear
    if (x > 2236 && x < 2368 && y > 96 && y < 1120) continue; // keep full Suaka river & estuary clear
    if (x > 1958 && x < 2116 && y > 170 && y < 362) continue; // Balai Jaga Suaka Gambut & forecourt clearing
    if (x > 2412 && x < 2562 && y > 110 && y < 252) continue; // Menara Pantau Suaka plinth & cobblestone forecourt clearing
    if (x > 2402 && x < 2566 && y > 520 && y < 720) continue; // Stasiun Riset Gambut & forecourt clearing
    if (x > 2208 && x < 2296 && y > 268 && y < 354) continue; // repaired Suaka scooping dock & ramp
    if (x > 2228 && x < 2362 && y > 714 && y < 770) continue; // southern Suaka conservation footbridge
    if (Math.hypot(x - 2572, y - 398) < 42) continue; // sanctuary boundary post
    if (isOnUnifiedPath(x, y, 11)) continue; // never spawn shrubs/saplings/bananas on the unified trail network!
    forestProps.push({ x: snap(x), y: snap(y), kind: kinds[i % kinds.length], scale: 0.85 + hash(i, 11) * 0.58 });
  }
  for (const [x, y] of [
    [196, 596], [662, 618], [242, 764], [612, 750], [176, 686],
    [438, 864], [768, 862], [858, 868],
  ] as [number, number][])
    forestProps.push({ x, y, kind: 'fern', scale: 0.95 });
  return forestProps;
}

function fillTarget(p: PlayerState, a?: GameWorld['action']) {
  if (a?.type === 'fill' && a.target) return a.target;
  if (p.x > 1100) {
    return { x: 1382, y: p.y <= 500 ? 452 : 548 };
  }
  if (p.y >= 546 && p.x >= 405 && p.x <= 479) {
    if (p.y >= 604) return { x: p.x, y: 652 };
    return { x: p.x <= 442 ? 386 : 498, y: Math.max(562, p.y + 10) };
  }
  return { x: Math.max(230, Math.min(620, p.x)), y: Math.max(564, p.y + 34) };
}
function signsFor(scene: SceneType) { return scene === 'house' ? HOUSE_SIGNS : scene === 'bali' ? [] : VILLAGE_SIGNS; }

/** Wira brushing past a sign, or a fire going out, sets it swinging. */
function bumpNearby(w: GameWorld, m: Mem, x: number, y: number, force: number, cooldown = 1.1) {
  for (const s of signsFor(w.scene)) {
    const d = Math.hypot(s.x - x, s.depth - y);
    if (d > 320) continue;
    const last = m.bumped.get(s.id) ?? -99;
    if (w.time - last < cooldown) continue;
    m.bumped.set(s.id, w.time);
    bumpSign(s.id, force * clamp01(1 - d / 320));
  }
}

// ------------------------------------------------------------------ events
function detectEvents(w: GameWorld, m: Mem, motion: boolean, dt: number) {
  const p = w.player;
  for (const item of w.collectibles) {
    if (!item.collected || m.collected.has(item.id)) continue;
    m.collected.add(item.id);
    if (!motion || item.scene !== w.scene) continue;
    for (let i = 0; i < 10; i++) fx.add({ kind: 'spark', x: item.x + (Math.random() - 0.5) * 30, y: item.y - 10 + (Math.random() - 0.5) * 24, life: 0.5 + Math.random() * 0.3, color: '#fbe3a1' });
    for (let i = 0; i < 5; i++) pending.push({ at: w.time + i * 0.07, run: () => fx.add({ kind: 'coin', x: item.x, y: item.y, ox: item.x, oy: item.y - 6, tx: p.x, ty: p.y - 50, life: 0.62 }) });
    pending.push({ at: w.time + 0.5, run: () => fx.add({ kind: 'text', x: w.player.x, y: w.player.y - 96, life: 1.4, color: '#f3d58e', text: `+Rp ${item.rupiahValue / 1000}.000` }) });
    m.shakeY.kick(26); m.shakeX.kick(10);
    bumpNearby(w, m, item.x, item.y, 1.4);
  }
  for (const f of w.fires) {
    const prev = m.fires.get(f.id) ?? f.intensity;
    if (prev > 0 && f.intensity === 0 && motion) {
      pending.push({ at: w.time + 0.28, run: () => {
        for (let i = 0; i < 24; i++) fx.add({ kind: 'puff', x: f.x + (Math.random() - 0.5) * 38, y: f.y - 12 - Math.random() * 22, vx: (Math.random() - 0.3) * 34 + m.wind.dir * 28, vy: -52 - Math.random() * 64, drag: 1.15, size: 9 + Math.random() * 10, grow: 26, life: 1.45 + Math.random() * 0.95, color: i % 4 === 0 ? '#d8efe9' : '#eef2ea', alpha: 0.82 });
        for (let i = 0; i < 24; i++) fx.add({ kind: 'px', x: f.x, y: f.y - 8, vx: (Math.random() - 0.5) * 195, vy: -68 - Math.random() * 140, ay: 430, life: 0.55 + Math.random() * 0.35, size: 2 + Math.random() * 2, color: i % 3 === 0 ? '#544e46' : i % 2 ? '#8fd2d6' : '#e3f6ec' });
        fx.add({ kind: 'ring', x: f.x, y: f.y + 4, size: 4, grow: 58, life: 0.72, color: '#a8ece2', alpha: 0.82, ground: true });
        fx.add({ kind: 'ring', x: f.x, y: f.y + 4, size: 2, grow: 34, life: 0.52, color: '#ffffff', alpha: 0.65, ground: true });
        fx.add({ kind: 'text', x: f.x, y: f.y - 62, life: 1.5, color: '#bfe8a8', text: '+10%' });
        fx.add({ kind: 'text', x: w.player.x, y: w.player.y - 96, life: 1.5, color: '#f3d58e', text: '+Rp 6.000' });
        if (mem) { mem.shakeY.kick(70); mem.shakeX.kick(26); }
        bumpNearby(w, m, f.x, f.y, 4.2, 0.4);
      } });
    }
    m.fires.set(f.id, f.intensity);
    // eased flame height so fire shrinks and flares smoothly
    const target = f.intensity / f.maxIntensity;
    const cur = m.fireVisual.get(f.id) ?? target;
    m.fireVisual.set(f.id, cur + (target - cur) * Math.min(1, dt * 5.5));
  }
  if (p.waterUnits > m.water && motion) {
    m.wetSteps = 5;
    if (w.action?.type !== 'fill') {
      const tgt = fillTarget(p, w.action);
      m.ripples.add(tgt.x, tgt.y, 1.1, 42);
    }
  }
  m.water = p.waterUnits;
  const step = Math.floor(p.animFrame / STEP_DISTANCE);
  // Full timber-deck awareness across all piers, bridges, Bali boat & Titian Gambut boardwalks (ARI #23)
  const nowOnPier = w.scene === 'village' && onPier(p.x, p.y);
  const onSuakaBridge = w.scene === 'village' && (
    (p.x >= 2254 && p.x <= 2346 && p.y >= 326 && p.y <= 378) ||
    (p.x >= 2252 && p.x <= 2348 && p.y >= 722 && p.y <= 762)
  );
  const onWoodDeck = nowOnPier || onSuakaBridge || w.aboardBoat || (w.scene === 'village' && (
    (p.x >= 380 && p.x <= 482 && p.y >= 1080 && p.y <= 1240) ||
    (p.x >= 2216 && p.x <= 2290 && p.y >= 280 && p.y <= 346) ||
    (p.x >= 1336 && p.x <= 1428 && p.y >= 474 && p.y <= 526) ||
    (p.x >= 1136 && p.x <= 1196 && p.y >= 334 && p.y <= 352) ||
    (p.x >= 1550 && p.x <= 1610 && p.y >= 397 && p.y <= 415) ||
    (p.x >= 1894 && p.x <= 1962 && p.y >= 341 && p.y <= 360) ||
    (p.x >= 2122 && p.x <= 2196 && p.y >= 343 && p.y <= 362) ||
    (p.x >= 2416 && p.x <= 2484 && p.y >= 353 && p.y <= 372) ||
    (p.x >= 2544 && p.x <= 2568 && p.y >= 284 && p.y <= 336) ||
    (p.x >= 2112 && p.x <= 2148 && p.y >= 518 && p.y <= 580) ||
    (p.x >= 2576 && p.x <= 2600 && p.y >= 504 && p.y <= 572)
  ));
  const pierSpots = nowOnPier ? pierRippleSpots(p.x, p.y) : [];
  const onPierWater = pierSpots.length > 0;
  if (p.isMoving && step !== m.step && motion) {
    if (onSuakaBridge && p.x >= 2272 && p.x <= 2328) {
      m.ripples.add(p.x, p.y < 500 ? 382 : 764, 0.22, 16);
    } else if (!onWoodDeck) {
      const onSand = w.scene === 'village' && p.y > 984 && p.y < 1106;
      const col = onSand ? '#e4cf9c' : w.scene === 'village' ? '#cdb88c' : '#b48c5e';
      fx.add({ kind: 'puff', x: p.x - Math.sign(m.vx) * 5, y: p.y + 2, vx: -m.vx * 0.08, vy: -12, drag: 4, size: 3, grow: 7, life: 0.34, color: col, alpha: 0.34 });
      // Beach sand & damp post-scoop footprints (ARI #24)
      if (onSand) {
        fx.add({ kind: 'print', x: p.x, y: p.y + 2, life: 2.2, color: '#b59c6b', alpha: 0.52, ground: true });
      } else if (m.wetSteps > 0) {
        m.wetSteps--;
        fx.add({ kind: 'print', x: p.x, y: p.y + 2, life: 1.8, color: '#4d5c4e', alpha: 0.45, ground: true });
      }
      if (p.hasNewShoes) {
        fx.add({ kind: 'spark', x: p.x + (p.dir === 'left' ? 10 : -10), y: p.y - 4, life: 0.26, color: step % 2 === 0 ? '#f8d670' : '#fff4c2' });
      }
    }
  }
  if (motion && onPierWater) {
    // One soft arrival ripple once the jetty reaches open water; no spray, dust,
    // shoe sparkles, or bucket drips are emitted from the wooden deck.
    if (!m.wasPierInWater) {
      const nearest = pierSpots.reduce((best, spot) => Math.abs(spot[0] - p.x) < Math.abs(best[0] - p.x) ? spot : best, pierSpots[0]);
      m.ripples.add(nearest[0], nearest[1], 0.23, 15);
    } else if (p.isMoving && step !== m.step) {
      // A quiet ring at the adjacent piling once per relaxed footfall.
      const spot = pierSpots[Math.abs(step) % pierSpots.length];
      m.ripples.add(spot[0], spot[1], 0.14, 12);
    }
  }
  m.wasPierInWater = onPierWater;
  m.step = step;
  if (p.isMoving || w.action) m.stillSince = w.time;
  const prog = progressOf(w);
  if (prog === 100 && m.progress < 100 && motion) {
    for (let i = 0; i < 84; i++) pending.push({ at: w.time + 0.75 + i * 0.038, run: () => fx.add({
      kind: i % 3 === 0 ? 'seed' : 'leaf',
      x: w.player.x - 300 + Math.random() * 600, y: w.player.y - 260,
      vy: 38 + Math.random() * 30, life: 4.8,
      color: ['#b9d27a', '#f1d36e', '#eaa0b4', '#f3f0e4', '#e8b86b'][i % 5],
    }) });
    for (let i = 0; i < 22; i++) fx.add({ kind: 'spark', x: p.x + (Math.random() - 0.5) * 96, y: p.y - 42 - Math.random() * 64, life: 1.0 + Math.random() * 0.6, color: i % 2 ? '#fbe3a1' : '#9cf7d4' });
    fx.add({ kind: 'ring', x: p.x, y: p.y + 4, size: 6, grow: 72, life: 0.85, color: '#b8f5c8', alpha: 0.75, ground: true });
    m.shakeY.kick(40);
  }
  m.progress = prog;
  if (w.cutscene === 0 && w.scene === 'village') {
    const cycle = Math.floor(w.time / 2.6);
    if (cycle !== m.cough && motion) {
      for (let i = 0; i < 3; i++) pending.push({ at: w.time + i * 0.18, run: () => fx.add({ kind: 'puff', x: w.player.x + 4, y: w.player.y - 58, vx: 18 + m.wind.dir * 20, vy: -16, drag: 1, size: 5, grow: 13, life: 1, color: '#a9a596', alpha: 0.6 }) });
      m.shakeX.kick(6);
    }
    m.cough = cycle;
  }
  // swinging bucket flicks water out when the pendulum whips round
  if (motion && p.waterUnits > 0 && w.scene === 'village' && !nowOnPier && p.isMoving && Math.abs(m.pendVel) > 4.6 && Math.random() < dt * 0.5) {
    const hp = handPoint(playerSpec(w, m, m.time));
    m.droplets.add(p.x + hp.x, p.y + hp.y + 8, m.vx * 0.16 + m.pendVel * 8, -24, 1.5, 0.32);
  }
}

// ------------------------------------------------------------------ ambient life
function updateHens(w: GameWorld, dt: number) {
  if (!hens.length) hens = [0, 1, 2, 3, 4].map(i => ({
    x: 96 + i * 54, y: 396 + (i % 3) * 24, tx: 120 + i * 50, ty: 420, wait: i * 0.7, face: 1 as const, dist: 0, rooster: i === 0,
  }));
  const p = w.player;
  for (const h of hens) {
    const dp = Math.hypot(h.x - p.x, h.y - p.y);
    let speed = 30;
    if (dp < 66 && w.scene === 'village') {
      h.tx = h.x + (h.x - p.x) / dp * 72; h.ty = h.y + (h.y - p.y) / dp * 52; h.wait = 0; speed = 105;
    } else if (h.wait > 0) { h.wait -= dt; continue; }
    h.tx = Math.max(56, Math.min(340, h.tx)); h.ty = Math.max(372, Math.min(500, h.ty));
    const dx = h.tx - h.x, dy = h.ty - h.y, d = Math.hypot(dx, dy);
    if (d < 2) { h.wait = 1 + Math.random() * 2.5; h.tx = 60 + Math.random() * 270; h.ty = 375 + Math.random() * 120; continue; }
    const mv = Math.min(d, speed * dt);
    h.x += dx / d * mv; h.y += dy / d * mv; h.dist += mv;
    if (Math.abs(dx) > 0.5) h.face = dx > 0 ? 1 : -1;
  }
}

function spawnAmbient(w: GameWorld, m: Mem, dt: number, view: Viewport) {
  const rnd = Math.random, wind = m.wind;
  if (w.scene === 'village') {
    const left = view.x - view.width / view.scale / 2, top = view.y - view.height / view.scale / 2;
    const vw = view.width / view.scale;
    let activeCount = 0;
    for (let fi = 0; fi < w.fires.length; fi++) { if (w.fires[fi].intensity > 0) activeCount++; }
    for (let fi = 0; fi < w.fires.length; fi++) {
      const f = w.fires[fi];
      if (f.intensity <= 0) continue;
      if (f.x < left - 180 || f.x > left + vw + 180) continue;
      if (rnd() < dt * 7) fx.add({ kind: 'px', x: f.x + (rnd() - 0.5) * 30, y: f.y - 20, vx: 10 + rnd() * 26 + wind.dir * 40, vy: -52 - rnd() * 40, ay: -18, drag: 0.35, life: 1.3 + rnd(), size: 2, color: ['#f7c16a', '#ee8a45', '#ffe2a0'][Math.floor(rnd() * 3)] });
      if (rnd() < dt * 4.5) fx.add({ kind: 'ember', x: f.x + (rnd() - 0.5) * 24, y: f.y - 24 - rnd() * 14, vx: wind.dir * (68 + wind.gust * 46) + (rnd() - 0.5) * 20, vy: -34 - rnd() * 28, ay: 14, drag: 0.25, life: 0.95 + rnd() * 0.55, color: '#ffd978', alpha: 0.92 });
      if (rnd() < dt * 15) fx.add({ kind: 'flame', x: f.x + (rnd() - 0.5) * 26, y: f.y - 22 - rnd() * 18, vx: wind.dir * 22, vy: -60, life: 0.36, size: 6, color: '#f39a43' });
      if (rnd() < dt * 2.6) fx.add({ kind: 'puff', x: f.x + (rnd() - 0.5) * 16, y: f.y - 46, vx: 16 + rnd() * 14 + wind.dir * 46, vy: -30 - rnd() * 14, size: 10, grow: 18, life: 3, color: '#7f7a6d', alpha: 0.45 });
    }
    if (activeCount && rnd() < dt * activeCount * 1.5) fx.add({ kind: 'leaf', x: left + rnd() * vw, y: top - 6, vx: wind.dir * 26, vy: 20 + rnd() * 16, life: 6, color: rnd() < 0.5 ? '#b5afa0' : '#8d887c', alpha: 0.75 });
    if (rnd() < dt * 0.7) {
      const t = VILLAGE_TREES[Math.floor(rnd() * VILLAGE_TREES.length)];
      if (!w.fires.some(f => f.intensity > 0 && Math.abs(f.x - t[0]) < 190 && Math.hypot(f.x - t[0], f.y - t[1]) < 190)) {
        const cc = canopyCenter(t[2], t[0], t[1]);
        fx.add({ kind: 'leaf', x: t[0] + (rnd() - 0.5) * cc.w * 0.6, y: cc.y, vx: wind.dir * 30, vy: 22 + rnd() * 12, life: 4.6, color: rnd() < 0.6 ? '#86ad58' : '#e0c062' });
      }
    }
    if (rnd() < dt * 0.9) {
      const x = LAKE.x0 + rnd() * (LAKE.x1 - LAKE.x0), y = LAKE.y0 + rnd() * (LAKE.y1 - LAKE.y0);
      if (isWater(x, y)) m.ripples.add(x, y, 0.5 + rnd() * 0.4, 16 + rnd() * 10);
    }
    if (rnd() < dt * 1.1) {
      const sx = STREAM.x0 + 6 + rnd() * (STREAM.x1 - STREAM.x0 - 12);
      const sy = STREAM.y0 + 60 + rnd() * (STREAM.y1 - STREAM.y0 - 130);
      if (isStreamWater(sx, sy)) m.ripples.add(sx, sy, 0.32 + rnd() * 0.3, 13 + rnd() * 8);
    }
    if (w.time > m.nextFish) {
      m.nextFish = w.time + 2.6 + rnd() * 2.6;
      // Pick open water comfortably clear of the wooden pier so splash droplets & swim-out stay in open water
      const eastSide = rnd() < 0.45;
      const x = eastSide ? (508 + rnd() * 82) : (246 + rnd() * 102);
      const y = LAKE.y0 + 36 + rnd() * 104;
      const dir: -1 | 1 = eastSide ? (x > 552 ? -1 : 1) : (x > 304 ? -1 : 1);
      const dist = 38 + Math.round(rnd() * 8);
      if (fishJumpStaysInWater(x, y, dir, dist) && Math.abs(x - 442) > 60 && Math.abs(x + dist * dir - 442) > 60) {
        const life = 0.78 + rnd() * 0.1;
        const tJump = w.time + 0.62;
        m.jumpShadows.push({
          ox: x, oy: y, tx: x + dist * dir, dir, dySwim: (rnd() - 0.5) * 18,
          t0: w.time, tJump, tLand: tJump + life, tEnd: tJump + life + 1.55,
          seed: rnd() * 99, jumped: false, landed: false,
        });
      }
    }
    for (const jf of m.jumpShadows) {
      if (!jf.jumped && w.time >= jf.tJump) {
        jf.jumped = true;
        const life = jf.tLand - jf.tJump;
        m.ripples.add(jf.ox, jf.oy, 0.88, 30);
        for (let i = 0; i < 4; i++) m.droplets.add(jf.ox, jf.oy - 2, (rnd() - 0.5) * 32 - jf.dir * 12, -38 - rnd() * 26, 1.4, 0.3);
        fx.add({ kind: 'fish', x: jf.ox, y: jf.oy, ox: jf.ox, oy: jf.oy, tx: jf.tx, ty: jf.oy, life, seed: jf.seed });
      }
      if (!jf.landed && w.time >= jf.tLand) {
        jf.landed = true;
        if (isWater(jf.tx, jf.oy)) {
          m.ripples.add(jf.tx, jf.oy, 1.12, 38);
          for (let i = 0; i < 7; i++) m.droplets.add(jf.tx, jf.oy - 2, (rnd() - 0.5) * 50 + jf.dir * 10, -52 - rnd() * 36, 1.5, 0.38);
        }
      }
    }
    if (m.jumpShadows.length) {
      let jw = 0;
      for (let ji = 0; ji < m.jumpShadows.length; ji++) {
        if (w.time < m.jumpShadows[ji].tEnd) m.jumpShadows[jw++] = m.jumpShadows[ji];
      }
      m.jumpShadows.length = jw;
    }
  } else if (Math.random() < dt * 0.5) {
    // dust motes catching the light inside the house
    fx.add({ kind: 'leaf', x: 320 + Math.random() * 220, y: 200 + Math.random() * 120, vx: 4, vy: 6, life: 5, color: '#f3d999', alpha: 0.5 });
  }
}

// ------------------------------------------------------------------ fire
function drawFire(c: CanvasRenderingContext2D, f: FireHotspot, t: number, idx: number, now: number, level: number, wind: Wind, reduced: boolean) {
  let k = level;
  if (f.intensity === 0) {
    const since = f.extinguishedAt === undefined ? 99 : now - f.extinguishedAt;
    if (since > 0.75 && level <= 0.02) return;
    if (since <= 0.75) k = Math.max(k, since < 0.3 ? 1 : 1 - (since - 0.3) / 0.45);
  }
  drawFirePit(c, { x: f.x, y: f.y, t, level: k, seed: idx, wind, reduced });
}

function drawPropAlpha(c: CanvasRenderingContext2D, kind: 'fern' | 'sapling' | 'banana' | 'bush', x: number, y: number, burnt: boolean, sway: number, scale: number, alpha: number) {
  const prev = c.globalAlpha;
  c.globalAlpha = prev * Math.max(0, Math.min(1, alpha));
  drawProp(c, kind, x, y, burnt, sway, scale);
  c.globalAlpha = prev;
}

function drawBird(c: CanvasRenderingContext2D, x: number, y: number, up: boolean, wind: Wind) {
  const pts = up ? [[-6, -2], [-4, 0], [-2, 0], [0, 0], [2, 0], [4, -2]] : [[-6, 2], [-4, 0], [-2, 0], [0, 0], [2, 0], [4, 2]];
  pts.forEach(([dx, dy]) => R(c, snap(x) + dx + Math.round(wind.dir * 2), snap(y) + dy, 2, 2, '#2b302a'));
}

function npcSpec(who: Who, x: number, y: number, w: GameWorld, t: number): FrameSpec {
  const p = w.player;
  const seed = who === 'budi' ? 0.7 : who === 'pak_rt' ? 2.3 : who === 'bu_sari' ? 1.5 : 3.1;
  const near = w.scene === 'village' && Math.hypot(p.x - x, p.y - y) < 130;
  const allSafe = !w.fires.some(f => f.intensity > 0);
  let dir: Direction = 'down';
  if (near) { const dx = p.x - x, dy = p.y - y; dir = Math.abs(dx) > Math.abs(dy) * 1.2 ? (dx > 0 ? 'right' : 'left') : dy < 0 ? 'up' : 'down'; }
  let pose: Pose = 'stand';
  if (allSafe && ((t + seed) % 6.2) < 1.8) { pose = 'celebrate'; dir = 'down'; }
  else if (w.emote && near) { pose = 'wave'; dir = 'down'; }
  else if (who === 'budi') {
    const cyc = (t + 1.3) % (near ? 4.2 : 8.4);
    if (dir === 'down' && cyc < 1.4) pose = 'wave';
    else if (!near && cyc > 4.2 && cyc < 6.4) { pose = 'wipe'; dir = 'down'; }
  } else if (who === 'pak_rt') {
    const cyc = (t + 2.0) % 9.2;
    if (w.cutscene === 1 || (!near && !allSafe && cyc < 2.0)) { pose = 'point'; dir = 'down'; }
    else if (!near && cyc >= 4.6 && cyc < 6.6) { pose = 'radio_check'; dir = 'down'; }
  }
  const talking = w.dialogue?.portrait === who || (who === 'pak_rt' && pose === 'radio_check');
  const glancePhase = Math.floor((t + seed) / 2.2) % 4;
  return {
    who, dir, pose, frame: Math.floor(t * 6) % 4, blink: (t + seed) % 4.7 > 4.55, holding: false, newShoes: false,
    flutter: Math.floor(t * 3 + seed) % 2, breath: Math.floor((t + seed) / 1.1) % 2,
    mouth: talking && Math.floor(t * 7) % 2 === 0,
    glance: pose === 'stand' && dir === 'down' && !near ? (glancePhase === 1 ? -1 : glancePhase === 3 ? 1 : 0) : 0,
    sway: 0,
  };
}

/** Stateful, distance-locked patrol for Ibu Sari (village weaver) & Petugas Raka (Manggala Agni ranger). */
function patrolNpc(
  who: 'bu_sari' | 'manggala',
  ax: number, ay: number, bx: number, by: number,
  m: Mem | null, w: GameWorld, t: number, motion: boolean,
): { x: number; y: number; vx: number; spec: FrameSpec } {
  const p = w.player;
  const allSafe = !w.fires.some(f => f.intensity > 0);
  const segLen = Math.max(1, Math.hypot(bx - ax, by - ay));
  const strollSpeed = 34; // calm village strolling pace (px/s)
  const st = m ? m.patrols[who] : { u: 0.25, forward: true, dwell: 0, dist: 0, nearHold: false };

  let curX = ax + (bx - ax) * st.u;
  let curY = ay + (by - ay) * st.u;
  const distP = Math.hypot(p.x - curX, p.y - curY);
  // Hysteresis prevents rapid walk/stand toggling at the greeting radius boundary
  if (st.nearHold) {
    if (distP > 106) st.nearHold = false;
  } else if (distP < 86) {
    st.nearHold = true;
  }

  let moving = false;
  let vx = 0;
  const dt = m && motion ? m.dt : 0;
  if (motion && !st.nearHold) {
    if (st.dwell > 0) {
      st.dwell = Math.max(0, st.dwell - dt);
    } else {
      moving = true;
      const stepPx = strollSpeed * dt;
      const du = stepPx / segLen;
      if (st.forward) {
        st.u += du;
        if (st.u >= 1) { st.u = 1; st.forward = false; st.dwell = 2.6; moving = false; }
      } else {
        st.u -= du;
        if (st.u <= 0) { st.u = 0; st.forward = true; st.dwell = 2.4; moving = false; }
      }
      if (moving) {
        st.dist += stepPx;
        vx = ((bx - ax) / segLen) * strollSpeed * (st.forward ? 1 : -1);
      }
    }
  }
  curX = Math.round(ax + (bx - ax) * st.u);
  curY = Math.round(ay + (by - ay) * st.u);

  let dir: Direction = 'down';
  if (moving) {
    if (Math.abs(bx - ax) >= Math.abs(by - ay)) dir = st.forward ? 'right' : 'left';
    else dir = st.forward ? 'down' : 'up';
  } else if (st.nearHold) {
    const dx = p.x - curX, dy = p.y - curY;
    dir = Math.abs(dx) > Math.abs(dy) * 1.25 ? (dx > 0 ? 'right' : 'left') : dy < 0 ? 'up' : 'down';
  }

  let pose: Pose = moving ? 'walk' : 'stand';
  if (!moving) {
    if (allSafe && ((t + (who === 'bu_sari' ? 0.8 : 2.1)) % 5.8) < 1.8) { pose = 'celebrate'; dir = 'down'; }
    else if (st.nearHold && (w.emote || ((t + 0.6) % 4.6) < 1.4)) { pose = 'wave'; if (w.emote) dir = 'down'; }
    else if (!st.nearHold && who === 'manggala' && !allSafe) {
      pose = st.u > 0.5 ? 'radio_check' : 'point';
      dir = st.u > 0.5 ? 'down' : 'right';
    } else if (!st.nearHold && who === 'bu_sari' && st.u > 0.5) {
      pose = 'wipe'; dir = 'down';
    }
  }

  const npcGaitLen = 84;
  const walkFrame = Math.floor(st.dist / (npcGaitLen / 8)) & 7;
  const idleFrame = Math.floor(t * 5.5) & 3;
  const gait = (st.dist % npcGaitLen) / npcGaitLen;
  const seed = who === 'bu_sari' ? 1.7 : 3.4;
  return {
    x: curX, y: curY, vx,
    spec: {
      who, dir, pose,
      frame: pose === 'walk' ? walkFrame : idleFrame,
      blink: (t + seed) % 4.5 > 4.35,
      holding: false, newShoes: false,
      flutter: Math.floor(t * (moving ? 6 : 3)) % 2,
      breath: Math.floor((t + seed) / 1.05) % 2,
      mouth: (pose === 'radio_check' || pose === 'celebrate') && Math.floor(t * 6) % 2 === 0,
      glance: 0, sway: moving ? 1 : 0, gait,
    },
  };
}

function playerSpec(w: GameWorld, m: Mem | null, t: number): FrameSpec {
  const p = w.player, a = w.action;
  let pose: Pose = p.isMoving ? 'walk' : 'stand';
  let dir = p.dir;
  if (a?.type === 'pour') { pose = 'pour'; dir = a.target.x >= p.x ? 'right' : 'left'; }
  else if (a?.type === 'fill') pose = 'fill';
  else if (w.cutscene === 0 && w.scene === 'village' && (w.time % 2.6) < 0.8) pose = 'cough';
  else if (w.emote && !p.isMoving) {
    dir = 'down';
    pose = emoteVisual(w.emote).pose;
  }
  const emoteFps = w.emote?.id === 'six_seven' ? 7 : 6;
  const frame = (w.emote && !p.isMoving)
    ? Math.floor(w.emote.age * emoteFps) % 4
    : pose === 'walk'
      ? Math.floor(p.animFrame / (GAIT_DISTANCE / 8)) % 8
      : Math.floor(p.animFrame / (GAIT_DISTANCE / 4)) % 4;
  const gait = (p.animFrame % GAIT_DISTANCE) / GAIT_DISTANCE;
  const still = m ? w.time - m.stillSince : 0;
  const g = Math.floor(still / 1.6) % 4;
  const talking = w.dialogue?.portrait === 'wira';
  const twoHandEmote = pose === 'juggle67' || pose === 'celebrate';
  return {
    who: 'wira', avatar:w.avatar, dir, pose, frame,
    blink: pose === 'cough' || (!twoHandEmote && t % 4.3 > 4.16),
    holding: p.bucketType !== 'none' && pose !== 'pour' && !twoHandEmote,
    newShoes: p.hasNewShoes,
    flutter: Math.floor(t * (p.isMoving ? 9 : 3)) % 3,
    breath: Math.floor(t / 0.9) % 2,
    mouth: pose === 'cough' || (!!w.emote && (pose === 'celebrate' ? (frame === 1 || frame === 2) : frame % 2 === 0)) || (talking && Math.floor(t * 7) % 2 === 0),
    glance: pose === 'stand' && dir === 'down' && still > 3 ? (g === 1 ? -1 : g === 3 ? 1 : 0) : 0,
    sway: p.isMoving ? (frame === 1 || frame === 2 ? 1 : 0) : Math.floor(t * 1.2) % 2,
    gait,
  };
}

function bucketPose(w: GameWorld, spec: FrameSpec, m: Mem | null) {
  const p = w.player, a = w.action;
  const hp = handPoint(spec);
  const handX = p.x + hp.x, handY = p.y + hp.y;
  let x = handX, y = handY;
  // A brim-full bucket damps the pendulum: heavy water barely swings, an empty one rings freely.
  const angle = a?.type === 'pour' ? 0 : (m ? m.pend.angle * 0.62 * (1 - 0.38 * (p.waterUnits / Math.max(1, p.maxWaterUnits))) : 0);
  const side = spec.dir === 'left' ? -1 : 1;
  let pourAngle = angle;
  let submerge = 0; // 0 = in air, 1 = deep underwater
  let fillRatio = p.waterUnits / Math.max(1, p.maxWaterUnits);
  let phase = 0; // 0..1 through the fill choreography
  let rope: { x: number; y: number; taut: number } | null = null;
  let waterY = y + 999;

  if (spec.pose === 'juggle67' || spec.pose === 'celebrate') {
    // Wira sets the bucket neatly on the ground beside his right boot while emoting with both hands
    x = p.x + 20;
    y = p.y - 6;
    pourAngle = 0;
  } else if (a?.type === 'pour') {
    const k = clamp01(a.age / 0.65);
    const tilt = k < 0.18 ? (k / 0.18) * 0.45 : k < 0.55 ? 0.45 + ((k - 0.18) / 0.37) * 1.05 : 1.5 * (1 - (k - 0.55) / 0.45);
    pourAngle = side * tilt;
  } else if (a?.type === 'fill') {
    const tgt = fillTarget(p, a);
    waterY = tgt.y;
    phase = clamp01(a.age / FILL_DURATION);
    const sideSign = tgt.x >= handX ? 1 : -1;
    // 0.00-0.18 anticipation + cast: the bucket leaves the hand on a slack rope
    // 0.18-0.30 breaking the surface: tips over, plunges in, first splash
    // 0.30-0.58 scoop: sinks, rights itself, water glugs in with visible gulps
    // 0.58-1.00 heavy haul: brim-full bucket drags up, shedding runoff, rope snaps taut
    if (phase < 0.18) {
      const u = phase / 0.18;
      const ease = u * u * (3 - 2 * u);
      x = handX + (tgt.x - handX) * ease;
      y = handY + (waterY - 28 - handY) * ease - Math.sin(u * Math.PI) * 16;
      pourAngle = sideSign * u * 0.55;
      submerge = 0;
      fillRatio = 0;
      rope = { x: handX, y: handY, taut: 0.2 + u * 0.3 };
    } else if (phase < 0.30) {
      const u = (phase - 0.18) / 0.12;
      const ease = u * u;
      x = tgt.x + Math.sin(u * Math.PI) * 1.5;
      // rim travels from just above the surface down onto it; the body stays hidden by cropRows
      y = (waterY - 28) + 26 * ease;
      pourAngle = sideSign * (0.55 + u * 0.5);
      submerge = 0.12 + u * 0.8;
      fillRatio = 0;
      rope = { x: handX, y: handY, taut: 0.5 + u * 0.3 };
    } else if (phase < 0.58) {
      const u = (phase - 0.30) / 0.28;
      const dip = Math.sin(Math.min(1, u * 1.15) * Math.PI);
      x = tgt.x + Math.sin(u * Math.PI * 1.5 + 0.4) * 2;
      y = waterY - 6 + dip * 3;
      // the mouth tips toward the current, then rights itself as it fills
      pourAngle = sideSign * (1.02 * (1 - u * 0.62) - 0.07 * Math.sin(u * Math.PI * 4));
      submerge = Math.min(1, 0.86 + dip * 0.22);
      // three thirsty gulps, not a linear meter
      fillRatio = u < 0.34 ? u * 1.25 : u < 0.62 ? 0.43 + (u - 0.34) * 0.42 : clamp01(0.55 + (u - 0.62) * 2.3);
      rope = { x: handX, y: handY, taut: 0.64 + dip * 0.28 };
    } else {
      const u = (phase - 0.58) / 0.42;
      const ease = 1 - Math.pow(1 - u, 2.1);
      // a full bucket is heavy: it lags, sways on the rope and settles late
      x = tgt.x + (handX - tgt.x) * ease + Math.sin(u * Math.PI * 3.2) * (1 - u) * 2.4;
      y = (waterY - 13) + (handY - (waterY - 13)) * ease - Math.sin(u * Math.PI) * 4;
      pourAngle = Math.sin(u * Math.PI * 2) * 0.15 * (1 - u) + sideSign * 0.05 * (1 - u);
      submerge = Math.max(0, 1 - u * 3.4) * 0.5;
      fillRatio = 1;
      rope = u < 0.94 ? { x: handX, y: handY, taut: 1 } : null;
    }
  }
  return { x, y, angle: pourAngle, rope, side, submerge, fillRatio, waterY, phase };
}

function drawPlayer(c: CanvasRenderingContext2D, w: GameWorld, spec: FrameSpec, m: Mem | null, t: number, wind: Wind) {
  const p = w.player;
  const vDep = w.aboardBoat ? voyageDepartureOffset(w.voyageAge) : { dx: 0, dy: 0, phase: 0 };
  if (w.voyageAge != null && w.aboardBoat) {
    spec = { ...spec, dir: 'right', pose: 'wave' };
  } else if (w.scene === 'bali' && w.baliCutsceneAge != null && w.baliCutsceneAge >= 6.0 && w.baliCutsceneAge < 7.9) {
    spec = { ...spec, dir: 'up', pose: 'wave' };
  }
  c.save();
  if (vDep.dx || vDep.dy) c.translate(vDep.dx, vDep.dy);
  const hopY = emoteHopOffset(w.emote ?? null, w.reducedMotion);
  drawEmoteGround(c, w.emote ?? null, p.x, p.y, w.reducedMotion);
  const boatShadowBob = w.aboardBoat && !w.reducedMotion ? Math.round(Math.sin(t * 2.1) * 2) : 0;
  drawShadow(c, p.x, p.y + boatShadowBob, (spec.pose === 'fill' ? 34 : 30) + Math.round(hopY * 0.4));
  const motion: MotionInfo | undefined = m ? { dt: m.dt, vx: m.vx, vy: m.vy, speed: m.speed, lean: m.lean, wind, reduced: w.reducedMotion } : undefined;
  if (p.hasNewShoes && p.isMoving && m) {
    const back = p.dir === 'left' ? 1 : p.dir === 'right' ? -1 : 0;
    if (back) for (let i = 0; i < 3; i++) {
      const len = 6 + ((Math.floor(t * 12) + i) % 3) * 4;
      R(c, p.x + back * (18 + i * 2) - (back < 0 ? len : 0), p.y - 34 + i * 10, len, 2, i === 1 ? '#f8d670' : '#f3ead4');
    }
  }
  const hasBucket = p.bucketType !== 'none';
  const bp = hasBucket ? bucketPose(w, spec, m) : null;
  const big = p.bucketType === 'big';
  const paintBucket = () => {
    if (!bp) return;
    if (bp.rope) {
      const n = 11;
      // Slack while casting, taut straight line while hauling heavy water up!
      const slack = (1 - bp.rope.taut) * 9;
      for (let i = 0; i <= n; i++) {
        const u = i / n;
        const sag = Math.sin(u * Math.PI) * slack;
        const rx = snap(bp.rope.x + (bp.x - bp.rope.x) * u);
        const ry = snap(bp.rope.y + (bp.y + 2 - bp.rope.y) * u + sag);
        R(c, rx, ry, 2, 2, i % 2 ? '#dfc58c' : '#9c7f4c');
      }
    }
    const fillPhase = w.action?.type === 'fill' ? bp.phase : 0;
    const live = !w.reducedMotion;
    if (w.action?.type === 'fill' && bp.submerge > 0.02) {
      const surfY = snap(bp.waterY);
      const cropRows = Math.max(1, Math.min(9, Math.round(bp.submerge * 6) + 1));
      const mouthY = snap(bp.y) + (big ? 8 : 7);

      // 1. Surface depression + concentric pressure rings: the lake visibly makes room for the bucket.
      if (live) {
        pixelEllipse(c, bp.x, surfY + 2, big ? 16 : 13, 4.5, '#102b30', 0.30);
        for (let i = 0; i < 3; i++) {
          const u = (t * 1.35 + i / 3) % 1;
          pixelEllipse(c, bp.x, surfY, (big ? 13 : 10) + u * (big ? 20 : 16), 3 + u * 4.6, '#dff8f2', 0.34 * (1 - u) * (0.4 + bp.submerge * 0.6));
        }
      } else {
        pixelEllipse(c, bp.x, surfY, big ? 14 : 11, 3.6, '#dff8f2', 0.3);
      }

      // 2. Bucket under the surface (soft ghost) then the cropped, real bucket breaking the waterline.
      c.globalAlpha = 0.32;
      drawBucketLive(c, snap(bp.x), snap(bp.y), big, bp.fillRatio, 0, t, 2, bp.angle, 0);
      c.globalAlpha = 1;
      drawBucketLive(c, snap(bp.x), snap(bp.y), big, bp.fillRatio, 0, t, 2, bp.angle, cropRows);
      const collarW = (big ? 22 : 18) + (Math.round(Math.sin(t * 14)) * 2);
      c.globalAlpha = 0.55;
      R(c, snap(bp.x - collarW / 2), surfY - 1, collarW, 2, '#cdeee7');
      R(c, snap(bp.x - collarW / 2 - 3), surfY + 1, collarW + 6, 1, '#7fbdb6');
      c.globalAlpha = 1;
      R(c, snap(bp.x - collarW / 2 + 4), surfY - 3, Math.max(4, collarW - 8), 1, '#eafaf5');

      // 3. Glug bubbles climbing the mouth, popping as they reach the surface.
      if (live && bp.phase >= 0.26 && bp.phase < 0.66) {
        const rise = Math.max(8, surfY - mouthY);
        for (let b = 0; b < 4; b++) {
          const cyc = (t * 2.4 + b * 0.29) % 1;
          const by = surfY - 2 - cyc * rise;
          if (by < mouthY - 2) continue;
          const bx = bp.x + Math.sin(cyc * 6.4 + b * 1.7) * (big ? 7 : 5) + (b - 1.5) * 1.6;
          R(c, snap(bx), snap(by), 2, 2, '#eafaf7');
          R(c, snap(bx), snap(by), 2, 1, '#ffffff');
          if (cyc > 0.9) pixelEllipse(c, bx, surfY, 4.6, 1.5, '#e8fbf6', 0.55);
        }
      }

      // 4. Brim-full bucket slops over its lip just before the haul.
      if (live && bp.fillRatio > 0.965 && bp.phase < 0.62) {
        const lipX = bp.x + (bp.angle >= 0 ? (big ? 11 : 9) : -(big ? 11 : 9));
        for (let i = 0; i < 3; i++) {
          const ph = (t * 3.6 + i * 0.33) % 1;
          R(c, snap(lipX + Math.sin(ph * 5) * 3), snap(surfY - 3 + ph * 6), 2, 2, i === 1 ? '#f2fffb' : '#bfe7e2');
        }
      }
    } else if (fillPhase >= 0.58) {
      // 5. The haul: runoff pours off the dripping bucket all the way up, with a widening splash ring below.
      drawBucketLive(c, snap(bp.x), snap(bp.y), big, bp.fillRatio, m?.slosh ?? 0, t, 2, bp.angle, 0);
      const surfY = snap(bp.waterY);
      const rimY = snap(bp.y) - 2;
      if (live && rimY < surfY - 6) {
        const span = surfY - rimY;
        // a thin thread of runoff, never a bright curtain
        for (let i = 0; i < 6; i++) {
          const u = (i + 1) / 7;
          c.globalAlpha = 0.2 + 0.16 * Math.sin(t * 14 + i * 1.4);
          R(c, snap(bp.x + Math.sin(u * 4 + t * 4) * 1.2), snap(rimY + u * span), 1, 2, i % 2 ? '#e8fbf6' : '#bfe7e2');
        }
        c.globalAlpha = 1;
        const widen = (t * 1.2) % 1;
        pixelEllipse(c, bp.x, surfY, 4 + widen * 5, 1.2 + widen * 1.3, '#cdeee7', 0.2 * (1 - widen));
      }
    } else {
      drawBucketLive(c, snap(bp.x), snap(bp.y), big, bp.fillRatio, m?.slosh ?? 0, t, 2, bp.angle, 0);
      if (big && live && Math.sin(t * 3.8 + p.x * 0.04) > 0.78) {
        c.globalAlpha = 0.85;
        R(c, snap(bp.x) + 6, snap(bp.y) - 6, 2, 4, '#ffffff');
        R(c, snap(bp.x) + 5, snap(bp.y) - 5, 4, 2, '#d8f4ff');
        c.globalAlpha = 1;
      }
    }
  };
  const boatBobY = w.aboardBoat && !w.reducedMotion ? Math.round(Math.sin(t * 2.1) * 2) : 0;
  if (w.voyageAge == null && spec.dir === 'up' && !bp?.rope) paintBucket();
  drawCharacter(c, p.x, p.y + hopY + boatBobY, spec, motion);
  if (w.voyageAge == null && (spec.dir !== 'up' || bp?.rope)) paintBucket();
  c.restore();
}

function drawCollectible(c: CanvasRenderingContext2D, item: CollectibleItem, t: number) {
  const { x, y, iconType } = item;
  const bob = Math.round(Math.sin(t * 3 + x) * 1.6) * 2;
  // Soft warm aura + dynamic shadow
  c.globalAlpha = 0.16 + 0.06 * Math.sin(t * 3.4 + x);
  R(c, x - 11, y - 16 + bob, 22, 18, '#ffe699');
  c.globalAlpha = 1;
  R(c, x - 9 + Math.abs(bob) / 2, y + 3, 18 - Math.abs(bob), 4, 'rgba(20,24,18,.3)');
  const by = y - 8 + bob;

  if (iconType === 'celengan') {
    // Handcrafted Bamboo Coin-Bank (Celengan Bambu) with bobbing gold coin at the top slot!
    R(c, x - 7, by - 9, 14, 18, '#261d14');
    R(c, x - 5, by - 8, 10, 16, '#849e54'); // green-gold bamboo cylinder
    R(c, x - 5, by - 8, 3, 16, '#a9c46e'); // sunlit highlight
    R(c, x + 2, by - 8, 3, 16, '#627a3b'); // shaded side
    R(c, x - 6, by - 3, 12, 2, '#cfa85c'); // bamboo node ring
    R(c, x - 6, by + 4, 12, 2, '#cfa85c'); // lower bamboo node ring
    R(c, x - 3, by - 7, 6, 2, '#261d14'); // dark coin slot
    const coinDrop = Math.round((0.5 + 0.5 * Math.sin(t * 4.2)) * 2);
    R(c, x - 2, by - 12 + coinDrop, 4, 4, '#f5ce62'); R(c, x - 1, by - 11 + coinDrop, 2, 2, '#fff5c0');
  } else if (iconType === 'dompet') {
    // Stitched Saddle-Leather Bi-Fold Wallet (Dompet) with crisp Rupiah bills peeking out!
    R(c, x - 9, by - 6, 18, 13, '#261911');
    // Green & red Rupiah banknotes peeking out the top fold
    R(c, x - 6, by - 9, 9, 4, '#5fa368'); R(c, x - 1, by - 10, 8, 4, '#cf5c4c');
    R(c, x - 7, by - 5, 14, 11, '#7d4928'); R(c, x - 7, by - 5, 14, 3, '#a36439');
    // Cream saddle stitching & brass snap clasp
    R(c, x - 6, by + 4, 3, 1, '#e8cfa0'); R(c, x - 1, by + 4, 3, 1, '#e8cfa0'); R(c, x + 4, by + 4, 2, 1, '#e8cfa0');
    R(c, x + 1, by - 2, 6, 4, '#59321a'); R(c, x + 2, by - 1, 3, 2, '#f2cf74');
  } else if (iconType === 'rotan') {
    // Handwoven Kalimantan Rattan Craft Bundle with red Dayak twine & wage envelope
    R(c, x - 9, by - 6, 18, 13, '#2b1e13');
    R(c, x - 7, by - 5, 14, 11, '#c99b56');
    for (let rx = -6; rx <= 4; rx += 4) R(c, x + rx, by - 4, 2, 9, '#e6be7a');
    R(c, x - 7, by - 1, 14, 3, '#b84332'); // red Dayak tie band
    R(c, x - 2, by - 8, 7, 5, '#f5ebd1'); R(c, x, by - 6, 3, 2, '#629c64');
  } else {
    // Official Posko Relief Pouch (Bantuan Posko) with red emblem & brass buckle
    R(c, x - 9, by - 6, 18, 14, '#242019');
    R(c, x - 7, by - 5, 14, 12, '#e8dec3'); R(c, x - 7, by - 5, 14, 4, '#d1c3a1');
    R(c, x - 3, by - 8, 6, 3, '#7a5836'); // carry handle
    R(c, x - 1, by - 1, 2, 6, '#c94234'); R(c, x - 3, by + 1, 6, 2, '#c94234'); // relief cross
    R(c, x + 4, by - 2, 2, 3, '#ebb95e');
  }

  // Crisp 4-point star sparkle
  const ph = (t * 1.35 + x * 0.013) % 1;
  if (ph < 0.42) {
    const arm = Math.round(Math.sin((ph / 0.42) * Math.PI) * 3) * 2;
    const sx = x + 8, sy = by - 10;
    R(c, sx, sy, 2, 2, '#fff8dc');
    R(c, sx - arm, sy, arm, 2, '#fff8dc'); R(c, sx + 2, sy, arm, 2, '#fff8dc');
    R(c, sx, sy - arm, 2, arm, '#fff8dc'); R(c, sx, sy + 2, 2, arm, '#fff8dc');
  }
}

function drawCat(c: CanvasRenderingContext2D, w: GameWorld, m: Mem | null, t: number, dt: number) {
  const x = 372, y = 304;
  const dist = Math.hypot(w.player.x - x, w.player.y - y);
  const near = dist < 95;
  const awake = near || (t % 18) > 15.5;
  // tail flicks on a spring, faster when the cat wakes
  if (m && !w.reducedMotion) {
    m.catTail.update(dt);
    if (Math.random() < dt * (awake ? 1.5 : 0.35)) m.catTail.kick(awake ? 26 : 12);
  }
  const tailVal = m ? m.catTail.value : 0;
  const tail = Math.abs(tailVal) > 12 ? 1 + (tailVal > 0 ? 1 : 0) : 0;
  const breath = Math.floor(t / 1.3) % 2;
  const spr = catSprite(awake, breath, tail);
  R(c, x - 18, y + 7, 36, 6, 'rgba(20,24,18,.22)');
  c.drawImage(spr, x - 22, y - 18, spr.width * 2, spr.height * 2);

  // Red woven collar + tiny golden bell glint & subtle ear twitch / slow blink (zero canvas allocations!)
  const hy = awake ? -16 : -10;
  R(c, x + 5, y + hy + 10, 8, 2, '#bf3e30');
  R(c, x + 9, y + hy + 11, 3, 3, (Math.floor(t * 3) % 2 === 0) ? '#fae084' : '#cfa24e');
  if (awake && (t % 4.6) < 0.16) {
    // Natural slow feline blink
    R(c, x + 6, y + hy + 6, 2, 2, '#efe6d2'); R(c, x + 12, y + hy + 6, 2, 2, '#efe6d2');
  }
  if (awake && (t % 3.4) < 0.22) {
    // Cute ear flick
    R(c, x + 12, y + hy - 3, 3, 2, '#f5ebd8');
  }
  if (!awake) {
    const ph = (t * 0.5) % 1;
    c.globalAlpha = 1 - ph;
    text(c, 'z', x + 20 + ph * 12, y - 20 - ph * 24, '#efe2bd', 8 + Math.round(ph * 4));
    c.globalAlpha = 1;
  } else if (dist < 68 && !w.reducedMotion) {
    // Affectionate purr note when Wira stands right beside his cat!
    const ph = (t * 0.85) % 1;
    c.globalAlpha = (1 - ph) * 0.85;
    const px = snap(x + 18 + Math.sin(t * 4) * 3), py = snap(y - 20 - ph * 16);
    R(c, px, py, 2, 6, '#f5b873'); R(c, px - 2, py + 4, 4, 3, '#f5b873'); R(c, px + 2, py, 4, 2, '#f5b873');
    c.globalAlpha = 1;
  }
}

function drawHouseLife(c: CanvasRenderingContext2D, w: GameWorld, doors: DoorRig, t: number, motion: boolean) {
  const smoky = w.fires.some(f => f.intensity > 0);
  const clampSpan = (px: number, pw: number, lo: number, hi: number): [number, number] | null => {
    const x0 = Math.max(lo, px), x1 = Math.min(hi, px + pw);
    return x1 > x0 ? [x0, x1 - x0] : null;
  };

  // 1. Exterior Window View: Clamped drifting peat smoke OR breezy sunlit ferns (ZERO c.clip()!)
  for (const [wx, wy, ww, wh] of [[316, 102, 75, 59], [423, 102, 88, 59]] as [number, number, number, number][]) {
    if (smoky) {
      c.globalAlpha = 0.28; R(c, wx, wy, ww, wh, '#b88552');
      for (let i = 0; i < 6; i++) {
        const px = snap(wx - 36 + ((t * (7 + (i % 3) * 3) + i * 31 + wx) % (ww + 72)));
        const py = snap(wy + 5 + i * 8 + Math.sin(t * 0.9 + i) * 3);
        const s1 = clampSpan(px, 30, wx, wx + ww);
        const y1 = clampSpan(py, 9, wy, wy + wh);
        if (s1 && y1) { c.globalAlpha = 0.42; R(c, s1[0], y1[0], s1[1], y1[1], i % 2 ? '#9a9184' : '#8d8274'); }
        const s2 = clampSpan(px + 4, 18, wx, wx + ww);
        const y2 = clampSpan(py - 4, 6, wy, wy + wh);
        if (s2 && y2) { c.globalAlpha = 0.34; R(c, s2[0], y2[0], s2[1], y2[1], '#bdb3a2'); }
      }
      c.globalAlpha = 0.17 + 0.06 * Math.sin(t * 1.8);
      R(c, wx, wy + wh - 18, ww, 18, '#df8b46');
      c.globalAlpha = 1;
    } else {
      // Clean-air breeze rustling the tropical fern leaves outside the window sill
      for (let fx = wx + 8; fx < wx + ww - 10; fx += 16) {
        const sway = motion ? Math.round(Math.sin(t * 1.9 + fx * 0.08) * 1.5) : 0;
        R(c, fx + sway, wy + wh - 9, 8, 5, '#68a656');
        R(c, fx + 2 + sway, wy + wh - 12, 5, 4, '#8cc46e');
      }
    }
    // Crisp timber window muntin crossbars
    R(c, wx + Math.floor(ww / 2) - 2, wy, 4, wh, '#735436');
    R(c, wx, wy + Math.floor(wh / 2), ww, 4, '#735436');
  }

  // 2. Billowing Cream & Crimson Batik Window Drapes (matching windowArt at 306/384 & 413/504, pinned at rod y=96!)
  for (const [cx0, shade] of [[306, false], [384, true], [413, false], [504, true]] as [number, boolean][]) {
    const breath = motion ? Math.sin(t * 1.5 + cx0 * 0.04) * 1.8 : 0;
    for (let k = 0; k < 6; k++) {
      const env = k / 5; // 0 at top curtain rod -> gentle billow at hem!
      const dx = Math.round(breath * env);
      const ySeg = 96 + k * 11;
      const hSeg = k === 5 ? 11 : 11;
      R(c, cx0 + dx, ySeg, 17, hSeg, shade ? '#cbb688' : '#d8c69a');
      R(c, cx0 + dx + 2, ySeg, 4, hSeg, '#efe1bc');
      R(c, cx0 + dx + 10, ySeg, 3, hSeg, '#ab9468');
      if (k === 3) {
        R(c, cx0 + dx - 1, ySeg + 2, 19, 4, '#b85338');
        R(c, cx0 + dx + 1, ySeg + 3, 15, 2, '#e8be6b');
      }
      if (k === 5) {
        R(c, cx0 + dx, ySeg + 3, 17, 4, '#9c4332');
        for (let bx = cx0 + dx + 1; bx < cx0 + dx + 16; bx += 4) R(c, bx, ySeg + 4, 2, 2, '#f0ce7a');
      }
    }
  }

  // 3. Angled Window Sunbeams / Smoky Amber Shafts + Twinkling Dust Motes across Floorboards
  c.globalAlpha = smoky ? (0.08 + 0.02 * Math.sin(t * 1.6)) : 0.10;
  const beamCol = smoky ? '#f0a35a' : '#faeab2';
  poly(c, [[318, 180], [388, 180], [418, 336], [336, 336]], beamCol);
  poly(c, [[426, 180], [508, 180], [546, 348], [448, 348]], beamCol);
  c.globalAlpha = 1;
  for (let i = 0; i < 9; i++) {
    const px = 326 + hash(i, 1) * 214 + Math.sin(t * 0.45 + i) * 6;
    const py = 186 + ((hash(i, 2) * 182 + t * 3.4) % 182);
    c.globalAlpha = 0.22 + 0.34 * Math.sin(t * 2.1 + i) ** 2;
    R(c, snap(px), snap(py), 2, 2, smoky ? '#f5ba78' : '#fff0b3');
  }
  c.globalAlpha = 1;

  // 4. Warm Breathing Bedside Lamp (274, 208) & Living-Room Tungsten Light Pools
  const lampPulse = 0.10 + (motion ? 0.025 * Math.sin(t * 2.7) : 0);
  c.globalAlpha = lampPulse;
  R(c, 250, 194, 48, 42, '#ffd884'); // warm bedside rattan-shade lamp glow
  c.globalAlpha = lampPulse * 0.55;
  R(c, 318, 252, 196, 108, '#ffd98e'); // cozy overhead living-room warmth on the Dayak rug
  c.globalAlpha = 1;

  // 5. Heirloom Gabled Pendulum Wall Clock (552, 126)
  const cx = 552, cy = 126;
  R(c, cx - 11, cy - 11, 22, 36, '#3a2618');
  R(c, cx - 9, cy - 9, 18, 18, '#f5ebd0'); R(c, cx - 9, cy - 9, 18, 2, '#ffffff');
  // Cardinal brass hour ticks
  R(c, cx - 1, cy - 8, 2, 2, '#8c6239'); R(c, cx - 1, cy + 6, 2, 2, '#8c6239');
  R(c, cx - 8, cy - 1, 2, 2, '#8c6239'); R(c, cx + 6, cy - 1, 2, 2, '#8c6239');
  const ang = t * 0.6, ang2 = t * 0.05;
  for (let i = 0; i < 4; i++) R(c, snap(cx + Math.sin(ang) * i * 1.6) - 1, snap(cy - Math.cos(ang) * i * 1.6) - 1, 2, 2, '#3a2a20');
  for (let i = 0; i < 3; i++) R(c, snap(cx + Math.sin(ang2) * i * 1.4) - 1, snap(cy - Math.cos(ang2) * i * 1.4) - 1, 2, 2, '#9c3b2c');
  // Glass pendulum window + swinging brass bob
  R(c, cx - 6, cy + 10, 12, 13, '#1f150d');
  const sw = motion ? Math.round(Math.sin(t * 3.2) * 3) : 0;
  R(c, cx - 1 + Math.round(sw * 0.5), cy + 10, 2, 8, '#c9a35c');
  R(c, cx - 3 + sw, cy + 17, 6, 5, '#ebd078'); R(c, cx - 2 + sw, cy + 18, 2, 2, '#fff9d6');

  // 6. Vintage Emergency Radio: Illuminated Dial Window (644..663, 193..200), Hunting Needle, LED & Waves
  R(c, 644, 193, 19, 7, '#dfecc2');
  const needleX = 646 + (motion ? Math.round((0.5 + 0.5 * Math.sin(t * 0.85)) * 13) : 6);
  R(c, needleX, 194, 2, 5, '#d94534'); // red frequency needle gliding inside dial window!
  R(c, 645, 198, 3, 2, Math.floor(t * 2.4) % 2 ? '#62d95c' : '#4b7548');
  for (let i = 0; i < 3; i++) {
    const ph = (t * 1.15 + i / 3) % 1;
    c.globalAlpha = (1 - ph) * 0.72;
    const r = 4 + ph * 15;
    R(c, snap(668 + r), 193, 2, 2 + Math.round(r / 3) * 2, '#d8ebb5');
    R(c, snap(668 + r) - 2, 191, 2, 2, '#d8ebb5');
    R(c, snap(668 + r) - 2, 195 + Math.round(r / 3) * 2, 2, 2, '#d8ebb5');
  }
  c.globalAlpha = 1;
  // Fluttering corner of Wira's leaflet on the radio desk (682..706, 195..209)
  if (motion && (t % 5.2) < 0.75) {
    const lift = Math.round(Math.sin(((t % 5.2) / 0.75) * Math.PI) * 3);
    R(c, 697, 195 - lift, 9, 3, '#fffdf5'); R(c, 697, 198 - lift, 9, 1, '#c9bea6');
  }

  // 7. Dining Table Hot Kopi Steam (621, 339) + Dapur Stove Burner Flame (692..703, 447) & Kettle Spout Steam (710, 438)!
  for (let i = 0; i < 3; i++) {
    const ph = ((t * 0.45 + i * 0.33) % 1);
    c.globalAlpha = (1 - ph) * 0.52;
    R(c, snap(621 + Math.sin(t * 2.2 + i) * 3), snap(339 - ph * 19), 2, 4, '#f2e8cc');
  }
  // Flickering blue gas burner ring directly under the right-burner ceret kettle (690..706, y=447)
  const flameFlicker = motion ? Math.floor(t * 14) % 3 : 1;
  c.globalAlpha = 0.86;
  R(c, 692, 447, 12, 2, '#2d8cf0');
  R(c, 694 + (flameFlicker === 0 ? 1 : 0), 446, 8 - (flameFlicker === 2 ? 2 : 0), 2, '#82ecff');
  // Spouted ceret kettle steam puffs rising directly from the spout tip (710, 439)!
  for (let i = 0; i < 4; i++) {
    const ph = ((t * 0.65 + i * 0.25) % 1);
    c.globalAlpha = (1 - ph) * 0.50;
    const kx = snap(710 + ph * 8 + Math.sin(t * 3 + i) * 2);
    const ky = snap(437 - ph * 20);
    const ksz = ph > 0.5 ? 4 : 2;
    R(c, kx, ky, ksz, ksz, '#f2f5f0');
  }
  // Tiny water glint inside terracotta gentong air jar (637, 478)
  if (Math.floor(t * 2) % 3 === 0) {
    c.globalAlpha = 0.65; R(c, 638, 478, 5, 1, '#a8e6e0');
  }
  c.globalAlpha = 1;

  // 8. Interior Back & Side Doors (Lemari hinged double doors + West bedroom door + front floor light spill)
  drawHouseBackDoors(c, doors, smoky);
}

function drawVillageGround(c: CanvasRenderingContext2D, w: GameWorld, m: Mem, view: Viewport, t: number) {
  const vLeft = view.x - view.width / view.scale / 2 - 90;
  const vRight = view.x + view.width / view.scale / 2 + 90;
  const vTop = view.y - view.height / view.scale / 2 - 90;
  const vBot = view.y + view.height / view.scale / 2 + 90;
  const wind = m.wind;
  if (vLeft < 960 && vTop < 320) {
  // Rumah Wira warm porch lantern glow
  c.globalAlpha = 0.14 + 0.03 * Math.sin(t * 2.4);
  R(c, 176, 153, 16, 17, '#ffd984');
  c.globalAlpha = 1;

  // Warung Budi doorway bamboo-reed curtain: pinned at top lintel (y=156), gentle connected pendulum sway at bottom
  for (let i = 0; i < 7; i++) {
    const bx = 474 + i * 5;
    const tipSway = (Math.sin(t * 1.8 - i * 0.35) * (0.45 + wind.gust * 0.9) + wind.dir * (0.5 + wind.gust * 0.8));
    for (let k = 0; k < 7; k++) {
      const env = Math.pow(k / 6, 1.6); // 0 at top rail, smooth curve toward bottom
      const dx = Math.round(tipSway * env);
      R(c, bx + dx, 157 + k * 6, 2, 5, (i + k) % 3 === 0 ? '#e4cfa2' : (i + k) % 2 ? '#ab7e49' : '#7d572e');
    }
  }
  // Warung Budi taut timber-framed canvas awning (y=132..146) + stitched scalloped cloth valance (NEVER detaches!)
  R(c, 446, 132, 238, 2, '#4a311d'); // top mounting rail
  for (let i = 0; i < 12; i++) {
    const x = 446 + i * 20 - (i === 11 ? 2 : 0), wS = i === 11 ? 18 : 20;
    const cream = i % 2 === 1;
    // Taut sloped awning roof panels
    R(c, x, 134, wS, 4, cream ? '#f7ebd0' : '#cc5c42');
    R(c, x, 138, wS, 7, cream ? '#e8d4a6' : '#b24731');
    // Continuous front wooden roller bar
    R(c, x, 145, wS, 2, '#5c3c24');
    // Stitched scalloped cloth valance: top seam is 100% pinned at y=147; gentle travelling ripple along bottom hem!
    const ripple = Math.sin(t * 2.3 - i * 0.6) * (0.45 + wind.gust * 0.65);
    const hemDrop = ripple > 0.25 ? 1 : 0;
    const shear = Math.round((wind.dir * (0.4 + wind.gust * 0.7) + ripple * 0.4));
    const litCloth = ripple < -0.15;
    R(c, x + 1, 147, wS - 2, 3 + hemDrop, cream ? (litCloth ? '#f3e3bc' : '#e4cfa0') : (litCloth ? '#c4543c' : '#ab422d'));
    R(c, x + 4 + shear, 150 + hemDrop, wS - 8, 2, cream ? '#cfb888' : '#8c3523');
  }
  // Steady warm tungsten festoon bulbs under Warung Budi's eaves (gentle filament warmth, no disco blinking!)
  for (let i = 0; i < 5; i++) {
    const bx = 528 + i * 31;
    const len = 7 + (i % 2) * 3;
    const sway = Math.round((Math.sin(t * 1.5 + i * 0.8) * (0.4 + wind.gust * 0.8) + wind.dir * 0.8));
    R(c, bx, 151, 1, Math.ceil(len * 0.5), '#3d352e');
    R(c, bx + sway, 151 + Math.floor(len * 0.5), 1, Math.ceil(len * 0.5), '#3d352e');
    const by = 151 + len, bxp = bx + sway;
    R(c, bxp - 1, by - 1, 3, 2, '#5e584e');
    R(c, bxp - 2, by + 1, 5, 4, '#fae29c');
    R(c, bxp - 1, by + 2, 3, 2, '#fff9df');
    c.globalAlpha = 0.13 + 0.02 * Math.sin(t * 2.1 + i);
    R(c, bxp - 6, by - 2, 13, 11, '#ffd98a');
    c.globalAlpha = 1;
  }
  // Balai RT & Posko Pak RT live details: blinking VHF tower beacon, active radio transceiver LED, and pinned Merah-Putih flag!
  {
    const beaconOn = Math.sin(t * 4.2) > 0.15;
    if (beaconOn) {
      R(c, 767, 49, 4, 4, '#ff5947'); R(c, 768, 50, 2, 2, '#ffd6c9');
      c.globalAlpha = 0.22; R(c, 763, 45, 12, 12, '#ff4d3b'); c.globalAlpha = 1;
    }
    const rxOn = Math.sin(t * 6.5) > -0.2;
    R(c, 811, 202, 2, 2, rxOn ? '#6ef788' : '#2d5c38');
    R(c, 811, 205, 2, 2, Math.sin(t * 3.1) > 0.4 ? '#ffbe47' : '#634b24');
    // Warung Budi aromatic kitchen kettle steam wisps (ARI #18)
    for (let ks = 0; ks < 3; ks++) {
      const ph = ((t * 0.52 + ks * 0.33) % 1);
      c.globalAlpha = (1 - ph) * 0.38;
      R(c, snap(602 + Math.sin(t * 2.1 + ks) * 3 + wind.dir * ph * 5), snap(196 - ph * 18), 2, 4, '#f5efe2');
    }
    c.globalAlpha = 1;

    const px = 892, top = 70;
    R(c, px - 1, top, 3, 84, '#929892'); R(c, px - 1, top, 1, 84, '#cfd6cf');
    R(c, px - 2, top - 4, 5, 4, '#e6c05c');
    // Flag is pinned at i=0 on the flagpole halyard (env = i / 9) so the hoist edge NEVER slides off the pole!
    const breeze = 0.45 + wind.power * 0.35 + wind.gust * 0.3;
    const cols = Math.round(7 + breeze * 3);
    for (let i = 0; i < cols; i++) {
      const env = i / Math.max(1, cols - 1);
      const wave = Math.round((Math.sin(t * 3.6 - i * 0.62) * (1.8 + wind.gust * 1.6) + (1 - breeze) * 2.2) * env);
      const shade = Math.cos(t * 3.6 - i * 0.62) * env > 0.25;
      const fx = px + 2 + i * 3, fy = top + 3 + wave;
      R(c, fx, fy, 3, 7, shade ? '#b82d20' : '#d4382a');
      R(c, fx, fy, 3, 1, '#e85848');
      R(c, fx, fy + 7, 3, 7, shade ? '#d8d1bf' : '#f4efe2');
    }
  }
  // kitchen smoke from Wira's roof vent
  for (let i = 0; i < 4; i++) {
    const ph = (t * 0.32 + i * 0.25) % 1;
    const sx = 271 + wind.dir * 26 * ph + Math.sin(t * 1.3 + i) * 3;
    const sy = 76 - ph * 46;
    c.globalAlpha = (1 - ph) * 0.34;
    const sz = 4 + Math.round(ph * 9);
    R(c, snap(sx), snap(sy), sz, sz, '#cfc7b6');
    R(c, snap(sx) + 2, snap(sy) - 2, Math.max(2, sz - 4), 3, '#e2dbcb');
    c.globalAlpha = 1;
  }
  }
  if (vLeft < 690 && vRight > 170 && vBot > 500) {
    c.globalAlpha = 0.42;
    for (let i = 0; i < 11; i++) {
      const px = LAKE.x0 + ((hash(i, 4) * 424 + t * (9 + wind.dir * 7)) % 424), py = LAKE.y0 + 10 + hash(i, 5) * 156;
      if (px > 400 && px < 484 && py < 640) continue;
      R(c, snap(px), snap(py), 12, 2, '#92d6cc');
    }
    c.globalAlpha = 1;
    for (let i = 0; i < 18; i++) {
      if ((t * 1.5 + hash(i, 8) * 3) % 3 > 0.32) continue;
      const sx = LAKE.x0 + 8 + hash(i, 6) * 420, sy = LAKE.y0 + 8 + hash(i, 7) * 162;
      if (sx > 400 && sx < 484 && sy < 640) continue;
      R(c, snap(sx), snap(sy), 2, 2, '#f2fffb');
    }
    c.globalAlpha = 0.58;
    for (let x = 210; x < 642; x += 24) {
      if (x > 396 && x < 482) continue;
      const o = Math.round(Math.sin(t * 2 + x * 0.1) * 2) * 2;
      R(c, x + o, 550, 10, 2, '#dff8f0');
    }
    // Subsurface schooling Kalimantan fish (S-curve spine undulation, wagging forked tail & player startle dart!)
    for (let fi = 0; fi < 8; fi++) {
      const east = fi >= 5;
      const cx0 = east ? 536 + (fi - 5) * 20 : 262 + (fi % 3) * 32;
      const cy0 = east ? 592 + (fi - 5) * 26 : 588 + Math.floor(fi / 3) * 56 + (fi % 2) * 18;
      const rx = east ? 28 + (fi % 2) * 10 : 34 + (fi % 3) * 8;
      const ry = 16 + (fi % 3) * 6;
      // Dart slightly faster if Wira is standing nearby on the jetty
      const nearWira = Math.hypot(w.player.x - cx0, w.player.y - cy0) < 105 ? 1.55 : 1;
      const sp = (0.42 + (fi % 3) * 0.11) * nearWira;
      const ph = t * sp + fi * 1.85;
      const fx = cx0 + Math.sin(ph) * rx;
      const fy = cy0 + Math.sin(ph * 2) * ry * 0.55;
      // Analytical velocity tangent so the fish always faces its exact swimming direction!
      const vxF = Math.cos(ph) * rx;
      const vyF = Math.cos(ph * 2) * 2 * ry * 0.55;
      const lenV = Math.hypot(vxF, vyF) || 1;
      const ux = vxF / lenV, uy = vyF / lenV;
      const nx = -uy, ny = ux; // perpendicular normal for S-wave spine & tail wag
      // Strictly stay in open water and away from Test 9's static-aqua window or pier
      if (!isWater(fx, fy) || !isWater(fx - ux * 10, fy - uy * 10)) continue;

      const rise = 0.5 + 0.5 * Math.sin(t * 0.9 + fi * 2.1); // 0 = deep shadow, 1 = near surface
      const bodyCol = rise > 0.72 ? (fi % 3 === 1 ? '#6e5832' : '#1f5359') : '#163c42';
      const headCol = rise > 0.72 ? (fi % 3 === 1 ? '#8c6e39' : '#2a686e') : '#1b474e';
      const tailCol = rise > 0.72 && fi % 2 === 0 ? '#6b4238' : '#14353b';
      const wagAmp = 2.6 * nearWira;
      const w1 = Math.sin(t * 9.5 * nearWira + fi) * (wagAmp * 0.45);
      const w2 = Math.sin(t * 9.5 * nearWira + fi - 1.2) * wagAmp;

      c.globalAlpha = 0.44 + rise * 0.30;
      // Head + snout
      R(c, snap(fx + ux * 4), snap(fy + uy * 4), 4, 4, headCol);
      R(c, snap(fx + ux * 7), snap(fy + uy * 7), 2, 2, headCol);
      // Undulating mid-body + fluttering pectoral fins
      const mx = fx - ux * 1 + nx * w1 * 0.4, my = fy - uy * 1 + ny * w1 * 0.4;
      R(c, snap(mx), snap(my), 4, 4, bodyCol);
      const finSpread = 2.5 + Math.sin(t * 7 + fi) * 1.0;
      R(c, snap(fx + ux * 1 + nx * finSpread), snap(fy + uy * 1 + ny * finSpread), 2, 2, tailCol);
      R(c, snap(fx + ux * 1 - nx * finSpread), snap(fy + uy * 1 - ny * finSpread), 2, 2, tailCol);
      // Peduncle + forked wagging caudal tail
      const pxT = fx - ux * 5 + nx * w1, pyT = fy - uy * 5 + ny * w1;
      R(c, snap(pxT), snap(pyT), 3, 3, bodyCol);
      const txT = fx - ux * 9 + nx * w2, tyT = fy - uy * 9 + ny * w2;
      R(c, snap(txT + nx * 1.8), snap(tyT + ny * 1.8), 2, 2, tailCol);
      R(c, snap(txT - nx * 1.8), snap(tyT - ny * 1.8), 2, 2, tailCol);
      // Subtle dorsal scale glint when skimming just under the sunlit surface (outside [348..406])
      if (rise > 0.78 && (fx < 344 || fx > 484)) {
        c.globalAlpha = 0.45;
        R(c, snap(fx + ux * 2), snap(fy + uy * 2), 2, 2, fi % 3 === 1 ? '#d9b566' : '#7ec2c2');
      }
    }
    // Continuous underwater fish shadow for jumping fish: approaches -> tracks airborne arc -> swims away underwater after landing!
    for (const jf of m.jumpShadows) {
      let sx = jf.ox, sy = jf.oy, ux = jf.dir, uy = 0, alpha = 0, wagHz = 11;
      if (w.time < jf.tJump) {
        const u = clamp01((w.time - jf.t0) / Math.max(0.01, jf.tJump - jf.t0));
        sx = jf.ox - jf.dir * (1 - u) * 24;
        sy = jf.oy - jf.dySwim * 0.35 * (1 - u);
        alpha = u * 0.64;
        wagHz = 13;
      } else if (w.time <= jf.tLand) {
        const u = clamp01((w.time - jf.tJump) / Math.max(0.01, jf.tLand - jf.tJump));
        const lift = Math.sin(u * Math.PI);
        sx = jf.ox + (jf.tx - jf.ox) * u;
        sy = jf.oy + 2 + lift * 3;
        alpha = 0.62 - lift * 0.16;
        wagHz = 16;
      } else {
        const u = clamp01((w.time - jf.tLand) / Math.max(0.01, jf.tEnd - jf.tLand));
        const ease = 1 - Math.pow(1 - u, 2.2);
        sx = jf.tx + jf.dir * ease * 34;
        sy = jf.oy + jf.dySwim * ease;
        const len = Math.hypot(jf.dir * 34, jf.dySwim) || 1;
        ux = (jf.dir * 34) / len; uy = jf.dySwim / len;
        alpha = 0.68 * (1 - u * u);
        wagHz = 16 - u * 7;
      }
      if (alpha > 0.03 && isWater(sx, sy) && isWater(sx - ux * 10, sy - uy * 10)) {
        const nx = -uy, ny = ux;
        const w1 = Math.sin(t * wagHz + jf.seed) * 1.4;
        const w2 = Math.sin(t * wagHz + jf.seed - 1.1) * 3.0;
        c.globalAlpha = alpha;
        R(c, snap(sx + ux * 6), snap(sy + uy * 6), 2, 2, '#0e2b31');
        R(c, snap(sx + ux * 3), snap(sy + uy * 3), 4, 4, '#11333a');
        R(c, snap(sx - ux * 1 + nx * w1 * 0.4), snap(sy - uy * 1 + ny * w1 * 0.4), 4, 4, '#0e2b31');
        R(c, snap(sx + nx * 3), snap(sy + ny * 3), 2, 2, '#143c44');
        R(c, snap(sx - nx * 3), snap(sy - ny * 3), 2, 2, '#143c44');
        R(c, snap(sx - ux * 5 + nx * w1), snap(sy - uy * 5 + ny * w1), 3, 3, '#11333a');
        const txS = sx - ux * 9 + nx * w2, tyS = sy - uy * 9 + ny * w2;
        R(c, snap(txS + nx * 1.8), snap(tyS + ny * 1.8), 2, 2, '#0e2b31');
        R(c, snap(txS - nx * 1.8), snap(tyS - ny * 1.8), 2, 2, '#0e2b31');
      }
    }
    c.globalAlpha = 1;
    // Gentle waterline lap along the moored Jukung canoe hull (556, 666)
    const jLap = Math.round(Math.sin(t * 2.3) * 1) * 2;
    c.globalAlpha = 0.48;
    R(c, 554 + jLap, 679, 20, 2, '#bdeee6');
    R(c, 586 - jLap, 680, 22, 2, '#bdeee6');
    c.globalAlpha = 1;
    drawPierReflections(c, t, snap);
    m.ripples.draw(c, snap, '#ccf9f0', isWater);
    drawPierFoam(c, t, wind.dir, snap);
  }
  // Live shimmer, check-dam spillway foam & brook current across the full Sekat Bakar Peat Watershed (y=150..816)
  if (vRight > 1335 && vLeft < 1435 && vBot > 145 && vTop < 820) {
    for (let i = 0; i < 14; i++) {
      const cy = 402 + ((i * 15 + Math.floor(t * 8)) % 210);
      if (cy > 474 && cy < 526) continue;
      const cx = 1356 + Math.round(hash(i, 19) * 44);
      c.globalAlpha = 0.28 + 0.2 * Math.sin(t * 2.4 + i);
      R(c, snap(cx), snap(cy), 4, 6, i % 2 ? '#8ed4d0' : '#c6f2ec');
    }
    const foamW = 8 + (Math.floor(t * 7) % 2) * 4;
    c.globalAlpha = 0.72;
    R(c, 1382 - (foamW >> 1), 399, foamW, 3, '#e6fffb');
    R(c, 1382 - (foamW >> 1), 616, foamW, 3, '#e6fffb');
    c.globalAlpha = 0.45;
    for (let k = 0; k < 5; k++) {
      const uy = 168 + ((k * 44 + Math.floor(t * 18)) % 218);
      if (uy < 260 || uy > 274) R(c, snap(1378 + Math.sin(uy * 0.036) * 9) - 1, snap(uy), 2, 4, '#b8f0ec');
      const ly = 626 + ((k * 32 + Math.floor(t * 16)) % 156);
      R(c, snap(1382 + Math.sin((ly - 620) * 0.038) * 10) - 1, snap(ly), 2, 4, '#b8f0ec');
    }
    c.globalAlpha = 1;
    m.ripples.draw(c, snap, '#bceee6', (rx, ry) => rx >= 1350 && rx <= 1414 && ry >= 394 && ry <= 620 && (ry < 476 || ry > 524));
  }
  // Warm Veranda Light Spills on all 6 Buildings + Live Suaka & Harbor Telemetry/Anemometer/Bell (ARI #16, #19)
  {
    const spillGlow = getFireGlowSprite();
    const prevSm = c.imageSmoothingEnabled; c.imageSmoothingEnabled = true;
    const pulse = 0.14 + 0.025 * Math.sin(t * 2.2);
    for (const [gx, gy, rx, ry] of [
      [212, 258, 44, 20],  // Rumah Wira porch steps
      [566, 250, 62, 22],  // Warung Budi counter apron
      [825, 248, 52, 20],  // Posko RT command steps
      [2036, 294, 52, 22], // Balai Jaga Suaka veranda steps
      [2484, 202, 52, 20], // Menara Pantau Suaka veranda steps
      [2480, 648, 54, 22], // Stasiun Riset Gambut veranda steps
      [312, 1004, 46, 18], // Paviliun Syahbandar steps
    ] as [number, number, number, number][]) {
      if (gx < vLeft - 60 || gx > vRight + 60 || gy < vTop - 40 || gy > vBot + 40) continue;
      c.globalAlpha = pulse;
      c.drawImage(spillGlow, gx - rx, gy - ry, rx * 2, ry * 2);
    }
    c.imageSmoothingEnabled = prevSm;
    c.globalAlpha = 1;
    // Balai Jaga Suaka (2059, 222): live scrolling TMA peat water-table waveform & status LED
    if (vRight > 2040 && vLeft < 2095 && vBot > 210 && vTop < 250) {
      const scanX = 2059 + (Math.floor(t * 10) % 20);
      R(c, scanX, 222, 3, 4, '#b8ffda');
      R(c, 2080, 235, 2, 2, Math.sin(t * 5) > 0 ? '#5be09b' : '#23593f');
    }
    // Stasiun Riset Gambut (2522, 496): spinning cup-anemometer & blinking solar charge LED
    if (vRight > 2490 && vLeft < 2555 && vBot > 485 && vTop < 620) {
      const spin = Math.round(Math.cos(t * 7.5) * 6);
      R(c, 2522 - Math.abs(spin), 498, Math.max(2, Math.abs(spin) * 2), 2, '#d8e8e3');
      R(c, 2522 + spin, 496, 3, 3, '#ffffff');
      R(c, 2522 - spin, 496, 3, 3, '#bcd0ca');
      R(c, 2456, 581, 2, 2, Math.sin(t * 4.4) > 0 ? '#6cf798' : '#29593a');
    }
    // Paviliun Syahbandar (312, 882): live rotating lighthouse cupola beacon, signal pennants & glinting brass bell!
    if (vRight > 250 && vLeft < 380 && vBot > 860 && vTop < 995) {
      const sweep = Math.sin(t * 2.4);
      const lx = Math.round(311 + sweep * 8);
      c.globalAlpha = 0.22 + 0.12 * Math.abs(sweep);
      R(c, lx - 8, 880, 18, 10, '#ffe891');
      c.globalAlpha = 1;
      R(c, lx, 883, 4, 5, '#ffffff');
      const wave = Math.round(Math.sin(t * 5.8) * 1.5);
      R(c, 271, 876 + wave, 6, 3, '#eb5b38');
      R(c, 271, 881 - wave, 5, 3, '#3898bd');
      if (Math.sin(t * 3.2) > 0.65) R(c, 317, 964, 3, 2, '#fffbe0');
    }
  }
  // Sparkling water droplet trickle from Kebun Warga's Pancuran Bambu into rainwater barrel (467, 890)
  if (vRight > 440 && vLeft < 490 && vBot > 880 && vTop < 915) {
    const dropY = 889 + (Math.floor(t * 9) % 4);
    c.globalAlpha = 0.85;
    R(c, 467, dropY, 2, 2, '#e6fffb');
    R(c, 469 + (Math.floor(t * 5) % 2) * 2, 893, 4, 1, '#a8e8ee');
    c.globalAlpha = 1;
  }
  // Live shimmer, cascading headwater waterfall & clipped ripples on the reworked Suaka Gambut stream
  if (vRight > 2200 && vLeft < 2400 && vBot > 80 && vTop < 1190) {
    if (vTop < 155) {
      for (let k = 0; k < 7; k++) {
        const wy = 88 + ((k * 5 + Math.floor(t * 30)) % 27);
        c.globalAlpha = 0.78;
        R(c, 2289 + (k % 3) * 8, wy, 4, 6, k % 2 === 0 ? '#ffffff' : '#d2faf5');
      }
      const plungeW = 24 + Math.round(Math.sin(t * 8.5) * 5);
      c.globalAlpha = 0.72;
      R(c, 2300 - (plungeW >> 1), 115, plungeW, 3, '#ebfffc');
      // Rising cool waterfall mist puffs (ARI #1)
      for (let mIdx = 0; mIdx < 4; mIdx++) {
        const ph = (t * 0.62 + mIdx * 0.25) % 1;
        c.globalAlpha = (1 - ph) * 0.34;
        const mx = snap(2288 + mIdx * 8 + Math.sin(t * 2.1 + mIdx) * 4);
        const my = snap(116 - ph * 22);
        R(c, mx, my, 6, 4, '#e6fffb');
      }
      // Shimmering waterfall rainbow mist arc when 100% of fires are healed (ARI #29)!
      if (progressOf(w) === 100) {
        const rbCols = ['#ff8a80', '#ffd180', '#ffff8d', '#b9f6ca', '#84ffff'];
        for (let ri = 0; ri < rbCols.length; ri++) {
          c.globalAlpha = 0.22 + 0.08 * Math.sin(t * 2.4 + ri);
          for (let rx = -14; rx <= 14; rx += 2) {
            const ry = Math.round((rx * rx) / 14) + ri * 2;
            R(c, 2300 + rx, 102 + ry, 2, 2, rbCols[ri]);
          }
        }
      }
      c.globalAlpha = 1;
    }
    // Bridge piling V-wake current chevrons below North (y=378) & South (y=762) Suaka Bridges (ARI #5)
    for (const [py0, pxs] of [[378, [2270, 2300, 2328]], [762, [2272, 2300, 2326]]] as [number, number[]][]) {
      if (py0 < vTop - 24 || py0 > vBot + 24) continue;
      for (let wi = 0; wi < pxs.length; wi++) {
        const px = pxs[wi];
        const ph = (t * 1.8 + wi * 0.33) % 1;
        c.globalAlpha = (1 - ph) * 0.48;
        const dy = Math.round(ph * 16);
        const sp = 2 + Math.round(ph * 6);
        R(c, snap(px - sp), snap(py0 + dy), 3, 2, '#d8faf4');
        R(c, snap(px + sp), snap(py0 + dy), 3, 2, '#d8faf4');
      }
    }
    // Smooth Flared River-to-Ocean Shimmer + Single-Blit Pre-Baked Estuary Delta Sprite!
    for (let i = 0; i < 22; i++) {
      const span = 940 - STREAM.y0;
      const cy = STREAM.y0 + 12 + ((i * 41 + Math.floor(t * 11)) % span);
      if ((cy > STREAM_BRIDGE.y0 - 8 && cy < STREAM_BRIDGE.y1 + 8) || (cy > 718 && cy < 766)) continue;
      const [sx0, sx1] = suakaStreamSpan(cy);
      const cx = sx0 + 6 + Math.round(hash(i, 23) * Math.max(8, sx1 - sx0 - 12));
      if (!isStreamWater(cx, cy)) continue;
      c.globalAlpha = 0.24 + 0.2 * Math.sin(t * 2.2 + i * 1.3);
      R(c, snap(cx), snap(cy), 2, 6, i % 2 ? '#8ed4d0' : '#c6f2ec');
    }
    c.globalAlpha = 1;
    if (vBot > 1030 && vTop < 1190) {
      const estSpr = getEstuarySprite(Math.floor(t * 7.5));
      c.drawImage(estSpr, 2204, 1040, estSpr.width * 2, estSpr.height * 2);
    }
    c.globalAlpha = 0.5;
    for (let i = 0; i < 9; i++) {
      const yy = STREAM.y0 + 26 + i * 84;
      if (yy > STREAM.y1 - 20 || (yy > STREAM_BRIDGE.y0 - 10 && yy < STREAM_BRIDGE.y1 + 10) || (yy > 716 && yy < 768)) continue;
      const drift = Math.round(Math.sin(t * 1.6 + i) * 2) * 2;
      if (isStreamWater(STREAM.x0 + 10 + drift, yy)) R(c, STREAM.x0 + 8 + drift, yy, 12, 2, '#dff8f0');
      if (isStreamWater(STREAM.x1 - 18 - drift, yy + 34)) R(c, STREAM.x1 - 22 - drift, yy + 34, 10, 2, '#dff8f0');
    }
    c.globalAlpha = 1;
    m.ripples.draw(c, snap, '#ccf9f0', isStreamWater);
  }
  // Live 60 FPS Southern Nusantara Ocean Surf, Rolling Swell Crests & Sunlit Sea Glints (y=1104..1360)
  if (vBot > OCEAN.y0 - 16) {
    const xStart = Math.max(0, Math.floor(vLeft / 24) * 24);
    const xEnd = Math.min(OCEAN.x1, Math.ceil(vRight / 24) * 24);
    // 1. Gentle rhythmic shoreline surf washing onto the golden sand
    for (let sx = xStart; sx < xEnd; sx += 24) {
      if ((sx >= OCEAN_DOCK.x0 - 8 && sx <= OCEAN_DOCK.x1 + 4) || (sx >= 2216 && sx <= 2384)) continue;
      const shore = 1110 + Math.round(Math.sin(sx * 0.013) * 3 + Math.cos(sx * 0.031) * 2);
      const phase = (t * 0.55 + sx * 0.0045) % 1;
      const runUp = Math.sin(phase * Math.PI);
      const surfY = snap(shore + 6 - runUp * 9);
      // Glistening wet-sand specular sheen left behind as wave recedes (ARI #3)
      if (phase > 0.5) {
        c.globalAlpha = (1 - phase) * 0.42;
        R(c, sx + 3, snap(shore - 3), 16, 3, '#fff6d6');
      }
      c.globalAlpha = 0.34 + runUp * 0.48;
      R(c, sx + 2, surfY, 18, 2, '#ebfffc');
      c.globalAlpha = 0.24 * (1 - Math.abs(phase - 0.5) * 2);
      R(c, sx + 4, surfY + 3, 14, 2, '#9cebe4');
    }
    // Bali Voyage Golden Horizon Sea-Shimmer Path toward Gunung Agung when 100% healed (ARI #30)!
    if (progressOf(w) === 100 && vRight > 460 && vLeft < 760) {
      for (let sr = 0; sr < 11; sr++) {
        const u = sr / 10;
        const sx = snap(518 + u * 194 + Math.sin(t * 2.3 + sr * 0.9) * 5);
        const sy = snap(1224 + u * 126);
        const sw = snap(26 - u * 14 + Math.sin(t * 3.4 + sr) * 4);
        c.globalAlpha = 0.24 + 0.14 * Math.sin(t * 2.8 + sr);
        R(c, sx - (sw >> 1), sy, sw, 2, sr % 2 === 0 ? '#ffe89c' : '#b8fff6');
      }
      c.globalAlpha = 1;
    }
    // 2. Travelling offshore wave crests & sunlit sea sparkles
    for (let row = 0; row < 4; row++) {
      const baseY = 1144 + row * 48;
      if (baseY < vTop - 16 || baseY > vBot + 16) continue;
      const drift = ((t * (10 + row * 3)) % 64);
      c.globalAlpha = 0.34 - row * 0.05;
      for (let wx = xStart - 64; wx < xEnd + 64; wx += 64) {
        const rx = snap(wx + drift + (row % 2) * 28);
        const ry = snap(baseY + Math.sin(rx * 0.02 + row) * 3);
        if (!isOceanWater(rx, ry) || !isOceanWater(rx + 22, ry)) continue;
        if (rx > 456 && rx < 596 && ry > 1172 && ry < 1236) continue; // keep moored Bali boat hull clean
        R(c, rx, ry, 20 - row * 2, 2, row < 2 ? '#bff7f2' : '#79cad4');
      }
    }
    c.globalAlpha = 1;
    for (let i = 0; i < 26; i++) {
      if ((t * 1.4 + hash(i, 91) * 3) % 3 > 0.34) continue;
      const gx = 20 + hash(i, 97) * (OCEAN.x1 - 40);
      const gy = OCEAN.y0 + 14 + hash(i, 103) * 210;
      if (gx < vLeft || gx > vRight || !isOceanWater(gx, gy)) continue;
      if (gx > 456 && gx < 596 && gy > 1172 && gy < 1236) continue;
      R(c, snap(gx), snap(gy), 2, 2, '#f5fffd');
    }
    // Subtle foam collar around the Ocean Harbor Pierhead pilings
    if (vLeft < OCEAN_DOCK.x1 + 30 && vRight > OCEAN_DOCK.x0 - 30) {
      c.globalAlpha = 0.42 + 0.16 * Math.sin(t * 2.6);
      R(c, OCEAN_DOCK.x0 - 3, OCEAN_DOCK.y1 - 3, 10, 2, '#dffcf8');
      R(c, OCEAN_DOCK.x1 - 7, OCEAN_DOCK.y1 - 3, 10, 2, '#dffcf8');
      c.globalAlpha = 1;
    }
  }
  // damp boards at the water end of the jetty, with a slow travelling sheen
  for (let i = 0; i < 4; i++) {
    const yy = PIER.y1 - 6 - i * 9;
    const sheen = 0.1 + 0.07 * Math.sin(t * 1.6 - i * 0.9);
    c.globalAlpha = sheen * (1 - i * 0.2);
    c.fillStyle = '#bfe4dd';
    c.fillRect(PIER.x0 + 5, snap(yy), PIER.x1 - PIER.x0 - 10, 2);
  }
  c.globalAlpha = 1;
  // Sun-dappled diamond water caustics on Danau Rantau (ARI #4)
  if (vRight > LAKE.x0 && vLeft < LAKE.x1 && vBot > LAKE.y0 && vTop < LAKE.y1) {
    for (let ci = 0; ci < 14; ci++) {
      const ph = (t * 1.3 + hash(ci, 61) * 3) % 2.4;
      if (ph > 0.6) continue;
      const gx = snap(LAKE.x0 + 24 + hash(ci, 67) * (LAKE.x1 - LAKE.x0 - 48));
      const gy = snap(LAKE.y0 + 18 + hash(ci, 73) * (LAKE.y1 - LAKE.y0 - 36));
      if (!isWater(gx, gy)) continue;
      c.globalAlpha = Math.sin((ph / 0.6) * Math.PI) * 0.65;
      R(c, gx, gy, 2, 2, '#ffffff');
      R(c, gx - 2, gy, 6, 1, '#c8fff8');
    }
    c.globalAlpha = 1;
  }
  // Soft wind-reactive ground canopy shadows under Dipterocarp trees & Beach Coconut Palms (ARI #20)
  {
    const windShift = Math.round(wind.dir * (3 + wind.gust * 4) + Math.sin(t * 1.2) * 2);
    c.fillStyle = '#122116';
    for (let ti = 0; ti < VILLAGE_TREES.length; ti++) {
      const [tx, ty, ts] = VILLAGE_TREES[ti];
      if (tx < vLeft - 50 || tx > vRight + 50 || ty < vTop - 30 || ty > vBot + 30) continue;
      c.globalAlpha = 0.14;
      const rw = Math.round(28 * ts), rh = Math.round(11 * ts);
      c.fillRect(snap(tx - rw + windShift), snap(ty - (rh >> 1) + 2), rw * 2, rh);
    }
    for (let di = 0; di < VILLAGE_DECORS.length; di++) {
      const dec = VILLAGE_DECORS[di];
      if (dec.kind !== 'coconut_palm') continue;
      if (dec.x < vLeft - 50 || dec.x > vRight + 50 || dec.y < vTop - 30 || dec.y > vBot + 30) continue;
      c.globalAlpha = 0.13;
      c.fillRect(snap(dec.x - 22 + windShift), snap(dec.y - 4), 44, 10);
    }
    c.globalAlpha = 1;
  }
  // grass bends with the wind and parts where Wira walks
  const prog = progressOf(w);
  const p = w.player;
  const tuftsArr = getTufts();
  for (let i = 0, len = tuftsArr.length; i < len; i++) {
    const tf = tuftsArr[i];
    if (tf.x < vLeft || tf.x > vRight || tf.y < vTop || tf.y > vBot) continue;
    const gust = wind.dir * (1.2 + wind.gust * 1.8) + Math.sin(t * 1.7 + tf.x * 0.05) * 0.8;
    const dxP = tf.x - p.x, dyP = tf.y - p.y;
    const d2 = dxP * dxP + dyP * dyP;
    const parted = d2 < 1024 ? (dxP / 32) * 2.2 : 0;
    const lean = Math.max(-4, Math.min(4, Math.round((gust + parted) * 0.55) * 2));
    const flatten = d2 < 676 ? 2 : 0;
    const spr = getTuftSprite(lean, flatten, prog >= tf.bloomAt && prog > 0 ? tf.color : null);
    c.drawImage(spr, tf.x - 9, tf.y - 20);
  }
  const now = w.time;
  w.fires.forEach((f, idx) => {
    const lvl = mem?.fireVisual.get(f.id) ?? (f.intensity / f.maxIntensity);
    const since = f.extinguishedAt === undefined ? 99 : now - f.extinguishedAt;
    drawFireGround(c, { x: f.x, y: f.y, t, level: lvl, extinguished: f.intensity === 0, sinceExtinguished: since, seed: idx, wind, reduced: w.reducedMotion });
  });
  drawWorldGroundFog(c, w.fires, view, t, wind, w.reducedMotion);
}

function getVignette(w: number, h: number) {
  if (vignette && vignette.w === w && vignette.h === h) return vignette.c;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.max(w, h) * 0.75);
  g.addColorStop(0, 'rgba(10,18,13,0)'); g.addColorStop(1, 'rgba(10,18,13,0.42)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  vignette = { w, h, c }; return c;
}
const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
const DRAGONFLIES: readonly [number, number, number, string][] = [
  [278, 608, 22, '#6cf0e8'], [574, 616, 20, '#88f5b8'], [348, 706, 18, '#6cf0e8'],
  [1374, 438, 14, '#7cf2ea'], [1388, 568, 15, '#96f7ba'],
  [2296, 452, 15, '#6cf0e8'], [2288, 742, 14, '#88f5b8'],
];

// ------------------------------------------------------------------ main

/**
 * Traditional Nusantara / Balinese Outrigger Sailboat (Perahu Layar Jukung Bali)
 * Moored at Dermaga Pelabuhan Rantau (x=466..588, y=1204).
 * Split into 'back' (y=1198) and 'front' (y=1212) depth layers so Wira (y=1204) stands visibly INSIDE the cockpit!
 */
function drawBaliHarborBoat(
  c: CanvasRenderingContext2D,
  world: GameWorld,
  t: number,
  wind: Wind,
  motion: boolean,
  layer: 'back' | 'front',
) {
  const dep = voyageDepartureOffset(world.voyageAge);
  const sailingOut = world.voyageAge != null;
  const bob = (motion ? Math.round(Math.sin(t * 2.1) * 2) : 0) + dep.dy;
  const ready = sailingOut || !!world.aboardBoat || world.fires.every(f => f.intensity <= 0);
  const bx = 472 + dep.dx;
  const by = 1204 + bob;

  if (layer === 'back') {
    // 1. Marine shadow & gentle turquoise hull lap ripples
    c.globalAlpha = 0.38;
    R(c, bx - 4, by + 6, 114, 12, '#0b2633');
    c.globalAlpha = 0.52;
    const lap = motion ? Math.round(Math.sin(t * 2.7) * 2) : 0;
    R(c, bx + 4 + lap, by + 13, 32, 2, '#cdfaf6');
    R(c, bx + 62 - lap, by + 13, 34, 2, '#cdfaf6');
    c.globalAlpha = 1;

    // 2. Northern Bamboo Outrigger Float (Cadik Utara) & Curved Cross-Spars
    R(c, bx + 16, by - 25, 76, 4, '#d9bf7a');
    R(c, bx + 14, by - 24, 80, 2, '#f2dfa6');
    R(c, bx + 12, by - 24, 4, 2, '#c93f2c'); // painted red tip
    R(c, bx + 90, by - 24, 4, 2, '#c93f2c');
    for (const sx of [bx + 28, bx + 70]) {
      R(c, sx, by - 23, 3, 16, '#6e4c2e');
      R(c, sx, by - 23, 1, 16, '#b88b56');
    }

    // 3. Inner Port Gunwale, Carved Teak Cockpit Deck & Curved Balinese Bow/Stern Finials
    // Hull interior shadow + slatted kayu ulin deck planks where Wira stands (x=516, y=1204)
    R(c, bx + 4, by - 9, 96, 15, '#47311e');
    for (let px = bx + 8; px < bx + 96; px += 6) {
      R(c, px, by - 7, 5, 12, ((px / 6) | 0) % 2 === 0 ? '#9e7646' : '#8c663b');
      R(c, px, by - 7, 2, 12, '#c49b66');
    }
    // Upper (north) gunwale rail in ivory, crimson & gold
    R(c, bx + 2, by - 11, 100, 3, '#f5efe2');
    R(c, bx + 4, by - 9, 96, 2, '#c93f2c');
    // Carved Swallowtail Sternpost + Brass Harbor Lantern + Wooden Steering Rudder (Kemudi) + Rattan Supply Basket!
    R(c, bx - 10, by + 2, 10, 5, '#6e4726'); // steering paddle blade
    R(c, bx - 5, by - 6, 8, 3, '#9c6e3e');   // tiller handle
    R(c, bx - 3, by - 20, 6, 16, '#faf4e6');
    R(c, bx - 4, by - 23, 7, 3, '#f2c757');
    R(c, bx - 8, by - 16, 4, 6, '#ffd25a');  // warm glowing stern lantern
    R(c, bx - 8, by - 17, 4, 2, '#5c3c22');
    R(c, bx + 10, by - 8, 12, 7, '#b58d52'); // woven rattan voyage basket
    R(c, bx + 10, by - 8, 12, 2, '#dfc084');
    // Soaring Carved Gajah-Mina Dragon-Elephant Balinese Prow with Ivory Tusk, Gold Crown & Jepun Flower!
    poly(c, [[bx + 96, by - 10], [bx + 114, by - 26], [bx + 120, by - 22], [bx + 105, by - 3]], '#faf4e6');
    poly(c, [[bx + 100, by - 9], [bx + 115, by - 23], [bx + 118, by - 20], [bx + 106, by - 5]], '#cf3a27');
    R(c, bx + 113, by - 30, 7, 5, '#f5c84c'); // golden Majapahit crown finial
    R(c, bx + 119, by - 21, 5, 2, '#fffdf5'); // carved ivory tusk
    R(c, bx + 111, by - 25, 3, 3, '#ffffff'); R(c, bx + 112, by - 24, 1, 1, '#f5b82e'); // sacred jepun blossom

    // 4. Sturdy Cleated Kayu Ulin Boarding Gangplank & Mooring Hawser (cast off cleanly during departure!)
    if (!sailingOut) {
      for (let i = 0; i <= 8; i++) {
        const u = i / 8;
        const rx = Math.round(455 + u * (bx - 455));
        const ry = Math.round(1184 + u * (by - 12 - 1184) + Math.sin(u * Math.PI) * 4);
        R(c, rx, ry, 2, 2, '#d8c596');
      }
      R(c, 452, 1199, 28, 11, '#3b2818');
      R(c, 452, 1198, 28, 9, '#ad8450');
      R(c, 452, 1198, 28, 2, '#d9b57e');
      for (let gx = 455; gx <= 476; gx += 5) R(c, gx, 1199, 2, 7, '#6e4e2e');
    } else {
      R(c, 444, 1199, 16, 9, '#ad8450');
      R(c, 444, 1198, 16, 2, '#d9b57e');
      if (dep.dx > 2) {
        const wakeLen = Math.min(118, dep.dx);
        for (let wx = 6; wx < wakeLen; wx += 9) {
          const spread = (wx * 0.14) | 0;
          const wy = Math.round(Math.sin(t * 7.5 + wx * 0.16) * 1.6);
          c.globalAlpha = Math.max(0.16, 0.72 * (1 - wx / (wakeLen + 14)));
          R(c, bx - wx, by + 1 - spread + wy, 7, 2, '#e4fefb');
          R(c, bx - wx + 2, by + 10 + spread - wy, 6, 2, '#9eeaf0');
        }
        c.globalAlpha = 0.88;
        const crest = motion ? ((t * 10) | 0) % 3 : 0;
        R(c, bx + 102, by + 4 - crest, 10, 3, '#ffffff');
        R(c, bx + 108, by + 7, 6, 2, '#bef7fa');
        c.globalAlpha = 1;
      }
    }

    // 5. Stayed Halyard Rigging, Tall Bamboo Mast & Traditional Nusantara-Bali Triangular Sail (Layar Tanjak)
    const mx = bx + 58; // x=530 (just east of Wira at 516 so Wira's face is 100% unobstructed!)
    for (let ry = 0; ry < 64; ry += 3) {
      R(c, Math.round(mx - 2 - (ry * 0.62)), by - 74 + ry, 1, 2, '#d8c598'); // backstay rope
      R(c, Math.round(mx + 2 + (ry * 0.68)), by - 74 + ry, 1, 2, '#d8c598'); // forestay rope
    }
    R(c, mx - 2, by - 80, 5, 76, '#6e4e2e');
    R(c, mx - 2, by - 80, 2, 76, '#cfa063');
    R(c, mx - 3, by - 83, 7, 3, '#f5c84c'); // masthead gold cap

    // Fluttering Merah-Putih / Gold masthead pennant
    const pDir = wind.dir >= 0 ? 1 : -1;
    for (let s = 0; s < 5; s++) {
      const wv = motion ? Math.round(Math.sin(t * 5.8 - s * 0.8) * (0.6 + s * 0.25)) : 0;
      R(c, mx + pDir * (2 + s * 3), by - 80 + wv, 3, 3, s < 3 ? '#d93b2b' : '#f7f3e6');
    }

    if (ready) {
      // 100% Victory State: Full Golden-Saffron & Crimson Striped Layar Tanjak Billowing Proudly!
      const billow = motion ? Math.round(Math.sin(t * 2.8) * 2 + wind.gust * 2) : 1;
      // Diagonal upper yardarm + lower boom
      for (let k = 0; k < 16; k++) {
        R(c, mx - 18 + k * 3, by - 46 - Math.round(k * 1.8), 4, 2, '#7d5934');
        R(c, mx - 16 + k * 3, by - 22 - Math.round(k * 0.25), 4, 2, '#7d5934');
      }
      // Billowing triangular striped cloth panels with smooth unfurl & wind-belly shading!
      const openFrac = sailingOut ? (0.35 + 0.65 * dep.sailOpen) : 1;
      for (let col = 0; col < 14; col++) {
        const sx = mx - 14 + col * 3;
        const topY = by - 45 - Math.round(col * 1.75);
        const fullH = Math.max(4, (by - 23 - Math.round(col * 0.25)) - topY);
        const h = Math.max(3, Math.round(fullH * openFrac));
        const arch = Math.round(Math.sin((col / 13) * Math.PI) * (3.5 + billow + (sailingOut ? 2.2 : 0)));
        const stripe = ((col >> 1) % 3);
        const colMain = stripe === 0 ? '#f5c34b' : stripe === 1 ? '#fcf5df' : '#d64531';
        const colLit = stripe === 0 ? '#ffe48f' : stripe === 1 ? '#ffffff' : '#f2725c';
        const colShd = stripe === 0 ? '#d9a432' : stripe === 1 ? '#e3dac2' : '#b33220';
        const rx = sx + Math.round(arch * 0.45);
        R(c, rx, topY, 3, h, colMain);
        R(c, rx, topY, 3, Math.min(4, h), colLit);
        if (h > 6) R(c, rx, topY + h - 2, 3, 2, colShd);
      }
      // Subtle warm golden harbor readiness glint on the bow finial
      if (motion) {
        c.globalAlpha = 0.22 + 0.12 * Math.sin(t * 3.4);
        R(c, bx + 108, by - 29, 13, 12, '#ffe891');
        c.globalAlpha = 1;
      }
    } else {
      // Pre-100% State: Sail neatly furled along the diagonal bamboo boom with rope lashings
      for (let k = 0; k < 15; k++) {
        const sx = mx - 16 + k * 3, sy = by - 34 - Math.round(k * 1.4);
        R(c, sx, sy, 4, 2, '#7d5934');
        R(c, sx, sy + 2, 4, 4, k % 2 === 0 ? '#f2e6c9' : '#d99b38');
        if (k % 3 === 1) R(c, sx + 1, sy, 1, 6, '#8c3728');
      }
    }
  } else {
    // FRONT LAYER (sorted at y=1212, in front of Wira's boots when aboard at y=1204!)
    // 1. Starboard (south) carved hull freeboard in Ivory, Balinese Crimson, Sapphire & Gold
    poly(c, [[bx - 2, by - 3], [bx + 106, by - 3], [bx + 97, by + 12], [bx + 6, by + 12]], '#faf4e6');
    R(c, bx + 3, by - 1, 98, 4, '#cf3a27');  // rich Balinese crimson sheer band
    for (let gx = bx + 6; gx < bx + 96; gx += 6) {
      R(c, gx, by + 2, 4, 2, '#f7ce5e');     // carved gold ukiran Bali scrollwork!
      R(c, gx + 1, by + 1, 2, 1, '#fff0a8');
    }
    R(c, bx + 7, by + 5, 91, 4, '#1f6482');  // deep Nusantara sapphire lower strake
    R(c, bx + 9, by + 9, 87, 3, '#133b50');  // dark keel shadow
    // Traditional Balinese protective boat eye (Mata Perahu) near the bow!
    R(c, bx + 90, by - 1, 6, 4, '#ffffff');
    R(c, bx + 92, by, 3, 2, '#1c1c1c');
    R(c, bx + 90, by - 2, 6, 1, '#241a14');

    // 2. Southern Bamboo Outrigger Float (Cadik Selatan) & Cross-Spars
    for (const sx of [bx + 28, bx + 70]) {
      R(c, sx, by + 4, 3, 18, '#5c3e24');
      R(c, sx, by + 4, 1, 18, '#ad804c');
    }
    R(c, bx + 14, by + 20, 80, 5, '#b89b58');
    R(c, bx + 16, by + 19, 76, 3, '#ebd494');
    R(c, bx + 12, by + 20, 4, 3, '#c93f2c');
    R(c, bx + 90, by + 20, 4, 3, '#c93f2c');
  }
}

export function renderGameWorld(c: CanvasRenderingContext2D, world: GameWorld, view: Viewport, opts: RenderOptions = {}) {
  const preview = !!opts.preview;
  if (world.rinjaniDreamAge != null && !preview) { renderRinjaniDream(c,world,view); return; }
  if (world.rinjaniMission && !preview) { renderRinjaniMission(c,world,view); return; }
  if (world.rinjaniRescueAge != null && !preview) { renderRinjaniRescue(c,world,view); return; }
  if (world.modernVoyageAge != null && !preview) { renderModernVoyage(c, view.width, view.height, world.modernVoyageAge, !!world.modernVoyageReturning, world.reducedMotion, world.avatar?.name); return; }
  if (world.scene === 'lombok') { renderLombok(c, world, view); return; }
  const { width, height, scale, x, y } = view;
  const t = world.reducedMotion ? 0 : world.time;
  const motion = !world.reducedMotion && !preview;
  const village = world.scene === 'village';
  const isBali = world.scene === 'bali';
  let m: Mem | null = null;
  let wind: Wind = windAt(x, y, t);

  if (!preview) {
    if (!mem || mem.scene !== world.scene || world.time < mem.time || (world.time === 0 && mem.time > 0)) {
      const keepDoors = mem && world.time >= mem.time && !(world.time === 0 && mem.time > 0) ? mem.doors : undefined;
      mem = freshMem(world, keepDoors); fx.clear(); pending = []; resetRigs();
    }
    m = mem;
    const dt = Math.min(0.05, Math.max(0, world.time - m.time));
    m.dt = dt; m.time = world.time;
    wind = windAt(world.player.x, world.player.y, world.time); m.wind = wind;
    detectEvents(world, m, motion, dt);
    if (dt > 0) {
      const p = world.player;
      const rawVx = (p.x - m.lastX) / dt;
      const rawVy = (p.y - m.lastY) / dt;
      m.lastX = p.x; m.lastY = p.y;
      m.vx = Number.isFinite(rawVx) ? Math.max(-600, Math.min(600, rawVx)) : 0;
      m.vy = Number.isFinite(rawVy) ? Math.max(-600, Math.min(600, rawVy)) : 0;
      m.speed = Math.hypot(m.vx, m.vy);
      // body lean follows acceleration, so Wira tips into a start and back at a stop
      const ax = (m.vx - m.pvx) / dt; m.pvx = m.vx;
      const leanTarget = Math.max(-0.1, Math.min(0.1, ax / 4200));
      m.lean += (leanTarget - m.lean) * Math.min(1, dt * 9);
      // bucket pendulum driven by body acceleration plus wind
      m.pendVel = m.pend.vel;
      if (motion) {
        m.pend.update(dt, -ax * 0.00035 + wind.dir * (0.5 + wind.gust * 1.3));
        const sloshTarget = Math.max(-1, Math.min(1, -m.pend.vel * 0.3));
        m.slosh += (sloshTarget - m.slosh) * Math.min(1, dt * 7);
      }
      // Scoop choreography, keyed to the same 0..1 phase the bucket body uses.
      const a = world.action;
      if (a?.type === 'fill' && motion) {
        const tgt = fillTarget(p, a);
        const k = Math.min(1, a.age / FILL_DURATION);
        // Retire rings of the previous beat before adding the next, otherwise a dozen
        // concentric rings fuse into a solid white disc over the scoop point.
        const rings = m.ripples;
        const addFillRipple = (x: number, y: number, strength: number, speed: number, clear = 26) => {
          rings.list = rings.list.filter(r => Math.hypot(r.x - x, r.y - y) > clear);
          rings.add(x, y, strength, speed);
        };
        // 0.21 break the surface: plunge splash, two pressure rings, a shove through the body
        if (k >= 0.21 && m.fillSplashAt < 0) {
          m.fillSplashAt = world.time;
          m.ripples.add(tgt.x, tgt.y, 0.9, 46);
          m.ripples.add(tgt.x, tgt.y, 0.55, 24);
          for (let i = 0; i < 18; i++) {
            const ang = -Math.PI * (0.1 + Math.random() * 0.8);
            const sp = 70 + Math.random() * 105;
            m.droplets.add(tgt.x + (Math.random() - 0.5) * 12, tgt.y - 2, Math.cos(ang) * sp, Math.sin(ang) * sp, 2.5, 0.54);
          }
          bumpNearby(world, m, p.x, p.y, 1.1);
        }
        // 0.30-0.62 three gulps: rings from the mouth plus bubbles that climb and pop
        if (k >= 0.30 && k < 0.62 && world.time > m.fillBubbleNext) {
          m.fillBubbleNext = world.time + 0.10;
          addFillRipple(tgt.x + (Math.random() - 0.5) * 10, tgt.y, 0.62, 27);
          for (let i = 0; i < 2; i++) fx.add({
            kind: 'px', x: tgt.x + (Math.random() - 0.5) * 12, y: tgt.y + 2,
            vx: (Math.random() - 0.5) * 8, vy: -18 - Math.random() * 16, ay: -26, drag: 0.6,
            life: 0.34 + Math.random() * 0.2, size: 2, color: i ? '#eafaf7' : '#a8e0da',
          });
        }
        // 0.52 brim-full slop over the lip
        if (k >= 0.52 && m.fillOverflowAt < 0) {
          m.fillOverflowAt = world.time;
          for (let i = 0; i < 8; i++) {
            const dirX = tgt.x > p.x ? 1 : -1;
            m.droplets.add(tgt.x + (Math.random() - 0.5) * 14, tgt.y - 12, dirX * (20 + Math.random() * 38), -8 - Math.random() * 26, 2, 0.5);
          }
          addFillRipple(tgt.x + (Math.random() - 0.5) * 8, tgt.y, 0.72, 30);
        }
        // 0.62-0.94 the haul sheds a steady thread of runoff back into the channel
        if (k >= 0.62 && k < 0.94 && world.time > m.fillDripNext) {
          m.fillDripNext = world.time + 0.045;
          const spec = playerSpec(world, m, t);
          const bp = bucketPose(world, spec, m);
          for (let i = 0; i < 2; i++) {
            m.droplets.add(bp.x + (Math.random() - 0.5) * 12, bp.y + 16, (Math.random() - 0.5) * 16, 55 + Math.random() * 55, 2, 0.3);
          }
          if (world.time > m.fillRippleNext) {
            m.fillRippleNext = world.time + 0.3;
            addFillRipple(tgt.x + (Math.random() - 0.5) * 18, tgt.y + 1, 0.22, 42, 30);
          }
        }
        // Spiral intake vortex converging into bucket mouth (ARI #28)
        if (k >= 0.24 && k <= 0.58 && Math.random() < dt * 26) {
          const ang = world.time * 9 + Math.random() * 6.28;
          const rad = 14 + Math.random() * 8;
          fx.add({
            kind: 'px', x: tgt.x + Math.cos(ang) * rad, y: tgt.y + Math.sin(ang) * rad * 0.42,
            vx: -Math.cos(ang) * 44, vy: -Math.sin(ang) * 20, life: 0.28, size: 2, color: '#bdf7f0', alpha: 0.8, ground: true,
          });
        }
        // 0.96 the last drops land as the bucket reaches Wira's hand + crisp floating badge (ARI #28)
        if (k >= 0.96 && m.fillSettleAt < 0) {
          m.fillSettleAt = world.time;
          addFillRipple(tgt.x, tgt.y, 0.5, 20, 16);
          fx.add({ kind: 'text', x: p.x, y: p.y - 84, life: 1.05, color: '#9ef5ec', text: p.bucketType === 'big' ? 'EMBER PENUH!' : '+AIR' });
        }
      } else if (a?.type !== 'fill') {
        m.fillSplashAt = -1; m.fillOverflowAt = -1; m.fillSettleAt = -1;
      }
      // poured water follows a ballistic arc and splashes on impact
      if (a?.type === 'pour' && motion) {
        const spec = playerSpec(world, m, t);
        const hp = handPoint(spec);
        const sx = p.x + hp.x + (a.target.x > p.x ? 14 : -14), sy = p.y + hp.y - 14;
        const T = 0.4, g = 780;
        if (a.age > 0.14 && a.age < 0.62 && world.time > m.pourNext) {
          const isBig = p.bucketType === 'big';
          m.pourNext = world.time + (isBig ? 0.020 : 0.026);
          const count = isBig ? 5 : 3;
          for (let i = 0; i < count; i++) m.droplets.add(
            sx + (Math.random() - 0.5) * (isBig ? 7 : 4), sy + (Math.random() - 0.5) * 4,
            (a.target.x - sx) / T + (Math.random() - 0.5) * (isBig ? 42 : 24),
            (a.target.y - 8 - sy) / T - 0.5 * g * T + (Math.random() - 0.5) * 22,
            (isBig ? 3.6 : 3) + Math.random() * 2, T + 0.22
          );
        }
        if (a.age > 0.42 && world.time > m.splashNext) {
          m.splashNext = world.time + 0.07;
          fx.add({ kind: 'ring', x: a.target.x + (Math.random() - 0.5) * 22, y: a.target.y + 4, size: 3, grow: 34, life: 0.45, color: '#bfe6e2', alpha: 0.65, ground: true });
          for (let i = 0; i < 3; i++) fx.add({ kind: 'px', x: a.target.x + (Math.random() - 0.5) * 30, y: a.target.y, vx: (Math.random() - 0.5) * 90, vy: -70 - Math.random() * 60, ay: 420, life: 0.4, color: '#cdeef0' });
        }
        if (a.age > 0.3 && world.time > m.steamNext) {
          m.steamNext = world.time + 0.09;
          fx.add({ kind: 'puff', x: a.target.x + (Math.random() - 0.5) * 22, y: a.target.y - 10, vx: wind.dir * 30, vy: -46, size: 7, grow: 20, life: 1.1, color: '#eef2ea', alpha: 0.7 });
        }
      }
      m.shakeX.update(dt); m.shakeY.update(dt);
      updateDoors(m.doors, world, dt);
      if (motion) {
        spawnAmbient(world, m, dt, view);
        if (village) updateHens(world, dt);
        m.ripples.update(dt);
        m.droplets.update(dt, 780, wind.dir);
        // Wira brushing past a signpost sets it swaying
        if (p.isMoving && m.speed > 120) for (const s of signsFor(world.scene)) {
          if (Math.hypot(s.x - p.x, s.depth - p.y) < 46) bumpNearby(world, m, p.x, p.y, 1.6, 1.4);
        }
      }
      fx.update(dt, world.player);
    }
    if (pending.length) {
      let pw = 0;
      for (let i = 0; i < pending.length; i++) {
        const ev = pending[i];
        if (ev.at <= world.time) ev.run();
        else pending[pw++] = ev;
      }
      pending.length = pw;
    }
  }

  c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingEnabled = false;
  R(c, 0, 0, width, height, '#1d2c24');
  const sx = m && motion ? m.shakeX.value : 0, sy = m && motion ? m.shakeY.value : 0;
  c.setTransform(scale, 0, 0, scale, Math.round(width / 2 - x * scale + sx), Math.round(height / 2 - y * scale + sy));

  // Viewport-cropped 9-arg background blit (cuts 60-75% pixel transfer vs blitting full 1960x1020 canvas!)
  const bg = getBackground(world.scene);
  const bgOffX = (village || isBali) ? 0 : -200;
  const halfW = width / scale / 2 + 16, halfH = height / scale / 2 + 16;
  const srcX0 = Math.max(0, Math.floor(x - halfW - bgOffX));
  const srcY0 = Math.max(0, Math.floor(y - halfH));
  const srcX1 = Math.min(bg.width, Math.ceil(x + halfW - bgOffX));
  const srcY1 = Math.min(bg.height, Math.ceil(y + halfH));
  if (srcX1 > srcX0 && srcY1 > srcY0) {
    const sw = srcX1 - srcX0, sh = srcY1 - srcY0;
    c.drawImage(bg, srcX0, srcY0, sw, sh, bgOffX + srcX0, srcY0, sw, sh);
  }

  const cLeft = x - width / scale / 2 - 150, cRight = x + width / scale / 2 + 150;
  const cTop = y - height / scale / 2 - 150, cBot = y + height / scale / 2 + 170;

  const doorRig = m ? m.doors : createDoorRig(world.scene);
  if (village && m) drawVillageGround(c, world, m, view, t);
  else if (isBali) {
    if (world.baliRoadRepaired) drawRepairedRoad(c, 1440);
    drawBaliAmbient(c, t, motion, !!world.baliSignReplaced);
    drawBaliPierBoat(c, t, wind, motion);
    if (world.uwaisMet) drawLombokDock(c, t, motion);
    drawBaliShopSignAndBooth(c, !!world.baliSignReplaced, t, wind, motion);
  } else drawHouseLife(c, world, doorRig, t, motion);
  if (!preview) fx.draw(c, true, cLeft, cRight, cTop, cBot);
  if (world.destination) {
    const d = world.destination;
    const s = motion ? 14 - Math.floor((t * 24) % 8) : 10;
    c.globalAlpha = 0.7;
    for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) R(c, d.x + dx * s - (dx < 0 ? 0 : 6), d.y + dy * s * 0.5 - (dy < 0 ? 0 : 2), 6, 2, '#f0d79c');
    c.globalAlpha = 1;
    for (let i = 0; i < world.path.length; i += 3) {
      const pt = world.path[i];
      if (!preview && (pt.x < cLeft || pt.x > cRight || pt.y < cTop || pt.y > cBot)) continue;
      c.globalAlpha = 0.25 + 0.35 * ((i / 3 + Math.floor(t * 6)) % 2);
      R(c, snap(pt.x), snap(pt.y), 2, 2, '#f3dca6');
    }
    c.globalAlpha = 1;
  }

  // Zero-closure depth-sort queue population
  resetSortQueue();
  for (let i = 0; i < world.collectibles.length; i++) {
    const col = world.collectibles[i];
    if (col.scene !== world.scene || col.collected) continue;
    if (!preview && (col.x < cLeft || col.x > cRight || col.y < cTop || col.y > cBot)) continue;
    pushSort(col.y, 0, i);
  }
  const pspec = playerSpec(world, m, t);
  const pSortDep = world.aboardBoat ? voyageDepartureOffset(world.voyageAge) : { dx: 0, dy: 0 };
  pushSort(world.player.y + pSortDep.dy, 1);
  const remotePlayers=(world.remotePlayers ?? []).filter(p=>p.scene===world.scene);
  for(let i=0;i<remotePlayers.length;i++) pushSort(remotePlayers[i].y,24,i);

  const sceneSigns = signsFor(world.scene);
  for (let i = 0; i < sceneSigns.length; i++) {
    const s = sceneSigns[i];
    if (!preview && (s.x < cLeft || s.x > cRight || s.y < cTop || s.depth > cBot + 40)) continue;
    pushSort(s.depth, 2, i);
  }

  let activeFires: FireHotspot[] = [];
  let forestPropsList: ForestProp[] = [];
  let sariData: ReturnType<typeof patrolNpc> | null = null;
  let rakaData: ReturnType<typeof patrolNpc> | null = null;
  const npcMotion: MotionInfo = { dt: m?.dt ?? 0, vx: 0, vy: 0, speed: 0, lean: 0, wind, reduced: !motion };

  if (isBali) {
    // Sort each house at its ground contact rather than flattening it into the terrain.
    for (let i = 0; i < 2; i++) {
      const hx = i === 0 ? 390 : 1140;
      if (preview || (hx + 190 >= cLeft && hx - 20 <= cRight && 680 >= cTop && 550 <= cBot)) pushSort(680, 18, i);
    }
    // Pedestrians are decorative, non-blocking, and stay on the two road edges.
    // Separate short routes keep them away from the donation entrance and pier.
    if (world.baliCutsceneAge == null) {
      const routes: [number, number, number, number][] = [
        [85, 200, 419, 0], [355, 600, 419, 8], [1000, 1325, 419, 19],
        [90, 350, 562, 5], [620, 1010, 562, 14], [1080, 1350, 562, 23],
      ];
      routes.forEach(([left, right, y, offset], i) => {
        const speed = 23, travel = (right - left) / speed, pause = 1.2;
        const cycle = 2 * (travel + pause);
        const phase = motion ? (t + offset) % cycle : travel * (i % 2 ? .7 : .3);
        let nx: number, vx = 0;
        if (phase < travel) { nx = left + phase * speed; vx = speed; }
        else if (phase < travel + pause) nx = right;
        else if (phase < 2 * travel + pause) { nx = right - (phase - travel - pause) * speed; vx = -speed; }
        else nx = left;
        if (!motion) vx = 0;
        if (preview || (nx >= cLeft - 30 && nx <= cRight + 30 && y >= cTop && y - 70 <= cBot))
          pushSort(y, 17, i, Math.round(nx), vx);
      });
    }
    // A donating citizen has a real encounter state controlled by the engine.
    const donor = world.baliDonations?.donor;
    if (donor && world.baliCutsceneAge == null) pushSort(donor.y, 19);
    if (world.baliCrewHired && !world.baliRoadRepaired) {
      for (const [i, yy] of [457, 487, 507, 460].entries()) pushSort(yy, 20, i);
      pushSort(470, 21);
    }
    if (world.baliRoadRepaired) {
      for (let i=0;i<4;i++) pushSort(i%2 ? 521 : 465, 22, i);
    }
    if (world.baliRoadRepaired && world.uwaisPosition && world.uwaisScene != null) pushSort(world.uwaisPosition.y, 23);
    // Residents stay clear of the arrival and donation cutscene.
    if (world.baliCutsceneAge == null) { pushSort(706, 16, 0); pushSort(706, 16, 1); }
    for (let i = 0; i < BALI_DECORS.length; i++) {
      const d = BALI_DECORS[i];
      if (preview || (d.x + d.size >= cLeft && d.x - 50 <= cRight && d.y >= cTop && d.y - 110 <= cBot)) pushSort(d.y, 15, i);
    }
  } else if (!village) {
    pushSort(312, 3);
    pushSort(534, 4);
  } else if (village) {
    if (preview || (cLeft < 900 && cBot > 160 && cTop < 270)) pushSort(208, 5);
    activeFiresBuf.length = 0;
    for (let fi = 0; fi < world.fires.length; fi++) {
      if (world.fires[fi].intensity > 0) activeFiresBuf.push(world.fires[fi]);
    }
    activeFires = activeFiresBuf;
    for (let i = 0; i < VILLAGE_TREES.length; i++) {
      const [tx, ty, s] = VILLAGE_TREES[i];
      if (!preview && (tx < cLeft || tx > cRight || ty < cTop || ty > cBot)) continue;
      let burnt = false;
      for (let fi = 0; fi < activeFires.length; fi++) {
        const f = activeFires[fi];
        const dxF = f.x - tx, dyF = f.y - ty;
        if (dxF * dxF + dyF * dyF < 36100) { burnt = true; break; }
      }
      let st = m?.treeState.get(i);
      if (m && (!st || st.burnt !== burnt)) { st = { burnt, since: st ? world.time : -99 }; m.treeState.set(i, st); }
      const since = st ? world.time - st.since : 99;
      let sway = 0;
      if (motion) {
        const w2 = windAtFast(tx, ty, t);
        sway = (w2.dir * (1.2 + w2.gust * 2.1) + Math.sin(t * 1.15 + tx * 0.07 + ty * 0.03) * 0.85) * (0.65 + s * 0.3);
      }
      pushSort(ty, 6, i, sway, since, burnt);
    }

    const pp = world.player;
    forestPropsList = getForestProps();
    for (let i = 0; i < forestPropsList.length; i++) {
      const pr = forestPropsList[i];
      if (!preview && (pr.x < cLeft || pr.x > cRight || pr.y < cTop || pr.y > cBot)) continue;
      let scorch = 0;
      for (let fi = 0; fi < activeFires.length; fi++) {
        const f = activeFires[fi];
        const dxF = f.x - pr.x, dyF = f.y - pr.y;
        if (dxF * dxF + dyF * dyF < 27225) { scorch = 1; break; }
      }
      const prev = m?.propBurn.get(i) ?? scorch;
      const eased = motion && m ? prev + (scorch - prev) * Math.min(1, (m.dt || 0) * 1.6) : scorch;
      if (m) m.propBurn.set(i, eased);
      const dxP = pr.x - pp.x, dyP = pr.y - pp.y;
      const d2 = dxP * dxP + dyP * dyP;
      const parted = d2 < 900 ? (dxP / 30) * 5 : 0;
      let sway = parted;
      if (motion) {
        const pw = windAtFast(pr.x, pr.y, t);
        sway += pw.dir * (1.3 + pw.gust * 2.4) + Math.sin(t * 1.6 + pr.x * 0.05) * 0.75;
      }
      pushSort(pr.y, 7, i, sway, eased);
    }

    // 3D Kalimantan World Decorations (totems, street lamps, umbul-umbul, flagpole, kentongan, saung, papaya, Rafflesia)
    for (let i = 0; i < VILLAGE_DECORS.length; i++) {
      const dec = VILLAGE_DECORS[i];
      if (!preview && (dec.x < cLeft || dec.x > cRight || dec.y < cTop || dec.y > cBot)) continue;
      pushSort(dec.y, 12, i);
    }

    if (preview || (627 >= cLeft && 627 <= cRight && 272 >= cTop && 272 <= cBot)) pushSort(272, 8, 0);
    if (preview || (825 >= cLeft && 825 <= cRight && 283 >= cTop && 283 <= cBot)) pushSort(283, 8, 1);

    sariData = patrolNpc('bu_sari', 246, 374, 322, 374, m, world, t, motion);
    if (preview || (sariData.x >= cLeft && sariData.x <= cRight && sariData.y >= cTop && sariData.y <= cBot)) pushSort(sariData.y, 9, 0);
    rakaData = patrolNpc('manggala', 934, 272, 954, 344, m, world, t, motion);
    if (preview || (rakaData.x >= cLeft && rakaData.x <= cRight && rakaData.y >= cTop && rakaData.y <= cBot)) pushSort(rakaData.y, 9, 1);

    if (!preview) {
      for (let i = 0; i < hens.length; i++) {
        const h = hens[i];
        if (h.x < cLeft || h.x > cRight || h.y < cTop || h.y > cBot) continue;
        pushSort(h.y, 10, i);
      }
    }
    for (let i = 0; i < world.fires.length; i++) {
      const f = world.fires[i];
      if (!preview && (f.x < cLeft || f.x > cRight || f.y < cTop || f.y > cBot)) continue;
      pushSort(f.y, 11, i);
    }
    const bSortDep = voyageDepartureOffset(world.voyageAge);
    if (preview || world.voyageAge != null || (590 + bSortDep.dx >= cLeft && 450 <= cRight && 1235 + bSortDep.dy >= cTop && 1115 <= cBot)) {
      pushSort(1198 + bSortDep.dy, 13, 0);
      pushSort(1212 + bSortDep.dy, 14, 0);
    }
  }

  // Sort active command indices in-place and execute without a single closure allocation
  for (let i = 1; i < sortCount; i++) {
    const keyIdx = sortOrder[i];
    const keyY = sortPool[keyIdx].y;
    let j = i - 1;
    while (j >= 0 && sortPool[sortOrder[j]].y > keyY) {
      sortOrder[j + 1] = sortOrder[j];
      j--;
    }
    sortOrder[j + 1] = keyIdx;
  }

  for (let n = 0; n < sortCount; n++) {
    const slot = sortPool[sortOrder[n]];
    switch (slot.kind) {
      case 18: drawBaliHouse(c, slot.idx); break;
      case 19: {
        const donor = world.baliDonations?.donor;
        if (!donor) break;
        const who: Who = (['bali_woman','bali_man_blue','bali_woman_gold','bali_man','bali_woman_rose','bali_man_ochre'] as Who[])[donor.appearance];
        const duration = Math.abs(donor.fromX - 858) / 48;
        const walking = motion && (donor.age < duration || donor.age > duration + 1.5);
        const toward = donor.age < duration;
        const dir = (donor.fromX < 858) === toward ? 'right' : 'left';
        const spec = npcSpec(who, donor.x, donor.y, world, motion ? t : 0);
        spec.pose = walking ? 'walk' : 'stand'; spec.dir = walking ? dir : 'up';
        spec.frame = walking ? Math.floor(Math.abs(donor.x - donor.fromX) / 10.5) & 7 : 0;
        spec.mouth = false; spec.glance = 0; spec.sway = 0;
        drawShadow(c, donor.x, donor.y); drawCharacter(c, donor.x, donor.y, spec, npcMotion);
        break;
      }
      case 20: {
        const wx = [350,750,1030,890][slot.idx], wy = slot.y;
        const who = (['road_worker_a','road_worker_b','road_worker_c','road_worker_d'] as Who[])[slot.idx];
        const spec = npcSpec(who, wx, wy, world, motion ? t + slot.idx : 0);
        spec.dir = 'down'; spec.mouth = false; spec.glance = 0;
        spec.pose = 'roadwork'; spec.breath = 0;
        spec.frame = motion ? Math.floor((t * 3 + slot.idx * 1.7) % 4) : 0;
        drawRoadMaterials(c, wx, wy, slot.idx, spec.frame);
        drawShadow(c, wx, wy);
        drawCharacter(c, wx, wy, spec, npcMotion);
        // Tool is in front of the body, with the gripping hand in front of the shaft.
        drawRoadTools(c, wx, wy, slot.idx, spec.frame);
        drawRoadToolGrip(c, wx, wy, slot.idx, spec.frame); break;
      }
      case 21: drawRoadRoller(c, 590, slot.y, t, motion); break;
      case 23: {
        const pos = world.uwaisPosition!, phase = world.uwaisScene!;
        const age = world.uwaisSceneAge ?? 0;
        const from = world.uwaisApproachFrom ?? pos.x;
        const moving = motion && (phase < 0 || phase === 5);
        const progress = motion ? Math.min(1, age / 2.4) : 1;
        // Smooth acceleration and deceleration, while footfalls follow distance.
        const eased = progress * progress * (3 - 2 * progress);
        const nx = phase < 0 ? from + (pos.x-from)*eased : phase === 5 ? pos.x + (from-pos.x)*eased : pos.x;
        const spec = npcSpec('uwais', nx, pos.y, world, motion ? t : 0);
        const vx = phase < 0 ? pos.x-from : from-pos.x;
        spec.dir = moving ? (vx < 0 ? 'left' : 'right') : world.player.x < pos.x ? 'left' : 'right';
        spec.pose = moving ? 'walk' : (phase === 0 || phase === 4) && motion ? 'wave' : 'stand';
        const distance = Math.abs(nx - (phase < 0 ? from : pos.x));
        spec.frame = moving ? Math.floor(distance / 10.5) & 7 : 0;
        spec.gait = moving ? (distance % 84) / 84 : 0;
        spec.mouth = phase >= 0 && phase < 4 && world.dialogue?.speaker === 'UWAIS';
        c.save(); if (phase === 5 && motion) c.globalAlpha *= Math.min(1, (1-progress)*4);
        drawShadow(c, nx, pos.y);
        drawCharacter(c, nx, pos.y, spec, { ...npcMotion, vx: moving ? vx : 0, speed: moving ? 65 : 0 });
        if (phase >= 0 && phase < 5) {
          R(c, nx-24, pos.y-101, 48, 16, '#283d38');
          text(c, 'UWAIS', nx, pos.y-93, '#fff0be', 10);
        }
        c.restore(); break;
      }
      case 22: {
        const reverse = slot.idx % 2 === 1;
        const distance = motion ? t * (reverse ? 43 : 51) : 0;
        const pos = ((distance + slot.idx * 415) % 1660 + 1660) % 1660 - 110;
        drawRoadCar(c, reverse ? 1440-pos : pos, slot.y, slot.idx, reverse, motion ? distance : 0); break;
      }
      case 15: drawBaliDecor(c, slot.idx, t, motion); break;
      case 17: {
        const who: Who = (['bali_woman', 'bali_man_blue', 'bali_woman_gold', 'bali_man', 'bali_woman_rose', 'bali_man_ochre'] as Who[])[slot.idx];
        const nx = slot.a, ny = slot.y, vx = slot.b;
        const spec = npcSpec(who, nx, ny, world, motion ? t + slot.idx : 0);
        spec.pose = vx ? 'walk' : 'stand';
        spec.dir = vx < 0 ? 'left' : vx > 0 ? 'right' : 'down';
        const stride = Math.abs(nx - [85, 355, 1000, 90, 620, 1080][slot.idx]);
        spec.frame = vx ? Math.floor(stride / 10.5) & 7 : 0;
        spec.gait = vx ? (stride % 84) / 84 : 0;
        spec.glance = 0; spec.mouth = false; spec.sway = vx ? 1 : 0;
        const pedestrianMotion: MotionInfo = { ...npcMotion, vx, speed: Math.abs(vx) };
        drawShadow(c, nx, ny); drawCharacter(c, nx, ny, spec, pedestrianMotion); break;
      }
      case 16: {
        const who: Who = slot.idx === 0 ? 'bali_woman' : 'bali_man';
        const nx = slot.idx === 0 ? 734 : 974, ny = slot.idx === 0 ? 706 : 706;
        const spec = npcSpec(who, nx, ny, world, motion ? t : 0);
        spec.pose = motion && Math.sin(t * .65 + slot.idx * 2) > .82 ? 'wave' : 'stand';
        drawShadow(c, nx, ny); drawCharacter(c, nx, ny, spec, npcMotion); break;
      }
      case 0: drawCollectible(c, world.collectibles[slot.idx], t); break;
      case 1: drawPlayer(c, world, pspec, m, t, wind); break;
      case 24: {
        const p=remotePlayers[slot.idx];
        const emote=p.emote&&!p.moving?emoteVisual(p.emote):null;
        const spec:FrameSpec={who:'wira',avatar:p.avatar,dir:emote?'down':p.dir,pose:p.action??emote?.pose??(p.moving?'walk':'stand'),frame:emote?.frame??Math.floor(p.frame/10.5)%8,blink:false,holding:false,newShoes:false,flutter:0,breath:0,mouth:false,glance:0,sway:0};
        drawEmoteGround(c,p.emote??null,p.x,p.y,world.reducedMotion);drawShadow(c,p.x,p.y);drawCharacter(c,p.x,p.y,spec);
        c.save();c.font='600 10px sans-serif';c.textAlign='center';c.fillStyle='#18372b';c.fillRect(p.x-34,p.y-102,68,15);c.fillStyle='#fff3d3';c.fillText(p.name,p.x,p.y-91,64);c.restore();break;
      }
      case 2: {
        const s = sceneSigns[slot.idx];
        drawSign(c, { id: s.id, style: s.id === 'home' ? {...s.style,label:`RUMAH ${(world.avatar?.name ?? 'Wira').toUpperCase().slice(0,8)}`} : s.style, x: s.x, y: s.y, t, dt: m?.dt ?? 0, wind, reduced: !motion, dim: 1 });
        break;
      }
      case 3: drawCat(c, world, m, t, m?.dt ?? 0); break;
      case 4: drawHouseFrontDoor(c, doorRig); break;
      case 5: drawVillageDoors(c, doorRig); break;
      case 6: {
        const [tx, ty, s] = VILLAGE_TREES[slot.idx];
        const sway = slot.a, since = slot.b, burnt = slot.cFlag;
        if (burnt) {
          drawTree(c, tx, ty, s, true, sway * 0.55);
          let closeFire = false;
          for (let fi = 0; fi < activeFires.length; fi++) {
            if ((activeFires[fi].x - tx) ** 2 + (activeFires[fi].y - ty) ** 2 < 14400) { closeFire = true; break; }
          }
          if (closeFire) {
            // Warm flickering orange firelight rim on nearby tree trunk (ARI #10)
            c.globalAlpha = 0.32 + 0.14 * Math.sin(t * 9.5 + tx);
            R(c, snap(tx - 4), snap(ty - 38 * s), 8, Math.round(34 * s), '#ff862e');
            c.globalAlpha = 1;
            const cc = canopyCenter(s, tx, ty);
            for (let k = 0; k < 3; k++) {
              const fx0 = snap(tx - cc.w * 0.22 + k * cc.w * 0.22), base = snap(cc.y + (k === 1 ? -10 : 4));
              for (let col = -4; col <= 4; col++) {
                const env = Math.cos((col / 5) * Math.PI / 2);
                const hh = Math.max(0, Math.round((env * 16 + Math.sin(t * 11 + col * 1.9 + k * 3 + tx) * 4) / 2) * 2);
                if (hh >= 2) {
                  const shift = Math.round(wind.dir * 2);
                  R(c, fx0 + col * 2, base - hh, 2, hh, '#f08a3c');
                  if (hh >= 6) R(c, fx0 + col * 2 + shift, base - hh, 2, Math.max(2, Math.round(hh * 0.3)), '#c4452b');
                  if (Math.abs(col) < 2 && hh >= 4) R(c, fx0 + col * 2, base - Math.round(hh * 0.45), 2, Math.round(hh * 0.45), '#ffe08a');
                }
              }
            }
          }
        } else if (since < 1.6) {
          drawTree(c, tx, ty, s, true, sway);
          drawTree(c, tx, ty, s, false, sway, since / 1.6);
        } else {
          drawTree(c, tx, ty, s, false, sway);
        }
        break;
      }
      case 7: {
        const pr = forestPropsList[slot.idx];
        const sway = slot.a, eased = slot.b;
        if (eased > 0.02 && eased < 0.98) {
          drawProp(c, pr.kind, pr.x, pr.y, true, sway, pr.scale);
          drawPropAlpha(c, pr.kind, pr.x, pr.y, false, sway, pr.scale, 1 - eased);
        } else {
          drawProp(c, pr.kind, pr.x, pr.y, eased > 0.5, sway, pr.scale);
        }
        break;
      }
      case 8: {
        if (slot.idx === 0) {
          const budi = npcSpec('budi', 627, 272, world, t);
          drawShadow(c, 627, 272); drawCharacter(c, 627, 272, budi, npcMotion);
        } else {
          const rt = npcSpec('pak_rt', 825, 283, world, t);
          drawShadow(c, 825, 283); drawCharacter(c, 825, 283, rt, npcMotion);
        }
        break;
      }
      case 9: {
        const np = slot.idx === 0 ? sariData! : rakaData!;
        drawShadow(c, np.x, np.y);
        drawCharacter(c, np.x, np.y, np.spec, { ...npcMotion, vx: np.vx, speed: Math.abs(np.vx) });
        break;
      }
      case 10: {
        const h = hens[slot.idx];
        const moving = h.wait <= 0;
        const spr = chickenSprite(Math.floor(h.dist / 6), !moving && Math.floor(t * 4 + h.x) % 3 === 0, !!h.rooster);
        drawShadow(c, h.x, h.y, h.rooster ? 16 : 14, 0.22);
        c.save(); c.translate(snap(h.x), snap(h.y)); if (h.face < 0) c.scale(-1, 1); c.drawImage(spr, -16, -28, spr.width * 2, spr.height * 2); c.restore();
        break;
      }
      case 11: {
        const f = world.fires[slot.idx];
        drawFire(c, f, t, slot.idx, world.time, m?.fireVisual.get(f.id) ?? f.intensity / f.maxIntensity, wind, !motion);
        break;
      }
      case 12: {
        drawWorldDecor(c, VILLAGE_DECORS[slot.idx], t, wind, motion);
        break;
      }
      case 13: {
        drawBaliHarborBoat(c, world, t, wind, motion, 'back');
        break;
      }
      case 14: {
        drawBaliHarborBoat(c, world, t, wind, motion, 'front');
        break;
      }
    }
  }

  if (!preview && m) {
    // Cohesive parabolic water-pour arc ribbon + impact crown (ARI #8, #25)
    if (world.action?.type === 'pour' && world.action.age > 0.14 && world.action.age < 0.64) {
      const a = world.action, p = world.player;
      const hp = handPoint(pspec);
      const sx0 = p.x + hp.x + (a.target.x > p.x ? 14 : -14), sy0 = p.y + hp.y - 14;
      const isBig = p.bucketType === 'big';
      const u0 = Math.max(0, (a.age - 0.36) / 0.28);
      const u1 = Math.min(1, (a.age - 0.14) / 0.28);
      for (let step = 0; step <= 14; step++) {
        const u = u0 + (u1 - u0) * (step / 14);
        const wx = snap(sx0 + (a.target.x - sx0) * u);
        const wy = snap(sy0 + (a.target.y - 6 - sy0) * u - Math.sin(u * Math.PI) * 34);
        c.globalAlpha = 0.78;
        R(c, wx - 1, wy - 1, isBig ? 5 : 3, isBig ? 4 : 3, step % 2 === 0 ? '#aef4f0' : '#ebfffe');
      }
      if (u1 >= 0.92) {
        c.globalAlpha = 0.85;
        for (const dx of [-8, -3, 3, 8]) R(c, snap(a.target.x + dx), snap(a.target.y - 8 - Math.abs(dx) * 0.4), 3, 3, '#e8fffe');
      }
      c.globalAlpha = 1;
    }
    m.droplets.draw(c, snap);
  }

  // warm, flickering firelight on the ground (single pre-baked sprite blit per visible fire, zero gradient allocations)
  if (village) {
    const glow = getFireGlowSprite();
    const gLeft = x - width / scale / 2 - 120, gRight = x + width / scale / 2 + 120;
    c.save(); c.globalCompositeOperation = 'lighter';
    const prevSmooth = c.imageSmoothingEnabled; c.imageSmoothingEnabled = true;
    world.fires.forEach((f, i) => {
      if (!preview && (f.x < gLeft || f.x > gRight)) return;
      const level = m?.fireVisual.get(f.id) ?? f.intensity / f.maxIntensity;
      let k = level;
      if (f.intensity === 0 && f.extinguishedAt !== undefined && world.time - f.extinguishedAt < 0.75) k = Math.max(k, 1 - (world.time - f.extinguishedAt) / 0.75);
      if (k <= 0.02) return;
      const r = fireLightRadius(k, t, i);
      c.globalAlpha = k * 0.92;
      c.drawImage(glow, f.x - r, f.y - 16 - r, r * 2, r * 2);
    });
    c.imageSmoothingEnabled = prevSmooth;
    c.restore();
    if (!preview) drawWorldCanopySmoke(c, world.fires, view, world.time, t, wind, !motion);
  }

  if (!preview) fx.draw(c, false, cLeft, cRight, cTop, cBot);
  for (let i = 0; i < world.effects.length; i++) {
    const e = world.effects[i];
    if (!preview && (e.x < cLeft || e.x > cRight || e.y < cTop || e.y > cBot)) continue;
    c.globalAlpha = Math.max(0, 1 - e.age / e.duration);
    const sz = Math.max(2, snap(e.size));
    R(c, snap(e.x), snap(e.y), sz, sz, e.color);
  }
  c.globalAlpha = 1;
  if (!preview && world.emote) {
    const hopY = emoteHopOffset(world.emote, world.reducedMotion);
    drawEmoteOverlay(c, world.emote, world.player.x, world.player.y, hopY, world.reducedMotion);
  }

  if(!preview)for(const peer of remotePlayers)if(peer.emote)drawEmoteOverlay(c,peer.emote,peer.x,peer.y,0,world.reducedMotion);

  const prog = progressOf(world);
  if (village && !preview) {
    const aLeft = x - width / scale / 2 - 80, aRight = x + width / scale / 2 + 80;
    const aTop = y - height / scale / 2 - 80, aBot = y + height / scale / 2 + 80;

    // 1. Skimming Turquoise & Emerald Dragonflies (static zero-alloc table)!
    const dragonflies = DRAGONFLIES;
    dragonflies.forEach(([ox, oy, rad, col], i) => {
      if (ox < aLeft || ox > aRight || oy < aTop || oy > aBot) return;
      const dart = motion ? Math.sin(t * 1.9 + i * 2.1) : 0;
      const dx = snap(ox + Math.cos(t * 1.4 + i * 1.7) * rad + dart * 8);
      const dy = snap(oy + Math.sin(t * 2.2 + i * 1.3) * (rad * 0.45));
      const wingOpen = !motion || Math.floor(t * 22 + i) % 2 === 0;
      c.globalAlpha = 0.25; R(c, dx - 2, dy + 8, 6, 2, '#0d1f22'); c.globalAlpha = 1;
      if (wingOpen) {
        R(c, dx - 4, dy - 2, 4, 2, '#dffaf8'); R(c, dx + 2, dy - 2, 4, 2, '#dffaf8');
      } else {
        R(c, dx - 2, dy - 3, 2, 2, '#dffaf8'); R(c, dx + 2, dy - 3, 2, 2, '#dffaf8');
      }
      R(c, dx - 1, dy, 5, 2, col); R(c, dx - 2, dy, 2, 2, '#1d383a');
    });

    // 2. Dappled Golden-Emerald Rainforest & Suaka Gambut Canopy God-Rays + Bioluminescent Spores (ARI #11, #13)
    if (aRight > 980) {
      const clearRatio = 0.30 + (prog / 100) * 0.70;
      for (const [bx, by] of [
        [1126, 290], [1382, 488], [1578, 392], [1710, 560], [1642, 780],
        [2066, 412], [2298, 232], [2488, 398], [2166, 668], [2438, 742],
      ] as [number, number][]) {
        if (bx < aLeft - 80 || bx > aRight + 80 || by < aTop - 80 || by > aBot + 80) continue;
        if (world.fires.some(f => f.intensity > 0 && Math.hypot(f.x - bx, f.y - by) < 210)) continue;
        c.globalAlpha = (0.056 + (motion ? 0.02 * Math.sin(t * 1.3 + bx * 0.01) : 0)) * clearRatio;
        c.drawImage(getSunbeamSprite(), bx - 38, by - 128);
      }
      c.globalAlpha = 1;
      for (let i = 0; i < 36; i++) {
        const sx0 = 980 + hash(i, 31) * 1650, sy0 = 120 + hash(i, 37) * 820;
        const mx = sx0 + (motion ? Math.sin(t * 0.8 + i * 1.7) * 15 + wind.dir * 6 : 0);
        const my = sy0 + (motion ? Math.cos(t * 0.65 + i * 2.3) * 11 : 0);
        if (mx < aLeft || mx > aRight || my < aTop || my > aBot) continue;
        const twinkle = motion ? (0.32 + 0.62 * Math.sin(t * 2.4 + i * 1.9) ** 2) : 0.5;
        c.globalAlpha = twinkle * clearRatio;
        R(c, snap(mx), snap(my), 2, 2, i % 3 === 0 ? '#b8ff94' : i % 3 === 1 ? '#ffeaa1' : '#8ef7dc');
      }
      // Rising golden-crimson pollen motes over Rafflesia arnoldii blooms in Forest & Suaka (ARI #13)
      for (const [rx, ry] of [[1618, 568], [1882, 422], [1468, 782], [2142, 282], [2518, 794]] as [number, number][]) {
        if (rx < aLeft || rx > aRight || ry < aTop || ry > aBot) continue;
        for (let sp = 0; sp < 3; sp++) {
          const ph = (t * 0.55 + sp * 0.33 + rx * 0.01) % 1;
          c.globalAlpha = (1 - ph) * 0.72;
          R(c, snap(rx + Math.sin(t * 2.4 + sp * 2) * 7), snap(ry - 8 - ph * 22), 2, 2, sp === 0 ? '#ffd87a' : '#ff9e7d');
        }
      }
      c.globalAlpha = 1;
    }

    // 3. Sky Bird Flock, Kalimantan Hornbills (Burung Enggang) over Suaka & Coastal White Sea Terns (ARI #21)!
    const flock = Math.floor(prog / 20);
    if (flock > 0) {
      const cycle = Math.floor(t / 18), ph = (t % 18) / 18;
      for (let i = 0; i < flock + 2; i++) {
        drawBird(c, -80 + ph * 2820 - i * 22, 110 + Math.sin(cycle) * 40 + (i % 2) * 12 + i * 4 + Math.sin(t * 2 + i) * 3, Math.floor(t * 8 + i) % 2 === 0, wind);
      }
    }
    // Iconic Paired Kalimantan Rhinoceros Hornbills (Burung Enggang) gliding majestically over Suaka Gambut!
    if (aRight > 1750) {
      const hPh = (t % 22) / 22;
      for (let hi = 0; hi < 2; hi++) {
        const hx = snap(1820 + hPh * 920 - hi * 28);
        const hy = snap(168 + hi * 16 + Math.sin(t * 1.7 + hi) * 8);
        if (hx < aLeft || hx > aRight || hy < aTop || hy > aBot) continue;
        const flap = Math.floor(t * 5.5 + hi) % 2 === 0;
        c.globalAlpha = 0.18; R(c, hx - 6, hy + 42, 14, 4, '#0f1c14'); c.globalAlpha = 1;
        R(c, hx - 4, hy, 9, 3, '#1f2124'); // black body
        R(c, hx - 8, hy + 1, 4, 2, '#f7f3e3'); R(c, hx - 6, hy + 1, 2, 2, '#1f2124'); // white-banded tail!
        R(c, hx + 5, hy - 1, 5, 2, '#f5c249'); R(c, hx + 6, hy - 3, 3, 2, '#e04f2e'); // golden bill & crimson casque!
        if (flap) { R(c, hx - 2, hy - 5, 6, 5, '#26292e'); R(c, hx - 2, hy - 2, 6, 1, '#f7f3e3'); }
        else { R(c, hx - 2, hy + 2, 6, 4, '#26292e'); R(c, hx - 2, hy + 4, 6, 1, '#f7f3e3'); }
      }
    }
    // Wheeling Coastal White Sea Terns above the Southern Ocean & Bali Harbor Pier!
    if (aBot > 1060) {
      for (let si = 0; si < 4; si++) {
        const sx = snap(340 + si * 520 + Math.cos(t * 0.65 + si * 1.8) * 95);
        const sy = snap(1136 + (si % 2) * 48 + Math.sin(t * 0.95 + si * 2.1) * 28);
        if (sx < aLeft || sx > aRight || sy < aTop || sy > aBot) continue;
        const up = Math.floor(t * 7 + si) % 2 === 0;
        c.globalAlpha = 0.2; R(c, sx - 3, sy + 18, 6, 2, '#0b2d38'); c.globalAlpha = 1;
        R(c, sx - 4, sy + (up ? -2 : 2), 4, 2, '#ffffff');
        R(c, sx + 2, sy + (up ? -2 : 2), 4, 2, '#ffffff');
        R(c, sx - 1, sy, 4, 2, '#dceef2'); R(c, sx + 3, sy, 2, 1, '#f5a638');
      }
    }

    // 4. Village & Borneo Rajah Brooke's Emerald-Black Butterflies fluttering over flowers & Suaka glades (ARI #22)
    const bCount = prog >= 40 ? 5 + Math.floor((prog - 40) / 10) : 3;
    const allTufts = getTufts();
    for (let i = 0, lim = Math.min(bCount, allTufts.length); i < lim; i++) {
      const tf = allTufts[i];
      const bx = tf.x + Math.sin(t * 1.3 + i) * 24 + wind.dir * 6, by = tf.y - 24 + Math.sin(t * 2.1 + i * 2) * 10;
      if (bx < aLeft || bx > aRight || by < aTop || by > aBot) continue;
      const col = ['#f2d36b', '#f0a2b8', '#5cf29b', '#a6c8f0'][i % 4];
      if (Math.floor(t * 12 + i) % 2) { R(c, snap(bx) - 4, snap(by), 4, 4, col); R(c, snap(bx) + 2, snap(by), 4, 4, col); }
      else R(c, snap(bx) - 2, snap(by) - 2, 4, 6, col);
      R(c, snap(bx), snap(by), 2, 4, '#2b302a');
    }
    for (const [rx0, ry0, idx] of [[2096, 294, 0], [2392, 392, 1], [2204, 696, 2], [2504, 766, 3]] as [number, number, number][]) {
      const bx = rx0 + Math.sin(t * 1.45 + idx * 1.9) * 26, by = ry0 - 18 + Math.cos(t * 2.2 + idx * 1.3) * 11;
      if (bx < aLeft || bx > aRight || by < aTop || by > aBot) continue;
      if (Math.floor(t * 13 + idx) % 2) {
        R(c, snap(bx) - 5, snap(by) - 1, 4, 5, '#19211d'); R(c, snap(bx) + 3, snap(by) - 1, 4, 5, '#19211d');
        R(c, snap(bx) - 4, snap(by), 3, 3, '#4df794'); R(c, snap(bx) + 3, snap(by), 3, 3, '#4df794');
      } else {
        R(c, snap(bx) - 2, snap(by) - 3, 5, 6, '#4df794');
      }
      R(c, snap(bx), snap(by) - 1, 2, 4, '#d93829');
    }
  }

  if (world.prompt && !world.dialogue && !world.panel && !preview) {
    const pr = world.prompt;
    const isFire = world.fires.some(f => f.id === pr.id);
    const cy = isFire ? pr.y - 18 : pr.y - 6;
    const s = 18 + (motion ? Math.round(Math.sin(t * 5)) * 2 : 0);
    for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const ex = pr.x + dx * s, ey = cy + dy * s;
      R(c, ex - (dx > 0 ? 6 : 0), ey - (dy > 0 ? 2 : 0), 6, 2, '#f3dca6'); R(c, ex - (dx > 0 ? 2 : 0), ey - (dy > 0 ? 6 : 0), 2, 6, '#f3dca6');
    }
    const by = cy - s - 26 - (motion ? Math.abs(Math.round(Math.sin(t * 4) * 2)) * 2 : 0);
    R(c, pr.x - 12, by - 12, 24, 22, '#16201a'); R(c, pr.x - 10, by - 10, 20, 18, '#2c3d2c'); R(c, pr.x - 10, by - 10, 20, 2, '#e5cf95');
    R(c, pr.x - 2, by + 10, 4, 2, '#16201a'); R(c, pr.x - 2, by + 8, 4, 2, '#2c3d2c');
    text(c, 'E', pr.x, by, '#f3e3b6', 11);
  }

  c.setTransform(1, 0, 0, 1, 0, 0);
  if (village && !preview) {
    drawScreenAtmosphere(c, {
      view,
      playerX: world.player.x,
      playerY: world.player.y,
      fires: world.fires,
      discovered: world.discovered,
      t,
      wind,
      reduced: !motion,
    });
  }
  if (!preview) {
    // Directional Off-Screen Hotspot Heat Chevron when searching for remaining active fires (ARI #27)
    if (village && world.discovered && world.cutscene < 0 && !world.dialogue && !world.panel) {
      let nearest: FireHotspot | null = null;
      let bestD = Infinity;
      const halfVW = (width / scale) * 0.5 - 24, halfVH = (height / scale) * 0.5 - 24;
      for (let fi = 0; fi < world.fires.length; fi++) {
        const f = world.fires[fi];
        if (f.intensity <= 0) continue;
        if (Math.abs(f.x - x) < halfVW && Math.abs(f.y - y) < halfVH) { nearest = null; break; }
        const d = Math.hypot(f.x - world.player.x, f.y - world.player.y);
        if (d < bestD) { bestD = d; nearest = f; }
      }
      if (nearest) {
        const ang = Math.atan2(nearest.y - y, nearest.x - x);
        const pad = 34;
        const rx = width * 0.5 - pad, ry = height * 0.5 - pad - 24;
        const kEdge = Math.min(rx / Math.max(0.001, Math.abs(Math.cos(ang))), ry / Math.max(0.001, Math.abs(Math.sin(ang))));
        const ix = Math.round(width * 0.5 + Math.cos(ang) * kEdge);
        const iy = Math.round(height * 0.5 + Math.sin(ang) * kEdge);
        const pulse = motion ? 0.68 + 0.32 * Math.sin(t * 6.2) : 0.85;
        c.save();
        c.translate(ix, iy);
        c.globalAlpha = pulse * 0.88;
        c.fillStyle = 'rgba(24, 16, 12, 0.78)';
        c.fillRect(-13, -13, 26, 26);
        c.fillStyle = '#ff7b29';
        c.fillRect(-11, -11, 22, 2); c.fillRect(-11, 9, 22, 2);
        c.fillRect(-11, -9, 2, 18); c.fillRect(9, -9, 2, 18);
        // Flame icon + directional pointer pip
        c.fillStyle = '#ff5722'; c.fillRect(-4, -3, 8, 9);
        c.fillStyle = '#ffc947'; c.fillRect(-2, -6, 4, 9);
        c.fillStyle = '#fff8cf'; c.fillRect(-1, -1, 2, 4);
        const px = Math.round(Math.cos(ang) * 16), py = Math.round(Math.sin(ang) * 16);
        c.fillStyle = '#ffd269'; c.fillRect(px - 3, py - 3, 6, 6);
        c.restore();
        c.globalAlpha = 1;
      }
    }
    c.drawImage(getVignette(width, height), 0, 0);
    if (cutsceneBarsBlend > 0.02) { c.globalAlpha = cutsceneBarsBlend * 0.28; c.drawImage(getVignette(width, height), 0, 0); }
    c.globalAlpha = 1;
    const targetBars = (world.cutscene >= 0 || world.baliCutsceneAge != null || world.uwaisScene != null) ? 1 : 0;
    cutsceneBarsBlend = !motion ? targetBars : cutsceneBarsBlend + (targetBars - cutsceneBarsBlend) * Math.min(1, (m?.dt ?? 0.016) * 8);
    if (cutsceneBarsBlend > 0.01) {
      const barH = Math.round(Math.min(38, height * 0.06) * cutsceneBarsBlend);
      if (barH > 0) {
        c.fillStyle = 'rgba(14, 18, 15, 0.86)';
        c.fillRect(0, 0, width, barH);
        c.fillRect(0, height - barH, width, barH);
        c.fillStyle = 'rgba(232, 196, 118, 0.42)';
        c.fillRect(0, barH - 1, width, 1);
        c.fillRect(0, height - barH, width, 1);
        if (world.cutscene >= 0 && barH >= 16) {
          const total = CUTSCENE.length;
          const startX = Math.round(width / 2 - ((total - 1) * 14) / 2);
          const pipY = Math.max(6, Math.round(barH / 2 - 2));
          for (let bi = 0; bi < total; bi++) {
            const active = bi === world.cutscene;
            c.fillStyle = active ? '#f5d478' : bi < world.cutscene ? '#9ec486' : 'rgba(245, 236, 214, 0.28)';
            c.fillRect(startX + bi * 14 - (active ? 2 : 0), pipY, active ? 10 : 6, 4);
          }
        }
      }
    }
  }
  if (world.voyageAge != null && !preview) {
    renderNusantaraVoyageOverlay(c, width, height, world.voyageAge, world.reducedMotion, !!world.voyageReturning);
  }
  if (world.transition > 0 && !preview) {
    const alpha = world.transition / 0.38, b = 8;
    c.fillStyle = '#121b16';
    for (let yy = 0; yy < height; yy += b) for (let xx = 0; xx < width; xx += b) {
      if ((BAYER[(yy / b) % 4][(xx / b) % 4] + 0.5) / 16 < alpha) c.fillRect(xx, yy, b, b);
    }
  }
}

let worldWarmed = false;
export function warmupWorldAssets() {
  if (worldWarmed || typeof document === 'undefined') return;
  worldWarmed = true;
  warmupDecorations();
  getFireGlowSprite();
  for (let ef = 0; ef < 8; ef++) getEstuarySprite(ef);
  getTuftSprite(0, 0, null);
  getTuftSprite(2, 0, null);
  getTuftSprite(-2, 0, null);
  const idle = (window as unknown as { requestIdleCallback?: (cb: () => void) => void }).requestIdleCallback;
  if (idle) idle(() => warmupNusantaraAtlas());
  else setTimeout(() => warmupNusantaraAtlas(), 120);
}
