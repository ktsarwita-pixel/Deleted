// Draws a real game frame (world, trees, decor, Wira) headlessly so layering and
// readability can be reviewed without a browser.
// Usage: node tools/render-scene.mjs <playerX> <playerY> <camX> <camY> <w> <h> <scale> [name]
import { writeFileSync, mkdirSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { createCanvas } from '@napi-rs/canvas';

globalThis.document = { createElement: (t) => (t === 'canvas' ? createCanvas(1, 1) : {}) };

// Always bundle from source so a frame is never drawn from stale code.
mkdirSync('.tmp/b', { recursive: true });
execSync('npx esbuild src/canvas/pixelRenderer.ts --bundle --format=esm --platform=node --external:@napi-rs/canvas --outfile=.tmp/b/render.mjs', { stdio: 'ignore' });
writeFileSync('.tmp/b/entry.mjs', "export { renderGameWorld } from './render.mjs';\n");
execSync('npx esbuild .tmp/b/entry.mjs --bundle --format=esm --platform=node --external:@napi-rs/canvas --outfile=.tmp/scene.mjs', { stdio: 'ignore' });
const { renderGameWorld } = await import('../.tmp/scene.mjs');
const { GameEngine } = await import('../.tmp/b/engine-check.mjs').catch(async () => {
  execSync('npx esbuild src/game/engine.ts --bundle --format=esm --platform=node --external:@napi-rs/canvas --outfile=.tmp/b/engine-check.mjs', { stdio: 'ignore' });
  return import('../.tmp/b/engine-check.mjs');
});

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
engine.world.player.x = +px || 2100;
engine.world.player.y = +py || 352;
const out = createCanvas(+w || 900, +h || 620);
const c = out.getContext('2d');
c.imageSmoothingEnabled = false;
renderGameWorld(c, engine.world, { x: +cx || 2050, y: +cy || 300, width: out.width, height: out.height, scale: +scale || 1.5 });
const file = `artifacts/${name || 'scene'}.png`;
writeFileSync(file, out.encodeSync('png'));
console.log('wrote', file, out.width, out.height);
