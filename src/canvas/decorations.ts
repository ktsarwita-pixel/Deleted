import type { Wind } from './physics';

/*
 * High-craft Kalimantan 3D depth-sorted decorations & animated cultural props.
 * Every static sprite (papaya trees, hibiscus/bougainvillea bushes, carved Dayak totems,
 * kentongan slit-drum shelter, lakeside saung pavilion, lamp posts, stacked pottery,
 * Rafflesia arnoldii blooms, scarecrow) is pre-baked onto offscreen pixel canvases ONCE
 * and drawn with single integer blits — zero per-frame path/gradient/allocation overhead!
 */

const SCALE = 2;

export type StaticDecorKind =
  | 'totem'
  | 'kentongan'
  | 'papaya'
  | 'hibiscus'
  | 'bougainvillea'
  | 'pottery_rack'
  | 'saung'
  | 'scarecrow'
  | 'rafflesia'
  | 'hollow_snag'
  | 'stone_lantern'
  | 'lake_bench_front'
  | 'lake_bench_back'
  | 'lumbung_padi'
  | 'pos_pantau'
  | 'bamboo_arch'
  | 'coconut_palm'
  | 'harbor_pillar';

export interface WorldDecor {
  x: number;
  y: number; // depth-sort anchor (ground contact y)
  kind: StaticDecorKind | 'street_lamp' | 'umbul' | 'flagpole';
  variant?: number;
  flip?: boolean;
}

const spriteCache = new Map<string, { c: HTMLCanvasElement; ax: number; ay: number }>();
let lampGlowSprite: HTMLCanvasElement | null = null;
let sunbeamSprite: HTMLCanvasElement | null = null;

function makeCanvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  return { c, ctx };
}

function outline(canvas: HTMLCanvasElement, rgb: [number, number, number] = [26, 20, 15]) {
  const ctx = canvas.getContext('2d')!;
  const { width: w, height: h } = canvas;
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const out = new Uint8ClampedArray(d);
  const solid = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (d[i + 3] !== 0) continue;
      if (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1)) {
        out[i] = rgb[0];
        out[i + 1] = rgb[1];
        out[i + 2] = rgb[2];
        out[i + 3] = 255;
      }
    }
  }
  img.data.set(out);
  ctx.putImageData(img, 0, 0);
  return canvas;
}

export function getLampGlowSprite(): HTMLCanvasElement {
  if (lampGlowSprite) return lampGlowSprite;
  const { c, ctx } = makeCanvas(64, 64);
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 32);
  g.addColorStop(0, 'rgba(255, 232, 150, 0.42)');
  g.addColorStop(0.38, 'rgba(255, 192, 92, 0.20)');
  g.addColorStop(1, 'rgba(255, 168, 70, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  lampGlowSprite = c;
  return c;
}

export function getSunbeamSprite(): HTMLCanvasElement {
  if (sunbeamSprite) return sunbeamSprite;
  const { c, ctx } = makeCanvas(96, 160);
  ctx.fillStyle = '#fff2ba';
  ctx.beginPath();
  ctx.moveTo(10, 0);
  ctx.lineTo(46, 0);
  ctx.lineTo(88, 156);
  ctx.lineTo(34, 156);
  ctx.closePath();
  ctx.fill();
  sunbeamSprite = c;
  return c;
}

function getStaticDecorSprite(kind: StaticDecorKind, variant = 0): { c: HTMLCanvasElement; ax: number; ay: number } {
  const key = `${kind}|${variant}`;
  const hit = spriteCache.get(key);
  if (hit) return hit;

  let res: { c: HTMLCanvasElement; ax: number; ay: number };

  if (kind === 'totem') {
    // Carved Kalimantan Dayak Ironwood Totem / Belontang Post with Shield & Hornbill Finial
    const { c, ctx } = makeCanvas(22, 46);
    const P = (x: number, y: number, w: number, h: number, col: string) => { ctx.fillStyle = col; ctx.fillRect(x, y, w, h); };
    // Stone plinth
    P(5, 39, 12, 5, '#6e6859'); P(6, 38, 10, 2, '#a39b88');
    // Ironwood carved pillar
    P(7, 10, 8, 29, '#5e3d25'); P(8, 10, 3, 29, '#8f623d'); P(13, 10, 2, 29, '#3d2717');
    // Carved Dayak Talawang shield emblem mid-post
    P(5, 18, 12, 14, '#9c3b2b'); P(6, 17, 10, 16, '#b84935');
    P(7, 19, 8, 12, '#3d2219');
    P(9, 20, 4, 10, '#f0cc75'); P(7, 24, 8, 2, '#e69845');
    P(10, 24, 2, 2, '#fff7d6');
    // Hornbill (Burung Enggang) crest finial on top!
    P(6, 7, 10, 3, '#c99b56');
    P(8, 3, 6, 4, '#2b2420'); P(12, 4, 6, 2, '#f2c44e'); P(11, 2, 5, 2, '#d94c2f'); // golden beak + red casque!
    P(5, 5, 4, 2, '#f2ede0'); // tail feathers
    res = { c: outline(c), ax: 11, ay: 44 };
  } else if (kind === 'kentongan') {
    // Traditional Village Posko Slit-Drum (Kentongan Siaga) under mini sirap roof
    const { c, ctx } = makeCanvas(26, 44);
    const P = (x: number, y: number, w: number, h: number, col: string) => { ctx.fillStyle = col; ctx.fillRect(x, y, w, h); };
    // Two timber posts
    P(4, 11, 3, 30, '#5e3f27'); P(4, 11, 1, 30, '#996d46');
    P(19, 11, 3, 30, '#5e3f27'); P(19, 11, 1, 30, '#996d46');
    P(3, 39, 5, 3, '#787162'); P(18, 39, 5, 3, '#787162');
    // Mini pitched sirap shingle roof
    P(1, 9, 24, 3, '#6e3d28'); P(3, 6, 20, 3, '#8c5137'); P(6, 4, 14, 2, '#ad6a49'); P(9, 2, 8, 2, '#cfa065');
    P(4, 12, 18, 2, '#c93e2e'); // red Posko trim
    // Hanging carved wooden kentongan slit-drum + striker mallet
    P(12, 13, 2, 4, '#d8c598'); // rope
    P(9, 17, 7, 15, '#9e6d3b'); P(10, 17, 2, 15, '#cfa065'); P(14, 17, 2, 15, '#694523');
    P(12, 20, 2, 10, '#24170e'); // resonance slit!
    P(10, 15, 5, 2, '#b84632'); // carved crown cap
    // Hanging striker stick on right cord
    P(17, 14, 1, 8, '#cbb88d'); P(16, 22, 3, 6, '#d4a86a');
    res = { c: outline(c), ax: 13, ay: 42 };
  } else if (kind === 'papaya') {
    // Tropical Kalimantan Fruiting Papaya Tree (Pohon Pepaya)
    const { c, ctx } = makeCanvas(34, 54);
    const P = (x: number, y: number, w: number, h: number, col: string) => { ctx.fillStyle = col; ctx.fillRect(x, y, w, h); };
    // Ringed papaya trunk
    P(15, 20, 4, 31, '#8b7d5c'); P(15, 20, 2, 31, '#aba07c'); P(18, 20, 1, 31, '#5d533c');
    for (let ry = 23; ry < 49; ry += 4) P(15, ry, 4, 1, '#6d6248');
    P(14, 49, 6, 3, '#6d6248');
    // Clustered ripe golden-orange & green papayas tucked under leaf crown!
    P(13, 19, 3, 4, '#e89638'); P(14, 19, 1, 2, '#ffd275');
    P(18, 19, 3, 4, '#7aa846'); P(16, 21, 3, 4, '#f0a83e');
    // Radiating palmate papaya leaf canopy
    const fronds: [number, number, number, number, string][] = [
      [3, 14, 12, 4, '#3d6936'], [19, 14, 12, 4, '#3d6936'],
      [2, 10, 13, 4, '#4f8242'], [19, 10, 13, 4, '#4f8242'],
      [6, 6, 10, 4, '#669c50'], [18, 6, 10, 4, '#669c50'],
      [11, 3, 12, 5, '#7cb55e'], [13, 2, 8, 3, '#9cd175'],
    ];
    for (const [fx, fy, fw, fh, col] of fronds) {
      P(fx, fy, fw, fh, col);
      P(fx + 2, fy - 1, Math.max(2, fw - 4), 1, '#8ec468');
    }
    res = { c: outline(c, [24, 30, 18]), ax: 17, ay: 52 };
  } else if (kind === 'hibiscus' || kind === 'bougainvillea') {
    // Lush Tropical Flowering Shrub (Kembang Sepatu / Bugenvil)
    const { c, ctx } = makeCanvas(28, 24);
    const P = (x: number, y: number, w: number, h: number, col: string) => { ctx.fillStyle = col; ctx.fillRect(x, y, w, h); };
    // Layered rounded leaf cushions
    P(3, 9, 22, 11, '#33592f');
    P(2, 11, 24, 8, '#3f6b38');
    P(5, 6, 18, 11, '#4f8243');
    P(7, 4, 14, 8, '#679c52');
    P(9, 4, 8, 3, '#86ba68');
    // Vivid tropical blossoms
    const b1 = kind === 'hibiscus' ? '#df3e34' : (variant % 2 === 0 ? '#d9438a' : '#e86f38');
    const b2 = kind === 'hibiscus' ? '#ff886b' : (variant % 2 === 0 ? '#ffa6d2' : '#ffb570');
    const spots: [number, number][] = [[6, 9], [12, 6], [19, 8], [9, 14], [16, 13], [22, 13]];
    for (const [bx, by] of spots) {
      P(bx, by, 4, 4, b1);
      P(bx + 1, by, 2, 2, b2);
      P(bx + 1, by + 1, 1, 1, '#fff29c'); // stamen!
    }
    res = { c: outline(c, [22, 30, 18]), ax: 14, ay: 21 };
  } else if (kind === 'pottery_rack') {
    // Kalimantan Terracotta Gentong Jars, Woven Rattan Baskets & Bamboo Shelf
    const { c, ctx } = makeCanvas(32, 26);
    const P = (x: number, y: number, w: number, h: number, col: string) => { ctx.fillStyle = col; ctx.fillRect(x, y, w, h); };
    // Wooden low rack
    P(2, 16, 28, 3, '#8f683d'); P(2, 16, 28, 1, '#cfa46e');
    P(4, 19, 3, 5, '#5c3f24'); P(25, 19, 3, 5, '#5c3f24');
    // Glazed Kalimantan dragon/terracotta water jar on left
    P(4, 7, 9, 9, '#a84f32'); P(5, 5, 7, 11, '#c46342'); P(6, 7, 2, 6, '#e68e68');
    P(4, 4, 9, 2, '#6e3320');
    // Two woven Dayak rattan bakul baskets with geometric bands
    P(15, 8, 7, 8, '#c79b56'); P(14, 7, 9, 2, '#e3bc78'); P(15, 11, 7, 2, '#9e3b2c');
    P(23, 10, 6, 6, '#b88b4a'); P(22, 9, 8, 2, '#dfc082'); P(23, 13, 6, 1, '#3b664e');
    res = { c: outline(c), ax: 16, ay: 24 };
  } else if (kind === 'saung') {
    // Traditional Kalimantan Lakeside Bamboo & Sirap Gazebo (Saung Tepi Danau)
    const { c, ctx } = makeCanvas(58, 56);
    const P = (x: number, y: number, w: number, h: number, col: string) => { ctx.fillStyle = col; ctx.fillRect(x, y, w, h); };
    // Stilt pilings & shadow
    for (const px of [8, 27, 46]) { P(px, 42, 4, 10, '#4f3520'); P(px, 42, 1, 10, '#8c623d'); }
    // Raised timber sitting platform + woven tikar mat + backrest rail
    P(6, 37, 46, 6, '#7a5432'); P(6, 37, 46, 2, '#bd9158');
    P(10, 35, 38, 3, '#d9ba7c'); // woven pandan sitting mat!
    for (let mx = 12; mx < 46; mx += 6) P(mx, 36, 3, 1, '#a84432');
    // Corner bamboo/ulin columns supporting the roof
    for (const px of [8, 46]) { P(px, 19, 4, 19, '#6e4b2c'); P(px, 19, 2, 19, '#ad804f'); }
    P(8, 31, 42, 2, '#9c7244'); // side bamboo rail
    // Small ceramic teapot & two cups on the saung mat!
    P(26, 31, 5, 4, '#9e4c34'); P(27, 30, 3, 1, '#cfa266');
    P(22, 33, 3, 2, '#e8efe8'); P(33, 33, 3, 2, '#e8efe8');
    // Layered pitched palm-thatch / sirap pavilion roof with carved ridge horns
    P(2, 17, 54, 4, '#5e3c26'); P(4, 13, 50, 4, '#754b30');
    P(8, 9, 42, 4, '#8c5b3b'); P(13, 6, 32, 4, '#a66f48');
    P(19, 4, 20, 3, '#bd8556'); P(17, 2, 3, 3, '#dfb676'); P(38, 2, 3, 3, '#dfb676');
    // Hanging warm paper/rattan lantern under saung center eave!
    P(28, 21, 2, 3, '#cbb88c'); P(26, 24, 6, 5, '#f7cf72'); P(27, 25, 4, 3, '#fff4bd');
    res = { c: outline(c), ax: 29, ay: 52 };
  } else if (kind === 'scarecrow') {
    // Charming Kebun Scarecrow (Orang-Orangan Sawah) in Caping Hat & Batik Shirt
    const { c, ctx } = makeCanvas(26, 36);
    const P = (x: number, y: number, w: number, h: number, col: string) => { ctx.fillStyle = col; ctx.fillRect(x, y, w, h); };
    P(12, 10, 2, 24, '#785634'); // vertical bamboo pole
    P(3, 14, 20, 2, '#9c7448');  // crossbar arms
    // Straw hands & hem tufts
    P(2, 14, 3, 3, '#e3c46e'); P(21, 14, 3, 3, '#e3c46e'); P(9, 24, 8, 3, '#dfc068');
    // Patched batik tunic
    P(8, 13, 10, 11, '#b84b36'); P(8, 13, 3, 10, '#d96c52');
    P(13, 17, 4, 4, '#467862'); // green cloth patch!
    // Burlap head + conical woven caping farmer hat
    P(10, 7, 6, 6, '#d9be8a'); P(11, 9, 1, 1, '#2b2118'); P(14, 9, 1, 1, '#2b2118');
    P(5, 6, 16, 2, '#cfa75e'); P(7, 4, 12, 2, '#e3be74'); P(10, 2, 6, 2, '#f2d38c');
    P(8, 6, 10, 1, '#b84230'); // red hat band
    res = { c: outline(c), ax: 13, ay: 34 };
  } else if (kind === 'rafflesia') {
    // Iconic Borneo Rafflesia arnoldii (Padma Raksasa) Giant Crimson Rainforest Flower + Bud!
    const { c, ctx } = makeCanvas(30, 20);
    const P = (x: number, y: number, w: number, h: number, col: string) => { ctx.fillStyle = col; ctx.fillRect(x, y, w, h); };
    // Dark host Tetrastigma vine & unopened cabbage-like Rafflesia bud beside it
    P(2, 13, 24, 3, '#3b291d');
    P(22, 10, 6, 6, '#593328'); P(23, 9, 4, 4, '#874836');
    // 5 Thick fleshy crimson-terracotta petals with raised cream-white warts!
    P(8, 3, 8, 5, '#a83228');   // top petal
    P(2, 7, 7, 6, '#9c2c23');   // left petal
    P(15, 7, 7, 6, '#b83b2e');  // right petal
    P(5, 12, 7, 6, '#8f261e');  // bottom-left petal
    P(12, 12, 7, 6, '#a83228'); // bottom-right petal
    // Central corona diaphragm & deep spiked disk cavity
    P(7, 7, 10, 7, '#d4573b');
    P(9, 8, 6, 5, '#471815');
    P(10, 9, 4, 3, '#e07a38'); P(11, 10, 2, 1, '#ffd480');
    // Cream-white petal speckles
    for (const [wx, wy] of [[10, 4], [13, 5], [4, 9], [6, 10], [17, 8], [19, 10], [7, 14], [14, 15]]) {
      P(wx, wy, 1, 1, '#f7e6c4');
    }
    res = { c: outline(c, [30, 16, 14]), ax: 14, ay: 17 };
  } else if (kind === 'hollow_snag') {
    // Ancient Moss-Draped Rainforest Buttress Snag with Staghorn Epiphyte Fern & Shelf Fungi
    const { c, ctx } = makeCanvas(32, 42);
    const P = (x: number, y: number, w: number, h: number, col: string) => { ctx.fillStyle = col; ctx.fillRect(x, y, w, h); };
    // Flared buttress roots
    P(4, 34, 24, 6, '#3d2b1d'); P(7, 28, 18, 8, '#4f3825');
    P(10, 8, 12, 26, '#5c422c'); P(11, 10, 4, 24, '#7d5b3d'); P(19, 10, 3, 24, '#3b291a');
    //agged broken hollow crown + dark owl/hornbill hollow
    P(10, 5, 4, 4, '#6e4f35'); P(17, 6, 4, 4, '#4f3825');
    P(13, 16, 5, 7, '#1d140d');
    // Lush green moss mantle & epiphyte staghorn fern (tanduk rusa)
    P(9, 11, 7, 3, '#4f7d3d'); P(10, 10, 5, 2, '#78ab56');
    P(19, 18, 8, 6, '#487538'); P(21, 16, 6, 4, '#6ca34e'); P(23, 22, 5, 4, '#5a8c42');
    // Golden bracket shelf fungi
    P(8, 25, 5, 2, '#df8b38'); P(9, 25, 3, 1, '#');
    P(9, 25, 3, 1, '#ffe08c');
    P(18, 30, 5, 2, '#d47b30'); P(19, 30, 3, 1, '#ffd97d');
    res = { c: outline(c, [24, 18, 13]), ax: 16, ay: 40 };
  } else if (kind === 'lake_bench_front') {
    // Kalimantan Kayu Ulin Lakeside Bench facing SOUTH (overlooking Danau Rantau from the north bank)
    const { c, ctx } = makeCanvas(36, 26);
    const P = (x: number, y: number, w: number, h: number, col: string) => { ctx.fillStyle = col; ctx.fillRect(x, y, w, h); };
    // Rear backrest stiles (continuous from finial cap down to ground legs)
    for (const sx of [5, 28]) {
      P(sx, 4, 3, 19, '#593b22');
      P(sx, 4, 1, 18, '#9e7244');
      P(sx, 3, 3, 2, '#dfb878'); // carved ulin finial cap
    }
    // Center vertical backrest brace
    P(17, 6, 2, 8, '#593b22'); P(17, 6, 1, 8, '#8c6239');
    // Twin horizontal slatted backrest rails with sunlit top bevels
    P(7, 5, 22, 3, '#8c6239'); P(7, 5, 22, 1, '#cfa468'); P(7, 7, 22, 1, '#593b22');
    P(7, 9, 22, 3, '#7d5632'); P(7, 9, 22, 1, '#bd9258'); P(7, 11, 22, 1, '#4a311c');
    // Deep 3-plank seat projecting forward toward the lake
    P(4, 13, 28, 5, '#6e4b2a');
    P(5, 13, 26, 1, '#52361e'); // backrest cast shadow on rear plank
    P(5, 14, 26, 2, '#b0844f'); // middle sunlit plank
    P(4, 16, 28, 2, '#c99d63'); // front bullnose seat lip
    P(4, 16, 28, 1, '#e6c387');
    P(4, 18, 28, 1, '#472e1a'); // under-seat apron shadow
    // Sculpted side armrests & front support posts
    for (const ax of [3, 30]) {
      P(ax, 10, 3, 4, '#7d5632');
      P(ax, 10, 3, 1, '#d6ae72');
    }
    // Front ironwood legs + lower stretcher rail
    P(6, 18, 1, 1, '#3b2615'); P(29, 18, 1, 1, '#3b2615');
    P(4, 18, 3, 6, '#4f341e'); P(4, 18, 1, 6, '#8f653c');
    P(29, 18, 3, 6, '#4f341e'); P(29, 18, 1, 6, '#8f653c');
    P(7, 20, 22, 1, '#593b22');
    // Woven pandan sun-hat (caping kecil) resting neatly on left end of seat
    P(8, 12, 7, 2, '#d4ad63'); P(9, 11, 5, 1, '#ebd08e'); P(10, 10, 3, 1, '#f5e0a6');
    P(9, 12, 5, 1, '#b54330'); // red woven hat band
    res = { c: outline(c), ax: 18, ay: 24 };
  } else if (kind === 'lake_bench_back') {
    // Kalimantan Kayu Ulin Lakeside Bench facing NORTH (on south shore looking north across Danau Rantau)
    const { c, ctx } = makeCanvas(38, 26);
    const P = (x: number, y: number, w: number, h: number, col: string) => { ctx.fillStyle = col; ctx.fillRect(x, y, w, h); };
    // Lake-facing front legs & peeking front seat edge (further north = higher up in 3/4 view)
    P(6, 13, 2, 6, '#472e1a'); P(28, 13, 2, 6, '#472e1a');
    P(4, 10, 28, 4, '#9c7244'); P(5, 10, 26, 1, '#cfa468'); // seat planks facing the water
    // Forward-curving armrests on left & right ends
    P(3, 8, 3, 5, '#7a5430'); P(3, 8, 3, 1, '#d4ac70');
    P(30, 8, 3, 5, '#7a5430'); P(30, 8, 3, 1, '#d4ac70');
    // Enamel kopi mug resting on right armrest
    P(30, 6, 3, 3, '#4b8794'); P(30, 6, 3, 1, '#e6f2f2');
    // Foreground sculpted backrest: continuous rear ulin posts + twin horizontal rails + center stile
    for (const px of [5, 29]) {
      P(px, 5, 3, 18, '#5c3d22');
      P(px, 5, 1, 18, '#9e7346');
      P(px, 4, 3, 2, '#e3be7e'); // carved post cap
      P(px + 1, 7, 1, 1, '#332012'); P(px + 1, 12, 1, 1, '#332012'); // iron tenon pegs
    }
    P(17, 6, 2, 10, '#5c3d22'); P(17, 6, 1, 10, '#8f653b'); // center back brace
    // Upper & lower backrest slats (seen from behind with wood grain & bevels)
    P(8, 6, 21, 4, '#875e36'); P(8, 6, 21, 1, '#cfa468'); P(8, 9, 21, 1, '#4a311c');
    P(8, 11, 21, 4, '#78522e'); P(8, 11, 21, 1, '#bd9258'); P(8, 14, 21, 1, '#422b18');
    // Rear apron & sturdy lower cross-stretcher between rear legs
    P(8, 15, 21, 2, '#52361e');
    P(8, 19, 21, 2, '#4a311c'); P(8, 19, 21, 1, '#78522e');
    // Woven fisherman's creel basket (kepis ikan) tucked beside left bench leg
    P(1, 17, 4, 5, '#b58b4c'); P(1, 17, 4, 1, '#e3c382'); P(2, 19, 2, 1, '#7d592e');
    // Slender tapered bamboo fishing rod leaning cleanly against right post toward lake
    P(33, 15, 2, 7, '#7d5830'); // butt handle
    P(34, 10, 2, 5, '#b89252');
    P(35, 5, 1, 6, '#d9b874');
    P(36, 2, 1, 4, '#ebd298'); // fine rod tip
    res = { c: outline(c), ax: 18, ay: 23 };
  } else if (kind === 'lumbung_padi') {
    // Kalimantan Dayak Stilted Rice Granary (Jurung / Lumbung Padi) + Lesung Rice Mortar & Golden Sheaves
    const { c, ctx } = makeCanvas(54, 58);
    const P = (x: number, y: number, w: number, h: number, col: string) => { ctx.fillStyle = col; ctx.fillRect(x, y, w, h); };
    // 4 sturdy ironwood stilt posts + circular wooden rat-baffle discs (jelejek)
    for (const px of [11, 21, 30, 40]) {
      P(px, 41, 3, 12, '#4a311c');
      P(px, 41, 1, 12, '#8c6239');
      P(px - 2, 43, 7, 2, '#6e4b2a'); // rat-baffle disc
      P(px - 2, 43, 7, 1, '#cfa468');
    }
    P(11, 48, 32, 2, '#593b22'); // under-floor cross tie beam
    // Raised floor sill + slightly flared ulin granary walls
    P(8, 39, 38, 3, '#6e4b2a'); P(8, 39, 38, 1, '#d6ae72');
    P(9, 23, 36, 16, '#8c6239');
    P(9, 23, 2, 16, '#bd9258'); // upper-left sunlit edge
    P(43, 23, 2, 16, '#593b22'); // cool-umber shaded edge
    for (let y = 26; y <= 36; y += 3) P(10, y, 34, 1, '#664527');
    // Carved Dayak crimson & gold geometric frieze + center timber hatch door
    P(10, 24, 34, 3, '#9e3829');
    for (let dx = 12; dx < 42; dx += 6) {
      P(dx, 25, 3, 1, '#f2ca6b');
      P(dx + 4, 25, 1, 1, '#f5ebd2');
    }
    P(23, 28, 8, 10, '#593b22'); P(24, 29, 6, 8, '#754e2d');
    P(28, 33, 1, 2, '#f2ca6b'); // brass latch
    // Slanted wooden access ladder leaning up to the hatch
    for (let s = 0; s < 6; s++) {
      P(23 - (s >> 1), 40 + s * 2, 1, 3, '#9e7346');
      P(28 - (s >> 1), 40 + s * 2, 1, 3, '#9e7346');
      P(24 - (s >> 1), 41 + s * 2, 4, 1, '#d6ae72');
    }
    // Steep layered sirap shingle gable roof with Dayak crossed ridge horns
    P(4, 20, 46, 4, '#593724'); P(4, 20, 46, 1, '#8c593c');
    P(7, 16, 40, 4, '#6e442c'); P(7, 16, 40, 1, '#a66b46');
    P(11, 12, 32, 4, '#855336'); P(11, 12, 32, 1, '#bd8256');
    P(16, 8, 22, 4, '#9c6442'); P(16, 8, 22, 1, '#d69c6b');
    P(21, 5, 12, 3, '#b5784f');
    P(19, 2, 3, 4, '#e6be78'); P(32, 2, 3, 4, '#e6be78'); // carved ridge horns
    // Carved wooden rice mortar (lesung) & golden tied paddy sheaves beside right stilt!
    P(43, 49, 9, 4, '#6e4b2a'); P(44, 48, 7, 2, '#ad824e'); P(45, 49, 5, 1, '#3b2615');
    P(3, 46, 6, 7, '#d9ab48'); P(4, 44, 4, 3, '#f5d472'); P(3, 49, 6, 1, '#b54230'); // golden paddy sheaf!
    res = { c: outline(c), ax: 27, ay: 54 };
  } else if (kind === 'pos_pantau') {
    // Architectural Kalimantan Kayu Ulin Fire-Watch Tower Building (Menara Pantau Suaka Gambut)
    const { c, ctx } = makeCanvas(76, 96);
    const P = (x: number, y: number, w: number, h: number, col: string) => { ctx.fillStyle = col; ctx.fillRect(x, y, w, h); };

    // 1. Stone pier shoes + 4 heavy battered Kayu Ulin corner columns (ground y=90 up to lookout deck y=38)
    for (const [bx, tx] of [[10, 14], [24, 26], [48, 46], [62, 58]] as [number, number][]) {
      P(bx - 1, 87, 6, 4, '#6e6859'); P(bx, 86, 4, 2, '#aba391'); // dressed stone footing
      for (let seg = 0; seg < 13; seg++) {
        const py = 86 - seg * 4;
        const px = Math.round(bx + ((tx - bx) * seg) / 12);
        P(px, py - 3, 4, 4, '#4a311d');
        P(px, py - 3, 1, 4, '#9c6e42'); // sunlit upper-left bevel
        P(px + 3, py - 3, 1, 4, '#332012');
      }
    }

    // Horizontal structural ulin tie-girders + X-bracing trusses (lower & upper bays)
    P(11, 64, 54, 3, '#593b22'); P(11, 64, 54, 1, '#b88954');
    P(13, 48, 50, 3, '#593b22'); P(13, 48, 50, 1, '#b88954');
    for (let s = 0; s < 10; s++) {
      // Lower truss X-bracing
      P(15 + s * 4, 67 + Math.round(s * 1.8), 3, 2, '#6e4a2b');
      P(57 - s * 4, 67 + Math.round(s * 1.8), 3, 2, '#6e4a2b');
      // Upper truss X-bracing
      P(17 + s * 4, 50 + Math.round(s * 1.3), 3, 2, '#785231');
      P(55 - s * 4, 50 + Math.round(s * 1.3), 3, 2, '#785231');
    }

    // 2. Ground-level Manggala Agni Emergency Cache Bay (water drums, crimson fire-hose reel & brass alarm bell)
    P(16, 74, 44, 14, '#2b1e14aa');
    for (const dx of [18, 27]) {
      P(dx, 77, 7, 11, '#2b6b80'); P(dx, 77, 2, 11, '#6cb8cc');
      P(dx, 77, 7, 2, '#a3e5f0'); P(dx, 82, 7, 1, '#1b4757');
    }
    // Coiled crimson karhutla hose reel on timber stand
    P(48, 79, 8, 8, '#b83828'); P(49, 80, 6, 6, '#eb664d'); P(51, 82, 2, 2, '#ffd996');
    P(47, 86, 10, 2, '#5c3d22');

    // 3. Switchback Wooden Staircase with Handrails climbing from Front Entrance up to Lookout Cabin!
    // Flight 1: center-left ground (34,88) -> mid-landing (52,65)
    for (let st = 0; st < 8; st++) {
      const sx = 35 + st * 2, sy = 86 - st * 3;
      P(sx, sy, 6, 2, '#bd9158'); P(sx, sy + 2, 6, 1, '#5e3e23');
      P(sx + 1, sy - 4, 1, 4, '#8c633b'); // handrail baluster
      P(sx, sy - 5, 3, 1, '#e0ba7e');     // sunlit handrail
    }
    // Flight 2: mid-landing (50,64) -> upper lookout deck hatch (28,40)
    for (let st = 0; st < 8; st++) {
      const sx = 47 - st * 2, sy = 61 - st * 3;
      P(sx, sy, 6, 2, '#c99c62'); P(sx, sy + 2, 6, 1, '#5e3e23');
      P(sx + 4, sy - 4, 1, 4, '#8c633b');
      P(sx + 3, sy - 5, 3, 1, '#e3be84');
    }

    // 4. Dayak Carved Frieze & Cantilevered Wraparound Observation Catwalk Deck (y=36..43)
    P(8, 38, 60, 4, '#5e3e23'); P(8, 38, 60, 1, '#e0ba7e');
    P(10, 42, 56, 3, '#2b5942'); // conservation emerald fascia matching Balai Jaga & Stasiun Riset!
    for (let fx = 13; fx < 62; fx += 6) {
      P(fx, 43, 3, 1, '#f2ca6b'); P(fx + 4, 43, 1, 1, '#f5efe0');
    }
    // High-vis Manggala Agni 'SIAGA API' emblem plaque centered on mid-girder
    P(26, 62, 24, 6, '#c94924'); P(26, 62, 24, 1, '#ff9f59');
    for (let tx = 29; tx < 48; tx += 4) P(tx, 64, 2, 2, '#fff6de');

    // 5. Enclosed Sunlit Ranger Observation Cabin (y=19..38) + Panoramic Windows & Brass Spotting Scope!
    P(15, 20, 46, 18, '#6e4c2e');
    P(15, 20, 2, 18, '#ad7e4e'); P(59, 20, 2, 18, '#47301c');
    // Warm lit cabin interior + panoramic 3-bay lookout windows
    for (const [wx, ww] of [[19, 10], [31, 14], [47, 10]] as [number, number][]) {
      P(wx - 1, 22, ww + 2, 10, '#3d2817');
      P(wx, 23, ww, 8, '#325d69');      // sky/canopy tinted glass
      P(wx, 23, ww, 2, '#7ecbd4');      // upper sky reflection
      P(wx + 2, 26, Math.max(3, ww - 4), 4, '#ffdf8c'); // warm ranger lantern glow inside!
      P(wx + 1, 24, 2, 5, '#d9f7fa');   // crisp window glint
    }
    // Brass fire-finder alidade / spotting binoculars on tripod in center bay + hanging brass bell on catwalk
    P(36, 27, 5, 2, '#e8be66'); P(38, 29, 1, 3, '#5c4228');
    P(11, 26, 3, 3, '#f0c456'); P(12, 24, 1, 2, '#4a321d');

    // Wraparound kayu ulin safety balustrade in front of cabin & catwalk
    P(9, 32, 58, 2, '#b88b54'); P(9, 32, 58, 1, '#ebd6a0');
    for (let rx = 10; rx <= 65; rx += 5) P(rx, 34, 2, 4, '#7d5632');

    // 6. Steep Kalimantan Hipped Ironwood Sirap Roof + Dayak Hornbill Ridge Finials + VHF Mast & Windsock Pole
    P(5, 17, 66, 4, '#472c1d'); P(5, 17, 66, 1, '#7d5036');
    P(9, 13, 58, 4, '#593724'); P(9, 13, 58, 1, '#946142');
    P(14, 9, 48, 4, '#6e452e'); P(14, 9, 48, 1, '#ad734e');
    P(20, 6, 36, 3, '#825338'); P(20, 6, 36, 1, '#c4875e');
    // Emerald conservation gable pediment centered over front window!
    P(31, 13, 14, 5, '#24523e'); P(33, 11, 10, 3, '#316e54'); P(30, 17, 16, 2, '#e6c478');
    // Carved golden ulin ridge finials + left VHF repeater antenna + right windsock mast
    P(20, 3, 3, 4, '#ebd28d'); P(53, 3, 3, 4, '#ebd28d');
    P(16, 1, 2, 10, '#9aa8a4'); P(13, 3, 8, 1, '#d2deda'); P(16, 0, 2, 2, '#e84830'); // VHF mast + beacon
    P(61, 1, 2, 11, '#aebab6'); // windsock mast (live cloth flutters in drawWorldDecor!)
    res = { c: outline(c), ax: 38, ay: 91 };
  } else if (kind === 'bamboo_arch') {
    // Split-Bamboo Artisan Garden Archway (Gapura Kebun & Saung) framing the East Lakeside Path
    const { c, ctx } = makeCanvas(46, 46);
    const P = (x: number, y: number, w: number, h: number, col: string) => { ctx.fillStyle = col; ctx.fillRect(x, y, w, h); };
    // River-stone post footings + twin bundled golden bamboo columns (wide 28px = 56 world px clear opening!)
    for (const px of [5, 37]) {
      P(px - 1, 39, 6, 5, '#686b63'); P(px, 38, 4, 2, '#9ba196');
      P(px, 11, 4, 28, '#8f6c3b'); P(px, 11, 2, 28, '#cfa866');
      for (let ny = 16; ny < 37; ny += 6) P(px, ny, 4, 1, '#5c4222');
    }
    // Overhead arched bamboo lintel, rattan lattice frieze & palm-thatch gable cap
    P(3, 10, 40, 4, '#7d5b32'); P(3, 10, 40, 1, '#d6b06e');
    P(7, 14, 32, 2, '#9c7642');
    for (let lx = 9; lx < 36; lx += 5) P(lx, 12, 2, 2, '#f2d388');
    P(2, 7, 42, 3, '#5e3d26'); P(6, 4, 34, 3, '#7d5233'); P(13, 2, 20, 2, '#a66f46');
    // Hanging scarlet Kalimantan heliconia blossoms on each inner corner
    for (const hx of [9, 34]) {
      P(hx, 16, 2, 6, '#3f6e38');
      P(hx, 18, 3, 2, '#d94836'); P(hx, 20, 2, 3, '#f28a4b');
    }
    res = { c: outline(c), ax: 23, ay: 44 };
  } else if (kind === 'coconut_palm') {
    // Tropical Nusantara Coastal Coconut Palm (Pohon Kelapa Pantai)
    const { c, ctx } = makeCanvas(44, 62);
    const P = (x: number, y: number, w: number, h: number, col: string) => { ctx.fillStyle = col; ctx.fillRect(x, y, w, h); };
    const lean = variant % 2 === 0 ? 1 : -1;
    // Sandy root mound
    P(17, 56, 10, 4, '#8b7352'); P(18, 55, 8, 2, '#b0936b');
    // Gracefully curving ringed coconut trunk
    for (let s = 0; s < 36; s++) {
      const u = s / 35;
      const cx = Math.round(22 + lean * Math.sin(u * Math.PI * 0.85) * 4);
      const cy = 56 - s;
      const w = s < 8 ? 5 : 4;
      P(cx - (w >> 1), cy, w, 1, s % 4 === 0 ? '#69533b' : '#8f7453');
      P(cx - (w >> 1), cy, 2, 1, s % 4 === 0 ? '#856b4d' : '#b5966e');
    }
    const tx = Math.round(22 + lean * Math.sin(Math.PI * 0.85) * 4);
    // Cluster of golden-green young coconuts (kelapa gading)
    P(tx - 4, 19, 3, 4, '#b89435'); P(tx - 3, 19, 1, 2, '#f0d067');
    P(tx + 1, 19, 4, 4, '#6e9c3b'); P(tx + 2, 19, 2, 2, '#a3cf5e');
    P(tx - 1, 21, 3, 3, '#cfa33c');
    // Arching feather palm fronds
    const fronds: [number, number, number, number, string][] = [
      [tx - 17, 15, 16, 4, '#366934'], [tx + 2, 15, 16, 4, '#366934'],
      [tx - 19, 18, 8, 4, '#2c572b'],  [tx + 12, 18, 8, 4, '#2c572b'],
      [tx - 14, 10, 14, 4, '#4d8740'], [tx + 1, 10, 14, 4, '#4d8740'],
      [tx - 9, 6, 10, 4, '#69a64f'],   [tx, 6, 10, 4, '#69a64f'],
      [tx - 4, 4, 9, 3, '#8cc466'],
    ];
    for (const [fx, fy, fw, fh, col] of fronds) {
      P(fx, fy, fw, fh, col);
      P(fx + 2, fy, Math.max(2, fw - 4), 1, '#9ad173');
    }
    res = { c: outline(c, [22, 30, 18]), ax: 22, ay: 59 };
  } else if (kind === 'harbor_pillar') {
    // Nusantara-Bali Candi Bentar Split-Gate Pillar welcoming travelers to Dermaga Bali!
    // variant 0 = left pillar (flat inner face on right), variant 1 = right pillar (flat inner face on left)
    const { c, ctx } = makeCanvas(24, 52);
    const P = (x: number, y: number, w: number, h: number, col: string) => { ctx.fillStyle = col; ctx.fillRect(x, y, w, h); };
    const rightSide = variant % 2 === 1;
    const fx = (lx: number, w: number) => rightSide ? (24 - lx - w) : lx;
    // Carved volcanic stone plinth
    P(fx(3, 17), 44, 17, 6, '#5c5852'); P(fx(4, 15), 43, 15, 2, '#8c867d');
    // Balinese black-and-white checkered Saput Poleng + golden sash around base!
    for (let py = 36; py < 43; py += 2) {
      for (let px = 5; px < 19; px += 2) {
        P(fx(px, 2), py, 2, 2, ((px + py) >> 1) % 2 === 0 ? '#242220' : '#f2efe6');
      }
    }
    P(fx(4, 16), 35, 16, 2, '#d9a53b'); // gold sash belt
    // Stepped terracotta-and-sandstone Candi Bentar temple profile (sheer vertical inner face!)
    P(fx(6, 14), 24, 14, 11, '#9e4c36'); P(fx(7, 4), 24, 4, 11, '#c7694c');
    P(fx(4, 16), 22, 16, 3, '#736c62'); P(fx(5, 14), 22, 14, 1, '#aba396');
    P(fx(9, 11), 13, 11, 9, '#9e4c36'); P(fx(10, 3), 13, 3, 9, '#c7694c');
    P(fx(7, 13), 11, 13, 2, '#736c62'); P(fx(8, 11), 11, 11, 1, '#aba396');
    P(fx(12, 8), 5, 8, 6, '#b5593f');  P(fx(13, 3), 5, 3, 6, '#de8262');
    P(fx(14, 6), 2, 6, 3, '#e8be66');  // carved golden crown finial!
    res = { c: outline(c), ax: 12, ay: 49 };
  } else {
    // Carved Kalimantan River-Stone Garden Lantern (stone_lantern)
    const { c, ctx } = makeCanvas(18, 28);
    const P = (x: number, y: number, w: number, h: number, col: string) => { ctx.fillStyle = col; ctx.fillRect(x, y, w, h); };
    P(4, 22, 10, 4, '#666b64'); P(5, 21, 8, 2, '#8d948a');
    P(7, 14, 4, 8, '#737870'); P(7, 14, 2, 8, '#9aa196');
    P(4, 8, 10, 6, '#5d635c'); P(6, 9, 6, 4, '#ffda78'); P(7, 10, 4, 2, '#fff7cc'); // warm lit window!
    P(2, 6, 14, 3, '#6c736a'); P(4, 4, 10, 2, '#8d948a'); P(7, 2, 4, 2, '#aeb5aa');
    P(4, 23, 4, 2, '#4f783d'); // touch of moss
    res = { c: outline(c, [26, 28, 24]), ax: 9, ay: 26 };
  }

  spriteCache.set(key, res);
  return res;
}

// Pre-baked bamboo street-lamp post (lantern swings live at tip!)
let lampPostLeft: HTMLCanvasElement | null = null;
let lampPostRight: HTMLCanvasElement | null = null;
function getLampPost(flip: boolean): HTMLCanvasElement {
  if (!flip && lampPostRight) return lampPostRight;
  if (flip && lampPostLeft) return lampPostLeft;
  const { c, ctx } = makeCanvas(24, 46);
  const P = (x: number, y: number, w: number, h: number, col: string) => { ctx.fillStyle = col; ctx.fillRect(x, y, w, h); };
  const px = flip ? 16 : 5;
  // River-stone base plinth
  P(px - 2, 39, 8, 5, '#686457'); P(px - 1, 38, 6, 2, '#9e9886');
  // Tall segmented Kalimantan bamboo/ulin pole
  P(px, 5, 4, 34, '#6e4e2e'); P(px + 1, 5, 1, 34, '#ad8352');
  for (let y = 11; y < 37; y += 7) P(px, y, 4, 1, '#4a331d');
  // Curved cross-arm + diagonal brace
  if (!flip) {
    P(px, 4, 13, 3, '#7d5934'); P(px, 4, 13, 1, '#bd935c');
    P(px + 4, 7, 3, 2, '#5e4125'); P(px + 3, 9, 2, 2, '#5e4125');
  } else {
    P(px - 9, 4, 13, 3, '#7d5934'); P(px - 9, 4, 13, 1, '#bd935c');
    P(px - 3, 7, 3, 2, '#5e4125'); P(px - 1, 9, 2, 2, '#5e4125');
  }
  const out = outline(c);
  if (flip) lampPostLeft = out; else lampPostRight = out;
  return out;
}

export const VILLAGE_DECORS: WorldDecor[] = [
  // Western Village Entrance Dayak Welcome Totems & Road Lanterns
  { x: 156, y: 274, kind: 'totem' },
  { x: 156, y: 356, kind: 'totem' },
  { x: 278, y: 272, kind: 'street_lamp' },
  { x: 492, y: 272, kind: 'street_lamp', flip: true },
  { x: 736, y: 272, kind: 'street_lamp' },
  { x: 400, y: 488, kind: 'street_lamp' },
  { x: 1332, y: 472, kind: 'street_lamp' },

  // Ceremonial Umbul-Umbul Pennants, Posko Merah-Putih Flagpole & Kentongan Alarm Drum
  { x: 448, y: 242, kind: 'umbul', variant: 0 },
  { x: 668, y: 242, kind: 'umbul', variant: 1 },
  { x: 748, y: 244, kind: 'umbul', variant: 2 },
  { x: 760, y: 274, kind: 'kentongan' },
  { x: 896, y: 206, kind: 'flagpole' },
  { x: 970, y: 274, kind: 'totem' },

  // Lush Village Courtyard Flora, Fruiting Papaya Trees & Pottery Racks
  { x: 108, y: 266, kind: 'papaya' },
  { x: 318, y: 262, kind: 'hibiscus', variant: 0 },
  { x: 154, y: 264, kind: 'bougainvillea', variant: 0 },
  { x: 432, y: 258, kind: 'bougainvillea', variant: 1 },
  { x: 638, y: 248, kind: 'pottery_rack' },
  { x: 772, y: 254, kind: 'hibiscus', variant: 1 },

  // Lakeside Saung Pavilion, Artisan Bamboo Arch, Kayu Ulin Benches & Stone Lanterns
  { x: 742, y: 654, kind: 'saung' },
  { x: 806, y: 558, kind: 'bamboo_arch' },
  { x: 298, y: 500, kind: 'lake_bench_front' },
  { x: 392, y: 512, kind: 'stone_lantern' },
  { x: 494, y: 512, kind: 'stone_lantern' },
  { x: 784, y: 694, kind: 'stone_lantern' },

  // Southern Homestead Lumbung Padi, Kebun Warga Scarecrow, Lanterns & Fruiting Papayas
  { x: 182, y: 904, kind: 'lumbung_padi' },
  { x: 244, y: 912, kind: 'papaya' },
  { x: 218, y: 816, kind: 'hibiscus', variant: 0 },
  { x: 282, y: 814, kind: 'lake_bench_back' },
  { x: 348, y: 816, kind: 'bougainvillea', variant: 0 },
  { x: 446, y: 820, kind: 'street_lamp' },
  { x: 460, y: 874, kind: 'scarecrow' },
  { x: 730, y: 886, kind: 'papaya' },
  { x: 562, y: 938, kind: 'papaya' },
  { x: 668, y: 812, kind: 'hibiscus', variant: 1 },
  { x: 842, y: 810, kind: 'bougainvillea', variant: 1 },

  // Southern Coastal Golden Beach & Dermaga Pelabuhan Bali (Candi Bentar Split-Gate, Coconut Palms & Pennants!)
  { x: 378, y: 1046, kind: 'harbor_pillar', variant: 0 },
  { x: 462, y: 1046, kind: 'harbor_pillar', variant: 1 },
  { x: 356, y: 1062, kind: 'umbul', variant: 0 },
  { x: 484, y: 1062, kind: 'umbul', variant: 1 },
  { x: 372, y: 952, kind: 'street_lamp' },
  { x: 136, y: 1034, kind: 'coconut_palm', variant: 0 },
  { x: 268, y: 1048, kind: 'coconut_palm', variant: 1 },
  { x: 584, y: 1042, kind: 'coconut_palm', variant: 0 },
  { x: 748, y: 1036, kind: 'coconut_palm', variant: 1 },
  { x: 912, y: 1046, kind: 'coconut_palm', variant: 0 },
  { x: 318, y: 1044, kind: 'hibiscus', variant: 0 },
  { x: 526, y: 1046, kind: 'bougainvillea', variant: 1 },

  // Deep Kalimantan Rainforest & Reworked Suaka Gambut Conservation Sanctuary!
  { x: 1956, y: 316, kind: 'umbul', variant: 1 },
  { x: 2116, y: 316, kind: 'umbul', variant: 1 },
  { x: 2244, y: 274, kind: 'umbul', variant: 2 },
  { x: 2402, y: 666, kind: 'umbul', variant: 1 },
  { x: 2556, y: 662, kind: 'street_lamp', flip: true },
  { x: 2484, y: 196, kind: 'pos_pantau' }, // 3D Y-sorted Menara Pantau Suaka on raised stone plinth (2438,142,92,54)!
  { x: 2426, y: 214, kind: 'street_lamp' },
  { x: 2544, y: 216, kind: 'umbul', variant: 1 },
  { x: 1442, y: 472, kind: 'street_lamp', flip: true },
  { x: 1966, y: 324, kind: 'street_lamp' },
  { x: 2248, y: 322, kind: 'street_lamp' },
  { x: 2236, y: 716, kind: 'stone_lantern' },
  { x: 2364, y: 716, kind: 'stone_lantern' },
  { x: 2612, y: 418, kind: 'totem' },
  { x: 1188, y: 312, kind: 'hollow_snag' },
  { x: 1516, y: 586, kind: 'hollow_snag' },
  { x: 1712, y: 416, kind: 'hollow_snag' },
  { x: 2386, y: 468, kind: 'hollow_snag' },
  { x: 1618, y: 568, kind: 'rafflesia' },
  { x: 1882, y: 422, kind: 'rafflesia' },
  { x: 1468, y: 782, kind: 'rafflesia' },
  { x: 2142, y: 282, kind: 'rafflesia' },
  { x: 2518, y: 794, kind: 'rafflesia' },
];

export function drawWorldDecor(
  c: CanvasRenderingContext2D,
  d: WorldDecor,
  t: number,
  wind: Wind,
  motion: boolean,
) {
  const dx = Math.round(d.x);
  const dy = Math.round(d.y);

  // Soft ground contact shadow
  c.fillStyle = 'rgba(18, 24, 16, 0.24)';
  const sw = d.kind === 'saung' ? 96 : d.kind === 'lumbung_padi' ? 88 : d.kind === 'pos_pantau' ? 116 : d.kind === 'bamboo_arch' ? 82 : (d.kind === 'lake_bench_front' || d.kind === 'lake_bench_back') ? 64 : d.kind === 'pottery_rack' ? 52 : 28;
  c.fillRect(dx - (sw >> 1), dy - 3, sw, 6);

  if (d.kind === 'street_lamp') {
    const flip = !!d.flip;
    const post = getLampPost(flip);
    const ox = flip ? dx - 34 : dx - 12;
    const oy = dy - 44 * SCALE;
    c.drawImage(post, ox, oy, post.width * SCALE, post.height * SCALE);

    // Swaying woven rattan lantern hanging from arm tip!
    const tipX = flip ? dx - 22 : dx + 22;
    const tipY = dy - 74;
    const swing = motion ? Math.round(Math.sin(t * 2.1 + d.x * 0.05) * 2 + wind.dir * (1 + wind.gust * 1.5)) : 0;
    const lx = tipX + swing;
    c.fillStyle = '#cbb88e';
    c.fillRect(tipX - 1, tipY, 2, 5);
    c.fillStyle = '#5c3d22';
    c.fillRect(lx - 6, tipY + 4, 12, 3);
    c.fillStyle = '#f5b947';
    c.fillRect(lx - 5, tipY + 7, 10, 9);
    c.fillStyle = '#fff5c0';
    c.fillRect(lx - 3, tipY + 8, 6, 6);
    c.fillStyle = '#5c3d22';
    c.fillRect(lx - 4, tipY + 16, 8, 2);

    // Pre-baked soft warm lantern halo (single sprite blit, zero gradient creation!)
    const prev = c.globalAlpha;
    c.globalAlpha = 0.42 + (motion ? 0.06 * Math.sin(t * 3.1 + d.x) : 0);
    const glow = getLampGlowSprite();
    c.drawImage(glow, lx - 38, tipY - 22, 76, 76);
    c.globalAlpha = prev * 0.22;
    c.drawImage(glow, lx - 34, dy - 18, 68, 30);
    // Tiny orbiting warm pixel moths around the rattan lantern (ARI #17)
    if (motion) {
      for (let m = 0; m < 2; m++) {
        const ang = t * (3.2 + m * 1.1) + d.x * 0.07 + m * 3.1;
        const mx = Math.round(lx + Math.cos(ang) * (9 + m * 4));
        const my = Math.round(tipY + 10 + Math.sin(ang * 1.6) * (4 + m * 2));
        c.globalAlpha = prev * (0.55 + 0.35 * Math.sin(t * 9 + m));
        c.fillStyle = m === 0 ? '#fff6c4' : '#ffd982';
        c.fillRect(mx, my, 2, 2);
      }
    }
    c.globalAlpha = prev;
    return;
  }

  if (d.kind === 'umbul') {
    // Tall curved Indonesian bamboo Umbul-Umbul ceremonial banner fluttering in the wind!
    const pal: [string, string, string][] = [
      ['#cf3f2e', '#f5ebd2', '#f0bf4c'],
      ['#2f7a58', '#f5ebd2', '#f0bf4c'],
      ['#32688a', '#f5ebd2', '#f28c42'],
    ];
    const [c1, c2, trim] = pal[(d.variant ?? 0) % pal.length];
    // Bamboo mast bending gently at tip
    for (let seg = 0; seg < 11; seg++) {
      const sy = dy - seg * 7;
      const bend = motion ? Math.round((seg / 10) ** 2 * (3 + wind.dir * (2 + wind.gust * 2.5) + Math.sin(t * 2.8 + seg * 0.4 + d.x) * 1.4)) : Math.round((seg / 10) ** 2 * 3);
      const sx = dx + bend;
      // Fluttering vertical pennant cloth beside mast
      if (seg >= 2 && seg <= 10) {
        const wCloth = seg === 10 ? 4 : seg >= 8 ? 6 : 8;
        const wave = motion ? Math.round(Math.sin(t * 5.2 - seg * 0.7 + d.x) * 1.6) : 0;
        c.fillStyle = seg % 2 === 0 ? c1 : c2;
        c.fillRect(sx + 2, sy - 6, wCloth + wave, 7);
        c.fillStyle = trim;
        c.fillRect(sx + 2, sy - 6, 2, 7);
      }
      c.fillStyle = '#6e5230';
      c.fillRect(sx - 1, sy - 7, 3, 7);
      c.fillStyle = '#bfa065';
      c.fillRect(sx - 1, sy - 7, 1, 7);
    }
    return;
  }

  if (d.kind === 'flagpole') {
    // Official Posko Balai RT Merah-Putih Flagpole with rippling Indonesian flag!
    c.fillStyle = '#787365';
    c.fillRect(dx - 6, dy - 6, 12, 6);
    c.fillStyle = '#aeb5b0';
    c.fillRect(dx - 2, dy - 86, 4, 80);
    c.fillStyle = '#dfe6e2';
    c.fillRect(dx - 2, dy - 86, 2, 80);
    c.fillStyle = '#f0c85b';
    c.fillRect(dx - 3, dy - 90, 6, 4); // golden finial ball!
    // Rippling Merah-Putih flag columns
    const dir = wind.dir >= 0 ? 1 : -1;
    for (let col = 0; col < 7; col++) {
      const wave = motion ? Math.round(Math.sin(t * 5.6 - col * 0.65) * (0.6 + col * 0.25)) * 2 : 0;
      const fx = dir > 0 ? dx + 2 + col * 4 : dx - 6 - col * 4;
      const fy = dy - 84 + wave;
      c.fillStyle = '#1e1814';
      c.fillRect(fx - 1, fy - 1, 5, 18);
      c.fillStyle = '#d63629'; // Merah (top)
      c.fillRect(fx, fy, 4, 8);
      c.fillStyle = '#f7f4eb'; // Putih (bottom)
      c.fillRect(fx, fy + 8, 4, 8);
    }
    return;
  }

  const spr = getStaticDecorSprite(d.kind, d.variant ?? 0);
  const swayPx = (d.kind === 'papaya' || d.kind === 'coconut_palm' || d.kind === 'hibiscus' || d.kind === 'bougainvillea') && motion
    ? Math.round(Math.sin(t * 1.8 + d.x * 0.06) * 1 + wind.dir * wind.gust * 1.2)
    : 0;
  c.drawImage(
    spr.c,
    dx - spr.ax * SCALE + swayPx,
    dy - spr.ay * SCALE,
    spr.c.width * SCALE,
    spr.c.height * SCALE,
  );
  if (d.kind === 'pos_pantau') {
    // Live fluttering Karhutla windsock + pulsing red VHF safety beacon atop Menara Pantau Suaka!
    const dir = wind.dir >= 0 ? 1 : -1;
    const mx = dx + 48, my = dy - 178;
    for (let seg = 0; seg < 4; seg++) {
      const wave = motion ? Math.round(Math.sin(t * 6.2 - seg * 0.9) * (0.7 + seg * 0.35)) * 2 : 0;
      const sx = mx + dir * (2 + seg * 4);
      const sy = my + wave;
      const h = Math.max(4, 7 - seg);
      c.fillStyle = '#1f1814';
      c.fillRect(sx - 1, sy - 1, 5, h + 2);
      c.fillStyle = seg % 2 === 0 ? '#f06428' : '#f7f2e4';
      c.fillRect(sx, sy, 4, h);
    }
    if (!motion || Math.sin(t * 4.6) > 0) {
      c.fillStyle = '#ff6b4a';
      c.fillRect(dx - 44, dy - 182, 4, 4);
      c.fillStyle = '#ffd9c2';
      c.fillRect(dx - 43, dy - 181, 2, 2);
    }
  }
}

let warmed = false;
export function warmupDecorations() {
  if (warmed || typeof document === 'undefined') return;
  warmed = true;
  getLampGlowSprite();
  getSunbeamSprite();
  getLampPost(false);
  getLampPost(true);
  for (const d of VILLAGE_DECORS) {
    if (d.kind !== 'street_lamp' && d.kind !== 'umbul' && d.kind !== 'flagpole') {
      getStaticDecorSprite(d.kind, d.variant ?? 0);
    }
  }
}
