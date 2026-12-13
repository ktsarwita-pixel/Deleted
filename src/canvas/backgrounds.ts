import { textureTerrain } from './terrain';
import type { SceneType } from '../types/gameTypes';
import { BALI_SIZE, INITIAL_FIRE_HOTSPOTS, UNIFIED_PATH_RIBBONS, sampleSplinePoints, VILLAGE_SIZE } from './worldData';
import { getBaliBackground } from './baliKota';
import { suakaStreamSpan } from './water';
import { drawTree } from './trees';

const cache = new Map<SceneType, HTMLCanvasElement>();
export const R = (c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string) => {
  c.fillStyle = color; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
};
export const hash = (x: number, y: number) => {
  const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return v - Math.floor(v);
};
export function poly(c: CanvasRenderingContext2D, points: number[][], color: string) {
  c.fillStyle = color; c.beginPath();
  points.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fill();
}
export function text(c: CanvasRenderingContext2D, label: string, x: number, y: number, color = '#f4e3bd', size = 11) {
  c.font = `500 ${size}px "IBM Plex Mono", monospace`; c.fillStyle = color;
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(label, x, y);
}
function shadow(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  R(c, x + 7, y + 7, w, h, '#00000024');
}
export function leafCluster(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string) {
  R(c, x + 8, y, w - 16, h, color); R(c, x + 4, y + 5, w - 8, h - 10, color); R(c, x, y + 10, w, h - 20, color);
}
function plant(c: CanvasRenderingContext2D, x: number, y: number, large = false) {
  const s = large ? 1.5 : 1;
  c.save(); c.translate(x, y); c.scale(s, s);
  shadow(c, -12, -8, 24, 15);
  R(c, -12, -12, 24, 6, '#c38d56'); R(c, -10, -6, 20, 16, '#9b603d');
  R(c, -8, -4, 5, 12, '#bb8050'); R(c, -7, 10, 14, 3, '#503b2d');
  R(c, -2, -43, 3, 34, '#57733e');
  [[-26,-35,22,10],[-20,-25,20,9],[0,-42,22,10],[2,-26,24,9],[-12,-53,15,13]].forEach(([x1,y1,w,h],i) => {
    R(c, x1 + 3, y1, w - 6, h, i % 2 ? '#729149' : '#4d743e');
    R(c, x1, y1 + 3, w, h - 6, i % 2 ? '#729149' : '#4d743e');
    R(c, x1 + 3, y1 + 3, w - 6, 2, '#9aaa63');
  }); c.restore();
}
function cabinet(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  shadow(c, x, y, w, h); R(c, x, y, w, h, '#533b2c');
  R(c, x + 3, y + 3, w - 6, h - 9, '#88613c'); R(c, x + 5, y + 4, w - 10, 6, '#bb8b51');
  for (let row = 15; row < h - 5; row += 21) {
    R(c, x + 5, y + row, w - 10, 17, '#6d4b31');
    R(c, x + 7, y + row + 2, w - 14, 12, '#9a7045');
    R(c, x + w / 2 - 4, y + row + 7, 8, 3, '#d2ab65');
  }
  R(c, x + 6, y + h, 8, 7, '#4b3529'); R(c, x + w - 14, y + h, 8, 7, '#4b3529');
}
function windowArt(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  // Heavy carved ulin outer frame + sill shadow
  R(c, x - 7, y - 7, w + 14, h + 17, '#3a271c');
  R(c, x - 4, y - 4, w + 8, h + 10, '#c89b5e');
  R(c, x - 4, y - 4, w + 8, 2, '#ebd09a');
  // Distant Kalimantan sky, misty highland ridge & multi-layered dipterocarp rainforest outside the glass
  R(c, x, y, w, h, '#d4dfb4');
  R(c, x, y + 9, w, 12, '#b5c89a');
  R(c, x, y + 20, w, h - 20, '#89a676');
  // Far misty Kalimantan mountain ridge
  poly(c, [[x, y + h], [x, y + 30], [x + 18, y + 21], [x + 38, y + 26], [x + 56, y + 17], [x + w, y + 24], [x + w, y + h]], '#64855d');
  // Mid-ground sculpted rainforest canopy domes + sunlit leaf tops
  for (const [dx, cy, r] of [[8, 35, 11], [24, 31, 13], [42, 34, 11], [58, 29, 13], [74, 35, 10]] as [number, number, number][]) {
    if (dx - r > w) continue;
    const cx0 = Math.max(x, x + dx - r), cx1 = Math.min(x + w, x + dx + r);
    if (cx1 > cx0) {
      R(c, cx0, y + cy - 4, cx1 - cx0, h - cy + 4, '#3d5e39');
      R(c, cx0 + 1, y + cy - 6, Math.max(2, cx1 - cx0 - 3), 5, '#587f49');
      R(c, cx0 + 2, y + cy - 7, Math.max(2, Math.floor((cx1 - cx0) * 0.5)), 2, '#7ba35e');
    }
  }
  poly(c, [[x, y + h], [x, y + 45], [x + 20, y + 40], [x + 44, y + 46], [x + w, y + 39], [x + w, y + h]], '#2a452b');
  // Subtle diagonal window glass sheen
  R(c, x + 6, y + 5, 10, 2, '#ffffff55'); R(c, x + 4, y + 7, 6, 2, '#ffffff40');
  // Mullion crossbars
  R(c, x + Math.floor(w / 2) - 2, y, 4, h, '#694a2e'); R(c, x + Math.floor(w / 2) - 1, y, 1, h, '#ad8452');
  R(c, x, y + Math.floor(h / 2) - 1, w, 4, '#694a2e'); R(c, x, y + Math.floor(h / 2) - 1, w, 1, '#ad8452');
  // Wooden curtain rod + gathered batik-trimmed drapes tied with ochre sashes
  R(c, x - 12, y - 9, w + 24, 3, '#4f3622'); R(c, x - 12, y - 9, w + 24, 1, '#b88c54');
  for (const [cx0, shade] of [[x - 10, false], [x + w - 7, true]] as [number, boolean][]) {
    R(c, cx0, y - 6, 17, h + 7, shade ? '#cbb688' : '#d8c69a');
    R(c, cx0 + 2, y - 6, 4, h + 7, '#efe1bc');
    R(c, cx0 + 10, y - 6, 3, h + 7, '#ab9468');
    // Batik hem motif & tie-back sash
    R(c, cx0, y + h - 8, 17, 4, '#9c4332');
    for (let bx = cx0 + 1; bx < cx0 + 16; bx += 4) R(c, bx, y + h - 7, 2, 2, '#f0ce7a');
    R(c, cx0 - 1, y + Math.floor(h * 0.58), 19, 4, '#b85338');
    R(c, cx0 + 1, y + Math.floor(h * 0.58) + 1, 15, 2, '#e8be6b');
  }
  // Carved wooden window sill
  R(c, x - 9, y + h + 4, w + 18, 6, '#5c3f28');
  R(c, x - 9, y + h + 4, w + 18, 2, '#cfa468');
}

function houseBackground(c: CanvasRenderingContext2D) {
  //Lush village yard visible around the cutaway stilt house
  R(c, -200, 0, 1280, 620, '#233428');
  for (let y = 0; y < 620; y += 12) for (let x = -200; x < 1080; x += 12) {
    const v = hash(x, y);
    if (v > .58) R(c, x, y, 3 + Math.floor(v * 6), 2, v > .8 ? '#425634' : '#2d412d');
  }
  // Organic scalloped stone-and-earth garden path outside front steps
  for (let py = 522; py < 620; py += 4) {
    const wob = Math.round(Math.sin(py * 0.14) * 3);
    R(c, 404 + wob, py, 76 - wob * 2, 5, '#4f5e39');
    R(c, 408 + wob, py, 68 - wob * 2, 5, '#6e5b3b');
    R(c, 413 + wob, py, 58 - wob * 2, 4, '#9b8256');
    R(c, 420 + wob, py, 44 - wob * 2, 4, '#b89e6d');
  }
  for (let sy = 560; sy < 616; sy += 13) {
    const ox = (sy % 26 === 0) ? -2 : 2;
    R(c, 418 + ox, sy + 1, 46, 9, '#4a4131');
    R(c, 419 + ox, sy, 44, 8, '#aba086');
    R(c, 421 + ox, sy + 1, 40, 3, '#cfc4aa');
    R(c, 439 + ox, sy + 1, 2, 7, '#7d735d'); // natural stone split seam
  }
  [[-107,93,1.3],[-51,251,1.15],[-64,459,1.1],[48,119,1.1],[832,134,1.1],[40,342,1.15],[843,395,1.15],[67,575,.8],[822,610,1],[967,170,1.3],[947,479,1.2],[1008,684,1.4]].forEach(([x,y,s]) => drawTree(c,x,y,s));

  // Cutaway house outer shell & warm ulin wood floor
  shadow(c, 92, 86, 706, 478);
  R(c, 90, 75, 700, 481, '#261c15');
  R(c, 100, 80, 680, 466, '#5c3f28');
  R(c, 111, 168, 658, 366, '#a97d4e');
  // Tongue-and-groove Kalimantan ulin floorboards with wooden dowel pegs
  for (let row = 0; row < 18; row++) {
    const y = 170 + row * 20;
    R(c, 111, y, 658, 2, '#694b31'); R(c, 111, y + 2, 658, 2, '#c99c63');
    for (let x = 111 - (row % 3) * 57; x < 770; x += 114) {
      const left = Math.max(111, x), w = Math.min(x + 112, 767) - left;
      if (w < 0) continue;
      R(c, left, y + 4, w, 14, ['#a87c4d', '#b58854', '#9e7346', '#af8250'][Math.floor(hash(row, x) * 4)]);
      R(c, left, y + 4, 2, 14, '#785536');
      if (w > 18) { R(c, left + 5, y + 7, 2, 2, '#5e4128'); R(c, left + 5, y + 13, 2, 2, '#5e4128'); }
      for (let k = 0; k < 3; k++) R(c, left + 10 + hash(k + x, row) * Math.max(0, w - 35), y + 6 + k * 3, 10 + hash(k, row) * 16, 1, '#845d3670');
    }
  }
  // Soft perimeter wall-to-floor ambient shadow
  R(c, 111, 178, 658, 8, '#2b1b102e');
  R(c, 111, 178, 10, 354, '#2b1b1024'); R(c, 759, 178, 10, 354, '#2b1b1024');

  // North Wall: woven anyaman bambu upper frieze + horizontal ulin wainscot + exposed tie-beams
  R(c, 105, 78, 670, 101, '#5e3d28');
  bambooWall(c, 109, 82, 662, 34);
  for (let y = 116; y < 174; y += 14) {
    R(c, 109, y, 662, 12, '#7d5336'); R(c, 110, y + 1, 660, 2, '#9e7347');
    for (let x = 115; x < 768; x += 78) R(c, x + (y % 2) * 9, y, 2, 13, '#573926');
  }
  // Top crown beam & carved Dayak geometric wall border
  R(c, 102, 74, 676, 10, '#c29359'); R(c, 102, 74, 676, 2, '#e6c288'); R(c, 103, 84, 674, 4, '#472f20');
  R(c, 109, 114, 662, 4, '#472f20');
  for (let dx = 116; dx < 762; dx += 12) { R(c, dx, 115, 4, 2, '#e3ba72'); R(c, dx + 6, 115, 3, 2, '#b84b36'); }
  // Baseboard & structural vertical posts
  R(c, 105, 171, 670, 9, '#4c3424'); R(c, 107, 172, 666, 3, '#c79a5f');
  for (const x of [108, 279, 555, 762]) { R(c, x, 80, 9, 100, '#4f3523'); R(c, x, 80, 3, 96, '#c29056'); }

  // Twin casement windows looking out toward the forest
  windowArt(c, 316, 102, 75, 59); windowArt(c, 423, 102, 88, 59);

  // Carved Dayak Talawang ceremonial shield mounted on pillar bay (x=289..305)
  poly(c, [[297, 104], [305, 114], [305, 142], [297, 152], [289, 142], [289, 114]], '#8c3728');
  poly(c, [[297, 108], [302, 116], [302, 140], [297, 148], [292, 140], [292, 116]], '#522219');
  R(c, 295, 118, 4, 18, '#ebd08a'); R(c, 293, 125, 8, 4, '#df9c48');

  // Framed Kalimantan River & Bukit Raya Painting + Woven Rattan Wall Hats (caping)
  R(c, 618, 98, 68, 50, '#3d281b'); R(c, 621, 101, 62, 44, '#c79c60');
  R(c, 624, 104, 56, 38, '#d9cfa8');
  R(c, 624, 104, 56, 14, '#e8cfa0'); R(c, 664, 108, 7, 7, '#f5ad4c'); // warm Kalimantan sun
  poly(c, [[624, 134], [624, 124], [638, 112], [651, 126], [664, 115], [680, 134]], '#3f634b');
  R(c, 624, 133, 56, 9, '#4c8791'); R(c, 634, 136, 24, 2, '#9edce0'); // river reflection
  // Carved gabled wall-clock hood & brass weights around (552, 126)
  poly(c, [[537, 114], [552, 102], [567, 114]], '#4a311f');
  poly(c, [[540, 114], [552, 105], [564, 114]], '#8c6139');
  R(c, 547, 148, 3, 9, '#c9a35c'); R(c, 554, 148, 3, 11, '#b58d47'); // hanging brass clock weights

  // Woven rattan sun-hat (seraung Dayak) + trailing pothos vine wall shelf!
  poly(c, [[700, 124], [715, 110], [730, 124]], '#d4ad6a');
  poly(c, [[704, 124], [715, 114], [726, 124]], '#b84835');
  R(c, 713, 119, 4, 4, '#f2d994');
  R(c, 696, 142, 50, 4, '#8f643b'); R(c, 696, 142, 50, 1, '#cfa468');
  R(c, 704, 132, 12, 10, '#b85d3b'); R(c, 702, 130, 16, 3, '#d97e58');
  for (const [vx, vh] of [[700, 18], [706, 24], [713, 15], [718, 21]] as [number, number][]) {
    R(c, vx, 138, 3, vh, '#487a44');
    for (let ly = 140; ly < 138 + vh; ly += 5) R(c, vx - 1, ly, 5, 3, ly % 2 ? '#78b35c' : '#589149');
  }

  // === NORTH-WEST LEMARI PAKAIAN WARDROBE (proper hinged-door carcass + rich interior shelves & hanging batik!) ===
  shadow(c, 138, 124, 112, 68);
  R(c, 138, 124, 112, 68, '#4a3221'); // solid ironwood outer carcass
  R(c, 141, 127, 106, 61, '#6e4b30'); // inner carcass frame
  R(c, 144, 192, 9, 7, '#422c1d'); R(c, 235, 192, 9, 7, '#422c1d'); // sturdy feet
  // Deep cedar wardrobe interior (x=144..244, y=131..184)
  R(c, 144, 131, 100, 53, '#26180f');
  R(c, 144, 131, 100, 3, '#170e08'); // top interior shadow
  R(c, 193, 131, 3, 53, '#5c3d25'); // center vertical divider partition
  // Left bay (145..192): brass closet rod + hanging batik & ikat shirts!
  R(c, 146, 136, 46, 2, '#d4af64');
  for (const [sx, col, trim] of [[150, '#b54a36', '#f0cf82'], [164, '#3a6e58', '#cbe6d2'], [178, '#466985', '#e8d49c']] as [number, string, string][]) {
    R(c, sx + 4, 137, 2, 3, '#c79e60'); // wooden hanger neck
    poly(c, [[sx, 141], [sx + 5, 139], [sx + 10, 141], [sx + 9, 169], [sx + 1, 169]], col);
    R(c, sx + 2, 145, 6, 2, trim); R(c, sx + 4, 141, 2, 26, trim);
  }
  R(c, 145, 173, 47, 10, '#3d2819'); R(c, 148, 175, 18, 8, '#8c623c'); R(c, 170, 176, 18, 7, '#a87c4f'); // bottom shoe/linen boxes
  // Right bay (196..243): wooden cubby shelves + folded kain sarongs + wallet tray at (204,176)!
  R(c, 196, 151, 47, 3, '#734e30'); R(c, 196, 169, 47, 3, '#734e30');
  R(c, 199, 140, 19, 11, '#c99854'); R(c, 201, 143, 15, 3, '#8a3929'); // keepsake box on upper shelf
  R(c, 221, 142, 19, 9, '#d95f43'); R(c, 222, 146, 17, 4, '#f2d388'); // folded sarong stack
  R(c, 218, 158, 22, 11, '#3e6e68'); R(c, 220, 161, 18, 3, '#e8d5a0'); // middle shelf folded batik
  R(c, 198, 164, 16, 5, '#9e7242'); // woven wallet valet tray right behind (204, 176)!
  R(c, 199, 174, 40, 9, '#7a5234'); R(c, 214, 177, 10, 2, '#d9b368'); // bottom drawer inside right bay
  // Molded crown cornice on top of lemari
  R(c, 136, 117, 116, 9, '#b88950'); R(c, 136, 117, 116, 2, '#e4be84'); R(c, 138, 124, 112, 2, '#69462a');
  // Books, woven bakul basket & framed family portrait on top of lemari
  const bookColors = ['#4f7a5a', '#bf4d38', '#deb868', '#3e6e7d', '#7c5838', '#c97842', '#5d7a4c', '#b84b39'];
  for (let i = 0; i < 8; i++) {
    const bh = 16 + (i % 3) * 3;
    R(c, 144 + i * 8, 117 - bh, 7, bh, bookColors[i]);
    R(c, 145 + i * 8, 120 - bh, 5, 2, '#f2e4be');
  }
  // Woven rattan bakul + small framed family photo
  R(c, 214, 103, 16, 14, '#c79856'); R(c, 212, 101, 20, 4, '#e0b876'); R(c, 216, 107, 12, 2, '#8c3d2b');
  R(c, 234, 105, 12, 12, '#4a3220'); R(c, 236, 107, 8, 8, '#dce3d5'); R(c, 238, 109, 4, 4, '#b8533c');

  // === WIRA'S CARVED ULIN BED WITH BOLSTER (GULING) & DAYAK IKAT QUILT (obstacle 134..251, 212..371) ===
  shadow(c, 138, 206, 110, 164);
  R(c, 138, 199, 110, 163, '#4f3523');
  // Carved headboard + corner finials
  R(c, 140, 196, 106, 14, '#b5864e'); R(c, 140, 196, 106, 3, '#e2bc82');
  R(c, 137, 193, 8, 18, '#6e4a2e'); R(c, 241, 193, 8, 18, '#6e4a2e');
  R(c, 138, 191, 6, 4, '#dfb676'); R(c, 242, 191, 6, 4, '#dfb676');
  // Crisp cream mattress sheet, plump pillow & side guling bolster
  R(c, 145, 213, 96, 143, '#e4d5ae');
  R(c, 150, 217, 62, 28, '#f7ebd0'); R(c, 153, 220, 56, 20, '#efe0bc'); R(c, 155, 221, 50, 3, '#ffffffaa');
  R(c, 148, 217, 4, 28, '#b84c38'); R(c, 208, 217, 4, 28, '#b84c38'); // embroidered pillow ends
  // Indonesian guling bolster along right side of mattress
  R(c, 218, 220, 17, 72, '#f3e5c3'); R(c, 221, 220, 5, 72, '#fff6df'); R(c, 218, 254, 17, 3, '#c89c5c');
  // Handwoven Kalimantan emerald & terracotta ikat blanket
  R(c, 145, 254, 96, 94, '#3e664b');
  R(c, 145, 254, 96, 10, '#dfbe78'); R(c, 145, 262, 96, 4, '#b34734'); // folded top cuff
  for (let y = 274; y < 338; y += 18) for (let x = 152; x < 232; x += 18) {
    poly(c, [[x + 6, y - 4], [x + 12, y + 2], [x + 6, y + 8], [x, y + 2]], '#8eb37e');
    R(c, x + 5, y + 1, 3, 3, '#f2cf7e');
  }
  // Footboard & sturdy legs
  R(c, 141, 346, 104, 13, '#b5864e'); R(c, 141, 346, 104, 3, '#dfc089');
  R(c, 137, 343, 8, 28, '#543824'); R(c, 241, 343, 8, 28, '#543824');

  // Bedside table & warm glowing woven-rattan shade lamp
  R(c, 256, 246, 38, 22, '#f5d98e1c'); // warm floor glow around nightstand
  cabinet(c, 259, 230, 32, 25);
  R(c, 271, 213, 6, 17, '#c79c54'); R(c, 268, 227, 12, 3, '#8f6934');
  poly(c, [[260, 214], [266, 198], [282, 198], [288, 214]], '#eac67a');
  poly(c, [[263, 213], [268, 200], [280, 200], [285, 213]], '#fae3a4');
  R(c, 260, 213, 28, 2, '#b34a35');

  // === CENTERPIECE KALIMANTAN DAYAK IKAT MEDALLION RUG ===
  shadow(c, 304, 278, 255, 174);
  R(c, 303, 274, 255, 175, '#592e22');
  R(c, 307, 278, 247, 167, '#b54f38');
  R(c, 313, 284, 235, 155, '#dfc082');
  R(c, 318, 289, 225, 145, '#3b241c');
  R(c, 323, 294, 215, 135, '#9e4733');
  // Subtle horizontal handloom weft texture
  for (let y = 298; y < 426; y += 4) R(c, 323, y, 215, 1, '#873a28');
  // Geometric Dayak diamond medallions
  for (let x = 333; x < 526; x += 39) for (let y = 310; y < 412; y += 39) {
    poly(c, [[x + 14, y], [x + 28, y + 14], [x + 14, y + 28], [x, y + 14]], '#ecd094');
    poly(c, [[x + 14, y + 4], [x + 24, y + 14], [x + 14, y + 24], [x + 4, y + 14]], '#385c47');
    poly(c, [[x + 14, y + 8], [x + 20, y + 14], [x + 14, y + 20], [x + 8, y + 14]], '#d96b43');
    R(c, x + 13, y + 13, 3, 3, '#fff2c2');
  }
  // Top & bottom knotted cotton rug fringes
  for (let x = 308; x < 554; x += 7) {
    R(c, x, 266, 3, 8, '#e6d2a2'); R(c, x + 1, 266, 1, 8, '#ffffff80');
    R(c, x, 449, 3, 8, '#d8c290');
  }

  // === RADIO DESK & VINTAGE SHORTWAVE TRANSISTOR RADIO (obstacle 580..733, 203..269) ===
  cabinet(c, 583, 214, 148, 49);
  R(c, 578, 205, 158, 12, '#cf9e5d'); R(c, 578, 205, 158, 3, '#ebd09a'); R(c, 578, 215, 158, 2, '#6e4b2c');
  // Vintage wood-cased FM/SW Radio (indicator LED at 648,197 & sound waves at 670,194 in drawHouseLife!)
  R(c, 610, 187, 58, 24, '#3d2a1d'); R(c, 612, 189, 54, 20, '#8f6339'); R(c, 612, 189, 54, 2, '#c89862');
  // Speaker cloth grille (left) + illuminated analog tuning scale & brass knobs (right)
  R(c, 615, 193, 26, 13, '#2b2118');
  for (let x = 617; x < 640; x += 3) R(c, x, 194, 2, 11, '#b89b6a');
  R(c, 644, 193, 19, 7, '#dfecc2'); R(c, 651, 194, 2, 5, '#d94532'); // red frequency needle!
  R(c, 645, 202, 5, 5, '#e0bc72'); R(c, 655, 202, 5, 5, '#e0bc72'); // tuning & volume dials
  R(c, 659, 166, 2, 22, '#cfd6d2'); R(c, 658, 164, 4, 3, '#e8edea'); // telescopic whip antenna
  // Village Karhutla readiness leaflet & notebook beside radio
  R(c, 682, 195, 24, 14, '#f2e6c9'); R(c, 684, 197, 20, 3, '#c94534'); R(c, 684, 202, 15, 2, '#5c6b58');
  R(c, 588, 196, 14, 12, '#4a7a6c'); R(c, 590, 198, 10, 3, '#e8d8b0'); // pencil cup / mug

  // === LIVING TABLE, STEAMING KOPI TUBRUK & PISANG GORENG (obstacle 604..724, 335..409; savings at 660,356) ===
  shadow(c, 604, 336, 120, 74);
  R(c, 609, 390, 10, 26, '#4f3524'); R(c, 707, 390, 10, 26, '#4f3524');
  R(c, 601, 331, 126, 67, '#5e3e26'); R(c, 604, 333, 120, 60, '#ba8d54'); R(c, 606, 334, 116, 3, '#e4be82');
  for (let y = 347; y < 389; y += 14) R(c, 605, y, 118, 2, '#8f653c');
  // Handwoven batik table runner across center (under savings celengan at 660,356!)
  R(c, 642, 333, 44, 60, '#9e4332'); R(c, 645, 333, 38, 60, '#f0dfc0');
  for (let ty = 338; ty < 390; ty += 10) { R(c, 652, ty, 24, 4, '#3e6950'); R(c, 660, ty + 1, 8, 2, '#e3b456'); }
  // Ceramic saucer & steaming Kopi Kalimantan mug (aligned with steam at x=621, y=339!)
  R(c, 611, 353, 24, 8, '#d8ccb0'); R(c, 614, 344, 18, 14, '#f2e6c8');
  R(c, 616, 346, 14, 8, '#4a2c1a'); R(c, 632, 347, 4, 7, '#e6d8b5');
  // Enamel plate of golden pisang goreng on right
  R(c, 690, 364, 26, 15, '#e6efe9'); R(c, 692, 366, 22, 11, '#588c66'); // banana leaf liner
  R(c, 694, 367, 12, 5, '#e6a83e'); R(c, 699, 370, 12, 5, '#d4902a');

  // === INDONESIAN DAPUR KITCHEN COUNTER, GAS KOMPOR & KETTLES (obstacle 654..741, 464..507) ===
  cabinet(c, 653, 463, 88, 44);
  R(c, 651, 458, 92, 7, '#c7baa0'); R(c, 651, 458, 92, 2, '#ebe2ce'); // ceramic tile countertop
  // Two-burner blue enamel gas stove (kompor gas) + gleaming kettle & soup pot
  R(c, 662, 448, 48, 12, '#3a687d'); R(c, 662, 448, 48, 2, '#7cb2c7');
  R(c, 670, 453, 5, 4, '#1d292e'); R(c, 696, 453, 5, 4, '#1d292e'); // burner knobs
  // Stockpot with lid (left burner) + spouted aluminum kettle (right burner)
  R(c, 665, 437, 19, 11, '#b8c4c0'); R(c, 667, 439, 5, 8, '#e8f0ed'); R(c, 663, 435, 23, 3, '#889691'); R(c, 672, 433, 5, 2, '#3d2b1f');
  R(c, 690, 439, 16, 9, '#c7d2ce'); R(c, 705, 440, 5, 4, '#9aa6a2'); R(c, 693, 435, 10, 4, '#543c28');
  // Stack of clean plates & spice jar on right end of counter
  R(c, 716, 451, 18, 7, '#f2ede0'); R(c, 718, 448, 14, 4, '#dce6e2');

  // === LUSH CORNER PLANTS & WIRA'S RATTAN WEAVING CRAFT CORNER ===
  plant(c, 162, 470, true); plant(c, 738, 202); plant(c, 558, 168);
  // Woven pandan mat + coiled golden rotan rings & half-woven basket (224..272, 442..478)
  R(c, 222, 444, 50, 32, '#9c7848'); R(c, 224, 446, 46, 28, '#c8a368');
  for (let y = 448; y < 472; y += 4) R(c, 224, y, 46, 1, '#ab844c');
  // Coiled rattan cane rings + finished woven basket
  R(c, 229, 450, 18, 16, '#dfb870'); R(c, 233, 454, 10, 8, '#b38944');
  R(c, 251, 448, 16, 18, '#a6743d'); R(c, 249, 446, 20, 4, '#d9ab66'); R(c, 253, 453, 12, 2, '#8c3929');

  // Handwoven round rattan cat cushion on the rug under Wira's calico cat (372, 304)
  R(c, 350, 301, 44, 18, '#3b221844');
  R(c, 352, 298, 40, 18, '#8c3d2b'); R(c, 355, 296, 34, 21, '#c76d44');
  R(c, 359, 299, 26, 14, '#ecd29c'); R(c, 363, 302, 18, 8, '#dfba78');

  // Tucked-in wooden study chair at the radio desk (within obstacle 580..733, 203..269)
  R(c, 623, 252, 30, 15, '#47301e'); R(c, 625, 250, 26, 12, '#9e7244');
  R(c, 627, 252, 22, 6, '#3e6952'); R(c, 625, 247, 26, 4, '#cfa264');

  // Terracotta gentong air (traditional water jar) + woven tampah basket on kitchen wall
  R(c, 631, 483, 20, 22, '#9e4f33'); R(c, 633, 480, 16, 24, '#ba6342');
  R(c, 635, 484, 5, 14, '#dc8662'); R(c, 632, 478, 18, 4, '#6e3924'); R(c, 636, 476, 10, 3, '#cfa366');
  // Round woven bamboo tampah tray mounted by the kitchen
  R(c, 748, 416, 16, 24, '#b88b4d'); R(c, 750, 419, 12, 18, '#dfc084'); R(c, 753, 423, 6, 10, '#c7523a');

  // Woven Anyaman Entry Doormat & Neat Pair of Sandals inside front door (walkable!)
  R(c, 414, 496, 52, 22, '#47301e66');
  R(c, 416, 494, 48, 22, '#9e6f3e'); R(c, 419, 497, 42, 16, '#cfa468');
  for (let mx = 423; mx < 457; mx += 7) R(c, mx, 502, 4, 6, ((mx / 7) | 0) % 2 ? '#a84230' : '#3d6950');
  // Neat pair of house sandals tucked beside doorframe (x=472, y=502)
  for (const sx of [472, 480]) {
    R(c, sx, 502, 6, 12, '#3d5e58'); R(c, sx + 1, 504, 4, 3, '#e8cfa0');
  }

  // Carved Kalimantan Mandau Ceremonial Plaque &Framed School Certificate on North Wall
  R(c, 578, 108, 32, 18, '#4a311f'); R(c, 580, 110, 28, 14, '#7d5535');
  R(c, 583, 115, 22, 3, '#b88b4d'); R(c, 582, 114, 5, 5, '#c94432'); R(c, 601, 115, 4, 2, '#dfe6e2'); // sheathed mandau!
  R(c, 256, 104, 18, 22, '#4a3220'); R(c, 258, 106, 14, 18, '#f5ecd4'); R(c, 261, 110, 8, 2, '#c94836'); R(c, 260, 115, 10, 2, '#6c7a68');

  // Kitchen Hanging Dried Red Chili & Garlic Braids + Spice Jars Shelf!
  R(c, 668, 414, 54, 4, '#8c6239'); R(c, 668, 414, 54, 1, '#cfa468');
  for (let j = 0; j < 4; j++) {
    const jx = 672 + j * 12;
    R(c, jx, 405, 8, 9, '#dce8e6'); R(c, jx + 1, 408, 6, 5, ['#d45238', '#e3b23c', '#5e8c4a', '#b8763d'][j]);
    R(c, jx + 1, 403, 6, 2, '#9e4430');
  }
  // Hanging chili & garlic braids on right side of spice shelf
  for (let cy = 418; cy < 432; cy += 3) {
    R(c, 726, cy, 4, 3, '#cf3b2b'); R(c, 732, cy, 4, 3, '#f2ead4');
  }

  // Cozy Batik Floor Cushion & Open Notebook on corner of Dayak rug (x=512, y=412)
  R(c, 508, 410, 28, 18, '#3b201655');
  R(c, 510, 407, 26, 18, '#386652'); R(c, 513, 409, 20, 13, '#588c70');
  R(c, 517, 412, 12, 7, '#f2d588');

  // Small woven runner mat beside the West Bedroom Door (x=114..132, y=386..436)
  R(c, 114, 386, 18, 50, '#784830'); R(c, 116, 389, 14, 44, '#c89b5e');
  for (let ry = 394; ry < 430; ry += 9) R(c, 118, ry, 10, 4, '#3e664d');

  // === FRONT THRESHOLD: COIR WELCOME MAT, SAPU IJUK BROOM, SANDALS & CUTAWAY WALLS ===
  R(c, 410, 501, 60, 26, '#6e4c2c'); R(c, 413, 504, 54, 20, '#be935a');
  R(c, 417, 508, 46, 12, '#946a3b');
  for (let mx = 421; mx < 458; mx += 6) R(c, mx, 512, 4, 4, '#ecd096');
  // Traditional bamboo-handle sapu ijuk broom leaning in left doorway corner
  R(c, 387, 482, 3, 34, '#cfa462'); R(c, 382, 513, 13, 14, '#2d2620'); R(c, 383, 512, 11, 3, '#b84835');
  // Neatly parked pair of sandals (sandal jepit) beside the door
  for (const sx of [494, 509]) {
    R(c, sx, 492, 11, 20, '#3e5c4e'); R(c, sx + 1, 493, 9, 17, '#58826e');
    R(c, sx + 2, 497, 7, 3, '#e8c468'); R(c, sx + 4, 495, 3, 3, '#cf4b38');
  }
  // Thick 3D cutaway timber walls (leaving crisp doorway openings at West y=388..442 & South x=404..476!)
  R(c, 99, 174, 14, 214, '#473020'); R(c, 102, 174, 4, 212, '#c49458');
  R(c, 99, 442, 14, 94, '#473020'); R(c, 102, 442, 4, 92, '#c49458');
  R(c, 767, 174, 14, 362, '#473020'); R(c, 770, 174, 4, 358, '#bf8f54');
  R(c, 99, 532, 305, 14, '#473020'); R(c, 476, 532, 305, 14, '#473020');
  R(c, 101, 533, 301, 4, '#c49558'); R(c, 478, 533, 301, 4, '#c49558');
  // Mortise timber joint studs along cutaway wall tops
  for (let wx = 128; wx < 390; wx += 54) R(c, wx, 534, 6, 4, '#8c6239');
  for (let wx = 496; wx < 764; wx += 54) R(c, wx, 534, 6, 4, '#8c6239');
  // Exterior ironwood veranda landing & stepped treads outside the front doorway (x=398..482)
  R(c, 398, 534, 84, 12, '#8f693c'); R(c, 400, 535, 80, 3, '#cfa66c');
  for (let y = 546; y < 586; y += 10) {
    R(c, 402, y, 76, 8, '#ad864e'); R(c, 404, y, 72, 2, '#dbb87e'); R(c, 402, y + 7, 76, 2, '#543920');
  }
  // Subtle warm sunbeams angled across the ulin floor from both north windows
  poly(c, [[423, 180], [511, 180], [584, 286], [472, 286]], '#f7d98e16');
  poly(c, [[316, 180], [391, 180], [446, 258], [348, 258]], '#f7d98e14');
}

/* ---------- shared building parts ---------- */
function shingles(c: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, base: string, dark: string, light: string) {
  // Cast eave drop-shadow onto wall below
  R(c, x0 - 2, y1, x1 - x0 + 4, 6, '#14100c55');
  const rows = Math.max(4, Math.round((y1 - y0) / 6));
  for (let r = 0; r < rows; r++) {
    const u = r / (rows - 1);
    const y = Math.round(y0 + u * (y1 - y0 - 6));
    const inset = Math.round((1 - u) * (x1 - x0) * 0.14);
    const a = x0 + inset, b = x1 - inset;
    R(c, a, y, b - a, 7, base);
    // Staggered sirap ulin (ironwood shingle) courses
    const step = 8, off = (r % 2) * 4;
    for (let x = a + off; x < b - 2; x += step) {
      R(c, x, y + 5, step - 1, 2, dark);
      R(c, x, y + 1, 1, 5, dark);
      if ((x + r) % 3 === 0) R(c, x + 2, y + 1, step - 3, 3, light);
    }
    R(c, a, y, b - a, 1, light);
    R(c, a, y, 3, 6, light);
    R(c, b - 3, y, 3, 6, dark);
  }
  // Carved Kalimantan fascia eave trim + exposed rafter tails
  R(c, x0 - 4, y1 - 3, x1 - x0 + 8, 5, dark);
  R(c, x0 - 4, y1 - 3, x1 - x0 + 8, 2, light);
  for (let x = x0; x < x1; x += 8) {
    R(c, x, y1 - 1, 3, 2, '#dfb974');
    R(c, x + 4, y1 + 2, 2, 2, '#3a2518');
  }
}

function ridge(c: CanvasRenderingContext2D, x0: number, x1: number, y: number, col: string) {
  R(c, x0 - 2, y + 1, x1 - x0 + 4, 6, '#2e1c12');
  R(c, x0, y, x1 - x0, 5, col);
  R(c, x0, y, x1 - x0, 2, '#e8c584');
  for (let x = x0 + 6; x < x1 - 6; x += 10) R(c, x, y + 2, 4, 2, '#c89b58');
  // Crossed Dayak hornbill/naga roof finials (unjuk-unjuk)
  for (const [s, dir] of [[x0, -1], [x1, 1]] as [number, number][]) {
    R(c, s - 3, y - 10, 6, 11, col);
    R(c, s - 2, y - 9, 2, 9, '#cfa05e');
    R(c, s + dir * 2 - 2, y - 15, 5, 6, col);
    R(c, s + dir * 5 - 2, y - 18, 4, 4, '#e8c584');
    R(c, s - dir * 4 - 1, y - 13, 4, 4, '#cfa05e');
  }
}

function bambooWall(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  R(c, x, y, w, h, '#ad8650');
  // Woven herringbone anyaman bambu pattern
  for (let yy = y + 2; yy < y + h - 2; yy += 4) {
    const shift = ((yy / 4) & 1) * 4;
    for (let xx = x + 2 + shift; xx < x + w - 4; xx += 8) {
      R(c, xx, yy, 4, 2, '#c9a56d');
      R(c, xx + 4, yy, 4, 2, '#876339');
      R(c, xx + 2, yy + 2, 4, 2, '#be9860');
    }
  }
  // Wainscot timber dado & top shadow under eaves
  R(c, x, y, w, 4, '#5a3e26');
  R(c, x, y + h - 10, w, 10, '#7c5935');
  R(c, x, y + h - 11, w, 2, '#cfa970');
  R(c, x, y + h - 2, w, 2, '#4f3721');
  R(c, x, y, 2, h, '#cfa970'); R(c, x + w - 2, y, 2, h, '#5e4228');
}

function plankWall(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, base: string, dark: string, light: string) {
  R(c, x, y, w, h, base);
  for (let yy = y; yy < y + h; yy += 7) {
    R(c, x, yy, w, 5, base); R(c, x, yy + 5, w, 2, dark); R(c, x, yy, w, 1, light);
    for (let xx = x + ((yy / 7) % 2) * 19; xx < x + w; xx += 38) R(c, xx, yy, 2, 5, dark);
    for (let i = 0; i < 3; i++) {
      const gx = x + Math.floor(hash(xx0(yy, i), y) * (w - 12));
      R(c, gx, yy + 2 + (i % 2), 8 + Math.floor(hash(i, yy) * 10), 1, i % 2 ? dark : light);
    }
  }
  R(c, x, y, 2, h, light); R(c, x + w - 2, y, 2, h, dark);
}
const xx0 = (a: number, b: number) => a * 7.3 + b * 13.7;

function stilt(c: CanvasRenderingContext2D, x: number, y0: number, y1: number) {
  R(c, x - 4, y0, 9, y1 - y0, '#463120');
  R(c, x - 4, y0, 3, y1 - y0, '#7e5c39');
  R(c, x - 1, y0, 2, y1 - y0, '#9c754b');
  R(c, x + 3, y0, 2, y1 - y0, '#2a1d13');
  // Stone footing pad so ironwood posts don't rot in damp soil
  R(c, x - 7, y1 - 4, 15, 4, '#5f6560');
  R(c, x - 6, y1 - 5, 13, 2, '#8b928b');
  R(c, x - 5, y0 + 5, 11, 2, '#5f4529');
}

function shutter(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, open: boolean) {
  R(c, x - 4, y - 4, w + 8, h + 8, '#4a3321');
  R(c, x - 3, y - 3, w + 6, 2, '#9e774c');
  R(c, x, y, w, h, open ? '#22332d' : '#8a6840');
  if (open) {
    // Warm interior reflection + mullion crossbars + curtains
    R(c, x + 1, y + 1, w - 2, h - 2, '#283b34');
    R(c, x + 2, y + 2, 7, h - 5, '#466457');
    R(c, x + w - 8, y + 2, 6, h - 4, '#d8c292');
    R(c, x, y, w, 3, '#172420');
    R(c, x + w / 2 - 1, y, 2, h, '#5c412a');
    R(c, x, y + Math.floor(h * 0.52), w, 2, '#5c412a');
  } else {
    for (let yy = y + 2; yy < y + h - 1; yy += 4) {
      R(c, x + 1, yy, w - 2, 2, '#684b2c');
      R(c, x + 1, yy - 1, w - 2, 1, '#ad8654');
    }
    R(c, x + w / 2 - 1, y, 2, h, '#4a3321');
  }
  // Louvered side shutters with brass latches
  R(c, x - 10, y - 2, 7, h + 4, '#6e4e30'); R(c, x - 9, y, 5, h, '#9f794d');
  R(c, x + w + 3, y - 2, 7, h + 4, '#5e4228'); R(c, x + w + 4, y, 5, h, '#8f6b42');
  for (let yy = y + 3; yy < y + h - 2; yy += 4) {
    R(c, x - 8, yy, 3, 1, '#5a3e26'); R(c, x + w + 5, yy, 3, 1, '#4a3321');
  }
  // Window sill planter box
  R(c, x - 5, y + h + 2, w + 10, 4, '#6e472b');
  R(c, x - 5, y + h + 2, w + 10, 1, '#b07b50');
  for (let px = x - 1; px < x + w - 2; px += 6) {
    R(c, px, y + h - 1, 4, 3, '#4c7a3c');
    if (px % 12 === 0) R(c, px + 1, y + h - 2, 2, 2, '#e89072');
  }
}

function crate(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, col = '#a07a48') {
  R(c, x, y, w, h, col); R(c, x, y, w, 2, '#cfa86e'); R(c, x, y + h - 2, w, 2, '#5c4025');
  R(c, x, y, 2, h, '#cfa86e'); R(c, x + w - 2, y, 2, h, '#5c4025');
  R(c, x + 2, y + Math.floor(h / 2) - 1, w - 4, 2, '#755331');
  R(c, x + 3, y + 3, 2, 2, '#3d2c1d'); R(c, x + w - 5, y + 3, 2, 2, '#3d2c1d');
}

function sack(c: CanvasRenderingContext2D, x: number, y: number, col = '#cbb98d') {
  R(c, x - 1, y + 16, 18, 3, '#00000028');
  R(c, x, y + 4, 16, 14, col); R(c, x + 2, y + 2, 12, 4, col);
  R(c, x + 4, y, 8, 3, '#a89468'); R(c, x + 5, y - 1, 6, 2, '#c9483a');
  R(c, x + 2, y + 6, 3, 9, '#e4d6b0'); R(c, x + 12, y + 7, 3, 9, '#9c885e');
  R(c, x + 4, y + 9, 8, 1, '#8d7a52');
}

function barrel(c: CanvasRenderingContext2D, x: number, y: number, col = '#43707d') {
  R(c, x - 1, y + 28, 22, 4, '#00000030');
  R(c, x, y, 20, 30, col); R(c, x + 2, y, 4, 30, '#72a0ad'); R(c, x + 15, y, 4, 30, '#2a4952');
  R(c, x - 1, y + 6, 22, 3, '#2d3d44'); R(c, x - 1, y + 20, 22, 3, '#2d3d44');
  R(c, x, y, 20, 3, '#8eb8c2'); R(c, x + 2, y + 1, 16, 1, '#263c44');
}

/* ---------- Rumah Wira: Kalimantan Rumah Panggung (Hero Stilt House) ---------- */
function rumahWira(c: CanvasRenderingContext2D) {
  const x0 = 116, x1 = 304, yRoof = 66, yBody = 130, yFloor = 210, yGround = 258;
  // Soft ground contact shadow & river-stone drip border around stilts
  R(c, x0 - 14, yGround - 5, x1 - x0 + 28, 13, '#0f191150');

  // Deep shaded kolong rumah (under-croft) with diagonal ulin cross-bracing, stacked split firewood & coiled rattan!
  R(c, x0 - 4, yFloor + 4, x1 - x0 + 8, yGround - yFloor - 4, '#211710');
  R(c, x0 - 4, yFloor + 4, x1 - x0 + 8, 5, '#130d09');
  // Diagonal timber cross-braces between stilts
  poly(c, [[132, 216], [136, 216], [168, 250], [164, 250]], '#3c291a');
  poly(c, [[168, 216], [172, 216], [136, 250], [132, 250]], '#3c291a');
  poly(c, [[252, 216], [256, 216], [288, 250], [284, 250]], '#3c291a');
  // Neatly stacked split firewood logs (left bay)
  for (let row = 0; row < 3; row++) for (let i = 0; i < 6 - row; i++) {
    const lx = x0 + 12 + i * 9 + row * 4, ly = yGround - 8 - row * 5;
    R(c, lx, ly, 8, 5, (i + row) % 2 ? '#785533' : '#5e4126');
    R(c, lx + 2, ly + 1, 4, 3, '#cfa872');
  }
  // Wira's coiled golden rattan bundles & storage crate (right bay)
  crate(c, x1 - 46, yGround - 21, 28, 19, '#916c42');
  R(c, x1 - 69, yGround - 18, 18, 15, '#d8b26a'); R(c, x1 - 65, yGround - 14, 10, 7, '#302014'); // coiled rotan!
  for (const sx of [126, 168, 210, 252, 294]) stilt(c, sx, yFloor, yGround);
  R(c, 126, 232, 168, 4, '#4d3623'); R(c, 126, 232, 168, 1, '#8c6640');

  // Raised ironwood serambi veranda deck + carved Kalimantan joist ends
  R(c, x0 - 10, yFloor - 8, x1 - x0 + 20, 13, '#5c3e24');
  R(c, x0 - 10, yFloor - 8, x1 - x0 + 20, 3, '#cfa56a');
  R(c, x0 - 10, yFloor + 3, x1 - x0 + 20, 2, '#2d1d12');
  for (let x = x0 - 6; x < x1 + 6; x += 10) { R(c, x, yFloor - 4, 4, 6, '#3b2717'); R(c, x + 1, yFloor - 3, 2, 2, '#9e7648'); }

  // Woven herringbone anyaman bambu walls + ulin timber framing
  bambooWall(c, x0, yBody, x1 - x0, yFloor - yBody - 8);
  // Ornate Dayak red-gold-ebony geometric frieze along upper wall
  R(c, x0 + 3, yBody + 3, x1 - x0 - 6, 6, '#472e1c');
  for (let x = x0 + 7; x < x1 - 10; x += 12) {
    R(c, x, yBody + 4, 4, 4, '#ecc478');
    R(c, x + 5, yBody + 5, 4, 2, '#c74835');
  }
  // Heavy ulin structural posts
  for (const px of [x0 - 4, 178, 236, x1 - 3]) {
    R(c, px, yBody - 4, 7, yFloor - yBody + 2, '#523620');
    R(c, px, yBody - 4, 2, yFloor - yBody, '#ad8354');
  }

  // Twin open casement windows with louvered teak shutters & blooming bougainvillea planter boxes
  shutter(c, 132, 159, 30, 26, true);
  shutter(c, 257, 159, 30, 26, true);

  // Carved Kalimantan front entrance doorway with warm golden indoor glow & rolled bamboo chick blind
  R(c, 188, 151, 44, 53, '#4a311e');
  R(c, 190, 149, 40, 3, '#d4aa6e');
  R(c, 193, 154, 34, 49, '#21160f');
  R(c, 196, 157, 28, 45, '#3b2718');
  R(c, 201, 165, 18, 30, '#6b4624'); // warm indoor lamp light
  R(c, 205, 170, 10, 18, '#8f5f31');
  // Rolled rotan sun-blind at top of doorway
  for (let yy = 155; yy < 171; yy += 4) { R(c, 193, yy, 34, 2, '#be955c'); R(c, 193, yy + 2, 34, 1, '#6e4f2d'); }
  // Warm brass porch lantern (left of door) + hanging woven rattan basket/charm (right of door)
  R(c, 181, 157, 6, 9, '#fae094'); R(c, 183, 159, 2, 5, '#fff9de');
  R(c, 180, 155, 8, 2, '#422c1b'); R(c, 180, 166, 8, 2, '#422c1b');
  R(c, 234, 154, 2, 6, '#9c7848'); R(c, 231, 160, 8, 7, '#cfa464'); R(c, 232, 162, 6, 2, '#a84230');

  // Front serambi veranda wooden balustrade + potted porch plant
  for (const [bx0, bx1] of [[x0 - 6, 186], [235, x1 + 6]] as [number, number][]) {
    R(c, bx0, yFloor - 23, bx1 - bx0, 3, '#7d5834');
    R(c, bx0, yFloor - 23, bx1 - bx0, 1, '#d6ad72');
    R(c, bx0, yFloor - 10, bx1 - bx0, 2, '#5c3f24');
    for (let bx = bx0 + 3; bx < bx1 - 3; bx += 7) {
      R(c, bx, yFloor - 20, 3, 11, '#966d43');
      R(c, bx, yFloor - 20, 1, 11, '#d6ad72');
    }
  }
  // Terracotta flower pot sitting on left porch corner
  R(c, 115, 196, 10, 8, '#b5633e'); R(c, 114, 194, 12, 3, '#d48258');
  R(c, 113, 187, 14, 7, '#4d7f3e'); R(c, 116, 184, 8, 5, '#76ab56'); R(c, 118, 186, 3, 2, '#f27d68');

  // Steep multi-pitched Kalimantan sirap ulin roof + central entrance gable pediment!
  shingles(c, 100, yRoof + 6, 320, yBody, '#8c472d', '#542819', '#c4764e');
  ridge(c, 122, 298, yRoof - 1, '#693320');
  // Central entrance dormer/fronton gable framing the 'RUMAH WIRA' sign (210, 144)
  poly(c, [[168, yBody + 1], [210, yRoof + 16], [252, yBody + 1]], '#542819');
  poly(c, [[173, yBody + 1], [210, yRoof + 20], [247, yBody + 1]], '#7a3f28');
  poly(c, [[178, yBody + 1], [210, yRoof + 24], [242, yBody + 1]], '#ad7d4c');
  // Ornate carved Dayak crest inside the gable peak
  R(c, 208, yRoof + 11, 4, 8, '#e8c584'); R(c, 206, yRoof + 14, 8, 3, '#cfa05e');
  R(c, 205, yBody - 14, 10, 6, '#b84632'); R(c, 207, yBody - 13, 6, 4, '#f2d084');
  // Kitchen roof smoke vent (dapur, aligned with live chimney smoke at sx=271, sy=76!)
  R(c, 258, yRoof + 12, 26, 12, '#542e1e');
  R(c, 255, yRoof + 9, 32, 5, '#ab613e'); R(c, 255, yRoof + 9, 32, 2, '#db9368');

  // Wide carved ulin front stairs with twin handrails, newel posts & river-stone landing pad
  R(c, 183, 259, 54, 9, '#8d826b'); R(c, 186, 260, 48, 6, '#b8ac92'); R(c, 188, 261, 44, 2, '#d4cab0');
  R(c, 189, yFloor + 2, 42, 56, '#422c1b');
  for (let yy = yFloor + 6; yy < 262; yy += 8) {
    R(c, 191, yy, 38, 6, '#b08652');
    R(c, 191, yy, 38, 2, '#deb982');
    R(c, 191, yy + 5, 38, 2, '#593c23');
  }
  // Twin sloped stair stringers/handrails + carved bottom newel posts
  R(c, 185, yFloor - 12, 5, 73, '#7d5834'); R(c, 185, yFloor - 12, 2, 73, '#cfa66c');
  R(c, 230, yFloor - 12, 5, 73, '#6b4a2b'); R(c, 230, yFloor - 12, 2, 73, '#ba9158');
  R(c, 184, 254, 7, 9, '#5c3f24'); R(c, 185, 252, 5, 3, '#dfc088');
  R(c, 229, 254, 7, 9, '#5c3f24'); R(c, 230, 252, 5, 3, '#dfc088');
}

/* ---------- Warung Budi: Kalimantan Village Provision & Perlengkapan Shop ---------- */
function warungBudi(c: CanvasRenderingContext2D) {
  const x0 = 462, x1 = 668, yRoof = 68, yWall = 108;
  // Ground contact shadow + stepped river-stone shop apron
  R(c, x0 - 16, 243, x1 - x0 + 32, 13, '#0f191152');
  R(c, x0 - 8, 244, x1 - x0 + 16, 9, '#7c7058');
  for (let sx = x0 - 6; sx < x1 + 4; sx += 18) {
    R(c, sx, 244, 16, 7, ((sx / 18) | 0) % 2 ? '#9e9074' : '#b2a384');
    R(c, sx + 1, 244, 14, 2, '#cdc0a2');
    R(c, sx, 250, 16, 2, '#5e5440');
  }

  // Side storage lean-to shed on left & stacked beras/provisions on right (within visual shop bay)
  R(c, x0 - 12, 168, 12, 76, '#5c4026');
  R(c, x0 - 14, 162, 15, 7, '#78442e'); R(c, x0 - 14, 162, 15, 2, '#b87350');
  for (let y = 174; y < 240; y += 11) { R(c, x0 - 11, y, 10, 2, '#3d2a18'); R(c, x0 - 11, y + 2, 10, 1, '#825d39'); }

  // Steep Kalimantan sirap ulin gabled main roof + carved Dayak bargeboards
  shingles(c, x0 - 18, yRoof + 6, x1 + 18, yWall - 2, '#7d432c', '#4c2618', '#b56946');
  ridge(c, x0 + 10, x1 - 10, yRoof - 2, '#5e301e');
  // Carved fascia & decorative golden-ochre Dayak tooth frieze
  R(c, x0 - 12, yWall - 4, x1 - x0 + 24, 9, '#4c321e');
  R(c, x0 - 12, yWall - 4, x1 - x0 + 24, 2, '#c89a5b');
  for (let fx = x0 - 8; fx < x1 + 6; fx += 8) R(c, fx, yWall + 1, 4, 3, '#dfb676');

  // Upper timber signboard wall + bespoke carved frame around 'WARUNG BUDI' sign (565, 111)
  plankWall(c, x0, yWall + 5, x1 - x0, 24, '#9c7444', '#634627', '#caa26a');
  // Ornate ulin backing frame behind 'WARUNG BUDI' plaque (x=501..629, y=97..128)
  R(c, 499, 96, 132, 33, '#3c2516');
  R(c, 501, 98, 128, 29, '#573721');
  R(c, 501, 98, 128, 2, '#d9b071'); R(c, 501, 125, 128, 2, '#875c36');
  // Flanking brass wall lanterns beside the main shop sign
  for (const lx of [478, 646]) {
    R(c, lx, 108, 8, 11, '#f7dc90'); R(c, lx + 2, 110, 4, 7, '#fff6d4');
    R(c, lx - 1, 106, 10, 2, '#3d2919'); R(c, lx - 1, 119, 10, 2, '#3d2919');
  }

  // Structural awning header beam (live striped canopy attaches at y=133..151 in pixelRenderer.ts)
  R(c, x0 - 12, 130, x1 - x0 + 24, 6, '#3e2919');
  R(c, x0 - 12, 130, x1 - x0 + 24, 2, '#9e7548');

  // Warm, deeply-lit Warung interior (unobstructed y=150..208!)
  R(c, x0, 148, x1 - x0, 61, '#2d1f15');
  R(c, x0 + 4, 152, x1 - x0 - 8, 55, '#38271a'); // warm tungsten-lit back planks
  for (let py = 158; py < 206; py += 8) R(c, x0 + 4, py, x1 - x0 - 8, 1, '#261a11');
  // Soft eave shadow just under the awning valance
  R(c, x0, 148, x1 - x0, 6, '#18100b');
  // Subtle warm ceiling lamp pool over shelves
  R(c, 526, 154, 128, 18, '#4a3320');

  // Left shopkeeper doorway (x=468..512) with carved threshold & warm backroom glow
  R(c, 467, 153, 45, 56, '#5e4126');
  R(c, 469, 155, 41, 54, '#1b130d');
  R(c, 474, 162, 31, 44, '#2c1e13');
  R(c, 480, 170, 18, 28, '#4d331c'); // warm back-room doorway light

  // === HERO DISPLAY BAY (x=515..568): Karhutla Perlengkapan Pegboard ===
  R(c, 515, 155, 52, 50, '#4f3822');
  R(c, 515, 155, 52, 2, '#c89f64'); R(c, 517, 158, 48, 45, '#66492d');
  for (let py = 162; py < 200; py += 6) for (let px = 521; px < 562; px += 6) R(c, px, py, 2, 2, '#47311d');
  // Shelf 1 (top): Sky-blue Ember Biasa + Reinforced Golden-Crimson Ember Besar
  R(c, 517, 179, 48, 3, '#b88e56');
  // Ember Biasa (sky-blue galvanized bucket)
  poly(c, [[520, 165], [534, 165], [532, 178], [522, 178]], '#3b92ab');
  R(c, 519, 164, 16, 2, '#9be0eb'); R(c, 522, 167, 3, 9, '#76cad9');
  R(c, 523, 160, 8, 2, '#cbd6d4'); R(c, 522, 161, 2, 4, '#cbd6d4'); R(c, 531, 161, 2, 4, '#cbd6d4');
  // Ember Besar (large 2-unit brass-banded crimson bucket)
  poly(c, [[539, 161], [559, 161], [556, 178], [542, 178]], '#c84833');
  R(c, 538, 160, 22, 3, '#f6dc8c'); R(c, 540, 168, 18, 2, '#e6b85c'); R(c, 541, 174, 16, 2, '#e6b85c');
  R(c, 543, 163, 3, 13, '#ee856e');
  R(c, 544, 156, 10, 2, '#e8dec3'); R(c, 543, 157, 2, 4, '#e8dec3'); R(c, 553, 157, 2, 4, '#e8dec3');
  // Shelf 2 (lower): Pair of sturdy Sepatu Baru trail boots with yellow laces & whitelug soles
  R(c, 517, 200, 48, 3, '#b88e56');
  for (const bx of [521, 541]) {
    R(c, bx, 188, 9, 10, '#c93d2b'); R(c, bx, 193, 15, 5, '#df4f3a');
    R(c, bx + 2, 189, 3, 5, '#8f2518');
    R(c, bx + 6, 190, 3, 2, '#f7d358'); R(c, bx + 7, 193, 3, 2, '#f7d358'); // yellow boot laces
    R(c, bx - 1, 198, 17, 2, '#f2ead7'); // white-cream rugged sole
  }

  // === WARUNG KELONTONG SHELVES (x=571..658): Groceries, Tins, Syrup Bottles & Rice Sacks ===
  for (const sy of [169, 185, 201]) {
    R(c, 571, sy, 86, 3, '#9a7346'); R(c, 571, sy, 86, 1, '#d6b078'); R(c, 571, sy + 2, 86, 1, '#4a331e');
  }
  // Top shelf: Emerald & ruby glass syrup bottles, Khong Guan red biscuit tins, tea boxes
  for (let i = 0; i < 7; i++) {
    const gx = 574 + i * 12;
    if (i % 3 === 0) { R(c, gx + 1, 156, 6, 13, '#3e8c61'); R(c, gx + 2, 153, 4, 3, '#d9b56c'); R(c, gx + 2, 158, 2, 8, '#85cfa3'); }
    else if (i % 3 === 1) { R(c, gx, 158, 10, 11, '#c93f31'); R(c, gx, 158, 10, 2, '#f3c868'); R(c, gx + 2, 162, 6, 4, '#f7ebd2'); }
    else { R(c, gx, 159, 9, 10, '#d9a43b'); R(c, gx + 1, 160, 7, 2, '#fae29c'); R(c, gx + 2, 164, 5, 3, '#7a4f21'); }
  }
  // Middle shelf: Stacked instant-noodle packs, condensed milk cans & spice jars
  for (let i = 0; i < 7; i++) {
    const gx = 574 + i * 12;
    if (i % 2 === 0) { R(c, gx, 174, 10, 11, '#e06d34'); R(c, gx + 1, 175, 8, 3, '#fbe39e'); R(c, gx + 2, 180, 6, 3, '#528a4e'); }
    else { R(c, gx + 1, 173, 8, 12, '#3b7fa1'); R(c, gx + 1, 173, 8, 2, '#cbe6ee'); R(c, gx + 2, 177, 6, 4, '#f5efe0'); }
  }
  // Lower shelf: Burlap beras sacks & cooking oil pouches
  for (let i = 0; i < 4; i++) {
    const sx = 574 + i * 21;
    R(c, sx, 190, 17, 11, i % 2 ? '#d8c396' : '#cbb382');
    R(c, sx + 2, 194, 13, 2, i % 2 ? '#c44534' : '#3f7852');
    R(c, sx + 1, 190, 15, 2, '#ede0be');
  }

  // Hanging Indonesian 'renceng' sachet strips + golden Pisang Kepok bunches!
  for (const [rx, c1, c2] of [[567, '#2d8a5e', '#76d49e'], [657, '#cf4432', '#f7b955']] as [number, string, string][]) {
    for (let k = 0; k < 5; k++) {
      R(c, rx, 154 + k * 7, 6, 6, k % 2 ? c1 : c2);
      R(c, rx + 1, 155 + k * 7, 4, 1, '#fff6dc');
    }
  }
  // Lush hanging golden banana bunch on right post
  R(c, 646, 152, 2, 7, '#6b5332');
  R(c, 641, 158, 12, 5, '#f0cb52'); R(c, 640, 162, 14, 5, '#dfb238'); R(c, 642, 166, 10, 4, '#c79928');
  R(c, 642, 158, 9, 2, '#fff099');

  // === COUNTERTOP PROPS: Pastel Kaleng Kerupuk, Brass Scale & Glass Etalase ===
  // Classic Indonesian Kaleng Kerupuk (pastel blue & rose tins with red lids & front glass window)
  for (const [jx, body, lid] of [[562, '#6bb0c4', '#c93e30'], [576, '#e6958e', '#b83528'], [590, '#78b57e', '#c93e30']] as [number, string, string][]) {
    R(c, jx, 193, 11, 15, body); R(c, jx + 1, 193, 3, 15, '#ffffff44');
    R(c, jx + 3, 197, 6, 8, '#f5deb0'); R(c, jx + 4, 198, 4, 6, '#e0b05c'); // visible kerupuk inside window!
    R(c, jx - 1, 191, 13, 3, lid); R(c, jx + 3, 189, 5, 2, lid);
  }
  // Glass Etalase Showcase (x=606..656, y=188..208) with aluminum frame & pastries
  R(c, 606, 188, 50, 20, '#d8e4e6'); // silver aluminum frame
  R(c, 608, 190, 46, 16, '#2b3b3d'); // dark glass interior
  R(c, 608, 198, 46, 1, '#9fb8bc'); // middle glass shelf
  // Treats on shelves
  R(c, 611, 193, 11, 5, '#e8a948'); R(c, 625, 193, 11, 5, '#6eb365'); R(c, 639, 193, 11, 5, '#df664a');
  R(c, 612, 201, 12, 5, '#f0d27a'); R(c, 627, 201, 12, 5, '#c95c3e'); R(c, 641, 201, 10, 5, '#86bf73');
  // Crisp diagonal specular glass highlights
  R(c, 611, 191, 8, 2, '#ffffff88'); R(c, 609, 193, 5, 2, '#ffffff66'); R(c, 636, 191, 6, 2, '#ffffff66');

  // === FRONT ULIN WOOD COUNTER WITH WOVEN BAMBOO PANELS & PRICE CHALKBOARD ===
  R(c, x0 - 6, 207, x1 - x0 + 12, 7, '#d4ab70');
  R(c, x0 - 6, 207, x1 - x0 + 12, 2, '#f2d9a7');
  R(c, x0 - 6, 212, x1 - x0 + 12, 2, '#73502d');
  R(c, x0 - 4, 214, x1 - x0 + 8, 30, '#664628');
  for (let x = x0 + 4; x < x1 - 18; x += 33) {
    R(c, x, 218, 26, 21, '#4a321b');
    bambooWall(c, x + 2, 220, 22, 17);
    R(c, x + 2, 220, 22, 1, '#cfa96e');
  }
  // Small green Warung chalkboard sign mounted on front counter ('EMBER / SEPATU')
  R(c, 536, 217, 34, 23, '#3b2615');
  R(c, 538, 219, 30, 19, '#244232');
  R(c, 541, 222, 18, 2, '#f5ecd2'); R(c, 541, 226, 24, 2, '#f5c767');
  R(c, 541, 230, 15, 2, '#92d6be'); R(c, 541, 234, 21, 2, '#f28d6b');
  R(c, x0 - 6, 242, x1 - x0 + 12, 3, '#2e1e12');

  // Heavy ulin corner & mid-bay posts with stone plinths
  for (const px of [x0 - 6, 512, x1 - 1]) {
    R(c, px, 134, 7, 110, '#523720');
    R(c, px, 134, 2, 110, '#a67c4e');
    R(c, px - 1, 238, 9, 7, '#8c8370'); R(c, px, 238, 7, 2, '#b8ae98');
  }
}

/* ---------- Balai RT & Posko Siaga Karhutla (Pak RT Daman's Command Building) ---------- */
function poskoSiaga(c: CanvasRenderingContext2D) {
  const x0 = 754, x1 = 894, yRoof = 96, yEave = 136;
  // Ground shadow & raised river-stone Balai plinth (within obstacle 752..896, 145..246)
  R(c, x0 - 12, 244, x1 - x0 + 24, 12, '#0f191150');
  R(c, x0 - 4, 238, x1 - x0 + 8, 10, '#787160');
  for (let sx = x0 - 2; sx < x1 + 2; sx += 16) {
    R(c, sx, 239, 14, 7, ((sx / 16) | 0) % 2 ? '#98907c' : '#aba28c');
    R(c, sx + 1, 239, 12, 2, '#c8bfa8');
  }
  // Central stone & ulin veranda steps leading directly toward Pak RT Daman (825, 283)
  R(c, 805, 242, 40, 10, '#635c4d');
  R(c, 807, 241, 36, 4, '#b8925b'); R(c, 807, 241, 36, 1, '#dfc08c');
  R(c, 807, 246, 36, 4, '#9c937e'); R(c, 809, 246, 32, 1, '#c7beaa');

  // Lattice VHF/UHF Emergency Radio Repeater Tower rising behind left gable
  R(c, 764, 58, 2, 54, '#727c78'); R(c, 772, 58, 2, 54, '#5a6360');
  for (let ty = 64; ty < 108; ty += 8) {
    R(c, 765, ty, 8, 2, '#8d9792');
    R(c, 766, ty + 3, 5, 2, '#66706c');
  }
  R(c, 757, 66, 24, 2, '#aeb8b3'); R(c, 760, 74, 18, 2, '#9ba5a0'); // VHF dipole cross-arms
  R(c, 768, 52, 2, 7, '#cad4cf'); R(c, 767, 49, 4, 4, '#e04232'); // top beacon housing

  // Dignified Kalimantan Balai RT hipped-gable sirap roof + central command pediment
  shingles(c, x0 - 14, yRoof + 6, x1 + 14, yEave, '#5a3a28', '#3b2418', '#8c5c3e');
  ridge(c, x0 + 12, x1 - 12, yRoof - 1, '#472c1e');
  // Central raised pediment gable framing the 'POSKO' sign (825, 136)
  poly(c, [[788, yEave + 2], [825, yRoof + 4], [862, yEave + 2]], '#4a3121');
  poly(c, [[792, yEave + 2], [825, yRoof + 8], [858, yEave + 2]], '#6b472f');
  R(c, 790, yEave, 70, 3, '#d4ac6e');

  // Crisp Indonesian Merah-Putih BNPB / Balai RT frieze banner across the eaves
  R(c, x0 - 10, yEave + 1, x1 - x0 + 20, 5, '#c93829');
  R(c, x0 - 10, yEave + 6, x1 - x0 + 20, 4, '#f2ede0');
  R(c, x0 - 10, yEave + 10, x1 - x0 + 20, 3, '#394a32');

  // Warm, brightly-lit Balai RT timber interior (x=758..890, y=149..238)
  R(c, x0 + 4, 149, x1 - x0 - 8, 89, '#3e2e20');
  plankWall(c, x0 + 6, 152, x1 - x0 - 12, 62, '#694e34', '#473320', '#8c6947');
  // Lower wainscot dado rail
  R(c, x0 + 6, 206, x1 - x0 - 12, 3, '#b89058');
  R(c, x0 + 6, 209, x1 - x0 - 12, 29, '#4a3522');
  // Overhead warm command light fixture (illuminates map & desk!)
  R(c, 804, 151, 42, 3, '#d8dfd9'); R(c, 806, 153, 38, 2, '#fff7cf');
  R(c, 796, 155, 58, 6, '#ffeaa024');

  // === LEFT WALL BAY (x=766..804): Papan Data RT 03 & Manggala Agni Gear Rack ===
  R(c, 767, 160, 34, 26, '#3a2717');
  R(c, 769, 162, 30, 22, '#2d523d'); // green RT notice board
  R(c, 771, 165, 11, 8, '#f5ebd0'); R(c, 784, 165, 12, 6, '#f7d47c'); // pinned notices
  R(c, 771, 175, 14, 7, '#e8eef0'); R(c, 787, 173, 9, 9, '#f29f67');
  // Hanging yellow safety helmets & orange backpack water-pumps (pompa punggung)
  for (const hx of [769, 783]) {
    R(c, hx, 191, 10, 5, '#ebb02d'); R(c, hx + 1, 189, 8, 3, '#ffda6b'); R(c, hx - 1, 195, 12, 2, '#a87718');
    R(c, hx + 1, 199, 8, 11, '#d95b2b'); R(c, hx + 3, 201, 4, 6, '#f5c558');
  }

  // === RIGHT WALL BAY (x=836..884): Kalimantan Karhutla Tactical Sector Map & Fire Danger Gauge ===
  R(c, 836, 158, 48, 34, '#3b2818');
  R(c, 838, 160, 44, 30, '#eadbc0'); // crisp parchment map
  R(c, 840, 162, 40, 2, '#8c7756'); // map header bar
  // Map terrain: green village west, blue Danau Rantau south-west, orange/red peat burn zone east!
  R(c, 841, 166, 16, 12, '#73a662');
  R(c, 842, 179, 15, 8, '#46929e'); R(c, 844, 181, 10, 3, '#8ad6de'); // lake
  R(c, 859, 166, 20, 21, '#cf5236'); R(c, 863, 170, 12, 12, '#f39c38'); // active fire sector
  // Red & gold tactical map pins
  R(c, 865, 169, 2, 2, '#fff4b8'); R(c, 871, 175, 2, 2, '#fff4b8'); R(c, 862, 178, 2, 2, '#fff4b8');
  // Fire Danger Rating Gauge ('FDRS SIAGA') beside map (x=814..832)
  R(c, 814, 162, 18, 26, '#332315'); R(c, 816, 164, 14, 22, '#f0e6ce');
  R(c, 818, 167, 4, 4, '#4ca65b'); R(c, 822, 167, 4, 4, '#ebbf3b');
  R(c, 818, 172, 4, 4, '#e67e30'); R(c, 822, 172, 4, 4, '#d43b2c'); // active red alert!
  R(c, 818, 179, 10, 4, '#2f4a3c');

  // === COMMAND DESK (x=796..854, y=211..239) WITH GREEN BALAI RUNNER, VHF RADIO & MEGAPHONE ===
  R(c, 796, 211, 58, 6, '#cfa76e'); R(c, 796, 211, 58, 2, '#edd09d');
  R(c, 798, 217, 54, 21, '#593d24');
  // Official green & gold Balai RT front cloth runner with emblem
  R(c, 811, 214, 28, 19, '#2e6347'); R(c, 811, 231, 28, 2, '#e6be5a');
  R(c, 822, 219, 6, 7, '#f0cb62'); R(c, 824, 221, 2, 3, '#2e6347');
  // VHF Base-Station Radio Transceiver (left of desk)
  R(c, 800, 200, 15, 11, '#2a3432'); R(c, 802, 202, 7, 5, '#7de084'); R(c, 811, 191, 2, 10, '#aeb8b4');
  // Red-and-white Emergency Megaphone / Toa (center-right of desk)
  poly(c, [[832, 207], [844, 202], [844, 211], [832, 209]], '#f2ede2');
  R(c, 841, 202, 4, 9, '#cf3d2e'); R(c, 830, 206, 3, 4, '#cf3d2e');
  // Duty Logbook
  R(c, 818, 206, 11, 5, '#f5ebd2'); R(c, 819, 207, 9, 1, '#b83f2e');

  // === FOREGROUND LOGISTICS: Blue Water Drum, Relief Aid Crates, Sandbags & Coiled Fire Hose ===
  barrel(c, 760, 210, '#31758c'); // emergency water drum
  // Bantuan Logistik crate with white & red badge on left veranda
  crate(c, 780, 218, 16, 20, '#9c7548');
  R(c, 784, 223, 8, 8, '#f5efe2'); R(c, 787, 224, 2, 6, '#cf3d2e'); R(c, 785, 226, 6, 2, '#cf3d2e');
  // Stacked flood/fire sandbags & coiled crimson fire hose with brass nozzle on right
  for (let j = 0; j < 2; j++) {
    R(c, 856 + j * 15, 230, 14, 8, '#c7b382'); R(c, 856 + j * 15, 230, 14, 2, '#e6d6aa');
  }
  R(c, 860, 223, 15, 7, '#bda877'); R(c, 860, 223, 15, 2, '#dfd0a4');
  // Coiled fire hose reel
  R(c, 874, 214, 14, 16, '#b83c2b'); R(c, 876, 216, 10, 12, '#df5942');
  R(c, 879, 219, 4, 6, '#473221'); R(c, 886, 226, 5, 3, '#e6be5a'); // brass nozzle

  // Veranda timber columns + carved wooden KENTONGAN (traditional Indonesian alarm slit-drum!)
  for (const px of [x0 + 2, 796, 854, x1 - 8]) {
    R(c, px, yEave + 11, 6, 93, '#573b23');
    R(c, px, yEave + 11, 2, 93, '#a87e50');
  }
  // Veranda side wooden railings (left & right of central steps)
  for (const [rx0, rx1] of [[x0 + 8, 796], [860, x1 - 8]] as [number, number][]) {
    R(c, rx0, 225, rx1 - rx0, 3, '#8f6940'); R(c, rx0, 225, rx1 - rx0, 1, '#cfa76e');
  }
  // Iconic hanging carved wooden Kentongan on the left veranda column!
  R(c, 756, 164, 2, 6, '#cbb88a');
  R(c, 753, 169, 8, 24, '#8c5d34'); R(c, 754, 169, 2, 24, '#c79358');
  R(c, 756, 174, 2, 14, '#24160c'); // resonant acoustic slit
  R(c, 752, 167, 10, 3, '#a87644'); R(c, 761, 178, 5, 2, '#cfa76e'); // striker mallet
}

/* ---------- Organic Kalimantan Peat-Forest Floor & Multi-Depth Rainforest Canopy ---------- */
function drawPixelBlob(c: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number, col: string) {
  const y0 = -Math.floor(ry), y1 = Math.floor(ry);
  for (let dy = y0; dy <= y1; dy += 2) {
    const u = dy / Math.max(1, ry);
    const span = Math.round(rx * Math.sqrt(Math.max(0, 1 - u * u)));
    if (span > 0) R(c, Math.round(cx - span), Math.round(cy + dy), span * 2, 2, col);
  }
}

function drawRainforestCrown(c: CanvasRenderingContext2D, cx: number, cy: number, rad: number, lushBoost = false) {
  // Deep under-bough shadow + 3 overlapping rounded leaf lobes + sunlit upper-left foliage clusters
  drawPixelBlob(c, cx, cy + 4, rad + 2, Math.round(rad * 0.72), '#1b2e1e');
  drawPixelBlob(c, cx - rad * 0.36, cy + 1, rad * 0.72, rad * 0.58, '#284428');
  drawPixelBlob(c, cx + rad * 0.36, cy + 2, rad * 0.70, rad * 0.56, '#264026');
  drawPixelBlob(c, cx, cy - 1, rad * 0.88, rad * 0.68, '#365931');
  drawPixelBlob(c, cx - rad * 0.22, cy - 4, rad * 0.62, rad * 0.46, '#4b733e');
  drawPixelBlob(c, cx + rad * 0.20, cy - 2, rad * 0.48, rad * 0.36, '#446a39');
  drawPixelBlob(c, cx - rad * 0.28, cy - 6, rad * 0.36, rad * 0.26, lushBoost ? '#7ca659' : '#658f4c');
  if (lushBoost) {
    R(c, Math.round(cx - rad * 0.34), Math.round(cy - 8), 5, 2, '#96bd68');
  }
}

function drawForestFern(c: CanvasRenderingContext2D, x: number, y: number, scale = 1) {
  const s = Math.max(1, Math.round(scale));
  // Ground shadow + radiating Kalimantan pakis fronds
  R(c, x - 6 * s, y + 2, 12 * s, 3, '#1d261866');
  R(c, x - 7 * s, y - 1, 5 * s, 2, '#35572e');
  R(c, x + 2 * s, y - 1, 5 * s, 2, '#35572e');
  R(c, x - 5 * s, y - 3, 4 * s, 2, '#4d783d');
  R(c, x + 1 * s, y - 3, 4 * s, 2, '#4d783d');
  R(c, x - 3 * s, y - 5, 6 * s, 2, '#649449');
  R(c, x - 1 * s, y - 2, 2 * s, 4, '#7da858');
  R(c, x - 1, y - 1, 2, 2, '#9bc46b');
}

function drawPitcherPlant(c: CanvasRenderingContext2D, x: number, y: number) {
  // Iconic Borneo Kantong Semar (Nepenthes) cluster on peat moss!
  R(c, x - 5, y + 2, 10, 3, '#1a241677');
  R(c, x - 4, y - 2, 4, 2, '#4a7538'); R(c, x + 1, y - 3, 4, 2, '#5e8c46');
  // Hanging crimson-spotted pitcher cups + lids
  R(c, x - 5, y - 1, 3, 5, '#8ca34b'); R(c, x - 5, y + 1, 3, 3, '#b84638');
  R(c, x - 6, y - 3, 4, 1, '#c95c48'); // lid 1
  R(c, x + 3, y - 2, 3, 5, '#96ad52'); R(c, x + 3, y, 3, 3, '#a83c32');
  R(c, x + 3, y - 4, 4, 1, '#d46a52'); // lid 2
}

function drawToadstools(c: CanvasRenderingContext2D, x: number, y: number, glow = false) {
  const cap = glow ? '#e8a642' : '#c9533b';
  const hi = glow ? '#fff0a6' : '#f29f7e';
  R(c, x - 1, y, 2, 3, '#dfd3b8'); R(c, x - 3, y - 2, 6, 2, cap); R(c, x - 2, y - 3, 4, 1, hi);
  R(c, x + 4, y + 1, 1, 2, '#dfd3b8'); R(c, x + 3, y - 1, 4, 2, cap); R(c, x + 4, y - 1, 2, 1, hi);
}

function drawSekatBakarCanal(c: CanvasRenderingContext2D) {
  // 0a. Northern Mossy Peat Headwater Spring & Winding Feeder Brook (y=152..394 -> feeds North Check-Dam!)
  drawPixelBlob(c, 1372, 154, 28, 15, '#425934');
  drawPixelBlob(c, 1372, 154, 22, 11, '#26474a');
  drawPixelBlob(c, 1372, 154, 14, 7, '#1b3538');
  for (const [rx, ry, rw] of [[1350, 146, 9], [1366, 141, 11], [1386, 145, 10], [1392, 155, 8], [1352, 160, 8]] as [number, number, number][]) {
    R(c, rx, ry, rw, 6, '#5c6358'); R(c, rx + 1, ry, rw - 2, 2, '#8f9989');
    if (rw >= 10) R(c, rx + 2, ry + 3, 4, 2, '#4c753b');
  }
  for (let sy = 162; sy < 394; sy += 2) {
    const sx = Math.round(1378 + Math.sin(sy * 0.036) * 9);
    R(c, sx - 13, sy, 26, 5, '#445732');
    R(c, sx - 9, sy, 18, 5, '#5e4b31');
    R(c, sx - 6, sy, 12, 5, '#294b4e');
    R(c, sx - 3, sy, 6, 5, '#1e393c');
    if (sy % 20 === 0) R(c, sx - 2, sy + 1, 4, 2, '#7bc2c299');
  }
  R(c, 1362, 264, 34, 8, '#4f3722'); R(c, 1362, 264, 34, 2, '#8c6640');
  R(c, 1368, 266, 8, 3, '#4c753b'); R(c, 1384, 265, 6, 2, '#638f49');

  // 0b. Southern Spillway Brook & Lotus Peat Marsh Lagoon (y=620..816 -> receives South Check-Dam outflow!)
  for (let sy = 622; sy < 786; sy += 2) {
    const sx = Math.round(1382 + Math.sin((sy - 620) * 0.038) * 10);
    R(c, sx - 13, sy, 26, 5, '#445732');
    R(c, sx - 9, sy, 18, 5, '#5e4b31');
    R(c, sx - 6, sy, 12, 5, '#294b4e');
    R(c, sx - 3, sy, 6, 5, '#1e393c');
    if (sy % 24 === 0) R(c, sx - 2, sy + 1, 5, 2, '#7bc2c299');
  }
  drawPixelBlob(c, 1388, 796, 38, 18, '#425934');
  drawPixelBlob(c, 1388, 796, 31, 14, '#5e4b31');
  drawPixelBlob(c, 1388, 796, 25, 11, '#26474a');
  drawPixelBlob(c, 1388, 796, 16, 7, '#1b3538');
  for (const [lx, ly, bl] of [[1374, 794, true], [1396, 791, false], [1402, 800, true]] as [number, number, boolean][]) {
    R(c, lx - 4, ly - 2, 9, 5, '#477842'); R(c, lx - 2, ly - 1, 5, 3, '#6ca358');
    if (bl) R(c, lx - 1, ly - 4, 3, 3, '#f2aec2');
  }
  drawPitcherPlant(c, 1354, 798);
  drawPitcherPlant(c, 1420, 792);

  // Authentic Kalimantan Peat Re-Wetting Canal (Kanal Sekat Bakar) at x=1348..1416, y=392..622
  // 1. Grassy/mossy peat embankment & damp sandy-peat slope
  poly(c, [
    [1338, 386], [1426, 386], [1432, 404], [1430, 610],
    [1424, 628], [1340, 628], [1334, 610], [1334, 404],
  ], '#475933');
  poly(c, [
    [1344, 390], [1420, 390], [1424, 406], [1422, 608],
    [1418, 624], [1346, 624], [1340, 608], [1340, 406],
  ], '#6e5839');

  // 2. Deep tea-dark / emerald-slate Kalimantan peat canal water (exact CANAL 1350..1414 x 394..620)
  R(c, 1349, 394, 66, 226, '#2b4d50');
  R(c, 1354, 398, 56, 218, '#234044');
  R(c, 1361, 404, 42, 206, '#1b3337');

  // Subtle vertical canal flow ribbons & shoreline foam
  for (let wy = 404; wy < 610; wy += 16) {
    if (wy > 470 && wy < 530) continue;
    R(c, 1351, wy, 3, 8, '#6da8a880');
    R(c, 1410, wy + 4, 3, 8, '#6da8a880');
    R(c, 1366 + (wy % 17), wy + 2, 3, 10, '#38666a70');
  }

  // 3. Wooden Sekat Bakar Check-Dam Weirs (North y=395 & South y=613) holding water in the peatland!
  for (const wy of [395, 612]) {
    R(c, 1344, wy, 76, 7, '#4a3421');
    R(c, 1344, wy, 76, 2, '#9c7448');
    for (let px = 1348; px <= 1414; px += 11) {
      R(c, px, wy - 3, 4, 11, '#5e4229');
      R(c, px, wy - 3, 2, 3, '#c49b66');
    }
    // White-water spillway trickle through center notch of the check-dam!
    R(c, 1375, wy + 1, 14, 5, '#7dc2c2');
    R(c, 1378, wy + 2, 8, 3, '#d8f5f2');
  }

  // Floating canal lily pads & shoreline reeds + Kantong Semar pitcher plants
  for (const [lx, ly, bloom] of [[1364, 432, true], [1396, 452, false], [1366, 558, false], [1394, 584, true]] as [number, number, boolean][]) {
    R(c, lx - 5, ly - 3, 11, 7, '#477842'); R(c, lx - 3, ly - 2, 6, 4, '#6aa158');
    if (bloom) { R(c, lx - 1, ly - 5, 4, 3, '#f2aec2'); R(c, lx, ly - 4, 2, 1, '#fff099'); }
  }
  drawPitcherPlant(c, 1336, 442);
  drawPitcherPlant(c, 1428, 566);
  // Official BRGM Peat Water-Table Gauge Staff (Mistar Duga Air Gambut: red/yellow/green hydrological scale)
  R(c, 1355, 452, 4, 18, '#e8e4d5');
  R(c, 1356, 453, 2, 5, '#d64535');
  R(c, 1356, 458, 2, 5, '#edb83e');
  R(c, 1356, 463, 2, 6, '#3ea35d');
  R(c, 1353, 469, 8, 2, '#7cd4d4aa');

  // 4. Sturdy Kayu Ulin Ranger Footbridge & Water-Scooping Bay (walkable y=476..524, x=1338..1426!)
  // Stone/timber bridge abutments
  R(c, 1332, 476, 12, 48, '#665b49'); R(c, 1334, 478, 8, 44, '#8f826b');
  R(c, 1420, 476, 12, 48, '#665b49'); R(c, 1422, 478, 8, 44, '#8f826b');
  // Bridge shadow on canal water
  R(c, 1348, 524, 68, 9, '#102024aa');
  // Under-deck heavy ironwood stringers
  R(c, 1338, 476, 88, 48, '#3d2c1d');
  // Vertical ironwood deck planks running across the canal
  for (let bx = 1340; bx < 1424; bx += 7) {
    const sh = ((bx / 7) | 0) % 3;
    const col = sh === 0 ? '#ad8652' : sh === 1 ? '#9e7745' : '#b8915c';
    R(c, bx, 479, 6, 42, col);
    R(c, bx, 479, 2, 42, '#cfa974');
    R(c, bx + 5, 479, 1, 42, '#573d26');
    R(c, bx + 2, 483, 2, 2, '#3b2919');
    R(c, bx + 2, 516, 2, 2, '#3b2919');
  }
  // Low timber side curbs & corner bollards (center north/south notch left open for scooping water!)
  for (const [rx, rw] of [[1340, 26], [1398, 26]] as [number, number][]) {
    R(c, rx, 476, rw, 4, '#6e4e30'); R(c, rx, 476, rw, 1, '#d4b27a');
    R(c, rx, 520, rw, 4, '#6e4e30'); R(c, rx, 520, rw, 1, '#d4b27a');
  }
  for (const px of [1340, 1364, 1398, 1420]) {
    for (const py of [474, 518]) {
      R(c, px, py, 6, 7, '#543b24'); R(c, px, py, 6, 2, '#d6b47e');
    }
  }
  // Coiled rope & brass dipper hook beside center scooping bay
  R(c, 1399, 479, 7, 5, '#d2be8e'); R(c, 1401, 480, 3, 3, '#968258');
}


/** Solid sanctuary clutter: everything VILLAGE_OBSTACLES blocks is also drawn here. */
function drawSanctuaryGroundProps(c: CanvasRenderingContext2D) {
  // 1. Fallen dipterocarp nurse giant south of the sanctuary loop (obstacle 2044,794 138x28)
  {
    const x0 = 2042, y0 = 794, len = 140;
    R(c, x0, y0 + 4, len, 24, '#1d150f88');
    poly(c, [[x0 + 2, y0 + 26], [x0 - 6, y0 + 8], [x0 + 4, y0 - 4], [x0 + 16, y0 + 4], [x0 + 20, y0 + 26]], '#3b2a1b');
    poly(c, [[x0 + 6, y0 + 24], [x0 + 2, y0 + 10], [x0 + 12, y0 + 3], [x0 + 18, y0 + 12], [x0 + 18, y0 + 24]], '#5a4229');
    R(c, x0 + 4, y0 + 8, 10, 2, '#7d5c3a');
    R(c, x0 + 12, y0 + 3, len - 12, 26, '#241a12');
    R(c, x0 + 14, y0 + 4, len - 16, 22, '#4d3a26');
    R(c, x0 + 14, y0 + 4, len - 16, 7, '#75593a');
    R(c, x0 + 14, y0 + 5, len - 16, 2, '#96794f');
    R(c, x0 + 14, y0 + 21, len - 16, 4, '#33261a');
    for (let i = 0; i < 9; i++) {
      const gx = x0 + 22 + i * 15;
      R(c, gx, y0 + 9 + (i % 3), 7, 1, '#5d472c');
      if (i % 2 === 0) R(c, gx + 3, y0 + 5, 5, 2, '#8a6c45');
    }
    R(c, x0 + 30, y0 + 4, 44, 4, '#537a3b');
    R(c, x0 + 34, y0 + 4, 26, 2, '#699149');
    R(c, x0 + 96, y0 + 6, 30, 3, '#4f7238');
    R(c, x0 + 62, y0 + 7, 9, 3, '#d9a63c');
    R(c, x0 + 63, y0 + 7, 7, 1, '#f3d377');
    poly(c, [[x0 + 118, y0 + 4], [x0 + 128, y0 - 9], [x0 + 136, y0 - 6], [x0 + 130, y0 + 4]], '#3f2c1c');
    R(c, x0 + 126, y0 - 7, 12, 3, '#6b4f31');
    R(c, x0 + len - 12, y0 + 5, 10, 18, '#8a6a45');
    R(c, x0 + len - 10, y0 + 7, 6, 14, '#a98a5e');
    R(c, x0 + len - 8, y0 + 12, 3, 4, '#c9ab7d');
  }

  // 2. Granite outcrop at the far eastern rim (obstacle 2592,298 58x30 — clear of Menara Pantau loop)
  {
    const bx = 2592, by = 328;
    R(c, bx - 2, by - 4, 64, 10, '#1d221a88');
    poly(c, [[bx, by], [bx + 6, by - 18], [bx + 24, by - 26], [bx + 44, by - 20], [bx + 56, by - 8], [bx + 58, by]], '#4a544a');
    poly(c, [[bx + 6, by - 2], [bx + 12, by - 16], [bx + 26, by - 22], [bx + 42, by - 17], [bx + 50, by - 6], [bx + 50, by - 2]], '#6b7568');
    R(c, bx + 12, by - 18, 14, 3, '#8d988a');
    R(c, bx + 30, by - 20, 10, 2, '#8d988a');
    R(c, bx + 14, by - 10, 16, 3, '#57754a');
    R(c, bx + 34, by - 8, 10, 2, '#4b6339');
    R(c, bx - 2, by, 62, 3, '#3a443a');
  }

  // 3. Carved patrol marker stones beside the west-bank trail (obstacle 2178,512 34x26)
  {
    const mx = 2178, my = 538;
    R(c, mx - 2, my - 2, 40, 6, '#1d221a88');
    for (const [ax, ah, aw] of [[mx, 22, 10], [mx + 12, 15, 8], [mx + 22, 26, 11]] as [number, number, number][]) {
      R(c, ax, my - ah, aw, ah, '#3f4a3d');
      R(c, ax + 1, my - ah + 1, aw - 2, ah - 2, '#6d7a6b');
      R(c, ax + 1, my - ah + 1, aw - 4, 2, '#95a293');
      R(c, ax + 3, my - ah + 6, 3, 6, '#4a5548');
      R(c, ax + 1, my - 4, aw - 2, 2, '#557a42');
    }
    R(c, mx + 5, my - 16, 2, 1, '#e8dfc0');
    R(c, mx + 5, my - 13, 3, 1, '#e8dfc0');
  }

  // 4. Mossy boulder on the far bank of the trail (obstacle 2598,726 52x28)
  {
    const bx = 2598, by = 754;
    R(c, bx - 3, by - 4, 58, 8, '#1d221a88');
    poly(c, [[bx, by], [bx + 5, by - 14], [bx + 18, by - 22], [bx + 36, by - 20], [bx + 48, by - 10], [bx + 50, by]], '#48534a');
    poly(c, [[bx + 5, by - 2], [bx + 10, by - 13], [bx + 20, by - 18], [bx + 34, by - 16], [bx + 44, by - 7], [bx + 44, by - 2]], '#687567');
    R(c, bx + 10, by - 16, 12, 3, '#8b9789');
    R(c, bx + 28, by - 17, 9, 2, '#8b9789');
    R(c, bx + 8, by - 10, 20, 4, '#587a41');
    R(c, bx + 12, by - 10, 9, 2, '#6f9450');
    R(c, bx + 32, by - 6, 8, 2, '#4f6c3b');
    R(c, bx, by, 52, 3, '#364036');
  }
}

/** Southern Conservation Bridge, Fire-Tower Cairns & TMA Gambut Piezometers (ZERO flat blobs cutting roads!). */
function drawSanctuaryLandmarks(c: CanvasRenderingContext2D) {
  // 1. Dressed River-Stone Foundation Plinth, Kayu Ulin Veranda Steps & Boundary Cairns for Menara Pantau Suaka (2438..2530, 142..196)
  {
    const x0 = 2438, x1 = 2530;
    R(c, x0 - 8, 192, x1 - x0 + 16, 12, '#0f191158');
    // Paved quarry-stone tower pad (y=146..196) + front dressed masonry retaining wall
    R(c, x0 - 2, 146, x1 - x0 + 4, 50, '#5d5749');
    R(c, x0, 148, x1 - x0, 40, '#787160');
    for (let py = 152; py < 186; py += 9) {
      for (let px = x0 + 3 + ((py % 18 === 0) ? 0 : 6); px < x1 - 10; px += 14) {
        R(c, px, py, 11, 6, (px + py) % 2 ? '#8f8774' : '#9e9580');
        R(c, px + 1, py, 9, 2, '#beb59f');
      }
    }
    R(c, x0 - 4, 186, x1 - x0 + 8, 11, '#6b6555');
    for (let sx = x0 - 2; sx < x1 + 2; sx += 15) {
      R(c, sx, 187, 13, 8, ((sx / 15) | 0) % 2 ? '#948c79' : '#a89f8b');
      R(c, sx + 1, 187, 11, 2, '#cbc2ac');
    }
    // Central 3-tier kayu ulin & river-stone steps descending smoothly onto the cobblestone forecourt (y=196..244)
    R(c, 2464, 190, 40, 13, '#5c5547');
    R(c, 2466, 189, 36, 4, '#b8925b'); R(c, 2466, 189, 36, 1, '#e3c48e');
    R(c, 2465, 194, 38, 4, '#a67f4b'); R(c, 2465, 194, 38, 1, '#d6b27a');
    R(c, 2464, 199, 40, 4, '#9a917d'); R(c, 2466, 199, 36, 1, '#c9c0ac');
    plant(c, x0 - 8, 194); plant(c, x1 + 4, 194);
  }
  for (const [cx, cy] of [[2416, 202], [2552, 202]] as [number, number][]) {
    R(c, cx - 4, cy, 9, 5, '#596157'); R(c, cx - 3, cy - 3, 7, 4, '#7d877a');
    R(c, cx - 2, cy - 5, 5, 3, '#a8b3a3'); R(c, cx - 1, cy - 6, 3, 2, '#d95826');
  }

  // 2. Southern Kayu Ulin Conservation Footbridge & Cobblestone Approach Aprons (x=2256..2344, y=724..760)
  //    Seats directly over Spline #8 & Spline #5 with hand-laid stone transitions & zero road seam!
  {
    const BX0 = 2256, BX1 = 2344, BY0 = 724, BY1 = 760;
    // Cobblestone road-to-bridge approach aprons on west & east banks
    for (const ax of [BX0 - 28, BX1 + 8]) {
      for (let cy = BY0 + 5; cy <= BY1 - 9; cy += 7) {
        for (let cx = ax; cx < ax + 18; cx += 9) {
          R(c, cx, cy + 1, 7, 4, '#5c4b34');
          R(c, cx, cy, 7, 3, (cx + cy) % 2 ? '#b89f76' : '#a68d65');
          R(c, cx + 1, cy, 4, 1, '#dfd0b0');
        }
      }
    }
    R(c, BX0 - 12, BY0 - 1, 12, BY1 - BY0 + 4, '#665b49');
    R(c, BX0 - 10, BY0 + 1, 8, BY1 - BY0, '#8f826b');
    R(c, BX1, BY0 - 1, 12, BY1 - BY0 + 4, '#665b49');
    R(c, BX1 + 2, BY0 + 1, 8, BY1 - BY0, '#8f826b');
    R(c, BX0 - 2, BY1, BX1 - BX0 + 4, 10, '#0d1d1fcc');
    for (const px of [2270, 2298, 2324]) {
      R(c, px, BY1 - 2, 6, 18, '#2b1f14');
      R(c, px, BY1 - 2, 2, 18, '#6b4f33');
      R(c, px - 2, BY1 + 14, 10, 2, '#629e99');
    }
    R(c, BX0, BY0 + 2, BX1 - BX0, BY1 - BY0 - 2, '#3d2c1d');
    for (let px = BX0; px < BX1; px += 7) {
      const sh = ((px / 7) | 0) % 3;
      R(c, px, BY0 + 2, 6, BY1 - BY0 - 4, sh === 0 ? '#ad8652' : sh === 1 ? '#9e7745' : '#b8915c');
      R(c, px, BY0 + 2, 2, BY1 - BY0 - 4, '#cfa974');
      R(c, px + 5, BY0 + 2, 1, BY1 - BY0 - 4, '#573d26');
      R(c, px + 2, BY0 + 5, 2, 2, '#3b2919');
      R(c, px + 2, BY1 - 7, 2, 2, '#3b2919');
    }
    R(c, BX0 - 6, BY0, BX1 - BX0 + 12, 3, '#6e4e30'); R(c, BX0 - 6, BY0, BX1 - BX0 + 12, 1, '#d4b27a');
    R(c, BX0 - 6, BY1 - 3, BX1 - BX0 + 12, 3, '#6e4e30'); R(c, BX0 - 6, BY1 - 3, BX1 - BX0 + 12, 1, '#d4b27a');
    for (const [px, py] of [[BX0 - 6, BY0 - 3], [BX1 + 1, BY0 - 3], [BX0 - 6, BY1 - 4], [BX1 + 1, BY1 - 4]] as [number, number][]) {
      R(c, px, py, 6, 7, '#543b24'); R(c, px, py, 6, 2, '#d6b47e');
    }
    // Warm brass sanctuary bridge lantern at center-north rail
    R(c, 2299, BY0 - 20, 3, 18, '#7d5b38');
    R(c, 2297, BY0 - 25, 7, 6, '#f2cf7e');
    R(c, 2298, BY0 - 24, 3, 3, '#fff6c8');
  }

  // 3. Authentic TMA Gambut Groundwater Piezometer Stations beside Eastern Rim & River Pier!
  for (const [px, py] of [[2614, 386], [2212, 282]] as [number, number][]) {
    R(c, px - 4, py + 2, 14, 3, '#141a1488');
    R(c, px, py - 24, 4, 26, '#cfd9d5'); R(c, px, py - 24, 2, 26, '#ffffff');
    R(c, px - 1, py - 26, 6, 3, '#2f7a58');
    R(c, px + 6, py - 22, 3, 7, '#34a853');
    R(c, px + 6, py - 15, 3, 6, '#f2b938');
    R(c, px + 6, py - 9, 3, 6, '#d94532');
    R(c, px + 6, py - 3, 2, 6, '#5c4228');
  }
}

/* ---------- Balai Jaga Suaka Gambut (Left Sanctuary Entrance Ranger & Conservation Hall) ---------- */
function balaiJagaSuaka(c: CanvasRenderingContext2D) {
  const x0 = 1976, x1 = 2096, yRoof = 158, yEave = 196;
  // Ground shadow & raised Kalimantan river-stone + ironwood stilt plinth (obstacle 1974..2098, 204..294)
  R(c, x0 - 10, 290, x1 - x0 + 20, 12, '#0f191158');
  R(c, x0 - 4, 282, x1 - x0 + 8, 12, '#6f6959');
  for (let sx = x0 - 2; sx < x1 + 2; sx += 15) {
    R(c, sx, 283, 13, 8, ((sx / 15) | 0) % 2 ? '#918976' : '#a49b87');
    R(c, sx + 1, 283, 11, 2, '#c8bfa8');
  }
  // Sturdy ulin stilt piers along plinth front + central timber veranda steps onto cobblestone forecourt (y=294..350)
  for (const px of [x0 + 6, x0 + 34, x1 - 38, x1 - 10]) {
    R(c, px, 276, 5, 16, '#4a321d'); R(c, px, 276, 2, 16, '#8f653c');
  }
  R(c, 2016, 286, 40, 12, '#5c5547');
  R(c, 2018, 285, 36, 4, '#b8925b'); R(c, 2018, 285, 36, 1, '#e3c48e');
  R(c, 2017, 290, 38, 4, '#a67f4b'); R(c, 2017, 290, 38, 1, '#d6b27a');
  R(c, 2016, 295, 40, 4, '#9a917d'); R(c, 2018, 295, 36, 1, '#c9c0ac');

  // Steep Kalimantan sirap shingle hipped roof + carved Dayak green-and-gold gable framing 'BALAI SUAKA' sign (2036, 196)
  shingles(c, x0 - 12, yRoof + 6, x1 + 12, yEave, '#4f3524', '#362116', '#82573b');
  ridge(c, x0 + 12, x1 - 12, yRoof - 1, '#42291c');
  // Carved Kalimantan hornbill/fern ridge finials
  R(c, x0 + 10, yRoof - 6, 4, 6, '#e6be78'); R(c, x1 - 14, yRoof - 6, 4, 6, '#e6be78');
  poly(c, [[2000, yEave + 2], [2036, yRoof + 6], [2072, yEave + 2]], '#264a35');
  poly(c, [[2004, yEave + 2], [2036, yRoof + 10], [2068, yEave + 2]], '#35694b');
  R(c, 2002, yEave, 68, 3, '#dfc07c');

  // Emerald & gold Kehutanan / Conservation frieze across the eaves
  R(c, x0 - 8, yEave + 1, x1 - x0 + 16, 5, '#2b6344');
  R(c, x0 - 8, yEave + 6, x1 - x0 + 16, 3, '#f2ebd9');
  R(c, x0 - 8, yEave + 9, x1 - x0 + 16, 3, '#bd9348');

  // Warm, sunlit ulin timber ranger pavilion interior (x=1980..2092, y=208..282)
  R(c, x0 + 4, 208, x1 - x0 - 8, 74, '#3b2b1d');
  plankWall(c, x0 + 6, 210, x1 - x0 - 12, 50, '#6e5035', '#4a3421', '#916c49');
  R(c, x0 + 6, 256, x1 - x0 - 12, 3, '#bd945a');
  R(c, x0 + 6, 259, x1 - x0 - 12, 23, '#4c3622');
  // Warm ceiling lantern glow
  R(c, 2018, 210, 36, 3, '#fff6cc'); R(c, 2010, 213, 52, 6, '#ffeaa026');

  // Left Bay: Borneo Peatland Hydrology & Sanctuary Trail Map
  R(c, 1986, 216, 38, 28, '#332315'); R(c, 1988, 218, 34, 24, '#ebe0c5');
  R(c, 1990, 222, 16, 16, '#5c9452'); R(c, 2007, 220, 4, 19, '#39858c'); // Suaka river on map!
  R(c, 2012, 223, 8, 14, '#73ab5e'); R(c, 1995, 229, 22, 2, '#c99b59'); // sanctuary figure-8 loop!
  // Ranger wide-brim campaign hats & binoculars on pegs
  for (const hx of [1989, 2004]) {
    R(c, hx, 247, 10, 4, '#6e5835'); R(c, hx + 2, 245, 6, 3, '#94784a');
    R(c, hx + 2, 253, 6, 6, '#2d474a');
  }

  // Center Duty Desk with Green Conservation Runner, Logbook & VHF Field Radio
  R(c, 2016, 258, 40, 22, '#5c3f24'); R(c, 2014, 256, 44, 4, '#ab814e'); R(c, 2014, 256, 44, 1, '#dfc088');
  R(c, 2024, 260, 24, 14, '#2c6947'); R(c, 2024, 272, 24, 2, '#f0c862');
  R(c, 2020, 251, 10, 5, '#f5eedc'); R(c, 2042, 248, 7, 8, '#364240'); R(c, 2045, 242, 1, 6, '#aeb8b4');

  // Right Bay: TMA Gambut Telemetry Display & Dipterocarp Herbarium Board
  R(c, 2054, 216, 32, 26, '#2b3833'); R(c, 2056, 218, 28, 22, '#1f332d');
  R(c, 2059, 222, 22, 4, '#5be09b'); R(c, 2059, 229, 16, 3, '#8cf0be'); R(c, 2059, 235, 19, 2, '#f2cf6b');

  // Front carved kayu ulin corner columns & open veranda balustrade flanking central steps
  for (const cx of [x0 + 2, x1 - 7]) {
    R(c, cx, 208, 5, 74, '#543921'); R(c, cx, 208, 2, 74, '#9c7144');
  }
  for (const [bx, bw] of [[x0 + 7, 32], [x1 - 39, 32]] as [number, number][]) {
    R(c, bx, 266, bw, 3, '#b88f58'); R(c, bx, 266, bw, 1, '#e3c38c');
    for (let sx = bx + 3; sx < bx + bw - 2; sx += 6) R(c, sx, 269, 2, 12, '#7d5834');
  }
  // Potted Kalimantan ferns flanking the front steps
  plant(c, x0 - 8, 288); plant(c, x1 + 4, 288);
  weatherBuilding(c, x0 - 6, yRoof + 8, x1 - x0 + 12, 34, 31);
}

/* ---------- Stasiun Riset & Konservasi Gambut (East Sanctuary Research Lodge) ---------- */
function stasiunRisetGambut(c: CanvasRenderingContext2D) {
  const x0 = 2418, x1 = 2540, yRoof = 516, yEave = 554;
  // Ground shadow & raised dressed river-stone plinth (obstacle 2416..2542, 560..648)
  R(c, x0 - 10, 644, x1 - x0 + 22, 12, '#0f191158');
  R(c, x0 - 4, 636, x1 - x0 + 8, 12, '#6f6959');
  for (let sx = x0 - 2; sx < x1 + 2; sx += 15) {
    R(c, sx, 637, 13, 8, ((sx / 15) | 0) % 2 ? '#948c79' : '#a89f8b');
    R(c, sx + 1, 637, 11, 2, '#cbc2ac');
  }
  // Central ulin veranda steps leading directly onto the cobblestone forecourt (y=648..708)
  R(c, 2460, 640, 40, 12, '#5c5547');
  R(c, 2462, 639, 36, 4, '#b8925b'); R(c, 2462, 639, 36, 1, '#e3c48e');
  R(c, 2461, 644, 38, 4, '#a67f4b'); R(c, 2461, 644, 38, 1, '#d6b27a');
  R(c, 2460, 649, 40, 4, '#9a917d'); R(c, 2462, 649, 36, 1, '#c9c0ac');

  // Off-grid weather anemometer mast & roof solar panel on the research lodge
  R(c, x1 - 18, yRoof - 22, 2, 26, '#8d9995'); R(c, x1 - 23, yRoof - 18, 12, 2, '#bfd0ca');
  R(c, x1 - 24, yRoof - 20, 3, 3, '#e8f2ef'); R(c, x1 - 11, yRoof - 20, 3, 3, '#e8f2ef');

  // Hipped sirap shingle roof + teal-emerald ecology pediment framing 'STASIUN RISET' sign (2480, 552)
  shingles(c, x0 - 12, yRoof + 6, x1 + 12, yEave, '#543826', '#382317', '#875b3d');
  ridge(c, x0 + 12, x1 - 12, yRoof - 1, '#452b1d');
  // Clean off-grid solar collector panel on east roof slope
  poly(c, [[x1 - 44, yRoof + 12], [x1 - 14, yRoof + 12], [x1 - 8, yRoof + 26], [x1 - 38, yRoof + 26]], '#243d52');
  poly(c, [[x1 - 42, yRoof + 14], [x1 - 16, yRoof + 14], [x1 - 11, yRoof + 24], [x1 - 37, yRoof + 24]], '#39688a');
  R(c, x1 - 28, yRoof + 14, 1, 10, '#8cc4e0');
  poly(c, [[2444, yEave + 2], [2480, yRoof + 6], [2516, yEave + 2]], '#234a3f');
  poly(c, [[2448, yEave + 2], [2480, yRoof + 10], [2512, yEave + 2]], '#31695a');
  R(c, 2446, yEave, 68, 3, '#dfc07c');

  // Ecology Frieze Banner
  R(c, x0 - 8, yEave + 1, x1 - x0 + 16, 5, '#285e52');
  R(c, x0 - 8, yEave + 6, x1 - x0 + 16, 3, '#f2eee0');
  R(c, x0 - 8, yEave + 9, x1 - x0 + 16, 3, '#4f6b3c');

  // Brightly-lit timber ecology lab & seedling pavilion interior (x=2422..2536, y=566..636)
  R(c, x0 + 4, 566, x1 - x0 - 8, 70, '#3b2b1d');
  plankWall(c, x0 + 6, 568, x1 - x0 - 12, 46, '#705236', '#4a3421', '#946e4b');
  R(c, x0 + 6, 612, x1 - x0 - 12, 3, '#bd945a');
  R(c, x0 + 6, 615, x1 - x0 - 12, 21, '#4c3622');
  R(c, 2460, 568, 40, 3, '#fff7d4'); R(c, 2450, 571, 60, 6, '#ffeaa026');

  // Left Bay: Illuminated Peat-Core Sample Cylinders & Soil Moisture Analyzer
  R(c, 2428, 576, 34, 24, '#362516'); R(c, 2430, 578, 30, 20, '#e8dec6');
  for (const [cx, col] of [[2433, '#5c9e8f'], [2441, '#4c8779'], [2449, '#73b89b']] as [number, string][]) {
    R(c, cx, 581, 5, 15, col); R(c, cx + 1, 588, 3, 7, '#4a3320'); R(c, cx, 580, 5, 2, '#d8e6e2');
  }
  // Center Workbench: Brass Microscope, Field Notebook & Native Ramin Sapling Tray
  R(c, 2460, 612, 40, 22, '#5c3f24'); R(c, 2458, 610, 44, 4, '#ab814e'); R(c, 2458, 610, 44, 1, '#dfc088');
  R(c, 2466, 602, 5, 8, '#d9be74'); R(c, 2465, 608, 7, 2, '#6b532c'); // brass microscope
  R(c, 2478, 605, 16, 5, '#6b4a2b'); // seedling tray
  for (const sx of [2480, 2485, 2490]) { R(c, sx, 600, 3, 5, '#4da34d'); R(c, sx + 1, 598, 2, 3, '#87db6e'); }

  // Right Bay: Botanical Rafflesia & Dipterocarp Poster + Rainwater Collector Barrel outside East Eave
  R(c, 2502, 575, 28, 26, '#362516'); R(c, 2504, 577, 24, 22, '#f2ead4');
  R(c, 2512, 582, 8, 8, '#c94332'); R(c, 2514, 584, 4, 4, '#f5cf76'); R(c, 2507, 593, 18, 3, '#4f8547');

  // Front columns, balustrade & rainwater barrel tucked neatly beside east wall
  for (const cx of [x0 + 2, x1 - 7]) {
    R(c, cx, 566, 5, 70, '#543921'); R(c, cx, 566, 2, 70, '#9c7144');
  }
  for (const [bx, bw] of [[x0 + 7, 34], [x1 - 41, 34]] as [number, number][]) {
    R(c, bx, 622, bw, 3, '#b88f58'); R(c, bx, 622, bw, 1, '#e3c38c');
    for (let sx = bx + 3; sx < bx + bw - 2; sx += 6) R(c, sx, 625, 2, 11, '#7d5834');
  }
  R(c, x1 + 2, 616, 16, 24, '#365863'); R(c, x1 + 2, 616, 16, 3, '#82bac9'); R(c, x1 + 4, 620, 4, 16, '#5f99a8');
  plant(c, x0 - 8, 642);
  weatherBuilding(c, x0 - 6, yRoof + 8, x1 - x0 + 12, 34, 43);
}

/* ---------- Paviliun Syahbandar Dermaga (Grand Nusantara Maritime Harbor Hall & Lighthouse Cupola) ---------- */
function paviliunDermagaNusantara(c: CanvasRenderingContext2D) {
  const x0 = 256, x1 = 368, yRoof = 894, yEave = 934;
  // Ground shadow, coastal coral-andesite masonry plinth & brass mooring rings (obstacle 256..368, 938..1006)
  R(c, x0 - 12, 1002, x1 - x0 + 24, 12, '#101c1e54');
  R(c, x0 - 5, 992, x1 - x0 + 10, 13, '#635d50');
  for (let sx = x0 - 3; sx < x1 + 3; sx += 14) {
    R(c, sx, 993, 12, 9, ((sx / 14) | 0) % 2 ? '#968e7e' : '#aca391');
    R(c, sx + 1, 993, 10, 2, '#d8cfbd');
  }
  // 3-tier carved ulin & coastal sandstone steps onto the cobblestone harbor courtyard (y=1002..1048)
  R(c, 292, 996, 40, 12, '#544e42');
  R(c, 294, 995, 36, 4, '#c49b60'); R(c, 294, 995, 36, 1, '#ebd09a');
  R(c, 293, 1000, 38, 4, '#ab834c'); R(c, 293, 1000, 38, 1, '#dfc089');
  R(c, 292, 1004, 40, 4, '#9c9382'); R(c, 294, 1004, 36, 1, '#d4cbb8');

  // Upper Balinese-Nusantara 2-tier Tumpang Harbor Lighthouse Cupola & Maritime Signal Mast!
  R(c, 296, yRoof - 16, 32, 16, '#234a5e');
  R(c, 298, yRoof - 14, 28, 12, '#2d637d');
  // Sunlit lighthouse lantern gallery windows (live beacon sweeps in pixelRenderer!)
  for (const lx of [301, 309, 317]) {
    R(c, lx, yRoof - 12, 6, 8, '#ffdf85');
    R(c, lx + 1, yRoof - 11, 4, 5, '#fff9d6');
  }
  poly(c, [[290, yRoof - 15], [312, yRoof - 27], [334, yRoof - 15]], '#78422b');
  poly(c, [[294, yRoof - 15], [312, yRoof - 24], [330, yRoof - 15]], '#a85f40');
  R(c, 291, yRoof - 16, 42, 2, '#ebd08a');
  R(c, 311, yRoof - 33, 2, 7, '#f0cc75'); R(c, 310, yRoof - 35, 4, 3, '#fff3b8'); // golden kemuncak spire!
  // Nautical signal yardarm mast on west gable
  R(c, x0 + 12, yRoof - 24, 2, 26, '#b8c4c0'); R(c, x0 + 5, yRoof - 18, 16, 2, '#dce6e2');

  // Main Nusantara terracotta-sirap hipped roof + carved sea-blue & gold pediment framing 'SYAHBANDAR' sign (312, 932)
  shingles(c, x0 - 12, yRoof + 5, x1 + 12, yEave, '#78422b', '#4f291a', '#ad6545');
  ridge(c, x0 + 10, x1 - 10, yRoof - 1, '#59301e');
  R(c, x0 + 6, yRoof - 4, 3, 5, '#ebd694'); R(c, x1 - 9, yRoof - 4, 3, 5, '#ebd694');
  poly(c, [[276, yEave + 2], [312, yRoof + 5], [348, yEave + 2]], '#1d465c');
  poly(c, [[280, yEave + 2], [312, yRoof + 9], [344, yEave + 2]], '#2b6785');
  R(c, 278, yEave, 68, 3, '#ebd086');

  // Maritime Turquoise, Ivory & Gold Carved Frieze + Striped Coastal Shade Valance
  R(c, x0 - 8, yEave + 1, x1 - x0 + 16, 4, '#245e78');
  R(c, x0 - 8, yEave + 5, x1 - x0 + 16, 3, '#f5efe0');
  R(c, x0 - 8, yEave + 8, x1 - x0 + 16, 2, '#d4a650');
  for (let ax = x0 - 4; ax < x1 + 2; ax += 8) {
    R(c, ax, yEave + 10, 4, 3, '#c9432e');
    R(c, ax + 4, yEave + 10, 4, 3, '#f7f1e1');
  }

  // Sunlit coastal pavilion interior: Illuminated Kalimantan-to-Bali Sea Chart, Departure Board, Ticket Counter & Lifebuoy!
  R(c, x0 + 4, 946, x1 - x0 - 8, 47, '#38281a');
  plankWall(c, x0 + 6, 948, x1 - x0 - 12, 31, '#78593c', '#523a24', '#9e7853');
  R(c, x0 + 6, 977, x1 - x0 - 12, 3, '#c49a5e');
  R(c, x0 + 6, 980, x1 - x0 - 12, 13, '#4f3823');
  R(c, 294, 947, 36, 2, '#fff7d1'); // warm ceiling lamp bar

  // Left Bay: Framed Kalimantan-to-Bali Sea Chart + 'BALI' Departure Schedule Board
  R(c, 265, 951, 28, 20, '#264252'); R(c, 267, 953, 24, 16, '#5cb4c4');
  R(c, 269, 954, 9, 6, '#5c9952'); R(c, 281, 962, 8, 5, '#68a658');
  R(c, 276, 959, 7, 2, '#fff3b8');

  // Center Ticket Counter: Maritime Runner, Ticket Ledger, Brass Ship-Bell & Model Sailboat
  R(c, 292, 973, 40, 20, '#5e4024'); R(c, 290, 971, 44, 4, '#bd9158'); R(c, 290, 971, 44, 1, '#ebd09a');
  R(c, 299, 975, 26, 12, '#235c75'); R(c, 299, 985, 26, 2, '#f0c862');
  R(c, 302, 965, 9, 6, '#f7f0dc'); R(c, 316, 964, 5, 6, '#ebd694'); // ledger & brass bell

  // Right Bay: Orange/White Harbor Lifebuoy + Iron Ship Anchor Emblem
  R(c, 338, 952, 14, 14, '#d95330'); R(c, 341, 955, 8, 8, '#78593c');
  R(c, 343, 952, 4, 2, '#f7f3e8'); R(c, 343, 964, 4, 2, '#f7f3e8');
  R(c, 338, 957, 2, 4, '#f7f3e8'); R(c, 350, 957, 2, 4, '#f7f3e8');

  // Front carved kayu ulin columns, open harbor veranda balustrade, coiled hawser & potted coastal palms/ferns!
  for (const cx of [x0 + 2, x1 - 7]) {
    R(c, cx, 946, 5, 47, '#543921'); R(c, cx, 946, 2, 47, '#9c7144');
  }
  for (const [bx, bw] of [[x0 + 7, 27], [x1 - 34, 27]] as [number, number][]) {
    R(c, bx, 980, bw, 3, '#bd935a'); R(c, bx, 980, bw, 1, '#ebd09a');
    for (let sx = bx + 3; sx < bx + bw - 2; sx += 5) R(c, sx, 983, 2, 9, '#7d5834');
  }
  // Coiled hemp mooring rope & brass harbor bollard on east plinth + flanking potted tropical plants
  R(c, x1 - 16, 990, 9, 5, '#cfb98a'); R(c, x1 - 14, 989, 5, 2, '#e8d7ae');
  plant(c, x0 - 9, 998); plant(c, x1 + 4, 998);
  weatherBuilding(c, x0 - 6, yRoof + 6, x1 - x0 + 12, 26, 57);
}

/** Eastern Suaka Gambut stream: tea-dark peat water, curved sandspit estuary & seamless Java Sea delta. */
function drawSuakaGambutStream(c: CanvasRenderingContext2D) {
  const SY0 = 124, SY_PLUME = 1196;
  const bayer4 = [
    [0, 8, 2, 10],
    [12, 4, 14, 6],
    [3, 11, 1, 9],
    [15, 7, 13, 5],
  ];
  const outerRamp = ['#203e3e', '#244b4b', '#2b5d5d', '#347474', '#3f8f8e', '#4da9a8', '#58bdb9', '#62c7c0', '#4eb8b6', '#41adae', '#359ca3', '#2b8d99'];
  const midRamp   = ['#1a3436', '#1e4042', '#245153', '#2c6768', '#358081', '#419b9b', '#4db1ae', '#55beb9', '#46b0af', '#3ea6a8', '#31959d', '#2b8d99'];
  const deepRamp  = ['#142a2d', '#183538', '#1d4548', '#24585b', '#2c7073', '#368a8c', '#3fa1a2', '#47b0ae', '#3da5a6', '#389ea2', '#2e9099', '#2b8d99'];
  const sampleRamp = (ramp: string[], u: number, x: number, y: number) => {
    const clamped = Math.max(0, Math.min(0.999, u));
    const scaled = clamped * (ramp.length - 1);
    const idx = Math.floor(scaled);
    const frac = scaled - idx;
    const dither = (bayer4[(y >> 1) & 3][(x >> 1) & 3] + 0.5) / 16;
    return ramp[Math.min(ramp.length - 1, idx + (frac > dither ? 1 : 0))];
  };

  // 1. Cascading Northern Limestone Headwater Waterfall (Mata Air Suaka, y=82..132)
  drawPixelBlob(c, 2300, 124, 46, 22, '#475d35');
  drawPixelBlob(c, 2300, 124, 38, 17, '#21484a');
  drawPixelBlob(c, 2300, 124, 26, 12, '#2d686b');
  R(c, 2266, 86, 68, 28, '#3f4c44');
  R(c, 2270, 84, 60, 12, '#5d6b61'); R(c, 2272, 84, 56, 3, '#8a998c');
  R(c, 2262, 98, 22, 16, '#4f5d53'); R(c, 2264, 98, 18, 3, '#7e8f80');
  R(c, 2316, 98, 22, 16, '#4f5d53'); R(c, 2318, 98, 18, 3, '#7e8f80');
  R(c, 2266, 84, 16, 4, '#567d3e'); R(c, 2318, 84, 16, 4, '#567d3e');
  R(c, 2286, 88, 28, 28, '#3a848a');
  R(c, 2290, 88, 8, 28, '#7adbd6'); R(c, 2303, 90, 7, 26, '#7adbd6');
  R(c, 2292, 88, 4, 26, '#e6fffc'); R(c, 2284, 114, 32, 4, '#d8faf6');

  // 2. Seamless Bayer-Dithered River -> Flared Golden Sandspit Estuary -> Rounded Offshore Plume (y=124..1196)!
  const bankOuterRamp = ['#475d35', '#5b7040', '#76864d', '#989c60', '#b8ab76', '#cfbda0', '#dfd0a5', '#d4c194'];
  const bankLipRamp   = ['#6d5839', '#7d6846', '#917c56', '#a8926a', '#bca57c', '#c7b186', '#b59f72', '#a89266'];

  for (let y = SY0; y < SY_PLUME; y += 2) {
    const [rx0, rx1] = suakaStreamSpan(y);
    let x0 = rx0, x1 = rx1;
    if (y > 1114) {
      const pU = (y - 1114) / (SY_PLUME - 1114);
      const shrink = Math.round(pU * pU * 52);
      const wave = Math.round(Math.sin(y * 0.09) * 3);
      x0 = rx0 + shrink + wave;
      x1 = rx1 - shrink + wave;
    }
    const w = x1 - x0;
    if (w <= 6) continue;

    if (y < 1112) {
      const bU = y < 952 ? 0 : Math.min(1, (y - 952) / 146);
      const spitExtra = y > 1010 ? Math.round(Math.sin(((y - 1010) / 102) * Math.PI) * 14) : 0;
      const bCol = sampleRamp(bankOuterRamp, bU, x0, y);
      const lCol = sampleRamp(bankLipRamp, bU, x0 + 4, y);
      R(c, x0 - 11 - spitExtra, y, w + 22 + spitExtra * 2, 2, bCol);
      R(c, x0 - 5 - (spitExtra >> 1), y, w + 10 + spitExtra, 2, lCol);
    }

    let wU = 0;
    if (y >= 840 && y <= 1112) {
      wU = ((y - 840) / (1112 - 840)) * 0.64;
    } else if (y > 1112) {
      wU = 0.64 + ((y - 1112) / (SY_PLUME - 1112)) * 0.36;
    }

    for (let px = x0; px < x1; px += 4) {
      const bw = Math.min(4, x1 - px);
      const distEdge = Math.min(px - x0, x1 - px);
      const depthT = Math.min(1, distEdge / Math.max(12, w * 0.34));
      const ramp = depthT < 0.36 ? outerRamp : depthT < 0.72 ? midRamp : deepRamp;
      R(c, px, y, bw, 2, sampleRamp(ramp, wU, px, y));
    }

    if (y < 996) {
      const shW = y < 950 ? 3 : Math.max(1, Math.round((1 - (y - 950) / 46) * 3));
      const shCol = y < 964 ? '#12262a' : '#244d4e';
      R(c, x0, y, shW, 2, shCol);
      R(c, x1 - shW, y, shW, 2, shCol);
    }
  }

  // Curved coastal surf-lip wrap curling smoothly into West & East river-mouth sandspits
  for (let i = 0; i < 14; i++) {
    const u = i / 13;
    const wy = Math.round(1111 - Math.sin(u * Math.PI * 0.85) * 9);
    const lx = 2218 + i * 3;
    const rx = 2382 - i * 3;
    R(c, lx, wy, 4, 3, u < 0.7 ? '#dcf7f4' : '#9eeae3');
    R(c, rx, wy, 4, 3, u < 0.7 ? '#dcf7f4' : '#9eeae3');
    R(c, lx, wy - 4, 4, 4, '#b59f72');
    R(c, rx, wy - 4, 4, 4, '#b59f72');
  }
  drawPixelBlob(c, 2248, 1126, 20, 6, '#72d4cd');
  drawPixelBlob(c, 2352, 1126, 20, 6, '#72d4cd');
  drawPixelBlob(c, 2300, 1148, 34, 8, '#4eb8b6');

  for (let y = SY0 + 8; y < 948; y += 12) {
    const [sx0, sx1] = suakaStreamSpan(y);
    const jl = hash(y, 71) * 6, jr = hash(y, 73) * 6;
    drawPixelBlob(c, sx0 - 14 - jl, y, 11 + jl * 0.6, 5, '#475d35');
    drawPixelBlob(c, sx1 + 14 + jr, y, 11 + jr * 0.6, 5, '#475d35');
    if (y % 24 === 8) {
      R(c, sx0 - 18 - Math.round(jl), y, 2, 5, '#6f8a45');
      R(c, sx1 + 16 + Math.round(jr), y + 1, 2, 5, '#6f8a45');
    }
  }

  for (let y = SY0 + 14; y < 1146; y += 14) {
    if ((y > 324 && y < 382) || (y > 718 && y < 766)) continue;
    const [sx0, sx1] = suakaStreamSpan(y);
    const frac = 0.2 + hash(y, 151) * 0.6;
    const lane = Math.round(sx0 + (sx1 - sx0) * frac);
    const len = 10 + Math.round(hash(y, 157) * 16);
    const col = y > 1060 ? '#8ae6e0' : y > 920 ? '#5ec2be' : (y % 28 === 0 ? '#38635f' : '#294b48');
    R(c, lane, y, 2, len, col);
  }

  for (const [lx, ly, bl] of [[2286, 196, false], [2314, 244, true], [2292, 470, false], [2314, 588, true], [2284, 836, true]] as [number, number, boolean][]) {
    R(c, lx - 5, ly - 3, 11, 6, '#477842'); R(c, lx - 3, ly - 2, 6, 3, '#6aa158');
    if (bl) R(c, lx - 1, ly - 4, 3, 3, '#f2aec2');
  }
  drawPitcherPlant(c, 2258, 412);
  drawPitcherPlant(c, 2342, 618);
  for (const [bx, by] of [[2276, 516], [2324, 646], [2316, 266], [2248, 1024], [2352, 1032]] as [number, number][]) {
    R(c, bx - 6, by - 4, 13, 7, '#4a5a52');
    R(c, bx - 4, by - 5, 8, 3, '#7c8c80');
    R(c, bx - 7, by + 3, 15, 2, by > 960 ? '#7adbd4' : '#2f4c48');
  }

  // 5. Repaired Kayu Ulin River Scooping Pier (SUAKA_DOCK: x=2218..2288, y=281..314)
  //    Connected south directly to Spline #8's northern trailhead (2231, 344) via a timber approach ramp,
  //    and cantilevering 18px east over live STREAM water (SX0=2270..2288) on submerged ironwood pilings!
  {
    // 5a. Graded sandy trail apron + horizontal-sleeper timber approach ramp (x=2219..2243, y=312..346)
    for (let ay = 340; ay <= 350; ay += 3) {
      R(c, 2219, ay, 24, 4, ay % 6 === 0 ? '#a4885a' : '#8f7448');
    }
    R(c, 2218, 312, 26, 31, '#3d2c1d');
    for (let ry = 313; ry < 342; ry += 6) {
      R(c, 2220, ry, 22, 5, ((ry / 6) | 0) % 2 === 0 ? '#9e7745' : '#ad8652');
      R(c, 2220, ry, 22, 2, '#cfa974');
      R(c, 2222, ry + 2, 1, 1, '#3b2919');
      R(c, 2239, ry + 2, 1, 1, '#3b2919');
    }
    R(c, 2218, 312, 3, 30, '#6e4e30'); R(c, 2218, 312, 1, 30, '#d4b27a');
    R(c, 2241, 312, 3, 30, '#6e4e30'); R(c, 2241, 312, 1, 30, '#d4b27a');

    // 5b. Dressed river-stone bank abutment seating the pier into the peat bank lip (x=2260..2272)
    R(c, 2260, 279, 12, 37, '#665b49');
    R(c, 2262, 281, 8, 33, '#8f826b');

    // 5c. Deep water shadow & submerged ironwood pilings standing in STREAM (x=2281) + bank posts
    const DX0 = 2218, DX1 = 2288, DY0 = 281, DY1 = 314;
    R(c, 2266, DY1, DX1 - 2264, 10, '#0d1d1fcc');
    for (const px of [2222, 2252, 2281]) {
      const inWater = px >= 2270;
      const ph = inWater ? 18 : 11;
      R(c, px, DY1 - 2, 6, ph, '#2b1f14');
      R(c, px, DY1 - 2, 2, ph, '#6b4f33');
      if (inWater) {
        R(c, px - 2, DY1 + 13, 10, 2, '#69aba6');
        R(c, px - 1, DY1 + 15, 8, 2, '#214245');
      } else {
        R(c, px - 1, DY1 + 8, 8, 2, '#3f2d1c');
      }
    }

    // 5d. Full kayu ulin pier deck cantilevering cleanly out over the open water (x=2218..2288)
    R(c, DX0, DY0 + 2, DX1 - DX0, DY1 - DY0 - 2, '#3d2c1d');
    for (let px = DX0; px < DX1; px += 7) {
      const sh = ((px / 7) | 0) % 3;
      R(c, px, DY0 + 2, 6, DY1 - DY0 - 4, sh === 0 ? '#a67f4b' : sh === 1 ? '#b58d57' : '#9e7745');
      R(c, px, DY0 + 2, 2, DY1 - DY0 - 4, '#cfa974');
      R(c, px + 5, DY0 + 2, 1, DY1 - DY0 - 4, '#573d26');
      R(c, px + 2, DY0 + 5, 2, 2, '#3b2919');
      R(c, px + 2, DY1 - 7, 2, 2, '#3b2919');
    }
    // North curb (full span) + south curb (leaving 2220..2242 open for the approach ramp!)
    R(c, DX0, DY0, DX1 - DX0, 3, '#6e4e30'); R(c, DX0, DY0, DX1 - DX0, 1, '#d4b27a');
    R(c, 2243, DY1 - 3, DX1 - 2243, 3, '#6e4e30'); R(c, 2243, DY1 - 3, DX1 - 2243, 1, '#d4b27a');
    // Pierhead cross-beam & 4 corner bollards with brass caps (leaving east water edge open for scooping!)
    R(c, DX1 - 3, DY0 + 2, 3, DY1 - DY0 - 4, '#6e4e30'); R(c, DX1 - 3, DY0 + 2, 1, DY1 - DY0 - 4, '#d4b27a');
    for (const [px, py] of [[DX0, DY0 - 3], [DX1 - 6, DY0 - 3], [2243, DY1 - 4], [DX1 - 6, DY1 - 4]] as [number, number][]) {
      R(c, px, py, 6, 7, '#543b24'); R(c, px, py, 6, 2, '#d6b47e');
    }
    // Coiled haul rope & wooden water pail neatly tucked by the north-west bollard
    R(c, 2226, DY0 + 4, 9, 5, '#d2be8e'); R(c, 2228, DY0 + 5, 5, 3, '#968258');
    R(c, 2238, DY0 + 2, 9, 9, '#8a6a3f'); R(c, 2238, DY0 + 1, 9, 2, '#c9a86c');
    R(c, 2239, DY0 + 5, 7, 1, '#5c4526');
  }

  // 6. Kayu ulin patrol bridge: deck y=330..376, x=2258..2342, matching the Sekat Bakar crossing style
  const BX0 = 2258, BX1 = 2342, BY0 = 330, BY1 = 376;
  // stone/timber abutments seating the deck into both banks
  R(c, BX0 - 14, BY0 - 2, 14, BY1 - BY0 + 6, '#665b49');
  R(c, BX0 - 12, BY0, 10, BY1 - BY0 + 2, '#8f826b');
  R(c, BX1, BY0 - 2, 14, BY1 - BY0 + 6, '#665b49');
  R(c, BX1 + 2, BY0, 10, BY1 - BY0 + 2, '#8f826b');
  // deep shadow cast onto the water directly under the deck
  R(c, BX0 - 4, BY1 + 2, BX1 - BX0 + 8, 12, '#0d1d1fcc');
  // support piles standing in the channel
  for (const px of [2268, 2298, 2326]) {
    R(c, px, BY1 - 2, 6, 26, '#2b1f14');
    R(c, px, BY1 - 2, 2, 26, '#6b4f33');
    R(c, px - 1, BY1 + 22, 8, 3, '#12262a');
  }
  // under-deck stringers + planks running across the channel
  R(c, BX0, BY0 + 2, BX1 - BX0, BY1 - BY0 - 2, '#3d2c1d');
  for (let bx = BX0; bx < BX1; bx += 7) {
    const sh = ((bx / 7) | 0) % 3;
    R(c, bx, BY0 + 2, 6, BY1 - BY0 - 4, sh === 0 ? '#ad8652' : sh === 1 ? '#9e7745' : '#b8915c');
    R(c, bx, BY0 + 2, 2, BY1 - BY0 - 4, '#cfa974');
    R(c, bx + 5, BY0 + 2, 1, BY1 - BY0 - 4, '#6b4a2b');
    R(c, bx + 2, BY0 + 6, 2, 2, '#3b2919');
    R(c, bx + 2, BY1 - 8, 2, 2, '#3b2919');
  }
  // worn sandy aprons grading the forest trail onto the deck
  for (let ax = 0; ax < 22; ax += 3) {
    const wob = Math.round(hash(ax, 71) * 3);
    R(c, BX0 - 36 + ax, BY0 + 3 + wob, 4, BY1 - BY0 - 8, ax % 6 === 0 ? '#a4885a' : '#8f7448');
    R(c, BX1 + ax - 2, BY0 + 3 + (wob % 2), 4, BY1 - BY0 - 8, ax % 6 === 0 ? '#a4885a' : '#8f7448');
  }
  // low timber side curbs, matching the canal bridge, with corner bollards
  for (const [rx, rw] of [[BX0 - 10, 30], [BX1 - 20, 30]] as [number, number][]) {
    R(c, rx, BY0, rw, 4, '#6e4e30'); R(c, rx, BY0, rw, 1, '#d4b27a');
    R(c, rx, BY1 - 4, rw, 4, '#6e4e30'); R(c, rx, BY1 - 4, rw, 1, '#d4b27a');
  }
  for (const [px, py] of [[BX0 - 10, BY0 - 3], [BX1 + 4, BY0 - 3], [BX0 - 10, BY1 - 4], [BX1 + 4, BY1 - 4]] as [number, number][]) {
    R(c, px, py, 6, 7, '#543b24'); R(c, px, py, 6, 2, '#d6b47e');
  }
  // brass number plate on the near curb
  R(c, BX0 + 26, BY0 + 1, 9, 2, '#b9903f'); R(c, BX0 + 28, BY0 + 1, 5, 1, '#f0d78d');

  // 7. Shallow gravel bar and swirl lines where the channel narrows under the deck
  drawPixelBlob(c, 2300, 396, 20, 5, '#2f4f4c');
  R(c, 2276, 404, 14, 2, '#7fb0a8'); R(c, 2312, 410, 12, 2, '#5d8c86');
  R(c, 2288, 420, 8, 2, '#47726c');
}

function forestBackdrop(c: CanvasRenderingContext2D) {
  const FW = VILLAGE_SIZE.width, FS = 1042;
  // 1. Feathered mossy meadow-to-rainforest transition (#647b49 -> #4e673a -> #3b512e)
  const outerEdge = [
    [926, 0], [FW, 0], [FW, FS], [956, FS],
    [918, 936], [944, 858], [924, 780], [948, 700],
    [922, 614], [942, 528], [918, 444], [950, 368],
    [962, 316], [934, 256], [914, 182], [932, 108], [912, 44],
  ];
  poly(c, outerEdge, '#4e673a');
  for (let y = 56; y < FS - 18; y += 18) {
    const jx = 918 + Math.floor(hash(y, 13) * 32);
    drawPixelBlob(c, jx, y, 14 + (y % 7), 7, '#587241');
  }

  // 2. Deeper shaded rainforest understory (#3b512e) + Ancient Eastern Dipterocarp Sanctuary (#314626)
  const midWood = [
    [964, 0], [FW, 0], [FW, FS - 8], [992, FS - 8],
    [958, 920], [982, 838], [966, 745], [986, 654],
    [956, 575], [976, 495], [954, 420], [984, 348],
    [990, 305], [966, 238], [950, 160], [970, 85],
  ];
  poly(c, midWood, '#3b512e');

  const deepSanctuary = [
    [1520, 64], [1984, 64], [2016, 210], [1998, 352], [2032, 498],
    [2006, 640], [2040, 776], [2010, 906], [1538, FS - 26],
    [1504, 860], [1542, 740], [1496, 620], [1534, 500],
    [1498, 380], [1536, 260], [1506, 150],
  ];
  poly(c, deepSanctuary, '#324727');

  // 2b. Eastern Suaka Gambut sanctuary: a sun-dappled, fern-floored grove past the old forest rim
  const suakaGrove = [
    [1996, 52], [FW, 52], [FW, FS - 8], [2004, FS - 8],
    [2032, 902], [2008, 790], [2044, 672], [2012, 548],
    [2046, 424], [2014, 300], [2040, 176], [2012, 92],
  ];
  poly(c, suakaGrove, '#3a4f2c');
  const suakaHeart = [
    [2132, 96], [FW, 84], [FW, FS - 36], [2148, FS - 32],
    [2116, 862], [2152, 726], [2120, 590], [2154, 452],
    [2122, 316], [2150, 196],
  ];
  poly(c, suakaHeart, '#43582f');

  // 3. Two Rich Kalimantan Peatland (Tanah Gambut) Basins flanking the Sekat Bakar Canal
  // West Peat Basin
  poly(c, [
    [994, 150], [1120, 134], [1268, 146], [1332, 198],
    [1336, 380], [1330, 628], [1298, 748], [1164, 768],
    [1028, 738], [984, 640], [996, 510], [980, 410], [1000, 320], [984, 230],
  ], '#4a412d');
  poly(c, [
    [1020, 178], [1148, 164], [1282, 184], [1312, 340],
    [1306, 610], [1258, 714], [1120, 728], [1018, 684], [1008, 440], [1018, 280],
  ], '#3f3524');

  // East Deep-Forest Peat Basin
  poly(c, [
    [1436, 156], [1588, 138], [1754, 152], [1866, 206],
    [1884, 380], [1876, 590], [1844, 768], [1710, 826],
    [1536, 818], [1444, 744], [1432, 590], [1434, 370],
  ], '#483e2b');
  poly(c, [
    [1468, 188], [1620, 168], [1786, 192], [1846, 356],
    [1838, 608], [1790, 748], [1648, 786], [1492, 756], [1462, 560], [1464, 340],
  ], '#3c3222');

  // 4. Dappled canopy sun-flecks & mossy peat hummocks across the full 1020x1020 forest floor
  for (let i = 0; i < 135; i++) {
    const mx = 944 + hash(i, 17) * (FW - 986), my = 86 + hash(i, 29) * 868;
    if (mx > 1334 && mx < 1430 && my > 384 && my < 632) continue;
    const rx = 10 + Math.floor(hash(i, 31) * 17), ry = 5 + Math.floor(hash(i, 37) * 8);
    const col = mx < 1012 ? '#546e3d' : (i % 5 === 0 ? '#5d7741' : i % 2 === 0 ? '#465a32' : '#4d422e');
    drawPixelBlob(c, mx, my, rx, ry, col);
  }

  // Keep leaf litter, ferns and kindling swept off the unified spline trail network
  const trailCells = new Set<number>();
  for (const rib of UNIFIED_PATH_RIBBONS) {
    if (!rib.forest) continue;
    for (const [tx, ty] of sampleSplinePoints(rib.points, 5)) {
      const rx = Math.ceil(rib.halfWidth) + 5;
      for (let dx = -rx; dx <= rx; dx += 6) {
        for (let dy = -12; dy <= 12; dy += 6) {
          trailCells.add(((Math.round(tx) + dx) >> 3) * 8192 + ((Math.round(ty) + dy) >> 3));
        }
      }
    }
  }
  const onTrail = (x: number, y: number) => trailCells.has((Math.round(x) >> 3) * 8192 + (Math.round(y) >> 3));

  // 5c. Natural dry-peat depressions & sun-cracked kindling beds beneath every Karhutla hotspot
  INITIAL_FIRE_HOTSPOTS.forEach((fh, idx) => {
    const hx = fh.x, hy = fh.y;
    drawPixelBlob(c, hx, hy + 1, 38, 17, '#4d3e29');
    drawPixelBlob(c, hx - 6, hy + 2, 28, 13, '#3b2e1e');
    drawPixelBlob(c, hx + 5, hy, 29, 13, '#382b1c');
    drawPixelBlob(c, hx, hy + 1, 24, 11, '#2f2317');
    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * Math.PI * 2 + idx * 0.7;
      const rx = Math.round(hx + Math.cos(a) * (22 + (k % 3) * 5));
      const ry = Math.round(hy + Math.sin(a) * (9 + (k % 2) * 3));
      R(c, rx - 2, ry, 5 + (k % 3), 1, k % 2 === 0 ? '#695336' : '#241a11');
      if (k % 3 === 0) R(c, rx, ry - 1, 3, 2, '#7d6340');
    }
  });

  // 6. Tannin-rich peat swamp pools (rawa gambut) with lily pads, reeds & Borneo pitcher plants!
  const peatPools: [number, number, number, number][] = [
    [1074, 248, 32, 14], [1188, 434, 36, 15], [1052, 774, 38, 15],
    [1276, 658, 34, 14], [1548, 294, 38, 16], [1632, 528, 42, 16],
    [1464, 838, 36, 15], [1812, 438, 38, 16], [1748, 796, 40, 16],
    [2050, 190, 34, 14], [2160, 660, 36, 15], [2424, 470, 38, 16],
    [2516, 704, 36, 15], [2372, 152, 32, 13],
  ];
  peatPools.forEach(([wx, wy, ww, wh], idx) => {
    drawPixelBlob(c, wx + ww / 2, wy + wh / 2, ww * 0.58, wh * 0.62, '#2b2419');
    drawPixelBlob(c, wx + ww / 2, wy + wh / 2, ww * 0.50, wh * 0.50, '#254245');
    drawPixelBlob(c, wx + ww / 2, wy + wh / 2 - 1, ww * 0.34, wh * 0.32, '#386164');
    R(c, wx + 8, wy + 4, 7, 2, '#7ab0b0');
    R(c, wx + ww - 11, wy + wh - 6, 5, 3, '#588242');
    R(c, wx + ww - 10, wy + wh - 6, 3, 1, '#7ea85b');
    if (idx % 2 === 0) drawPitcherPlant(c, wx - 4, wy + wh - 2);
  });

  // Rich forest floor leaf-litter, fallen dipterocarp winged seeds, ferns & wild ginger blooms
  for (let i = 0; i < 540; i++) {
    const x = 938 + hash(i, 61) * (FW - 976), y = 80 + hash(i, 67) * 886;
    if (x > 1336 && x < 1428 && y > 388 && y < 626) continue;
    if (onTrail(x, y)) continue;
    const t = hash(i, 71);
    R(c, x, y, 3 + t * 8, 2, t > 0.76 ? '#705c3c' : t > 0.42 ? '#342c1f' : '#4f6537');
  }
  for (let i = 0; i < 64; i++) {
    const fx = Math.round(942 + hash(i, 83) * (FW - 984));
    const fy = Math.round(92 + hash(i, 89) * 862);
    if (fx > 1332 && fx < 1434 && fy > 382 && fy < 632) continue;
    if (onTrail(fx, fy)) continue;
    drawForestFern(c, fx, fy, fx > 1480 && i % 3 === 0 ? 2 : 1);
    if (i % 4 === 0) {
      // Scarlet Kalimantan torch-ginger (kecombrang) or golden forest orchid!
      const orchid = i % 8 === 0;
      R(c, fx + 5, fy - 4, 2, 3, orchid ? '#d99b26' : '#d44b38');
      R(c, fx + 5, fy - 5, 2, 1, orchid ? '#fff2a6' : '#ff9c6b');
    }
  }

  // Mossy nurse logs with shelf fungi, glowing amber toadstools, buttress stumps & boulders
  const nurseLogs: [number, number][] = [
    [1002, 622], [1174, 636], [1282, 224], [1132, 488], [1302, 344],
    [1462, 336], [1602, 232], [1694, 494], [1586, 612], [1828, 348],
    [1688, 768], [1834, 712], [2052, 236], [2168, 566], [2412, 396],
    [2552, 640], [2238, 812],
  ];
  nurseLogs.forEach(([lx, ly], idx) => {
    R(c, lx - 2, ly + 8, 40, 4, '#18140f66');
    R(c, lx - 1, ly - 1, 37, 11, '#291e14');
    R(c, lx, ly, 35, 9, '#4e3b27');
    R(c, lx, ly, 35, 3, '#785c3d');
    R(c, lx - 2, ly - 1, 5, 11, '#8d6c45'); R(c, lx - 1, ly + 1, 3, 7, '#cfaea0');
    R(c, lx + 7, ly - 1, 10, 3, '#537a3b'); R(c, lx + 21, ly, 7, 2, '#699149');
    R(c, lx + 15, ly + 4, 4, 2, '#d9843b'); R(c, lx + 16, ly + 4, 2, 1, '#f7c97e');
    if (idx % 2 === 0) drawToadstools(c, lx + 30, ly + 7, idx % 4 === 0);
  });

  for (const [sx, sy] of [
    [1012, 292], [1178, 536], [1268, 594], [1114, 796],
    [1478, 628], [1614, 466], [1742, 354], [1846, 562],
    [2064, 470], [2528, 340], [2430, 806],
  ] as [number, number][]) {
    R(c, sx - 3, sy + 8, 20, 3, '#1e191388');
    R(c, sx, sy, 14, 10, '#362b21'); R(c, sx + 2, sy - 2, 10, 4, '#594634');
    R(c, sx + 3, sy - 1, 7, 2, '#997e5f');
    R(c, sx - 2, sy + 7, 4, 3, '#4b3a2b'); R(c, sx + 12, sy + 7, 4, 3, '#4b3a2b');
  }

  for (const [rx, ry] of [
    [1042, 296], [1198, 520], [1256, 738], [978, 424],
    [1494, 298], [1668, 282], [1578, 798], [1828, 628],
  ] as [number, number][]) {
    R(c, rx, ry + 8, 18, 3, '#1f241f88');
    R(c, rx, ry, 16, 10, '#555e57'); R(c, rx + 1, ry - 2, 13, 10, '#717b72');
    R(c, rx + 3, ry - 3, 8, 3, '#9ba69b'); R(c, rx + 1, ry + 5, 7, 4, '#4f753d');
  }

  // 7. Multi-Depth Kalimantan Dipterocarp Rainforest Panorama along North (y < 68), East (x > 1924) & Southeast Rim!
  R(c, 0, 0, FW, 54, '#1b2e24');
  for (let x = -20; x < FW + 20; x += 34) {
    const r = 20 + Math.floor(hash(x, 11) * 12);
    drawPixelBlob(c, x + 14, 24 + Math.floor(hash(x, 15) * 8), r, Math.round(r * 0.72), '#243c2e');
  }
  R(c, 0, 44, FW, 18, '#233824');
  for (let x = 14; x < FW - 10; x += 29) {
    const tx = x + Math.floor(hash(x, 41) * 9);
    const base = 58 + Math.floor(hash(x, 43) * 11);
    R(c, tx - 5, base + 2, 14, 3, '#1a281988');
    poly(c, [[tx - 4, base + 3], [tx - 2, 36], [tx + 3, 36], [tx + 6, base + 3]], '#3b2b1e');
    R(c, tx - 1, 38, 2, base - 36, '#614630');
    if (x % 58 === 14) {
      R(c, tx + 9, 38, 1, 18, '#36542f');
      R(c, tx + 8, 46, 2, 4, '#567d44');
    }
  }
  for (let x = -12; x < FW + 16; x += 26) {
    const r = 17 + Math.floor(hash(x, 19) * 11);
    const cy = 34 + Math.floor(hash(x, 23) * 14);
    drawRainforestCrown(c, x + 10, cy, r, x > 880 || x % 52 === 14);
  }

  // Lush Far-Eastern rainforest border wall (x > FW-56) down to the coastal mangrove headland (y <= 1054)
  R(c, FW - 56, 28, 56, FS - 18, '#182e1f');
  for (let row = 0; row < 3; row++) {
    const baseX = FW - 46 + row * 15;
    for (let y = 18 + row * 9; y < FS + 8; y += 19 + ((row * 5 + y) % 7)) {
      const r = 14 + Math.floor(hash(y, 31 + row * 4) * 12);
      const cx = baseX + Math.round((hash(y, 37 + row * 4) - 0.5) * 14);
      const cy = y + Math.round(hash(y, 41 + row * 4) * 13);
      drawRainforestCrown(c, cx, cy, r, (y + row * 3) % 38 < 19);
    }
  }
  // Southeastern Forest-to-Coast Mangrove Bluff (x >= 1036, leaving x < 1036 open onto the Golden Beach & Harbor!)
  R(c, 1044, FS - 26, FW - 1044, 24, '#1e3322');
  for (let x = 1038; x < FW; x += 28) {
    if (x > 2258 && x < 2342) continue; // leave tidal river mouth open!
    const r = 15 + Math.floor(hash(x, 53) * 8);
    drawRainforestCrown(c, x + 8, FS - 10 + Math.round(Math.sin(x * 0.02) * 5), r, x % 56 < 28);
  }
  // Western Village Hedgerow down to the coastal dune headland (y <= 1036)
  R(c, 0, 38, 20, 994, '#1e3322');
  for (let y = 52; y < 1032; y += 30) {
    const r = 14 + Math.floor(hash(y, 71) * 7);
    drawRainforestCrown(c, 6 + Math.floor(hash(y, 73) * 4), y + 6, r, y % 60 < 30);
  }
}

/* ---------- village decoration ---------- */
function bambooFence(c: CanvasRenderingContext2D, x: number, y: number, len: number) {
  R(c, x, y + 12, len, 3, '#00000026');
  R(c, x, y - 2, len, 3, '#8d6a42'); R(c, x, y + 7, len, 3, '#7d5c37');
  for (let i = 0; i <= len; i += 11) {
    const h = 20 + ((i / 11) % 3) * 3;
    R(c, x + i, y - h + 12, 5, h, '#a9834f');
    R(c, x + i, y - h + 12, 2, h, '#c9a46c');
    R(c, x + i + 4, y - h + 12, 1, h, '#6d4f30');
    R(c, x + i, y - h + 12, 5, 2, '#d8b57c');
    for (let k = 4; k < h; k += 7) R(c, x + i, y - h + 12 + k, 5, 1, '#7d5c37');
  }
}
function villageWell(c: CanvasRenderingContext2D, x: number, y: number) {
  R(c, x - 22, y + 6, 46, 8, '#00000030');
  R(c, x - 20, y - 10, 40, 18, '#6d736c');
  R(c, x - 18, y - 12, 36, 5, '#8b918a');
  R(c, x - 15, y - 9, 30, 8, '#26332f');
  R(c, x - 13, y - 7, 26, 5, '#1d3a3e');
  for (let i = 0; i < 6; i++) { R(c, x - 19 + i * 7, y - 2, 6, 5, i % 2 ? '#5f6560' : '#787e77'); R(c, x - 19 + i * 7, y - 2, 6, 1, '#9aa09a'); }
  R(c, x - 20, y + 6, 40, 3, '#454a45');
  R(c, x - 17, y - 40, 5, 32, '#7d5c39'); R(c, x - 17, y - 40, 2, 32, '#a9834f');
  R(c, x + 12, y - 40, 5, 32, '#6b4d2e'); R(c, x + 12, y - 40, 2, 32, '#8d6a42');
  R(c, x - 22, y - 46, 44, 7, '#8a4a33'); R(c, x - 22, y - 46, 44, 2, '#b8704c');
  R(c, x - 16, y - 51, 32, 6, '#7d4630'); R(c, x - 16, y - 51, 32, 2, '#a8603f');
  for (let i = 0; i < 6; i++) R(c, x - 20 + i * 7, y - 41, 5, 2, '#5d2f20');
  R(c, x - 15, y - 30, 30, 4, '#8d6a42'); R(c, x - 15, y - 30, 30, 1, '#c9a46c');
  R(c, x + 15, y - 32, 3, 8, '#6d4f30'); R(c, x + 17, y - 34, 5, 3, '#a9834f');
  R(c, x - 1, y - 26, 2, 14, '#c9b48c');
  R(c, x - 5, y - 13, 10, 9, '#4a6f7a'); R(c, x - 5, y - 13, 10, 2, '#7fa8b3');
  R(c, x - 4, y - 11, 3, 6, '#6d94a0');
}
function laundryLine(c: CanvasRenderingContext2D, x0: number, x1: number, y: number) {
  R(c, x0, y - 26, 4, 30, '#7d5c39'); R(c, x0, y - 26, 2, 30, '#a9834f');
  R(c, x1, y - 26, 4, 30, '#7d5c39'); R(c, x1, y - 26, 2, 30, '#a9834f');
  R(c, x0 - 2, y + 3, 8, 3, '#00000026'); R(c, x1 - 2, y + 3, 8, 3, '#00000026');
  const span = x1 - x0;
  for (let i = 0; i <= span; i += 2) {
    const sag = Math.round(Math.sin((i / span) * Math.PI) * 5);
    R(c, x0 + i, y - 23 + sag, 2, 1, '#cbb98d');
  }
  const cloths: [number, number, number, string, string][] = [
    [0.18, 16, 20, '#c9483a', '#e8836a'], [0.38, 13, 24, '#e7d4a5', '#f6ecd0'],
    [0.58, 18, 17, '#4f7d55', '#72a06c'], [0.78, 12, 21, '#6d7fa8', '#9aa8c4'],
  ];
  for (const [u, w, h, col, lit] of cloths) {
    const cx = Math.round(x0 + u * span - w / 2);
    const cy = y - 22 + Math.round(Math.sin(u * Math.PI) * 5);
    R(c, cx + 1, y + 2, w - 2, 3, '#0000001f');
    R(c, cx, cy, w, h, col);
    R(c, cx, cy, w, 2, lit);
    R(c, cx + 2, cy + 2, 3, h - 4, lit);
    R(c, cx + w - 3, cy + 3, 2, h - 4, '#00000022');
    R(c, cx + 2, cy - 2, 2, 3, '#c9a46c'); R(c, cx + w - 4, cy - 2, 2, 3, '#c9a46c');
  }
}
function handCart(c: CanvasRenderingContext2D, x: number, y: number) {
  R(c, x - 24, y + 10, 52, 6, '#0000002b');
  R(c, x + 20, y - 4, 18, 3, '#7d5c39'); R(c, x + 20, y + 3, 18, 3, '#6b4d2e');
  R(c, x + 36, y - 5, 3, 12, '#8d6a42');
  R(c, x - 20, y - 12, 42, 16, '#96714a');
  R(c, x - 20, y - 12, 42, 2, '#c9a46c');
  for (let xx = x - 16; xx < x + 20; xx += 8) R(c, xx, y - 10, 2, 13, '#6d4f30');
  R(c, x - 20, y + 2, 42, 3, '#5d4129');
  const wx = x - 2, wy = y + 6;
  R(c, wx - 9, wy - 9, 18, 18, '#4a3524');
  R(c, wx - 7, wy - 7, 14, 14, '#6b4d2e');
  R(c, wx - 5, wy - 5, 10, 10, '#647b49');
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI;
    for (let k = -6; k <= 6; k++) R(c, wx + Math.round(Math.cos(a) * k), wy + Math.round(Math.sin(a) * k), 2, 2, '#8d6a42');
  }
  R(c, wx - 3, wy - 3, 6, 6, '#a9834f'); R(c, wx - 1, wy - 1, 2, 2, '#4a3524');
  R(c, x - 16, y - 20, 20, 9, '#cbb98d'); R(c, x - 16, y - 20, 20, 2, '#e0d2ac');
  R(c, x - 2, y - 18, 16, 7, '#b8a678'); R(c, x - 2, y - 18, 16, 2, '#d8c89a');
}
function chickenCoop(c: CanvasRenderingContext2D, x: number, y: number) {
  R(c, x - 24, y + 6, 50, 7, '#00000030');
  for (const sx of [x - 20, x + 16]) { R(c, sx, y - 6, 5, 14, '#6b4d2e'); R(c, sx, y - 6, 2, 14, '#8d6a42'); }
  R(c, x - 22, y - 30, 44, 26, '#a9834f');
  for (let yy = y - 28; yy < y - 5; yy += 6) { R(c, x - 22, yy, 44, 4, '#96714a'); R(c, x - 22, yy + 4, 44, 2, '#6d4f30'); }
  R(c, x - 22, y - 30, 44, 2, '#c9a46c');
  R(c, x - 7, y - 20, 14, 16, '#241d17');
  R(c, x - 9, y - 4, 18, 4, '#8d6a42');
  R(c, x - 11, y, 22, 4, '#7d5c37'); R(c, x - 11, y, 22, 1, '#a9834f');
  R(c, x + 10, y - 24, 10, 9, '#7d5c37'); R(c, x + 11, y - 23, 8, 7, '#3a2f26');
  R(c, x + 12, y - 20, 6, 3, '#cbb98d');
  R(c, x - 26, y - 38, 52, 9, '#8a4a33'); R(c, x - 26, y - 38, 52, 2, '#b8704c');
  for (let i = 0; i < 7; i++) R(c, x - 24 + i * 7, y - 31, 5, 2, '#5d2f20');
  R(c, x - 20, y - 43, 40, 6, '#7d4630'); R(c, x - 20, y - 43, 40, 2, '#a8603f');
  for (let i = 0; i < 9; i++) R(c, x - 26 + i * 6, y + 6 + (i % 3) * 3, 2, 2, '#d8b57c');
}
function bicycle(c: CanvasRenderingContext2D, x: number, y: number) {
  const wheel = (wx: number) => {
    R(c, wx - 9, y - 9, 18, 18, '#2b2622');
    R(c, wx - 7, y - 7, 14, 14, '#4a4438');
    R(c, wx - 5, y - 5, 10, 10, '#6d736c');
    for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI; for (let k = -5; k <= 5; k++) R(c, wx + Math.round(Math.cos(a) * k), y + Math.round(Math.sin(a) * k), 1, 1, '#9aa09a'); }
    R(c, wx - 2, y - 2, 4, 4, '#8b918a');
  };
  R(c, x - 20, y + 8, 42, 5, '#00000030');
  wheel(x - 12); wheel(x + 12);
  R(c, x - 12, y - 2, 24, 3, '#a8442f');
  R(c, x - 4, y - 14, 3, 14, '#a8442f');
  R(c, x - 12, y - 12, 12, 3, '#c25a3d');
  R(c, x + 8, y - 16, 3, 16, '#8d8f86');
  R(c, x + 3, y - 18, 12, 3, '#4a4438');
  R(c, x - 8, y - 17, 9, 4, '#3d2f24');
  R(c, x - 2, y - 6, 5, 5, '#6d736c');
}
function pottedRow(c: CanvasRenderingContext2D, x: number, y: number, n: number) {
  for (let i = 0; i < n; i++) {
    const px = x + i * 22;
    R(c, px - 8, y + 8, 17, 4, '#00000026');
    R(c, px - 7, y - 2, 14, 12, '#a8603f');
    R(c, px - 8, y - 4, 16, 4, '#c2764c');
    R(c, px - 6, y, 3, 9, '#c98a5e');
    R(c, px - 7, y + 8, 14, 2, '#6d3a24');
    const g = i % 3;
    if (g === 0) { R(c, px - 1, y - 16, 2, 13, '#4f7a3c'); R(c, px - 7, y - 14, 6, 4, '#6b9a48'); R(c, px + 1, y - 18, 6, 4, '#6b9a48'); R(c, px - 2, y - 21, 4, 4, '#86ad58'); }
    else if (g === 1) { R(c, px - 1, y - 13, 2, 10, '#4f7a3c'); for (let k = 0; k < 3; k++) { R(c, px - 6 + k * 5, y - 17 - (k % 2) * 3, 4, 4, k % 2 ? '#e8836a' : '#f1d36e'); R(c, px - 5 + k * 5, y - 16 - (k % 2) * 3, 2, 2, '#fff0c0'); } }
    else { for (let k = 0; k < 5; k++) R(c, px - 6 + k * 3, y - 12 - (k % 2) * 5, 2, 10 + (k % 2) * 5, k % 2 ? '#5d8a4a' : '#7aa856'); }
  }
}
function weatherBuilding(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, seed: number) {
  for (let i = 0; i < 8; i++) {
    const sx = x + 4 + Math.floor(hash(i, seed) * (w - 8));
    const len = 6 + Math.floor(hash(i, seed + 3) * 16);
    R(c, sx, y, 1, len, '#00000014');
  }
  for (let i = 0; i < 10; i++) {
    const mx = x + Math.floor(hash(i, seed + 7) * w);
    const my = y + h - 2 - Math.floor(hash(i, seed + 11) * 5);
    R(c, mx, my, 2 + Math.floor(hash(i, seed + 13) * 4), 2, i % 2 ? '#5d7a44' : '#7a9a52');
  }
}

/* ---------- Danau Rantau: Kalimantan Lake, Lotus Shallows, Jukung & Ulin Jetty ---------- */
function drawDanauRantau(c: CanvasRenderingContext2D) {
  const bankOuter = [
    [196, 510], [636, 510], [644, 520], [672, 524], [688, 546],
    [690, 736], [662, 766], [618, 780], [220, 780], [184, 766],
    [167, 738], [167, 554], [182, 526],
  ];
  const sandBank = [
    [202, 516], [630, 516], [630, 526], [665, 526], [665, 546],
    [681, 546], [681, 733], [655, 733], [655, 761], [614, 761],
    [614, 774], [225, 774], [225, 762], [190, 762], [190, 735],
    [173, 735], [173, 557], [188, 557], [188, 530], [202, 530],
  ];
  // Grassy embankment lip -> warm river sand -> pebble wet-sand rim
  poly(c, bankOuter, '#536d3c');
  poly(c, sandBank, '#ccb982');
  poly(c, sandBank.map(([x, y]) => [x + (x < 426 ? 5 : -5), y + (y < 640 ? 5 : -5)]), '#b09b68');

  // 5-tier organic tropical lake depth contours (exact WATER bounds 202..650 x 549..734 preserved!)
  poly(c, sandBank.map(([x, y]) => [x + (x < 426 ? 9 : -9), y + (y < 640 ? 9 : -9)]), '#75b9b0');
  R(c, 202, 549, 448, 185, '#549a9c');
  poly(c, [[214, 556], [638, 556], [646, 574], [644, 716], [622, 728], [226, 728], [206, 714], [206, 572]], '#468a8f');
  poly(c, [[232, 570], [618, 570], [628, 596], [624, 698], [596, 714], [250, 714], [224, 694], [224, 594]], '#3b7b82');
  poly(c, [[262, 590], [588, 590], [598, 618], [590, 682], [556, 696], [286, 696], [254, 678], [254, 616]], '#316a73');

  // Shoreline foam lace & subtle subsurface caustic ribbons
  for (let x = 212; x < 636; x += 14) {
    if (x > 400 && x < 484) continue;
    R(c, x, 550 + (x % 3), 9, 2, '#a8e0d8');
    R(c, x + 2, 730 - (x % 3), 8, 2, '#8ecac4');
  }
  for (let i = 0; i < 65; i++) {
    const wx = 212 + hash(i, 8) * 420, wy = 560 + hash(i, 9) * 162;
    if (wx > 346 && wx < 406 && wy < 654) continue; // keep piling ripple measurement zone crystal clean
    R(c, wx, wy, 8 + hash(i, 2) * 12, 2, i % 2 ? '#5ca6a670' : '#29596260');
  }

  // Smooth river boulders & pebbles tucked along the sandy banks
  for (const [bx, by, s] of [[194, 540, 1.1], [238, 524, 0.85], [646, 536, 1.0], [664, 642, 0.9], [200, 748, 1.05], [626, 756, 0.95]] as [number, number, number][]) {
    const w = Math.round(16 * s), h = Math.round(10 * s);
    R(c, bx - 1, by + h - 1, w + 2, 3, '#3b352655');
    R(c, bx, by, w, h, '#636b66'); R(c, bx + 2, by - 2, w - 4, h, '#7d8680');
    R(c, bx + 3, by - 2, Math.max(4, w - 8), 3, '#a4ada6');
  }

  // Detailed floating lotus pads (teratai) with V-notches & blooming pink/cream lotus flowers
  for (const [lx, ly, bloom] of [[254, 604, true], [292, 688, false], [336, 712, true], [534, 616, false], [602, 594, true], [548, 704, false]] as [number, number, boolean][]) {
    R(c, lx - 9, ly + 2, 20, 11, '#234c5270');
    R(c, lx - 8, ly - 3, 18, 12, '#3d703e');
    R(c, lx - 6, ly - 5, 14, 15, '#4f8849');
    R(c, lx - 4, ly - 4, 9, 5, '#6ca359');
    R(c, lx + 5, ly - 1, 5, 3, '#3b7b82'); // lily pad notch
    if (bloom) {
      R(c, lx - 3, ly - 6, 7, 5, '#e890a8');
      R(c, lx - 2, ly - 8, 5, 5, '#f8bfd0');
      R(c, lx - 1, ly - 6, 3, 2, '#fbe078');
    }
  }

  // Lush shoreline cattail reeds (typha) with seed spikes
  for (const [rx, ry] of [[162, 612], [684, 592], [210, 784], [648, 756], [174, 702], [674, 706]] as [number, number][]) {
    for (let i = 0; i < 7; i++) {
      const sx = rx + i * 4, h = 20 + (i % 3) * 7;
      R(c, sx, ry - h, 2, h, i % 2 ? '#476b3d' : '#5b8249');
      if (i % 2 === 1) {
        R(c, sx - 1, ry - h - 5, 3, 6, '#6b4629');
        R(c, sx, ry - h - 7, 1, 3, '#a89f68');
      }
    }
  }

  // Traditional Kalimantan Jukung canoe moored near southeast bank (with pointed bow/stern & wooden paddle)
  {
    const jx = 556, jy = 666;
    // Water reflection & hull shadow
    poly(c, [[jx - 10, jy + 10], [jx + 64, jy + 10], [jx + 52, jy + 19], [jx + 2, jy + 19]], '#22474f');
    // Pointed wooden canoe hull
    poly(c, [[jx - 10, jy + 5], [jx + 4, jy], [jx + 50, jy], [jx + 64, jy + 5], [jx + 52, jy + 13], [jx + 2, jy + 13]], '#785030');
    // Kalimantan painted gunwale trim (red-ochre & gold stripe)
    R(c, jx + 2, jy + 1, 50, 2, '#d9a84e');
    R(c, jx, jy + 3, 54, 2, '#b8432e');
    // Canoe interior hollow + 3 cross thwarts (seats)
    R(c, jx + 6, jy + 4, 42, 5, '#3d2818');
    for (const tx of [jx + 13, jx + 26, jx + 39]) R(c, tx, jy + 3, 4, 6, '#b58952');
    // Upturned carved bow & stern finials
    R(c, jx - 11, jy + 2, 5, 4, '#9c6e42'); R(c, jx + 60, jy + 2, 5, 4, '#9c6e42');
    // Wooden paddle (pengayuh) resting diagonally across hull
    R(c, jx + 14, jy + 5, 26, 2, '#d6b278'); R(c, jx + 38, jy + 4, 9, 4, '#c49a5c');
    // Mooring post & rope
    R(c, jx + 68, jy - 4, 4, 16, '#5c4026'); R(c, jx + 68, jy - 4, 4, 2, '#b58952');
    R(c, jx + 62, jy + 2, 7, 2, '#cbb98d');
  }

  // Kayu Ulin Jetty / Dermaga (exact PIER bounds 405..479 x 504..634 preserved!)
  // Stone abutment where road meets pier
  R(c, 401, 500, 82, 10, '#6c7068'); R(c, 403, 501, 78, 4, '#989c92');
  // Under-deck timber stringers & shadow
  R(c, 405, 504, 74, 130, '#3e3020');
  R(c, 411, 504, 6, 130, '#523c26'); R(c, 467, 504, 6, 130, '#523c26');

  // Individual ironwood deck planks with wood grain, bevels & iron nail heads
  for (let y = 505; y < 631; y += 9) {
    const shade = ((y / 9) | 0) % 3;
    const base = shade === 0 ? '#b38c56' : shade === 1 ? '#a67f4b' : '#ba945e';
    R(c, 408, y, 68, 7, base);
    R(c, 409, y, 66, 2, '#d6b47e');
    R(c, 408, y + 6, 68, 2, '#5c4128');
    R(c, 413, y + 3, 2, 2, '#3d2c1d'); R(c, 469, y + 3, 2, 2, '#3d2c1d');
    const gx = 420 + Math.floor(hash(y, 5) * 32);
    R(c, gx, y + 3, 12, 1, '#8c683c');
  }
  // Pier head bumper beam
  R(c, 405, 629, 74, 5, '#6e4e30'); R(c, 405, 629, 74, 2, '#cfa972');

  // Heavy ironwood pilings + hanging rope handrail along left & right edges (leaving pier tip open for scooping!)
  for (const px of [404, 474]) {
    R(c, px, 506, 6, 126, '#5e4329');
    R(c, px + 1, 506, 2, 126, '#9c744a');
  }
  for (const py of [508, 536, 564, 592, 620]) {
    for (const px of [402, 472]) {
      R(c, px, py - 6, 9, 10, '#543b24');
      R(c, px, py - 8, 9, 3, '#d4b27a');
      R(c, px + 1, py - 5, 3, 7, '#8f6940');
    }
  }
  // Coiled rope & brass mooring lantern on right pier bollard + ironwood water ladder at tip
  R(c, 464, 620, 9, 7, '#cbb788'); R(c, 466, 622, 5, 3, '#968258');
  R(c, 473, 608, 6, 8, '#f6db92'); R(c, 472, 606, 8, 2, '#4a3321');
  R(c, 429, 632, 3, 24, '#6e4e30'); R(c, 452, 632, 3, 24, '#6e4e30');
  for (let y = 635; y < 655; y += 6) { R(c, 431, y, 22, 3, '#b58d56'); R(c, 431, y, 22, 1, '#dab882'); }
}

function drawVillageMicroDetails(c: CanvasRenderingContext2D) {
  // 1. Ranger Karhutla Equipment Rack (x=946, y=222) beside Posko RT: red fire buckets, gepyok fire-beaters & sandbags!
  {
    const rx = 946, ry = 222;
    R(c, rx - 4, ry + 12, 48, 5, '#00000030');
    R(c, rx, ry - 18, 4, 32, '#6b4d2e'); R(c, rx + 36, ry - 18, 4, 32, '#6b4d2e');
    R(c, rx - 3, ry - 24, 46, 7, '#8f4733'); R(c, rx - 3, ry - 24, 46, 2, '#c2694d');
    R(c, rx + 2, ry - 8, 36, 3, '#8d6a42');
    // Hanging red Karhutla water buckets
    for (const bx of [rx + 6, rx + 16]) {
      R(c, bx, ry - 4, 7, 8, '#c94130'); R(c, bx, ry - 4, 7, 2, '#ee7b64');
      R(c, bx + 1, ry - 6, 5, 2, '#d8d2c2');
    }
    // Rattan fire-swatters (gepyok api) leaning on right side + sandbags below
    for (const gx of [rx + 27, rx + 32]) {
      R(c, gx, ry - 14, 2, 24, '#b89058');
      R(c, gx - 2, ry - 16, 5, 7, '#d4b278'); R(c, gx - 1, ry - 15, 3, 5, '#9c7844');
    }
    R(c, rx + 4, ry + 7, 13, 6, '#cbb88c'); R(c, rx + 5, ry + 7, 11, 2, '#e3d4ad');
    R(c, rx + 18, ry + 8, 12, 5, '#bfa97c');
  }

  // 2. East Lakeside Artisan Rattan & Saung Courtyard Terrace (Teras Pengrajin Rotan, x=712..786, y=526..678)
  {
    drawPixelBlob(c, 746, 566, 40, 24, '#566d3d');
    drawPixelBlob(c, 746, 566, 34, 20, '#96825c');
    drawPixelBlob(c, 742, 654, 46, 22, '#566d3d');
    drawPixelBlob(c, 742, 654, 40, 18, '#9e8a64');
    for (const [cx, cy] of [[714, 646], [728, 666], [756, 668], [774, 664], [768, 582], [722, 584]] as [number, number][]) {
      R(c, cx, cy + 1, 8, 5, '#6b5a3e');
      R(c, cx, cy, 8, 4, '#c2b08a');
      R(c, cx + 1, cy, 5, 2, '#dfd2b4');
    }
    const tx = 716, ty = 550;
    R(c, tx - 2, ty + 2, 54, 34, '#384a2866');
    R(c, tx, ty, 50, 32, '#c7a467');
    R(c, tx + 2, ty + 2, 46, 28, '#dfc084');
    for (let yy = ty + 4; yy < ty + 28; yy += 6) {
      for (let xx = tx + 4; xx < tx + 46; xx += 8) {
        R(c, xx, yy, 4, 3, ((xx + yy) % 12 === 0) ? '#9e3e2f' : '#8a6839');
      }
    }
    R(c, tx + 4, ty - 18, 3, 15, '#75542f'); R(c, tx + 42, ty - 18, 3, 15, '#75542f');
    R(c, tx + 2, ty - 16, 45, 3, '#b89252'); R(c, tx + 2, ty - 16, 45, 1, '#e6c98a');
    for (let rx = tx + 7; rx < tx + 41; rx += 5) {
      R(c, rx, ty - 14, 3, 11, ((rx / 5) | 0) % 3 === 0 ? '#a84232' : '#d8b46c');
    }
    for (const [cx, cy, dye] of [[tx + 58, ty + 6, '#b89252'], [tx + 60, ty + 18, '#9e3e2f']] as [number, number, string][]) {
      R(c, cx - 6, cy + 5, 13, 3, '#00000028');
      R(c, cx - 5, cy - 3, 11, 8, dye); R(c, cx - 3, cy - 1, 7, 4, '#96825c');
      R(c, cx - 4, cy - 3, 9, 2, '#e8cd92');
    }
  }

  // 3. Southwest Homestead Lumbung Padi Threshing Courtyard (Halaman Jemur Gabah, x=134..242, y=854..922)
  {
    drawPixelBlob(c, 184, 888, 56, 30, '#556d3d');
    drawPixelBlob(c, 184, 888, 48, 25, '#9c855c');
    drawPixelBlob(c, 184, 888, 38, 19, '#bfa87c');
    for (const [wx, wy, rad] of [[142, 870, 9], [154, 886, 8]] as [number, number, number][]) {
      drawPixelBlob(c, wx, wy + 1, rad + 1, Math.round(rad * 0.62), '#594226');
      drawPixelBlob(c, wx, wy, rad, Math.round(rad * 0.56), '#cfa968');
      drawPixelBlob(c, wx, wy, rad - 2, Math.round(rad * 0.42), '#ebbf52');
      R(c, wx - 2, wy - 1, 4, 2, '#fff099');
    }
    R(c, 214, 862, 22, 12, '#6e4e30');
    for (const [sx, sy] of [[216, 858], [226, 859], [221, 853]] as [number, number][]) {
      R(c, sx, sy, 9, 8, '#bfa473'); R(c, sx + 1, sy, 7, 2, '#dec798'); R(c, sx + 3, sy + 2, 3, 1, '#9e3e2f');
    }
    bambooFence(c, 134, 848, 86);
  }

  // 4. Compacted sandy-pebble footing pads beneath North & South Lakeside 3D Benches
  for (const [px, py] of [[298, 500], [282, 812]] as [number, number][]) {
    drawPixelBlob(c, px, py - 1, 34, 9, '#576f3e');
    drawPixelBlob(c, px, py - 1, 28, 7, '#8f7d58');
    for (const dx of [-20, -7, 8, 21]) {
      R(c, px + dx, py - 3 + ((dx & 1) * 2), 5, 3, '#b8ab8c');
      R(c, px + dx + 1, py - 3 + ((dx & 1) * 2), 3, 1, '#dcd2b8');
    }
  }

  // 5. Upgraded Kebun Warga Agroforestry Terrace (4 Kalimantan Crop Beds + Pancuran Bambu Irrigation, x=474..724, y=848..928)
  drawPixelBlob(c, 594, 882, 134, 38, '#556e3d');
  drawPixelBlob(c, 594, 882, 124, 32, '#8a7550');
  for (let sx = 498; sx <= 686; sx += 46) {
    R(c, sx, 846, 14, 8, '#7a6949'); R(c, sx + 1, 846, 12, 6, '#bfb08c'); R(c, sx + 3, 847, 8, 2, '#ded3b6');
  }
  for (let b = 0; b < 4; b++) {
    const gx = 484 + b * 56, gy = 858;
    R(c, gx - 2, gy + 2, 50, 50, '#2b361e55');
    R(c, gx, gy, 46, 46, '#6e4f32'); R(c, gx, gy, 46, 2, '#9e744b');
    R(c, gx + 2, gy + 2, 42, 42, '#473521');
    for (let row = 0; row < 3; row++) {
      R(c, gx + 4, gy + 8 + row * 12, 38, 5, '#3b2b1a');
      for (let col = 0; col < 4; col++) {
        const px = gx + 8 + col * 9, py = gy + 9 + row * 12;
        if (b === 0) {
          R(c, px - 2, py - 3, 6, 5, '#3f6e33'); R(c, px - 1, py - 5, 4, 4, '#639c49');
          R(c, px - 1, py - 4, 2, 2, '#e84835'); R(c, px + 2, py - 2, 1, 2, '#f27d42');
        } else if (b === 1) {
          R(c, px - 3, py - 4, 7, 6, '#396b3a'); R(c, px - 2, py - 5, 5, 4, '#5fa158');
          R(c, px, py - 4, 2, 2, '#8ed179');
        } else if (b === 2) {
          R(c, px, py - 9, 2, 10, '#ad8850');
          R(c, px - 2, py - 6, 5, 5, '#487d3a'); R(c, px - 1, py - 8, 3, 3, '#73b359');
          if ((col + row) % 2 === 0) R(c, px + 1, py - 7, 2, 2, '#f2d974');
        } else {
          R(c, px - 2, py - 5, 5, 6, '#4a7d39'); R(c, px - 1, py - 7, 3, 4, '#75ad55');
          R(c, px, py - 8, 2, 3, row === 1 ? '#f5cf58' : '#f28c38');
        }
      }
    }
    if (b === 2) R(c, gx + 6, gy - 2, 34, 2, '#cfa96e');
  }
  R(c, 466, 892, 14, 15, '#3b6d80'); R(c, 466, 892, 14, 3, '#88c4d6'); R(c, 468, 893, 10, 2, '#285261');
  R(c, 444, 888, 24, 3, '#9c7c46'); R(c, 444, 888, 24, 1, '#dfc082');
  R(c, 448, 891, 2, 12, '#6e522e'); R(c, 460, 891, 2, 12, '#6e522e');
  R(c, 467, 890, 3, 4, '#aee8eb');
  R(c, 712, 896, 12, 9, '#ad8549'); R(c, 713, 895, 10, 3, '#e8be6b');
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 4 - (row === 2 ? 1 : 0); col++) {
      const fx = 738 + col * 8 + (row === 2 ? 4 : 0), fy = 900 - row * 5;
      R(c, fx, fy, 7, 5, '#6e4e30'); R(c, fx + 1, fy + 1, 3, 3, '#cfa972');
    }
  }

  // 6. Brick & River-Stone Flower Planter Boxes framing Rumah Wira & Warung Budi Forecourts!
  for (const [px, py, pw] of [[120, 254, 42], [262, 254, 38], [624, 254, 40]] as [number, number, number][]) {
    R(c, px - 2, py + 9, pw + 4, 4, '#00000028');
    R(c, px, py, pw, 10, '#8f4c36'); R(c, px, py, pw, 2, '#bf7052');
    R(c, px + 2, py + 2, pw - 4, 4, '#473623');
    for (let fx = px + 4; fx < px + pw - 5; fx += 7) {
      R(c, fx, py - 4, 5, 6, '#4b7d3b');
      R(c, fx + 1, py - 6, 3, 3, ((fx / 7) | 0) % 2 ? '#f7cf59' : '#f26d52');
    }
  }

  // 7. Shady Outdoor Warung Kopi Table & Bamboo Stools on West Patio of Warung Budi (x=408, y=214)
  {
    const kx = 414, ky = 216;
    R(c, kx - 16, ky + 8, 34, 6, '#00000028');
    // Round wooden table + central leg
    R(c, kx - 3, ky + 1, 6, 10, '#5c3f24');
    drawPixelBlob(c, kx, ky - 2, 14, 7, '#7d5634');
    drawPixelBlob(c, kx, ky - 3, 12, 6, '#b88b54');
    // Red kopi thermos + two kopi glasses on table!
    R(c, kx - 6, ky - 9, 4, 6, '#c93e2e'); R(c, kx - 6, ky - 10, 4, 2, '#f2ede0');
    R(c, kx + 1, ky - 7, 3, 4, '#d9eef0'); R(c, kx + 6, ky - 6, 3, 4, '#d9eef0');
    // Two woven bamboo stools flanking table
    for (const sx of [kx - 20, kx + 18]) {
      R(c, sx - 4, ky + 3, 9, 4, '#00000024');
      R(c, sx - 4, ky - 2, 8, 6, '#8f683d'); R(c, sx - 4, ky - 3, 8, 2, '#d4af72');
    }
  }

  // 8. Roadside Stone Culvert Headwalls flanking South Lake Road (x=402 & 480, y=384)
  for (const cx of [400, 478]) {
    R(c, cx, 382, 8, 18, '#666b64'); R(c, cx + 1, 383, 6, 4, '#9aa196');
    R(c, cx + 1, 391, 6, 4, '#858c82'); R(c, cx + 2, 397, 4, 2, '#4f753d');
  }

  // 9. Tapered Conical Woven Bamboo Fish Traps (Bubu Ikan) & Drying Fish Net on Danau Rantau Bank!
  for (const [bx, by] of [[198, 505], [218, 509]] as [number, number][]) {
    poly(c, [[bx, by + 6], [bx + 17, by + 4], [bx + 17, by + 7], [bx, by + 8]], '#00000024');
    // Conical rattan body tapering from dark funnel mouth (left) to tied tail (right)
    poly(c, [[bx, by + 1], [bx + 12, by + 2], [bx + 18, by + 4], [bx + 12, by + 6], [bx, by + 7]], '#9c7642');
    poly(c, [[bx + 1, by + 2], [bx + 13, by + 3], [bx + 13, by + 4], [bx + 1, by + 4]], '#cfa96e');
    R(c, bx, by + 2, 3, 4, '#3d2a18'); // hollow funnel entrance
    R(c, bx + 6, by + 2, 1, 5, '#694a26'); R(c, bx + 11, by + 2, 1, 4, '#694a26');
  }
  // Drying fishing net (jaring ikan) hung between two bamboo poles on northeast lake bank (x=642..682, y=514)
  R(c, 642, 496, 3, 22, '#7d5c37'); R(c, 678, 496, 3, 22, '#7d5c37');
  for (let nx = 645; nx < 678; nx += 4) {
    const sag = Math.round(Math.sin(((nx - 645) / 33) * Math.PI) * 3);
    R(c, nx, 499 + sag, 3, 1, '#d8d2be');
    for (let ny = 501 + sag; ny < 513; ny += 3) R(c, nx + ((ny % 2) * 1), ny, 1, 2, '#bfc7c2aa');
  }

}


/** Golden Nusantara coastal beach (y=948..1116), tidal Suaka estuary, and deep turquoise-to-sapphire Java Sea (y=1112..1360). */
function drawCoastalBeachAndOcean(c: CanvasRenderingContext2D) {
  const W = VILLAGE_SIZE.width, H = VILLAGE_SIZE.height;

  // 1. Feathered Coastal Dune Grass -> Warm Sun-Bleached Golden Sand -> Wet Tidal Swash
  R(c, 0, 988, W, H - 988, '#d9c698');
  for (let x = 0; x < W; x += 6) {
    const duneY = 982 + Math.round(Math.sin(x * 0.011) * 7 + Math.cos(x * 0.029) * 4 + (hash(x, 301) - 0.5) * 5);
    const midSandY = duneY + 22;
    const brightSandY = duneY + 46;
    R(c, x, duneY - 8, 7, 14, '#7c914e');
    R(c, x, duneY, 7, 16, '#9eab5d');
    R(c, x, duneY + 10, 7, 22, '#cbb889');
    R(c, x, midSandY, 7, 36, '#dfd0a5');
    R(c, x, brightSandY, 7, 118, '#eadbb3');
    if (x % 18 === 0 && x < 1030) {
      // Coastal spinifex / dune grass tufts
      R(c, x + 2, duneY - 4, 3, 5, '#627d42');
      R(c, x + 3, duneY - 6, 2, 3, '#89a354');
    }
  }

  // Subtle sun-warmed sand ripples, coastal morning-glory (katang-katang) runners, seashells & driftwood
  for (let i = 0; i < 160; i++) {
    const sx = 24 + hash(i, 311) * (W - 48);
    const sy = 1004 + hash(i, 317) * 96;
    if ((sx > 366 && sx < 474) || (sx > 2212 && sx < 2388)) continue; // keep harbor pier & Suaka estuary clear
    const sh = hash(i, 331);
    R(c, sx, sy, 6 + sh * 10, 2, sh > 0.55 ? '#f4e8c6' : '#cfbda0');
  }
  // Beach morning-glory vines with violet coastal blossoms on upper dunes (x < 1020)
  for (const [vx, vy] of [[92, 992], [238, 984], [614, 988], [794, 982], [952, 996]] as [number, number][]) {
    for (let k = 0; k < 6; k++) {
      const lx = vx + k * 7, ly = vy + Math.round(Math.sin(k * 0.9 + vx) * 3);
      R(c, lx, ly, 5, 3, '#4f7a3c'); R(c, lx + 1, ly, 3, 2, '#6ea150');
      if (k % 2 === 1) { R(c, lx + 2, ly - 2, 3, 3, '#a864c4'); R(c, lx + 3, ly - 1, 1, 1, '#f7eafa'); }
    }
  }
  // Scattered pink conch shells, white clams & tide-smoothed driftwood logs
  for (const [cx, cy, pink] of [
    [134, 1084, true], [264, 1092, false], [338, 1078, true], [518, 1094, false],
    [642, 1086, true], [758, 1090, false], [896, 1082, true], [1180, 1088, false],
  ] as [number, number, boolean][]) {
    R(c, cx, cy, 4, 3, pink ? '#e8988b' : '#f5efe2');
    R(c, cx + 1, cy, 2, 1, '#ffffff');
  }
  for (const [dx, dy] of [[186, 1074], [684, 1078], [1320, 1076], [1940, 1080]] as [number, number][]) {
    R(c, dx, dy + 4, 28, 3, '#5c4e3866');
    R(c, dx, dy, 26, 5, '#8c7a61'); R(c, dx + 1, dy, 24, 2, '#baa98e');
  }

  // (Tidal Suaka Gambut River Mouth is rendered seamlessly in drawSuakaGambutStream right into the sea!)

  // 3. Multi-Band Turquoise-to-Sapphire Nusantara Sea (y=1108..1360)
  for (let x = 0; x < W; x += 6) {
    const shore = 1110 + Math.round(Math.sin(x * 0.013) * 3 + Math.cos(x * 0.031) * 2);
    // Wet glistening tidal sand swash band
    R(c, x, shore - 14, 7, 10, '#d4c194');
    R(c, x, shore - 6, 7, 8, '#b59f72');
    // Band 1: Crystal turquoise surf shallows
    R(c, x, shore, 7, 22, '#62c7c0');
    R(c, x, shore, 7, 3, '#dcf7f4'); // crisp static foam lip
    // Band 2: Sunlit reef aqua
    R(c, x, shore + 20, 7, 32, '#41adae');
    // Band 3: Mid-harbor tropical teal-cerulean
    R(c, x, shore + 50, 7, 46, '#2b8d99');
    // Band 4: Deep channel azure
    R(c, x, shore + 94, 7, 56, '#1f6e84');
    // Band 5: Deep Java Sea / Bali Strait sapphire
    R(c, x, shore + 148, 7, H - (shore + 148), '#16526b');
  }
  R(c, 0, H - 44, W, 44, '#113f57');
  // Subtle sunlit turquoise sandbar shoals & distant misty silhouette of Pulau Bali (Gunung Agung) on the horizon!
  for (const [bx, by, rx, ry] of [
    [210, 1146, 46, 8], [640, 1152, 54, 9], [1080, 1148, 60, 9], [1760, 1150, 56, 8], [2300, 1142, 64, 11],
  ] as [number, number, number, number][]) {
    drawPixelBlob(c, bx, by, rx, ry, '#56bfbc');
  }
  // Poetic distant misty silhouette of Gunung Agung (Pulau Bali) across the southern sea!
  poly(c, [[610, H], [664, H - 14], [696, H - 28], [712, H - 34], [728, H - 27], [762, H - 12], [818, H]], '#1d5a73');
  poly(c, [[668, H], [702, H - 22], [712, H - 28], [724, H - 21], [756, H]], '#256982');
}

/** Heavy Kayu Ulin Ocean Harbor Pier (Dermaga Pelabuhan Rantau -> Bali) seated flush onto Southern Harbor Road! */
function drawOceanHarborDock(c: CanvasRenderingContext2D) {
  // 1. Hand-Laid River-Cobblestone Harbor Forecourt & Dressed Andesite Seawall Abutment (x=372..468, y=1062..1094)
  //    Seats directly over Southern Harbor Road (x=420, y=836..1080) with ZERO grass gap!
  R(c, 372, 1064, 96, 28, '#6e6556');
  R(c, 374, 1066, 92, 24, '#8d8372');
  for (let cy = 1067; cy <= 1083; cy += 6) {
    for (let cx = 378 + ((cy % 12 === 0) ? 0 : 5); cx < 460; cx += 11) {
      R(c, cx, cy + 1, 8, 4, '#5e5648');
      R(c, cx, cy, 8, 3, (cx + cy) % 2 ? '#c4b494' : '#b3a282');
      R(c, cx + 1, cy, 5, 1, '#e3d6ba');
    }
  }
  // Heavy dressed seawall coping stones & flanking harbor wall wings
  R(c, 356, 1086, 128, 10, '#4f4a42');
  R(c, 358, 1085, 124, 6, '#787166');
  R(c, 358, 1085, 124, 2, '#aba396');
  for (let sx = 362; sx < 478; sx += 14) R(c, sx, 1086, 1, 8, '#3d3932');

  // 2. Deep Marine Shadow & Heavy Copper-Banded Ironwood Pilings in the Sea (OCEAN_DOCK: x=382..458, y=1082..1238)
  const PX0 = 382, PX1 = 458, PY0 = 1082, PY1 = 1238;
  R(c, PX0 + 4, 1110, PX1 - PX0 + 6, PY1 - 1102, '#0d2e3baa');
  for (const py of [1116, 1152, 1188, 1228]) {
    for (const px of [PX0 + 2, PX1 - 9]) {
      R(c, px, py, 7, 20, '#2b1e13');
      R(c, px, py, 2, 20, '#6e4f32');
      R(c, px, py + 8, 7, 2, '#5c917d'); // weathered marine copper band
      R(c, px - 2, py + 17, 11, 2, '#7ce0dc'); // turquoise water meniscus
    }
  }

  // 3. Full-Span Kayu Ulin Ocean Pier Decking (x=382..458, y=1082..1238) + East Boat Landing Apron (y=1188..1226)
  R(c, PX0 + 2, PY0, PX1 - PX0 - 4, PY1 - PY0 - 2, '#3d2b1c');
  // East side step-down landing stage at y=1188..1224 where the Bali boat gangplank rests!
  R(c, PX1 - 2, 1188, 10, 36, '#3d2b1c');
  for (let py = PY0; py < PY1 - 2; py += 6) {
    const sh = ((py / 6) | 0) % 3;
    const plankW = (py >= 1190 && py <= 1222) ? (PX1 - PX0 + 4) : (PX1 - PX0 - 4);
    R(c, PX0 + 2, py, plankW, 5, sh === 0 ? '#a8804c' : sh === 1 ? '#b8905a' : '#997240');
    R(c, PX0 + 2, py, plankW, 2, '#d4af78');
    R(c, PX0 + 6, py + 2, 2, 1, '#3b2818');
    R(c, PX1 - 8, py + 2, 2, 1, '#3b2818');
  }

  // 4. Heavy Timber Side Curbs, Mooring Bollards, Coiled Hawser Ropes & Harbor Lanterns!
  R(c, PX0, PY0, 4, PY1 - PY0 - 2, '#6b4b2d'); R(c, PX0, PY0, 2, PY1 - PY0 - 2, '#d6b37c');
  // East curb leaves y=1190..1220 open for the Bali Outrigger Boat gangplank!
  R(c, PX1 - 4, PY0, 4, 1190 - PY0, '#6b4b2d'); R(c, PX1 - 4, PY0, 2, 1190 - PY0, '#d6b37c');
  R(c, PX1 - 4, 1220, 4, PY1 - 1222, '#6b4b2d'); R(c, PX1 - 4, 1220, 2, PY1 - 1222, '#d6b37c');
  R(c, PX0, PY1 - 5, PX1 - PX0, 4, '#6b4b2d'); R(c, PX0, PY1 - 5, PX1 - PX0, 1, '#d6b37c');

  // Ironwood mooring bollards with brass caps along both sides
  for (const [bx, by] of [
    [PX0 - 1, 1086], [PX1 - 5, 1086],
    [PX0 - 1, 1138], [PX1 - 5, 1138],
    [PX0 - 1, 1184], [PX1 - 5, 1184],
    [PX0 - 1, 1230], [PX1 - 5, 1230],
  ] as [number, number][]) {
    R(c, bx, by - 4, 6, 9, '#4f3620');
    R(c, bx, by - 4, 6, 2, '#e6c27a');
    R(c, bx + 1, by - 5, 4, 1, '#fff3c4');
  }
  // Coiled Manila mooring rope & small spice/supply crate near pierhead (west side, clear of walk lane)
  R(c, PX0 + 6, 1220, 10, 6, '#d6c292'); R(c, PX0 + 8, 1221, 6, 4, '#9c8658');
  R(c, PX0 + 6, 1172, 12, 10, '#8f693e'); R(c, PX0 + 6, 1172, 12, 2, '#cfa770');
  R(c, PX0 + 7, 1176, 10, 1, '#593e22');
  // Twin warm brass harbor beacons at the pierhead corners
  for (const lx of [PX0 + 1, PX1 - 4]) {
    R(c, lx, PY1 - 24, 3, 18, '#6e5032');
    R(c, lx - 2, PY1 - 29, 7, 6, '#f5d27a');
    R(c, lx - 1, PY1 - 28, 5, 3, '#fff8cf');
  }
}

function villageBackground(c: CanvasRenderingContext2D) {
  R(c, 0, 0, VILLAGE_SIZE.width, VILLAGE_SIZE.height, '#647b49');
  for (let y = 0; y < 1020; y += 10) for (let x = 0; x < 1020; x += 10) {
    const n = hash(x, y);
    if (n > .64) { R(c, x, y, 4, 4, n > .88 ? '#869654' : '#536d40'); R(c, x + 3, y + 3, 3, 2, '#75884c'); }
  }
  textureTerrain(c, 0, 0, 1020, 1020, 'meadow', 301);
  // Subtle clover & wildflower clusters across the western & southern village meadows
  for (let i = 0; i < 85; i++) {
    const wx = 36 + hash(i, 101) * 860, wy = 78 + hash(i, 107) * 900;
    if ((wy > 268 && wy < 360) || (wx > 168 && wx < 688 && wy > 508 && wy < 782)) continue;
    drawPixelBlob(c, wx, wy, 8 + (i % 5), 4 + (i % 3), i % 2 ? '#597340' : '#70894f');
    if (i % 4 === 0) R(c, wx + 2, wy - 1, 2, 2, i % 8 === 0 ? '#f4df82' : '#f5efe2');
  }
  forestBackdrop(c);
  drawCoastalBeachAndOcean(c);
  // Unified Concentric 5-Pass Kalimantan Road Network — ZERO internal cuts at 3-way T-junction, forecourts, or forest trail!
  const roadLayers: [number, string, string, number][] = [
    [-3, '#52683b', '#3f542d', -2.2], // Pass 0: mossy verge (village sunlit / forest canopy-shaded)
    [0,  '#75613e', '#5c492f',  0.0], // Pass 1: damp earth shoulder
    [4,  '#a38858', '#806743',  2.6], // Pass 2: compacted sandy laterite
    [9,  '#c4aa73', '#9e8256',  5.4], // Pass 3: warm roadbed
    [16, '#d1b882', '#b59869',  8.4], // Pass 4: sunlit central crown (fuses every junction seamlessly!)
  ];
  const forecourts: [number, number, number, number, boolean?][] = [
    [168, 255, 88, 62],         // Rumah Wira apron -> merges straight into Main Road center (y=317)
    [512, 245, 108, 72],        // Warung Budi apron -> merges straight into Main Road center (y=317)
    [780, 247, 88, 70],         // Posko Siaga apron -> merges straight into Main Road center (y=317)
    [292, 996, 134, 56],        // Paviliun Syahbandar Dermaga courtyard -> merges straight into Harbor Road (x=420)
    [1992, 290, 88, 64, true],  // Balai Jaga Suaka Gambut forecourt -> merges straight into Suaka Main Road (y=350)
    [2436, 644, 88, 68, true],  // Stasiun Riset Gambut forecourt -> merges straight into East Suaka Loop (y=708)
    [2436, 192, 96, 54, true],  // Menara Pantau Suaka cobblestone forecourt -> merges seamlessly into Northern Scenic Loop (y=232)
  ];
  const sampledRibbons = UNIFIED_PATH_RIBBONS.map((r) => ({
    ...r,
    samples: sampleSplinePoints(r.points, 2.2),
  }));

  for (const [ins, col, forestCol, subIns] of roadLayers) {
    // 1. Forecourt entrance aprons (both village & sanctuary stations seamlessly 5-pass layered!)
    for (const [ax, ay, aw, ah, isForest] of forecourts) {
      const yStart = ay + Math.max(0, ins);
      const wSpan = aw - ins * 2;
      if (wSpan <= 6) continue;
      const fcCol = isForest ? forestCol : col;
      for (let ry = yStart; ry < ay + ah; ry += 3) {
        const wob = Math.round(Math.sin(ry * 0.22 + ax) * 1.6);
        R(c, ax + ins + wob, ry, wSpan - wob * 2, 4, fcCol);
      }
    }

    // 2. East-West Main Village Road (x=162..986, y=279..352) flowing smoothly into Unified Forest Trunk
    const xStart = 162 + Math.max(0, ins);
    for (let rx = xStart; rx < 986; rx += 3) {
      const topWob = Math.round(Math.sin(rx * 0.052) * 2.2 + (hash(rx, 3) - 0.5) * 2.2);
      const botWob = Math.round(Math.cos(rx * 0.046 + 1.2) * 2.2 + (hash(rx, 7) - 0.5) * 2.2);
      const westRound = rx < 180 ? Math.round(Math.pow((180 - rx) / 18, 1.6) * 14) : 0;
      const eastBlend = rx > 938 ? Math.round(((rx - 938) / 48) * 18) : 0;
      const y0 = 279 + topWob + westRound + eastBlend + ins;
      const y1 = 352 + botWob - westRound - eastBlend - ins;
      if (y1 > y0 + 2) R(c, rx, y0, 4, y1 - y0, col);
    }

    // 3. Unified Continuous Village, Peat Forest & Suaka Gambut Path Network (ONE seamless path!)
    for (const rib of sampledRibbons) {
      for (let i = 0; i < rib.samples.length; i++) {
        const [px, py] = rib.samples[i];
        const wob = Math.sin(i * 0.19 + px * 0.03) * 0.8;
        const radX = rib.halfWidth + wob - subIns;
        const radY = (rib.halfWidth + wob) * 0.78 - subIns * 0.78;
        if (radX <= 1.8 || radY <= 1.4) continue;
        const useForestShade = rib.forest && px > 955;
        drawPixelBlob(c, px, py, radX, radY, useForestShade ? forestCol : col);
      }
    }

    // 4. South Lake Road (x=409..478, y=314..506) + True Circular 3-Way T-Junction Fillets!
    const yEnd = 506 - Math.max(0, Math.min(2, ins));
    for (let ry = 314; ry < yEnd; ry += 3) {
      const lWob = ry > 360 ? Math.round(Math.sin(ry * 0.068) * 2 + (hash(ry, 13) - 0.5) * 2) : 0;
      const rWob = ry > 360 ? Math.round(Math.cos(ry * 0.062) * 2 + (hash(ry, 19) - 0.5) * 2) : 0;
      let fillet = 0;
      if (ry < 380) {
        const u = Math.max(0, Math.min(1, (380 - ry) / 30));
        fillet = Math.round((1 - Math.sqrt(Math.max(0, 1 - u * u))) * 30);
      }
      const x0 = 409 + lWob - fillet + ins;
      const x1 = 478 + rWob + fillet - ins;
      if (x1 > x0 + 2) R(c, x0, ry, x1 - x0, 4, col);
    }
  }

  // Subtle embedded river-stone pavers & gravel clusters along the unified path network
  for (const rib of sampledRibbons) {
    for (let i = 6; i < rib.samples.length - 6; i += 14) {
      const [px, py] = rib.samples[i];
      const off = ((i / 14) % 2 === 0 ? -1 : 1) * 3;
      const isF = rib.forest && px > 955;
      R(c, px + off - 2, py + 1, 5, 3, isF ? '#6b5638' : '#967e53');
      R(c, px + off - 2, py, 5, 2, isF ? '#bca377' : '#dfd2b4');
    }
  }

  // Broken fine gravel follows the curving earth roads, rather than a rectangular overlay.
  for (const rib of sampledRibbons) for(let i=0;i<rib.samples.length;i+=4) {
    const [px,py]=rib.samples[i], forest=rib.forest && px>955;
    for(let k=0;k<4;k++) { const dx=(hash(i+k*19,px)*2-1)*14,dy=(hash(i+k*29,py)*2-1)*10;
      R(c,px+dx,py+dy,1+(k%2),1,forest?(k%2?'#b19b71':'#715e40'):(k%2?'#dfcea4':'#9a8056'));
    }
  }

  // Timber Corduroy Peat Boardwalks (Titian Kayu Ulin) aligned cleanly onto horizontal & north-south sanctuary roads!
  for (const [bx0, by0, count] of [[1138, 342, 8], [1552, 405, 8], [1896, 350, 9], [2124, 352, 10], [2418, 362, 9]] as [number, number, number][]) {
    R(c, bx0 - 2, by0 - 7, count * 7 + 2, 16, '#2b2116aa');
    R(c, bx0, by0 - 6, count * 7 - 2, 2, '#5c4128');
    R(c, bx0, by0 + 6, count * 7 - 2, 2, '#5c4128');
    for (let k = 0; k < count; k++) {
      const px = bx0 + k * 7;
      R(c, px, by0 - 8, 5, 16, k % 2 ? '#a67f4b' : '#b58d57');
      R(c, px, by0 - 8, 2, 16, '#d1af7a');
      R(c, px + 2, by0 - 6, 1, 1, '#3b2919'); R(c, px + 2, by0 + 5, 1, 1, '#3b2919');
    }
  }
  // North-south Kayu Ulin Peat Boardwalk sleepers along West-Bank (2126, 520..576), East-Bank (2588, 504..568) & Menara Pantau East Ridge (2556, 286..335)!
  for (const [cx, y0, count, dxStep] of [[2124, 520, 8, 3], [2588, 506, 9, 0], [2556, 286, 7, 0]] as [number, number, number, number][]) {
    for (let k = 0; k < count; k++) {
      const py = y0 + k * 7;
      const px = cx + Math.round((k * dxStep) / 2);
      R(c, px - 10, py - 1, 20, 6, '#2b2116aa');
      R(c, px - 9, py, 18, 5, k % 2 ? '#a67f4b' : '#b58d57');
      R(c, px - 9, py, 18, 2, '#d1af7a');
      R(c, px - 7, py + 2, 2, 1, '#3b2919'); R(c, px + 5, py + 2, 2, 1, '#3b2919');
    }
  }
  for (const [mx, my] of [[1132, 329], [1546, 392], [1950, 338]] as [number, number][]) {
    R(c, mx - 2, my + 2, 8, 3, '#1a150f88');
    R(c, mx, my - 10, 5, 13, '#7d5b38'); R(c, mx, my - 10, 2, 13, '#b58b58');
    R(c, mx - 1, my - 11, 7, 3, '#c94838');
    R(c, mx + 1, my - 6, 3, 3, '#f2e6c4');
  }

  // Kanal Sekat Bakar watershed, Suaka Gambut stream & timber crossings + sanctuary props/landmarks drawn right over trail abutments!
  drawSekatBakarCanal(c);
  drawSuakaGambutStream(c);
  drawSanctuaryGroundProps(c);
  drawSanctuaryLandmarks(c);

  // Hand-laid rounded river cobblestones on each building entrance apron (Village, Suaka & Harbor — zero grass seams!)
  for (const [ax, ay, aw] of [
    [168, 255, 88],
    [512, 245, 108],
    [780, 247, 88],
    [292, 1002, 118],
    [1992, 296, 88],
    [2436, 650, 88],
    [2438, 198, 92],
  ] as [number, number, number][]) {
    for (let cy = ay + 4; cy < ay + 25; cy += 7) {
      for (let cx = ax + 8 + ((cy % 14 === 0) ? 0 : 5); cx < ax + aw - 12; cx += 11) {
        const jx = Math.floor(hash(cx, cy) * 3) - 1;
        R(c, cx + jx, cy + 1, 8, 5, '#6b5a3e');
        R(c, cx + jx, cy, 8, 4, (cx + cy) % 2 ? '#bda982' : '#ad9974');
        R(c, cx + jx + 1, cy, 5, 2, '#d8c9a8');
      }
    }
  }

  // D) Continuous Wheel Ruts + Smooth Curved 3-Way Turn Tracks into South Lake Road!
  for (let rx = 186; rx < 972; rx += 6) {
    if (hash(rx, 41) > 0.14) {
      const wy = Math.round(Math.sin(rx * 0.03) * 1.5);
      // Upper wheel track runs unbroken east-west
      R(c, rx, 298 + wy, 5, 3, '#a58958');
      R(c, rx, 301 + wy, 5, 1, '#dec894');
      // Lower wheel track curves smoothly south at the 3-way junction (rx=396..490)
      if (rx < 396 || rx > 490) {
        R(c, rx, 331 + wy, 5, 3, '#a58958');
        R(c, rx, 330 + wy, 5, 1, '#dec894');
      }
    }
  }
  // Curved wheel-rut arcs turning cleanly from West & East Main Road into South Lake Road
  for (let step = 0; step <= 8; step++) {
    const a = (step / 8) * (Math.PI * 0.5);
    // West -> South turn arc: (396, 331) -> (427, 362)
    const lx = Math.round(396 + Math.sin(a) * 31);
    const ly = Math.round(362 - Math.cos(a) * 31);
    R(c, lx, ly, 4, 3, '#a58958'); R(c, lx + 1, ly - 1, 3, 1, '#dec894');
    // East -> South turn arc: (490, 331) -> (459, 362)
    const rx = Math.round(490 - Math.sin(a) * 31);
    const ry = Math.round(362 - Math.cos(a) * 31);
    R(c, rx, ry, 4, 3, '#a58958'); R(c, rx, ry - 1, 3, 1, '#dec894');
  }
  for (let ry = 364; ry < 466; ry += 6) {
    if (hash(ry, 47) > 0.15) {
      const wx = Math.round(Math.sin(ry * 0.05) * 1.2);
      R(c, 427 + wx, ry, 3, 5, '#a58958'); R(c, 430 + wx, ry, 1, 5, '#dec894');
      R(c, 458 + wx, ry, 3, 5, '#a58958'); R(c, 457 + wx, ry, 1, 5, '#dec894');
    }
  }

  // E) Subtle Scattered 3-Way Plaza Pebbles & Timber Corduroy Lake-Approach Sleepers (y=470..498)
  for (const [cx, cy, cw] of [
    [422, 320, 7], [442, 316, 8], [461, 322, 7],
    [433, 344, 8], [451, 346, 7], [440, 362, 8],
  ] as [number, number, number][]) {
    R(c, cx, cy + 1, cw, 4, '#9c8356');
    R(c, cx, cy, cw, 3, '#cbb68c');
    R(c, cx + 1, cy, cw - 3, 1, '#e3d5b5');
  }
  for (let py = 470; py <= 498; py += 7) {
    const pw = 46 + ((py % 14 === 0) ? 2 : -2);
    const px0 = 443 - Math.floor(pw / 2);
    R(c, px0 - 1, py + 1, pw + 2, 5, '#3b2c1d');
    R(c, px0, py, pw, 4, '#8a653e');
    R(c, px0 + 1, py, pw - 2, 1, '#b88d5d');
    R(c, px0 + 2, py + 1, 2, 2, '#4a3522'); // ironwood peg left
    R(c, px0 + pw - 4, py + 1, 2, 2, '#4a3522'); // ironwood peg right
  }

  // F) Fine Gravel, Pebbles, Roadside Stepping Stones & Overhanging Grass/Clover Tufts
  for (let i = 0; i < 210; i++) {
    const x = 184 + hash(i, 9) * 788, y = 288 + hash(i, 11) * 52;
    const shade = hash(i, 5);
    R(c, x, y, 2 + shade * 4, 2, shade > 0.62 ? '#dfd3b6' : shade > 0.3 ? '#a88d5b' : '#7f6942');
  }
  for (let i = 0; i < 44; i++) {
    const x = 418 + hash(i, 2) * 48, y = 352 + hash(i, 7) * 112;
    R(c, x, y, 3, 2, i % 3 === 0 ? '#d8ccb0' : '#a48957');
  }
  // Overhanging grass blades & tiny wildflowers softening the road shoulders
  for (let rx = 180; rx < 960; rx += 19) {
    if (rx > 165 && rx < 260) continue;
    if (rx > 508 && rx < 624) continue;
    if (rx > 776 && rx < 872) continue;
    R(c, rx, 276, 4, 4, '#5b7840'); R(c, rx + 1, 275, 2, 3, '#7ea055');
    if (rx % 57 === 0) R(c, rx + 3, 276, 2, 2, '#f2d879');
  }
  for (let rx = 184; rx < 960; rx += 21) {
    if (rx > 372 && rx < 514) continue;
    R(c, rx, 350, 5, 4, '#56723c'); R(c, rx + 1, 349, 2, 3, '#7a9c52');
    if (rx % 63 === 0) R(c, rx - 2, 351, 2, 2, '#f5efe0');
  }
  for (const [sx, sy] of [[330, 268], [352, 262], [700, 266], [722, 260], [900, 268]] as [number, number][]) {
    R(c, sx - 1, sy + 5, 14, 3, '#3c362588');
    R(c, sx, sy, 12, 6, '#9e9272'); R(c, sx + 1, sy, 10, 4, '#bab090');
    R(c, sx + 2, sy + 1, 7, 2, '#dcd3b8'); R(c, sx, sy + 4, 5, 2, '#5d7c42');
  }

  drawDanauRantau(c);
  drawOceanHarborDock(c);

  // Kalimantan Village, Suaka Gambut Sanctuary & Southern Harbor Buildings
  rumahWira(c); warungBudi(c); poskoSiaga(c);
  balaiJagaSuaka(c); stasiunRisetGambut(c); paviliunDermagaNusantara(c);
  plant(c, 304, 252); plant(c, 658, 250);
  R(c, 112, 236, 4, 20, '#6f8a45'); R(c, 100, 226, 26, 12, '#4f7a3c'); R(c, 104, 220, 18, 10, '#6b9a48');
  R(c, 308, 240, 4, 16, '#6f8a45'); R(c, 298, 230, 22, 11, '#4f7a3c'); R(c, 302, 224, 15, 9, '#6b9a48');
  for (let i = 0; i < 5; i++) R(c, 672 + (i % 2) * 3, 236 - i * 5, 20, 5, i % 2 ? '#6b4d2e' : '#8d6a42');
  R(c, 694, 224, 16, 22, '#4b7482'); R(c, 694, 224, 16, 3, '#8fb8c4'); R(c, 696, 228, 4, 14, '#729eab');
  R(c, 698, 220, 8, 5, '#a9834f');
  weatherBuilding(c, 118, 132, 184, 78, 3);
  weatherBuilding(c, 462, 113, 34, 16, 9);
  weatherBuilding(c, 760, 154, 126, 50, 17);
  bambooFence(c, 40, 300, 121);
  bambooFence(c, 690, 444, 96);
  villageWell(c, 372, 430);
  laundryLine(c, 316, 424, 236);
  handCart(c, 706, 392);
  chickenCoop(c, 104, 372);
  bicycle(c, 908, 246);
  // Wooden customer bench & flower pots beside Warung Budi (clear of Pak Budi at 627,272)
  sack(c, 672, 242);
  R(c, 444, 249, 28, 6, '#9c7446'); R(c, 444, 249, 28, 2, '#cfa76e');
  R(c, 447, 255, 4, 6, '#593e24'); R(c, 465, 255, 4, 6, '#593e24');
  pottedRow(c, 480, 262, 2);
  pottedRow(c, 650, 260, 2);
  for (let i = 0; i < 5; i++) R(c, 366 + (i % 2) * 5, 396 - i * 13, 13, 7, i % 2 ? '#b3a277' : '#a89468');
  drawVillageMicroDetails(c);
}

export function getBackground(scene: SceneType) {
  if (scene === 'bali') return getBaliBackground(BALI_SIZE.width, BALI_SIZE.height);
  const previous=cache.get(scene); if(previous) return previous;
  const canvas=document.createElement('canvas'); canvas.width=scene==='house'?1280:VILLAGE_SIZE.width; canvas.height=scene==='house'?620:VILLAGE_SIZE.height;
  const c=canvas.getContext('2d')!; c.imageSmoothingEnabled=false;
  if(scene==='house') { c.translate(200,0); houseBackground(c); } else villageBackground(c);
  cache.set(scene,canvas); return canvas;
}

