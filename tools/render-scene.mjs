// Renders a full game frame (trees, decor, Wira) headlessly so layering can be inspected.
import { writeFileSync, mkdirSync } from 'node:fs';
import { createCanvas } from '@napi-rs/canvas';

globalThis.document = { createElement: (t) => (t === 'canvas' ? createCanvas(1, 1) : {}) };

const { renderGameWorld } = await import('../.tmp/scene.mjs');
const { GameEngine } = await import('../.tmp/scene.mjs');

mkdirSync('artifacts', { recursive: true });
const [px, py, cx, cy, w, h, scale, name] = process.argv.slice(2);
const engine = new GameEngine();
if (!engine.world.muted) engine.toggleMute();
engine.world.scene = 'village';
engine.world.discovered = true;
engine.world.cutscene = -1;
engine.world.dialogue = null;
engine.world.panel = null;
engine.world.action = null;
engine.world.reducedMotion = true;
engine.world.player.x = +px || 2100; engine.world.player.y = +py || 352;
const out = createCanvas(+w || 900, +h || 620);
const c = out.getContext('2d');
c.imageSmoothingEnabled = false;
const view = { x: +cx || 2050, y: +cy || 300, width: out.width, height: out.height, scale: +scale || 1.5 };
renderGameWorld(c, engine.world, view);
const file = `artifacts/${name || 'scene'}.png`;
writeFileSync(file, out.encodeSync('png'));
console.log('wrote', file, out.width, out.height);
