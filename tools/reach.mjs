import { canStand } from '../.tmp/world.mjs';
import { findPath } from '../.tmp/path.mjs';
const POIS = {
  'stream scoop deck': [2246, 300],
  'river lookout deck': [2238, 742],
  'fire tower': [2484, 198],
  'boundary post': [2572, 398],
  'camp crates': [2444, 700],
  'far east bank': [2500, 400],
  'south branch mid': [2118, 642],
};
const start = { x: 900, y: 316 };
for (const [name, [x, y]] of Object.entries(POIS)) {
  const standable = canStand('village', x, y);
  const path = findPath('village', start, { x, y });
  const reached = path.length && Math.hypot(path[path.length - 1].x - x, path[path.length - 1].y - y) < 24;
  console.log(`${standable ? 'ok  ' : 'BLOCKED'} ${reached ? 'reachable' : 'UNREACHABLE'}  ${name.padEnd(20)} (${x},${y}) steps=${path.length}`);
}
// walkable span check around the lookout deck and the log
let open = 0, blocked = 0;
for (let yy = 720; yy <= 790; yy += 2) for (let xx = 2196; xx <= 2280; xx += 2) canStand('village', xx, yy) ? open++ : blocked++;
console.log(`lookout surroundings: open=${open} blocked=${blocked}`);
