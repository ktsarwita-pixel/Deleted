// Renders the real game map outside the browser so map/trail defects can be seen, not guessed.
import { writeFileSync, mkdirSync } from 'node:fs';
import { createCanvas } from '@napi-rs/canvas';

globalThis.document = { createElement: (t) => (t === 'canvas' ? createCanvas(1, 1) : {}) };

// Bundles the real background module on demand so the tool never renders stale code.
const { execSync } = await import('node:child_process');
execSync('npx esbuild src/canvas/backgrounds.ts --bundle --format=esm --platform=node --external:@napi-rs/canvas --outfile=.tmp/bg.mjs', { stdio: 'ignore' });
const { getBackground } = await import('../.tmp/bg.mjs');
mkdirSync('artifacts', { recursive: true });
const [x, y, w, h, scale, name] = process.argv.slice(2);
const full = getBackground(process.argv[7] || 'village');
const sx = +x || 0, sy = +y || 0, sw = +w || full.width, sh = +h || full.height, k = +scale || 1;
const out = createCanvas(Math.round(sw * k), Math.round(sh * k));
const c = out.getContext('2d');
c.imageSmoothingEnabled = false;
c.drawImage(full, sx, sy, sw, sh, 0, 0, out.width, out.height);
const file = `artifacts/${name || 'map'}.png`;
writeFileSync(file, out.encodeSync('png'));
console.log('canvas', full.width, 'x', full.height, '->', file, out.width, out.height);
