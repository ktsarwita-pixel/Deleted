// Composes a before/after review sheet from rendered map captures.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createCanvas, loadImage } from '@napi-rs/canvas';

mkdirSync('artifacts', { recursive: true });
const rows = [
  ['Whole map (village + ranger trails + Suaka Gambut)', 'artifacts/overview.png', 'artifacts/review-overview.png'],
  ['Road mouth into the ranger trail', 'artifacts/road-mouth.png', 'artifacts/review-road-mouth2.png'],
  ['Stream scoop bay', 'artifacts/bay-deck-close.png', 'artifacts/review-bay2.png'],
  ['Stream channel', 'artifacts/streak-zone2.png', 'artifacts/review-channel2.png'],
  ['Lake approach steps', 'artifacts/road-south.png', 'artifacts/review-stairs2.png'],
];

const COL = 620, PAD = 16, HEAD = 34, GAP = 18;
const scaleRow = (img) => Math.min(1, COL / img.width);
const loaded = [];
for (const [label, before, after] of rows) {
  const b = await loadImage(readFileSync(before));
  const a = await loadImage(readFileSync(after));
  loaded.push({ label, b, a });
}
const heights = loaded.map(({ b, a }) => Math.max(b.height * scaleRow(b), a.height * scaleRow(a)));
const total = PAD + heights.reduce((s, h) => s + h + HEAD + GAP, 0) + 30;
const sheet = createCanvas(PAD * 2 + COL * 2 + PAD, Math.round(total));
const c = sheet.getContext('2d');
c.fillStyle = '#101914';
c.fillRect(0, 0, sheet.width, sheet.height);
c.font = '600 15px sans-serif';
let y = PAD;
for (let i = 0; i < loaded.length; i++) {
  const { label, b, a } = loaded[i];
  c.fillStyle = '#8fb0a0';
  c.fillText(label, PAD, y + 15);
  c.fillStyle = '#cfe3d6';
  c.fillText('BEFORE', PAD + 8, y + 30);
  c.fillText('AFTER', PAD + COL + PAD + 8, y + 30);
  y += HEAD;
  for (const [img, x] of [[b, PAD], [a, PAD + COL + PAD]]) {
    const k = scaleRow(img);
    c.drawImage(img, x, y, img.width * k, img.height * k);
  }
  y += heights[i] + GAP;
}
writeFileSync('artifacts/review-sheet.png', sheet.encodeSync('png'));
console.log('wrote artifacts/review-sheet.png', sheet.width, sheet.height);
