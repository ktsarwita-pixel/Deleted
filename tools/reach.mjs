// Answers one question about the map: can Wira actually walk there?
import { execSync } from 'node:child_process';
execSync('npx esbuild src/canvas/worldData.ts --bundle --format=esm --platform=node --outfile=.tmp/world.mjs', { stdio: 'ignore' });
execSync('npx esbuild src/game/pathfinding.ts --bundle --format=esm --platform=node --outfile=.tmp/path.mjs', { stdio: 'ignore' });
const { canStand } = await import('../.tmp/world.mjs');
const { findPath } = await import('../.tmp/path.mjs');

const POIS = {
  'stream scoop deck': [2246, 300],
  'river lookout deck': [2238, 742],
  'fire tower': [2484, 198],
  'boundary post': [2572, 398],
  'camp crates': [2444, 700],
  'far east bank': [2500, 400],
  'south branch mid': [2118, 642],
  'meadow path south link': [896, 832],
  'hollow loop east': [1906, 702],
};
const start = { x: 900, y: 316 };
let failures = 0;
for (const [name, [x, y]] of Object.entries(POIS)) {
  const standable = canStand('village', x, y);
  const path = findPath('village', start, { x, y });
  const reached = path.length && Math.hypot(path[path.length - 1].x - x, path[path.length - 1].y - y) < 24;
  if (!standable || !reached) failures++;
  console.log(`${standable ? 'ok     ' : 'BLOCKED'} ${reached ? 'reachable  ' : 'UNREACHABLE'} ${name.padEnd(20)} (${x},${y}) steps=${path.length}`);
}
process.exit(failures ? 1 : 0);
