/* Shared motion physics: wind field, pendulums, verlet chains, springs. */

/** Layered value-noise so the whole scene shares one coherent breeze. */
const n1 = (x: number) => { const s = Math.sin(x); return s * 0.5 + 0.5; };

export interface Wind { dir: number; power: number; gust: number; turb: number }

/** `dir` -1..1 (negative = blowing left), `power` 0..1, `gust` 0..1 spike. */
const SHARED_WIND: Wind = { dir: 0, power: 0, gust: 0, turb: 0 };

/** Zero-allocation wind query for tight inner loops (trees, forest props, particles). */
export function windAtFast(x: number, y: number, t: number, out: Wind = SHARED_WIND): Wind {
  const slow = Math.sin(t * 0.17 + x * 0.0011 + y * 0.0007);
  const mid = Math.sin(t * 0.41 - x * 0.0023 + y * 0.0019);
  const fast = Math.sin(t * 1.07 + x * 0.007 + y * 0.005);
  const dir = slow * 0.62 + mid * 0.28 + fast * 0.1;
  const clamped = dir < -1 ? -1 : dir > 1 ? 1 : dir;
  const u = Math.sin(t * 0.23 + y * 0.002) * 0.5 + 0.5;
  const gRaw = u * u * u * 1.35 - 0.28 + mid * 0.22;
  out.dir = clamped;
  out.power = clamped < 0 ? -clamped : clamped;
  out.gust = gRaw < 0 ? 0 : gRaw > 1 ? 1 : gRaw;
  out.turb = (fast + mid) * 0.5;
  return out;
}

export function windAt(x: number, y: number, t: number): Wind {
  const w: Wind = { dir: 0, power: 0, gust: 0, turb: 0 };
  return windAtFast(x, y, t, w);
}

/** Damped pendulum: angle'' = -(g/L)sin(angle) - c*angle' + drive. */
export class Pendulum {
  angle = 0;
  vel = 0;
  constructor(private length = 1, private damping = 2.1, private gravity = 9.8) {}
  update(dt: number, drive = 0) {
    const steps = Math.max(1, Math.min(6, Math.ceil(dt / (1 / 120))));
    const h = dt / steps;
    for (let i = 0; i < steps; i++) {
      const acc = -(this.gravity / this.length) * Math.sin(this.angle) - this.damping * this.vel + drive;
      this.vel += acc * h;
      this.angle += this.vel * h;
    }
    this.angle = Math.max(-1.15, Math.min(1.15, this.angle));
  }
  kick(v: number) { this.vel += v; }
  reset() { this.angle = 0; this.vel = 0; }
}

/** Small verlet chain used for hair, ribbons and chains that trail behind. */
export interface VerletNode { x: number; y: number; px: number; py: number }

export class VerletChain {
  nodes: VerletNode[] = [];
  private ready = false;
  constructor(public segs: number, public segLen: number) {
    for (let i = 0; i <= segs; i++) this.nodes.push({ x: 0, y: i * segLen, px: 0, py: i * segLen });
  }
  snap(anchor: { x: number; y: number }) {
    for (let i = 0; i < this.nodes.length; i++) {
      const ny = anchor.y + i * this.segLen;
      this.nodes[i].x = anchor.x; this.nodes[i].y = ny;
      this.nodes[i].px = anchor.x; this.nodes[i].py = ny;
    }
    this.ready = true;
  }
  /** anchor = fixed head point; gravity pulls down, wind pushes sideways. */
  update(dt: number, anchor: { x: number; y: number }, gravity = 520, wind = 0, drag = 0.985, steps = 4) {
    const head = this.nodes[0];
    if (!this.ready || Math.hypot(head.x - anchor.x, head.y - anchor.y) > 48) {
      this.snap(anchor);
      if (dt <= 0.0002) return;
    }
    const h = Math.min(dt, 1 / 30);
    head.px = head.x; head.py = head.y;
    head.x = anchor.x; head.y = anchor.y;
    for (let i = 1; i < this.nodes.length; i++) {
      const n = this.nodes[i];
      const vx = (n.x - n.px) * drag, vy = (n.y - n.py) * drag;
      n.px = n.x; n.py = n.y;
      n.x += vx + wind * h * h * 60;
      n.y += vy + gravity * h * h;
    }
    for (let s = 0; s < steps; s++) {
      for (let i = 1; i < this.nodes.length; i++) {
        const a = this.nodes[i - 1], b = this.nodes[i];
        const dx = b.x - a.x, dy = b.y - a.y;
        const d = Math.hypot(dx, dy) || 0.0001;
        const diff = ((d - this.segLen) / d) * (i === 1 ? 1 : 0.5);
        b.x -= dx * diff; b.y -= dy * diff;
        if (i > 1) { a.x += dx * diff * 0.5; a.y += dy * diff * 0.5; }
      }
      this.nodes[0].x = anchor.x; this.nodes[0].y = anchor.y;
    }
  }
  /** Horizontal lean of the tip, -1..1, for baked-frame selection. */
  lean(anchorX: number) {
    const tip = this.nodes[this.nodes.length - 1];
    return Math.max(-1, Math.min(1, (tip.x - anchorX) / (this.segLen * this.segs * 1.4)));
  }
}

/** Critically-ish damped spring used for camera shake and impacts. */
export class Spring {
  value = 0;
  vel = 0;
  constructor(private stiffness = 260, private damping = 17) {}
  update(dt: number) {
    const h = Math.min(dt, 1 / 30);
    this.vel += (-this.stiffness * this.value - this.damping * this.vel) * h;
    this.value += this.vel * h;
    if (Math.abs(this.value) < 0.001 && Math.abs(this.vel) < 0.01) { this.value = 0; this.vel = 0; }
  }
  kick(v: number) { this.vel += v; }
}

/**
 * Expanding surface ripple. Each ring is a crest/trough pair seen in
 * perspective, with a secondary trailing wave and a specular glint.
 */
export interface Ripple {
  x: number; y: number; r: number; speed: number; age: number; life: number;
  strength: number; squash: number; seed: number;
}

const CIRCLE_MAX = 45;
const COS_TABLE: Float32Array[] = [];
const SIN_TABLE: Float32Array[] = [];
for (let n = 8; n < CIRCLE_MAX; n++) {
  const ct = new Float32Array(n), st = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    ct[i] = Math.cos(a);
    st[i] = Math.sin(a);
  }
  COS_TABLE[n] = ct;
  SIN_TABLE[n] = st;
}

export class RippleField {
  list: Ripple[] = [];
  private pool: Ripple[] = [];
  add(x: number, y: number, strength = 1, speed = 34) {
    let slot: Ripple;
    if (this.list.length >= 26) {
      slot = this.list[0];
      this.list[0] = this.list[this.list.length - 1];
      this.list.pop();
    } else {
      slot = this.pool.pop() ?? { x: 0, y: 0, r: 1.5, speed: 34, age: 0, life: 2, strength: 1, squash: 0.4, seed: 0 };
    }
    slot.x = x; slot.y = y; slot.r = 1.5; slot.speed = speed; slot.age = 0;
    slot.life = 1.5 + strength * 0.6; slot.strength = strength; slot.squash = 0.4; slot.seed = Math.random() * 6.28;
    this.list.push(slot);
  }
  update(dt: number) {
    const arr = this.list;
    let w = 0;
    for (let i = 0, len = arr.length; i < len; i++) {
      const r = arr[i];
      r.age += dt;
      if (r.age >= r.life) { this.pool.push(r); continue; }
      r.r += r.speed * dt * (1 - (r.age / r.life) * 0.55);
      arr[w++] = r;
    }
    arr.length = w;
  }
  draw(c: CanvasRenderingContext2D, snap: (v: number) => number, color = '#e4f6ee', mask?: (x: number, y: number) => boolean) {
    if (!this.list.length) return;
    const prev = c.globalAlpha;
    for (let ri = 0; ri < this.list.length; ri++) {
      const r = this.list[ri];
      const k = r.age / r.life;
      const fade = (k < 0.12 ? k / 0.12 : 1 - (k - 0.12) / 0.88) * r.strength;
      if (fade <= 0.02) continue;
      const rx = Math.max(2, Math.round(r.r));
      const ry = Math.max(1, Math.round(r.r * r.squash));
      const n = Math.max(14, Math.min(44, Math.round(r.r * 1.45)));
      const ct = COS_TABLE[n], st = SIN_TABLE[n];
      c.fillStyle = color;
      c.globalAlpha = prev * fade * 0.84;
      for (let i = 0; i < n; i++) {
        const cxp = snap(r.x + ct[i] * rx);
        const cyp = snap(r.y + st[i] * ry);
        if (mask && !mask(cxp, cyp)) continue;
        c.fillRect(cxp, cyp, 2, 2);
      }
      if (rx > 10) {
        const r2 = rx * 0.6, ry2 = Math.max(1, ry * 0.6);
        const n2 = Math.max(8, Math.min(18, Math.round(r2 * 0.9)));
        const ct2 = COS_TABLE[n2], st2 = SIN_TABLE[n2];
        c.globalAlpha = prev * fade * 0.32;
        for (let i = 0; i < n2; i++) {
          const cxp = snap(r.x + ct2[i] * r2);
          const cyp = snap(r.y + st2[i] * ry2);
          if (mask && !mask(cxp, cyp)) continue;
          c.fillRect(cxp, cyp, 2, 2);
        }
      }
      if (k < 0.28 && (!mask || mask(r.x, r.y))) {
        c.globalAlpha = prev * (1 - k / 0.28) * r.strength;
        c.fillStyle = '#f4fffb';
        c.fillRect(snap(r.x) - 1, snap(r.y) - 1, 3, 2);
      }
    }
    c.globalAlpha = prev;
  }
}

/** Simple ballistic droplet used by the poured water. */
export interface Droplet { x: number; y: number; vx: number; vy: number; age: number; life: number; size: number }

export class DropletField {
  list: Droplet[] = [];
  private pool: Droplet[] = [];
  add(x: number, y: number, vx: number, vy: number, size = 3, life = 1.2) {
    let slot: Droplet;
    if (this.list.length >= 140) {
      slot = this.list[0];
      this.list[0] = this.list[this.list.length - 1];
      this.list.pop();
    } else {
      slot = this.pool.pop() ?? { x: 0, y: 0, vx: 0, vy: 0, age: 0, life: 1.2, size: 3 };
    }
    slot.x = x; slot.y = y; slot.vx = vx; slot.vy = vy; slot.age = 0; slot.life = life; slot.size = size;
    this.list.push(slot);
  }
  update(dt: number, gravity = 780, wind = 0) {
    const arr = this.list;
    const damp = Math.exp(-0.55 * dt);
    let w = 0;
    for (let i = 0, len = arr.length; i < len; i++) {
      const d = arr[i];
      d.age += dt;
      if (d.age >= d.life) { this.pool.push(d); continue; }
      d.vy += gravity * dt; d.vx = (d.vx + wind * 26 * dt) * damp;
      d.x += d.vx * dt; d.y += d.vy * dt;
      arr[w++] = d;
    }
    arr.length = w;
  }
  draw(c: CanvasRenderingContext2D, snap: (v: number) => number) {
    for (const d of this.list) {
      const k = d.age / d.life;
      c.globalAlpha = 1 - k * k;
      // droplets stretch along their velocity: real falling water look
      const sp = Math.hypot(d.vx, d.vy);
      const len = Math.max(2, Math.min(9, Math.round(sp / 90) * 2));
      const ux = sp > 1 ? d.vx / sp : 0, uy = sp > 1 ? d.vy / sp : 1;
      c.fillStyle = '#7fc6d2';
      c.fillRect(snap(d.x - ux * len * 0.5), snap(d.y - uy * len * 0.5), Math.max(2, Math.abs(ux) * len + d.size - 1), Math.max(2, Math.abs(uy) * len + d.size - 1));
      c.fillStyle = '#dcf4f0';
      c.fillRect(snap(d.x - ux * len * 0.5), snap(d.y - uy * len * 0.5), 2, 2);
    }
    c.globalAlpha = 1;
  }
}
