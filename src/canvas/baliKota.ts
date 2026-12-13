import { textureTerrain } from './terrain';
import { R, poly, hash } from './backgrounds';
import type { Wind } from './physics';
import { drawTree } from './trees';
import { drawHouseSprite, drawShopSprite, drawShrineSprite } from './baliSprites';
import { BALI_DECORS } from './worldData';

export const BALI_CUTSCENE_DURATION = 9.2;

let cachedBaliBg: HTMLCanvasElement | null = null;


function drawFrangipaniTree(c: CanvasRenderingContext2D, x: number, y: number, scale = 1) {
  // Use the same layered, outlined pixel-tree sprites as the Kalimantan mainland.
  drawTree(c, x, y, scale * 0.8);
  for (let i = 0; i < 13; i++) {
    const dx = Math.round((hash(i, x) - .5) * 48 * scale);
    const dy = Math.round((-47 - hash(i, y) * 29) * scale);
    R(c, x + dx - 1, y + dy + 1, 5, 2, '#f5e8ca'); R(c, x + dx + 1, y + dy - 1, 2, 5, '#fff8dc');
    R(c, x + dx + 1, y + dy + 1, 2, 2, '#eabf4f'); R(c, x + dx + 3, y + dy + 3, 1, 1, '#b95e53');
  }
}

function drawCandiBentar(c: CanvasRenderingContext2D, cx: number, baseY: number) {
  // Iconic Balinese Red-Brick Majapahit Split Gateway (Gapura Candi Bentar) flanking harbor avenue!
  for (const side of [-1, 1]) {
    const gx = side < 0 ? cx - 78 : cx + 44;
    // Ground shadow
    R(c, gx - 4, baseY - 4, 42, 10, 'rgba(12, 18, 15, 0.34)');
    // Stepped sandstone & carved red-terracotta tower tiers
    R(c, gx, baseY - 16, 34, 16, '#8c3322');
    R(c, gx + 2, baseY - 14, 30, 3, '#d9a84e');
    for (let tier = 0; tier < 6; tier++) {
      const tw = 30 - tier * 4;
      const tx = side < 0 ? gx + (30 - tw) : gx + 4;
      const ty = baseY - 28 - tier * 12;
      R(c, tx, ty, tw, 12, tier % 2 === 0 ? '#b84028' : '#9e341f');
      R(c, tx, ty, tw, 2, '#e06346');
      R(c, tx + 2, ty + 4, Math.max(4, tw - 4), 2, '#eab95b'); // Balinese gold sandstone trim
    }
    // Layered brick joints, sandstone cornices and tiny guardian reliefs.
    for (let tier = 0; tier < 6; tier++) {
      const tw = 30 - tier * 4, tx = side < 0 ? gx + (30 - tw) : gx + 4;
      const ty = baseY - 28 - tier * 12;
      for (let bx = tx + 2; bx < tx + tw - 2; bx += 7) {
        R(c, bx, ty + 8, 5, 1, '#d46a49'); R(c, bx + 5, ty + 8, 1, 3, '#713222');
      }
      R(c, tx - 1, ty + 10, tw + 2, 2, '#713822');
      if (tw > 12) { R(c, tx + 4, ty + 3, 2, 3, '#f2c476'); R(c, tx + tw - 6, ty + 3, 2, 3, '#f2c476'); }
    }
    R(c, gx - 2, baseY - 20, 38, 4, '#613526'); R(c, gx - 1, baseY - 20, 36, 1, '#f1b975');
    // Poleng black-and-white sacred guardian cloth wrapped at base!
    for (let py = 0; py < 3; py++) {
      for (let px = 0; px < 8; px++) {
        R(c, gx + 3 + px * 3, baseY - 12 + py * 3, 3, 3, (px + py) % 2 === 0 ? '#f5f2eb' : '#1f2124');
      }
    }
  }
}

function drawBrokenRoadPothole(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, puddle: boolean) {
  // Broken asphalt uses stepped, irregular silhouettes rather than rectangular boxes.
  const cx = x + w / 2, cy = y + h / 2;
  const shape = (inset: number, color: string) => {
    for (let yy = inset; yy < h - inset; yy += 2) {
      const dy = Math.abs((yy - h / 2) / (h / 2));
      const edge = Math.floor((1 - Math.sqrt(Math.max(0, 1 - dy * dy))) * w * .32 / 2) * 2;
      const wobble = ((yy * 7 + Math.floor(x)) % 7 < 3 ? 2 : 0);
      const left = x + edge + inset + wobble;
      const right = x + w - edge - inset - ((yy % 6 === 0) ? 3 : 0);
      if (right > left) R(c, left, y + yy, right - left, 2, color);
    }
  };
  shape(0, '#292e2d'); shape(3, '#7c7060'); shape(5, '#4d3b30'); shape(7, puddle ? '#456d74' : '#342b28');
  if (puddle) {
    R(c, cx - w * .22, cy - 3, w * .38, 2, '#86b4b6');
    R(c, cx + w * .08, cy + 2, w * .12, 1, '#9dc7c4');
  }
  // Branching fissures and scattered aggregate around the crater.
  for (const [sx, sy, dx, dy] of [[x+3,y+4,-1,-1],[x+w-4,y+5,1,-1],[x+8,y+h-3,-1,1],[x+w-9,y+h-2,1,1]] as [number,number,number,number][]) {
    for (let i = 0; i < 4; i++) { R(c, sx + dx * i * 3, sy + dy * i * 2, 4, 1, '#2d302e'); }
  }
  for (let i = 0; i < 7; i++) {
    const gx = x - 7 + Math.floor(hash(i, x) * (w + 14)), gy = y - 4 + Math.floor(hash(i, y) * (h + 8));
    R(c, gx, gy, 2 + i % 3, 1, i % 2 ? '#888073' : '#3b3c39');
  }
}

// Small reusable hand-drawn details, all aligned to the world pixel grid.
function drawOffering(c: CanvasRenderingContext2D, x: number, y: number) {
  R(c, x, y + 3, 11, 3, '#684b31');
  R(c, x + 1, y + 1, 9, 3, '#d2a766');
  R(c, x + 1, y, 3, 2, '#edcc42'); R(c, x + 5, y, 3, 2, '#f4e8d4');
  R(c, x + 8, y, 2, 2, '#dd704d'); R(c, x + 5, y - 3, 1, 4, '#634e3b');
  R(c, x + 1, y + 3, 9, 1, '#f0ca87'); for(let dx=2;dx<10;dx+=3) R(c,x+dx,y+2,1,2,'#947142');
  R(c,x-1,y+1,2,1,'#6d934d'); R(c,x+10,y+1,2,1,'#6d934d');
}

function drawPalm(c: CanvasRenderingContext2D, x: number, y: number, t: number, motion: boolean) {
  R(c, x - 14, y, 30, 4, '#425f40');
  for (let row = 0; row < 11; row++) {
    const bend = Math.round(row * 0.5);
    R(c, x - 3 - bend, y - 7 - row * 7, 8, 8, row % 2 ? '#8e6946' : '#a27b50');
    R(c, x - 1 - bend, y - 7 - row * 7, 2, 7, '#c49a65');
    R(c,x - 3 - bend,y - 2 - row * 7,7,1,'#6d5036'); R(c,x+2-bend,y-6-row*7,1,4,'#765639');
  }
  const tx = x - 8, ty = y - 83;
  for (const dir of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const sway = motion ? Math.round(Math.sin(t * 1.6 + x * .02) * i * .3) : 0;
      R(c, tx + dir * i * 6 - (dir < 0 ? 6 : 0) + sway, ty + i * 3, 9, 4, i % 2 ? '#315f3d' : '#3e7445');
      R(c, tx + dir * i * 6 - (dir < 0 ? 5 : 0) + sway, ty + i * 3 + 4, 4, 6, '#4d854e');
      R(c, tx + dir * i * 6 - (dir < 0 ? 5 : 0) + sway, ty + i * 3, 6, 1, '#80a85e');
      if(i>1) { R(c,tx+dir*i*6+sway,ty+i*3+7,2,5+i%2*2,'#315b3d'); R(c,tx+dir*i*6+sway+2,ty+i*3+4,2,5,'#6f9b53'); }
    }
  }
  R(c, tx - 8, ty - 5, 17, 5, '#50814a');
  R(c, tx - 5, ty + 2, 5, 5, '#ad864c'); R(c, tx + 1, ty + 3, 5, 5, '#8a693f'); R(c,tx-4,ty+3,2,1,'#ddbb77'); R(c,tx+2,ty+4,2,1,'#cbaa69');
  for(let i=0;i<5;i++) { R(c,tx-2+i*3,ty-7-i*2,3,2,i%2?'#709d58':'#487a47'); }
}

function drawStoneLantern(c: CanvasRenderingContext2D, x: number, y: number) {
  R(c, x - 11, y, 22, 4, '#465746');
  R(c, x - 8, y - 4, 16, 4, '#786d5b'); R(c, x - 4, y - 18, 8, 14, '#a1957c');
  R(c, x - 8, y - 20, 16, 4, '#62594d');
  R(c, x - 7, y - 33, 14, 13, '#9c8c73'); R(c, x - 4, y - 30, 8, 7, '#4a4940');
  R(c, x - 2, y - 28, 4, 4, '#e8c777');
  R(c, x - 11, y - 36, 22, 4, '#675d4f'); R(c, x - 6, y - 39, 12, 3, '#a7977d');
  R(c, x - 2, y - 42, 4, 3, '#6d604f');
  R(c,x-7,y-2,14,1,'#b0a58d'); R(c,x-3,y-17,1,11,'#c7b79b'); R(c,x+3,y-17,1,11,'#625b4e');
  R(c,x-9,y-34,18,1,'#c0ae8d'); R(c,x-1,y-29,2,4,'#ffe2a0'); R(c,x-4,y-22,8,1,'#d1b890');
}

function drawRoadDrain(c: CanvasRenderingContext2D, x: number, y: number) {
  R(c, x, y, 31, 7, '#554d45'); R(c, x + 2, y + 1, 27, 5, '#343a36');
  for (let dx = 4; dx < 28; dx += 5) R(c, x + dx, y + 1, 2, 5, '#8c8879');
}

function drawCourtyardWall(c: CanvasRenderingContext2D, x: number, y: number, width: number) {
  // A single continuous body prevents gaps at joins; terminal piers always sit on both ends.
  R(c,x,y+21,width,4,'#3d5036'); R(c,x,y,width,22,'#93452f');
  R(c,x,y+2,width,16,'#a95538'); R(c,x,y,width,3,'#d48b61');
  R(c,x,y+3,width,2,'#773828'); R(c,x,y+18,width,3,'#713627');
  R(c,x,y+21,width,1,'#c47450');
  for(let row=0;row<3;row++) {
    const yy=y+6+row*4;
    R(c,x+2,yy,width-4,1,'#c7714b');
    for(let dx=4+(row%2)*8;dx<width-4;dx+=16) {
      R(c,x+dx,yy+1,1,3,'#783b2a');
      if(dx+3<width-3) R(c,x+dx+2,yy+1,3,1,'#d18257');
    }
  }
  const post=(px:number) => {
    R(c,px,y-5,7,28,'#773b2b'); R(c,px+1,y-4,4,24,'#ac5739');
    R(c,px+1,y-3,2,22,'#cf7950'); R(c,px+5,y-3,1,22,'#5e3428');
    R(c,px-1,y+1,9,2,'#edb679'); R(c,px-1,y+16,9,2,'#6d392c');
    R(c,px-2,y-8,11,4,'#9a603f'); R(c,px-2,y-9,11,2,'#e4b579');
    R(c,px+1,y-12,5,4,'#9c603e'); R(c,px+2,y-13,3,2,'#f1ca83');
    R(c,px+2,y+7,3,3,'#e5ae73'); R(c,px+3,y+8,1,1,'#79402e');
    R(c,px-1,y+20,9,2,'#573a2b');
  };
  post(x);
  for(let dx=44;dx<width-12;dx+=44) post(x+dx);
  post(x+width-7);
}

function drawSawhorseBarrier(c: CanvasRenderingContext2D, x: number, y: number) {
  R(c, x - 2, y + 10, 36, 4, 'rgba(0,0,0,0.28)');
  R(c, x + 2, y - 4, 3, 16, '#7a5230');
  R(c, x + 27, y - 4, 3, 16, '#7a5230');
  R(c, x, y - 6, 32, 6, '#f2efe6');
  for (let sx = 0; sx < 32; sx += 8) R(c, x + sx, y - 6, 4, 6, '#e0482d');
  R(c,x,y-6,32,1,'#fff6d9'); R(c,x,y-1,32,1,'#9f392b');
  for(const dx of [3,27]) { R(c,x+dx,y-4,2,2,'#594633'); R(c,x+dx,y+6,2,1,'#d5a775'); }
}

function drawTrafficCone(c: CanvasRenderingContext2D, x: number, y: number) {
  R(c, x - 5, y + 2, 10, 3, 'rgba(0,0,0,0.28)');
  R(c, x - 5, y, 10, 3, '#d94e28');
  R(c, x - 3, y - 7, 6, 7, '#f26430');
  R(c, x - 3, y - 4, 6, 2, '#faf6eb');
  R(c, x - 2, y - 11, 4, 4, '#f26430'); R(c,x-2,y-10,1,6,'#ff9c53');
  R(c,x-4,y+2,8,1,'#a93b27'); R(c,x-2,y-4,4,1,'#ffffff');
}

/** Beached jukung: hand-painted hull, bamboo outriggers and fishing gear. */
function drawBeachJukung(c:CanvasRenderingContext2D,x:number,y:number,variant:number) {
  const edge='#4d382b', wood='#916947', rope='#e3c896';
  const red=variant?'#286d7a':'#a84b34', mid=variant?'#5495a0':'#d57952', light=variant?'#a6cfbe':'#e7a475';
  // Shadow, keel supports and sand underneath keep the boat grounded.
  R(c,x-9,y+5,113,4,'#a8926b');R(c,x-2,y+8,94,2,'#b59e76');
  for(const dx of [18,70]) {R(c,x+dx,y+1,8,7,edge);R(c,x+dx+1,y+1,6,2,'#b78a5a');R(c,x+dx-2,y+6,12,2,'#74543b');}
  // Far outrigger and bamboo booms, tied with dark woven rattan.
  R(c,x-3,y-20,98,3,edge);R(c,x,y-20,92,2,'#c8aa70');
  R(c,x-7,y-21,8,3,red);R(c,x+94,y-21,8,3,red);
  for(const dx of [18,69]) {
    R(c,x+dx,y-18,3,22,edge);R(c,x+dx+1,y-17,1,19,rope);
    for(const yy of [-17,-13,-2]) R(c,x+dx-1,y+yy,5,1,'#775337');
  }
  // Thick gunwale, open cockpit, ribs and carved curved hull.
  R(c,x-5,y-10,103,4,edge);R(c,x-3,y-12,99,3,wood);
  R(c,x+1,y-11,92,2,'#d1a77b');R(c,x+4,y-9,86,4,'#5b4131');
  R(c,x+8,y-8,78,2,'#ad8053');
  for(const dx of [20,45,69]){R(c,x+dx,y-10,4,5,'#e1be83');R(c,x+dx,y-7,4,1,'#755239');}
  for(let row=0;row<5;row++) {
    const inset=[0,2,4,7,12][row];
    R(c,x-4+inset,y-6+row*2,100-inset*2,2,row===0?'#e1c99e':row===1?red:row===2?mid:row===3?red:'#514235');
  }
  R(c,x+9,y-5,72,1,light); R(c,x+8,y-1,75,1,'#e4d6a8');
  for(let k=0;k<9;k++){R(c,x+12+k*8,y-3,3,1,'#f0cf72');R(c,x+14+k*8,y-2,1,1,'#653c2c');}
  // Stepped raised prow, stern fin, painted eye and gold trim.
  for(let j=0;j<5;j++) {R(c,x+91+j*2,y-11-j*2,4,3,edge);R(c,x+92+j*2,y-12-j*2,2,2,'#e8d6ae');}
  R(c,x+98,y-22,5,2,'#d5ae57');R(c,x+85,y-7,6,4,'#e8e5cb');R(c,x+88,y-6,2,2,'#2e322b');
  R(c,x-7,y-17,4,10,edge);R(c,x-6,y-18,2,9,'#d4b57e');R(c,x-8,y-19,5,2,'#d7a94d');
  // Low furled striped sail and mast do not obscure the route or pier.
  R(c,x+48,y-34,3,24,edge);R(c,x+49,y-34,1,22,'#e3c58a');
  for(let j=0;j<11;j++) {
    const xx=x+29+j*4, yy=y-14-Math.floor(j*.9);
    R(c,xx,yy,4,3,edge);R(c,xx,yy+1,4,2,j%3===0?red:j%3===1?'#eee3c5':'#d4b25f');
  }
  R(c,x+51,y-34,11,2,variant?'#e6ded0':'#c64d34');R(c,x+51,y-32,11,2,'#f2e8ce');
  // Near bamboo float and a pair of lashings; each is stepped and outlined.
  R(c,x+3,y+10,91,3,edge);R(c,x+6,y+10,85,2,'#d3ba80');R(c,x+13,y+10,25,1,'#f0dda8');
  for(const dx of [18,69]){R(c,x+dx,y+3,3,9,wood);R(c,x+dx+1,y+3,1,7,'#edcf97');R(c,x+dx-2,y+7,7,2,'#57412d');R(c,x+dx-1,y+7,5,1,'#dbba7c');}
  R(c,x,y+9,5,3,red);R(c,x+93,y+9,5,3,red);
  // Fishing net, basket and a coiled line: muted, detailed coastal props.
  R(c,x+32,y-10,12,3,'#728873');R(c,x+34,y-12,8,3,'#a5b89b');
  for(let j=0;j<3;j++){R(c,x+34+j*3,y-11,1,3,'#e0d6ae');R(c,x+34,y-10+j,8,1,'#768d7d');}
  R(c,x+58,y-11,10,4,'#775536');R(c,x+59,y-12,8,2,'#d0a367');R(c,x+60,y-10,1,2,'#dfbd83');R(c,x+64,y-10,1,2,'#dfbd83');
  // Plank seams and hand-driven fasteners.
  R(c,x+14,y-1,19,1,'#97603f'); R(c,x+50,y-1,19,1,'#97603f'); for(const dx of [17,30,57,70]) R(c,x+dx,y,1,1,'#edc88b');
  // Carved bow chevrons and stern cap.
  R(c,x+81,y-8,2,1,'#f2d688'); R(c,x+83,y-7,2,1,'#f2d688'); R(c,x-6,y-15,2,1,'#f2d688');
  // Reinforced ribs and little cross-seat pegs.
  for(const dx of [20,45,69]) {R(c,x+dx+1,y-10,1,3,'#f3d5a1'); R(c,x+dx+3,y-9,1,2,'#67472f');}
  // Bamboo joints and bindings on the far float.
  for(const dx of [9,37,62,84]) {R(c,x+dx,y-20,1,2,'#8a6b43'); R(c,x+dx+1,y-20,2,1,'#e7d29d');}
  // Near float nodes and sunlit tips.
  for(const dx of [12,39,65,85]) {R(c,x+dx,y+10,1,2,'#8c7048'); R(c,x+dx+1,y+10,3,1,'#f0d9a3');}
  // Crossed rattan lashings secure the booms.
  for(const dx of [18,69]) {R(c,x+dx-1,y+6,1,3,'#ecd095'); R(c,x+dx+3,y+7,1,2,'#9c7448');}
  // Mast foot, furled sail stitching and tie-downs.
  R(c,x+47,y-12,5,2,'#705037'); for(const dx of [32,44,56,68]) R(c,x+dx,y-14-Math.floor((dx-29)/4*.9),1,2,'#e6c28a');
  // Basket weave, rim and fishing-net knots.
  R(c,x+59,y-11,8,1,'#ecd09b'); R(c,x+61,y-9,1,2,'#4e402c'); R(c,x+65,y-9,1,2,'#4e402c'); R(c,x+37,y-10,1,1,'#e4dcb6');
  // Small paddle nested inside the hull.
  R(c,x+73,y-10,11,1,'#e8c991'); R(c,x+83,y-11,4,2,'#bc8b57'); R(c,x+84,y-11,2,1,'#f3d29a');
  // Painted waterline dashes and a glint in the protective eye.
  for(const dx of [16,28,40,52,64,76]) R(c,x+dx,y-4,3,1,'#f3d598'); R(c,x+88,y-6,1,1,'#fff3ce');
}

export function getBaliBackground(width: number, height: number): HTMLCanvasElement {
  if (cachedBaliBg) return cachedBaliBg;
  const cv = document.createElement('canvas');
  cv.width = width; cv.height = height;
  const c = cv.getContext('2d')!;
  c.imageSmoothingEnabled = false;

  // Bali Sea: many narrow color steps, animated-looking pixel ripples and shallow-water shoals.
  const seaPalette = ['#24617a','#286a80','#2d7488','#32828f','#3b9099','#459fa3','#56ada9','#6ab9af','#83c7bc','#a2d9cb'];
  for (let y = 0; y < 194; y += 4) {
    const idx = Math.min(seaPalette.length - 1, Math.floor(y / 20));
    R(c, 0, y, width, 4, seaPalette[idx]);
  }
  for (let i = 0; i < 1500; i++) {
    const x = Math.floor(hash(i, 201) * width), y = Math.floor(hash(i, 202) * 190);
    const shallow = y > 125;
    const tone = i % 4 === 0 ? (shallow ? '#b4ddd0' : '#6298a0') : i % 4 === 1 ? (shallow ? '#66b1ae' : '#2c7181') : (shallow ? '#84c8bd' : '#3d8290');
    R(c, x, y, 2 + (i % 6) * 2, 1, tone);
    if (i % 9 === 0) R(c, x + 4, y + 2, 8 + i % 7, 1, tone);
  }
  for (let x = 0; x < width; x += 32) {
    const y = 185 + Math.floor(hash(x, 5) * 5);
    R(c, x, y, 22 + Math.floor(hash(x, 6) * 10), 2, '#d1eee1');
    R(c, x + 5, y + 3, 13, 1, '#edf4d9');
  }

  // Golden North Bali Beach Sand (y = 195..248)
  R(c, 0, 194, width, 54, '#d8c195');
  for (let x = 0; x < width; x += 20) {
    const wave = Math.floor(hash(x, 235) * 5);
    R(c, x, 194 + wave, 20, 3, '#eef0d5');
    R(c, x + 3, 199 + wave, 10, 1, '#f4e5bc');
    R(c, x, 240 + wave, 20, 8, '#c2ae80');
  }

  // Fine sand grains and wind-shaped ridges, beneath the pier and shoreline props.
  for(let i=0;i<520;i++) {
    const sx=Math.floor(hash(i,913)*width), sy=202+Math.floor(hash(i,914)*39);
    R(c,sx,sy,1+i%3,1,i%4===0?'#f0dfb9':i%4===1?'#c5ac7e':'#ddc99f');
    if(i%29===0){ R(c,sx+3,sy+1,6,1,'#e9d8b2'); R(c,sx+1,sy+2,4,1,'#cbb589'); }
  }

  textureTerrain(c, 0, 202, width, 39, 'sand', 401);

  // Kayu Ulin & Carved Stone Pelabuhan Buleleng Harbor Pier (x = 216..284, y = 96..252)
  for (let py = 104; py <= 236; py += 22) {
    R(c, 212, py, 6, 18, '#3b2818');
    R(c, 282, py, 6, 18, '#3b2818');
  }
  R(c, 216, 96, 68, 158, '#6e4f32');
  for (let py = 100; py < 252; py += 6) {
    R(c, 218, py, 64, 4, ((py / 6) | 0) % 2 === 0 ? '#a87e4f' : '#966e42');
  }
  R(c, 216, 96, 4, 158, '#cfa56e');
  R(c, 280, 96, 4, 158, '#cfa56e');
  // Pilings and rope rail define the pier edges without blocking its walking lane.
  for (let py = 106; py < 248; py += 24) {
    for (const px of [211, 282]) {
      R(c, px - 2, py + 1, 8, 12, '#5c4530'); R(c, px - 1, py, 6, 3, '#e0b77c');
      R(c, px, py + 5, 4, 2, '#d0ad74');
    }
  }
  R(c, 214, 113, 2, 112, '#d3b37f'); R(c, 283, 113, 2, 112, '#d3b37f');


  // 2. Kota Singaraja Lush Courtyard Grass, Stone Pavements & Terracotta Sidewalks (y = 248..height)
  R(c, 0, 248, width, height - 248, '#648b55');
  // Low-contrast layered grass like Kalimantan: irregular clover, blades and tiny blossoms.
  // Sparse clusters avoid the former oversized rectangular patches.
  for (let gy=252; gy<height-4; gy+=9) for(let gx=2; gx<width-5; gx+=9) {
    const n=hash(gx*.57,gy*.61);
    if(n<.48) continue;
    const xx=gx+Math.floor(hash(gy,gx)*5), yy=gy+Math.floor(hash(gx,gy)*4);
    R(c,xx,yy,n>.83?4:3,2,n>.83?'#78985f':n>.65?'#587d4a':'#6e9158');
    if(n>.73) { R(c,xx+1,yy-2,1,2,'#72965a'); R(c,xx+3,yy-1,1,2,'#4e7546'); }
  }
  for(let i=0;i<130;i++) {
    const gx=Math.floor(hash(i,611)*width), gy=253+Math.floor(hash(i,612)*(height-258));
    const shade=i%2?'#5b804c':'#71945a';
    R(c,gx+2,gy,7,1,shade); R(c,gx,gy+1,11,2,shade); R(c,gx+2,gy+3,7,1,shade);
    R(c,gx+3,gy,2,1,'#85a66d');
    if(i%7===0) { R(c,gx+4,gy-2,2,2,i%14?'#f1e8c9':'#e6c56d'); }
  }

  textureTerrain(c, 0, 248, width, height-248, 'tropical', 409);

  // Harbor Avenue Paving leading from Pier through Candi Bentar to Main Street (x = 212..288, y = 248..430)
  R(c, 208, 248, 84, 186, '#9c9284');
  for (let py=250;py<430;py+=12) {
    const row=Math.floor((py-250)/12), offset=row%2?8:0;
    for(let px=210-offset;px<290;px+=16) {
      const left=Math.max(px,210), right=Math.min(px+15,290);
      if(right<=left)continue;
      const tone=hash(px,row)>.53?'#bcb19f':'#aaa08e';
      R(c,left,py,right-left,10,tone); R(c,left+1,py+1,Math.max(1,right-left-3),1,'#d3c9b5');
      if(right-left>8 && hash(row,px)>.6)R(c,left+3,py+6,4,1,'#918978');
    }
  }

  // 3. KOTA SINGARAJA MAIN ROAD (`y = 426..542`) — VISIBLY BROKEN, CRACKED & FULL OF POTHOLES!
  // Terracotta Balinese brick sidewalks north & south of the road
  R(c, 0, 404, width, 22, '#b86c4f');
  R(c, 0, 422, width, 4, '#d9cbb8');
  R(c, 0, 542, width, 22, '#b86c4f');
  R(c, 0, 542, width, 4, '#d9cbb8');
  // Running-bond terracotta paving and individual weathered brick highlights.
  for (const sy of [404,546]) for(let row=0;row<2;row++) {
    const yy=sy+row*8, offset=row%2?9:0;
    R(c,0,yy+7,width,1,'#9b503a');
    for(let xx=-offset;xx<width;xx+=18) {
      if(xx>=0) R(c,xx,yy,1,7,'#985039');
      if(xx+3>=0) R(c,xx+3,yy+1,10,1,'#d18b65');
      if(hash(xx,sy+row)>.75 && xx+7>=0) R(c,xx+7,yy+4,4,1,'#ad5e43');
    }
  }
  // Weathered grey-charcoal city asphalt
  R(c, 0, 426, width, 116, '#4f4d4a');
  for (let i = 0; i < 520; i++) {
    const x = 76 + Math.floor(hash(i, 221) * 1314), y = 428 + Math.floor(hash(i, 222) * 112);
    R(c, x, y, 2 + (i % 4) * 2, 1, i % 3 === 0 ? '#66625b' : i % 3 === 1 ? '#454641' : '#595752');
  }
  // Old, uneven asphalt patches tell the story of years of wear.
  for (const [x, y, w] of [[160,449,70],[366,494,32],[588,437,45],[798,510,32],[1072,449,72],[1190,505,65]] as [number,number,number][]) {
    R(c, x + 3, y, w - 6, 2, '#575650'); R(c, x, y + 2, w, 8, '#575650'); R(c, x + 4, y + 10, w - 9, 2, '#575650');
  }
  // Faded broken center lane dashes
  for (let rx = 4; rx < width; rx += 46) {
    if (rx > 410 && rx < 470) continue; // wiped out by huge pothole!
    if (rx > 690 && rx < 755) continue;
    R(c, rx, 482, 24, 4, '#cfc49b');
  }

  // Subtle aggregate, tar seams and small exposed stones across the full road.
  for (let i=0; i<560; i++) {
    const ax=Math.floor(hash(i,731)*width), ay=428+Math.floor(hash(i,732)*110);
    R(c,ax,ay,1+(i%3),1,i%4===0?'#777268':i%4===1?'#393c39':'#5d5b55');
  }
  for (const [sx,sy] of [[70,455],[252,525],[505,518],[770,438],[1028,518],[1280,447]] as [number,number][]) {
    for(let j=0;j<7;j++){R(c,sx+j*4,sy+(j%3===0?1:0),4,1,'#3c3c39'); if(j%2===0)R(c,sx+j*4+2,sy+2,2,1,'#777168');}
  }

  // Major Broken Road Craters, Cracks, Flooded Potholes, Barriers & Cones!
  drawBrokenRoadPothole(c, 298, 456, 46, 26, true);
  drawBrokenRoadPothole(c, 412, 472, 62, 34, true);
  drawBrokenRoadPothole(c, 536, 440, 44, 24, false);
  drawBrokenRoadPothole(c, 618, 494, 52, 28, true);
  drawBrokenRoadPothole(c, 712, 454, 66, 36, true);
  drawBrokenRoadPothole(c, 846, 488, 48, 26, false);
  drawBrokenRoadPothole(c, 988, 456, 56, 30, true);
  drawSawhorseBarrier(c, 382, 438);
  drawSawhorseBarrier(c, 688, 512);
  drawTrafficCone(c, 288, 452);
  drawTrafficCone(c, 482, 502);
  drawTrafficCone(c, 608, 492);
  drawTrafficCone(c, 786, 482);
  drawTrafficCone(c, 904, 510);

  // 4. Traditional Balinese Bale Shophouse Row & Courtyard Walls along North Boulevard
  // West Balinese Bale Warung Kopi (decorative)
  R(c, 430, 294, 156, 108, '#38291e');
  R(c, 436, 306, 144, 96, '#dfd3be');
  poly(c, [[418, 312], [456, 268], [560, 268], [598, 312]], '#b5462b');
  R(c, 418, 310, 180, 5, '#e3b454');
  R(c, 456, 344, 42, 58, '#5c3f28');
  R(c, 516, 344, 44, 34, '#6e8c96');

  // THE EMPTY SHOP (Ruko Tua Kosong -> Posko Donasi Perbaikan Jalan!) at x = 804..956, y = 278..404
  R(c, 796, 394, 168, 14, 'rgba(12, 18, 14, 0.32)');
  // Stone plinth + weathered cream plaster walls
  R(c, 804, 304, 152, 98, '#cfc3ae');
  R(c, 804, 388, 152, 14, '#7d6f61');
  // Traditional Balinese terracotta tile roof with carved ridge finials
  poly(c, [[790, 312], [830, 264], [930, 264], [970, 312]], '#a63e26');
  poly(c, [[798, 310], [834, 270], [926, 270], [962, 310]], '#c24d31');
  R(c, 830, 262, 100, 4, '#e6b856');
  R(c, 790, 310, 180, 5, '#e6b856');
  // Shuttered wooden shopfront & open counter alcove
  R(c, 824, 336, 52, 54, '#543b26');
  for (let sy = 340; sy < 388; sy += 6) R(c, 827, sy, 46, 4, '#6e4e34');
  R(c, 890, 336, 46, 64, '#422e1e');
  R(c, 894, 340, 38, 58, '#5e422b');
  // Empty wooden crates beside the shop
  R(c, 774, 376, 24, 22, '#9e7848'); R(c, 774, 376, 24, 3, '#cfa870');

  // Pura precinct: stone paving and terracotta boundary walls, not a flat green box.
  R(c, 1054, 268, 174, 128, '#6c5848');
  R(c, 1058, 272, 166, 120, '#aaa18c');
  for (let yy = 274; yy < 390; yy += 10) {
    for (let xx = 1060 + ((yy / 10 | 0) % 2) * 8; xx < 1220; xx += 16) {
      R(c, xx, yy, Math.min(14, 1220 - xx), 8, (xx + yy) % 3 ? '#c3b7a0' : '#b6aa93');
      R(c, xx + 2, yy + 1, 8, 1, '#d1c4aa');
    }
  }
  // Raised carved rear and side walls with stone caps and brick joints.
  for (const [wx, wy, ww, wh] of [[1054,268,174,10],[1054,274,8,122],[1220,274,8,122]] as [number,number,number,number][]) {
    R(c, wx, wy, ww, wh, '#813f2e'); R(c, wx + 1, wy + 1, ww - 2, 3, '#d08860');
    for (let dx = 3; dx < ww - 2; dx += 12) R(c, wx + dx, wy + 5, 8, 1, '#bb6a4a');
  }
  for (const px of [1054,1218]) {
    R(c,px,280,10,112,'#9b4a32'); R(c,px-2,276,14,5,'#dfaa73');
    for (let yy=286;yy<390;yy+=9) { R(c,px+1,yy,8,1,'#d0774e'); R(c,px+4,yy+2,1,4,'#6c382d'); }
  }

  // Residential neighborhood south of the boulevard: tiled homes, gardens and paths.
  // Stone footpaths tie the houses into the same continuous town as the main road.
  // Each entrance connects around its building to the road, instead of ending at a wall.
  for (const [px, door] of [[350, 476], [1100, 1226]] as [number, number][]) {
    // Route around the west side of each house and meet its front step.
    R(c, px - 20, 562, 40, 146, '#867f6d');
    R(c, px - 20, 690, door - px + 42, 18, '#867f6d');
    for (let yy = 564; yy < 708; yy += 10) for (let xx = px - 18; xx < px + 18; xx += 12)
      { const col=hash(xx,yy)>.5?'#b9af98':'#a9a18d'; R(c,xx,yy,10,Math.min(8,708-yy),col); R(c,xx+1,yy+1,6,1,'#d0c4aa'); if(hash(yy,xx)>.7)R(c,xx+6,yy+5,2,1,'#8d8878'); }
    for (let xx = px + 18; xx < door + 20; xx += 12) {
      R(c, xx, 692, 10, 7, hash(xx,692)>.5?'#b7ad95':'#c1b69d'); R(c, xx, 701, 10, 6, '#b9af98');
      R(c,xx+1,693,7,1,'#d2c8ad'); R(c,xx+1,702,7,1,'#d2c8ad');
    }
    R(c, door - 18, 682, 36, 11, '#b9ae95');
  }

  // Layered garden hedges, fences, planters and small roadside stalls.
  for (const [x, y, len] of [[64, 584, 182], [752, 581, 168], [1250, 584, 130]] as [number, number, number][]) {
    R(c, x, y + 7, len, 7, '#45603a');
    for (let dx = 0; dx < len; dx += 14) {
      R(c, x + dx, y, 13, 11, dx % 28 ? '#54834b' : '#609250');
      R(c, x + dx + 2, y - 2, 8, 3, '#82aa67');
      if (dx % 42 === 0) R(c, x + dx + 6, y, 2, 2, '#f4e3ca');
    }
  }
  // Garden precincts, stone lamps, Balinese offerings and coastal palms.
  drawStoneLantern(c, 1068, 387); drawStoneLantern(c, 1210, 387);
  drawOffering(c, 1069, 391); drawOffering(c, 1201, 391); drawOffering(c, 812, 398);
  // A small roadside produce cart with a striped awning and baskets.
  R(c, 1301, 366, 70, 5, '#40523a');
  R(c, 1306, 330, 4, 36, '#654631'); R(c, 1357, 330, 4, 36, '#654631');
  R(c, 1301, 333, 65, 7, '#e6d3a8');
  for (let x = 1301; x < 1365; x += 16) R(c, x, 333, 8, 7, '#b95036');
  R(c, 1304, 351, 60, 14, '#795337'); R(c, 1302, 349, 64, 4, '#c49962');
  for (let x = 1310; x < 1357; x += 11) {
    R(c, x, 342, 9, 7, '#b7814c'); R(c, x + 1, 340, 3, 3, '#e4b64e');
    R(c, x + 5, 341, 3, 3, '#7b9b4d');
  }
  // Two grounded, hand-painted fishing jukung on the beach; the pier boat and
  // voyage sprite retain their original scale and route.
  drawBeachJukung(c, 87, 220, 0);
  drawBeachJukung(c, 1180, 220, 1);
  for (const x of [188, 1120]) {
    R(c,x,234,17,5,'#9c7d56');R(c,x+2,233,13,2,'#ddc18a');
    R(c,x+4,235,9,2,'#b69663');R(c,x+6,235,5,1,'#eee0b8');
  }

  // Candi Bentar Harbor Gateway & Frangipani Trees
  drawCandiBentar(c, 250, 304);
  // Hand-placed pixel details: tilework, weathering and street furniture.
  // Roof shingles follow the stepped roof silhouette rather than floating outside it.
  for (const [left, right, top] of [[418, 598, 268], [790, 970, 264]] as [number, number, number][]) {
    for (let row = 1; row <= 5; row++) {
      const yy = top + row * 7;
      const inset = Math.max(0, 40 - row * 7);
      for (let xx = left + inset + (row % 2) * 6; xx < right - inset - 6; xx += 12) {
        R(c, xx, yy, 8, 1, row % 2 ? '#e0754d' : '#893521');
        R(c, xx + 8, yy + 1, 1, 3, '#963820');
      }
    }
  }
  // Masonry and curb joints give the street the same hand-built texture as the mainland.
  for (let x = 78; x < 1390; x += 18) {
    R(c, x, 408, 1, 10, '#96503b'); R(c, x + 9, 548, 1, 10, '#96503b');
    R(c, x + 4, 405, 10, 1, '#d18b65'); R(c, x, 557, 10, 1, '#d18b65');
  }
  for (let i = 0; i < 180; i++) {
    const x = 80 + Math.floor(hash(i, 71) * 1300), y = 429 + Math.floor(hash(i, 72) * 110);
    R(c, x, y, i % 3 === 0 ? 3 : 2, 1, i % 2 ? '#66635c' : '#3e3d3a');
  }
  // Harbor sand pebbles and foam break up the flat water bands.
  for (let i = 0; i < 95; i++) {
    const x = Math.floor(hash(i, 81) * width), y = 10 + Math.floor(hash(i, 82) * 174);
    if (x > 200 && x < 420 && y > 70) continue;
    R(c, x, y, 5 + (i % 4) * 3, 1, i % 2 ? '#54b3c0' : '#2b8ca5');
  }
  for (let i = 0; i < 95; i++) {
    const x = Math.floor(hash(i, 91) * width), y = 199 + Math.floor(hash(i, 92) * 46);
    if (x > 205 && x < 292) continue;
    R(c, x, y, 2 + i % 3, 1, i % 2 ? '#d6b97d' : '#fff0bd');
  }
  // Shop timber framing, stonework, windows and terracotta pots.
  for (const x of [805, 949]) { R(c, x, 314, 5, 74, '#a78b6d'); R(c, x + 1, 314, 1, 74, '#e6d4b9'); }
  for (let y = 391; y < 402; y += 5) for (let x = 807 + (y % 2) * 5; x < 950; x += 16) R(c, x, y, 14, 1, '#a99b87');
  R(c, 891, 338, 44, 3, '#ba9060'); R(c, 890, 386, 46, 3, '#ba9060');
  R(c, 921, 360, 2, 3, '#e4c678');
  for (const x of [786, 962]) {
    R(c, x, 389, 13, 11, '#a6452e'); R(c, x - 1, 388, 15, 3, '#d9794e');
    R(c, x + 3, 378, 7, 11, '#3d8246'); R(c, x, 380, 12, 5, '#60a953');
    R(c, x + 5, 377, 3, 3, '#f7e8d1');
  }
  // Wooden benches and pixel street lamps along the promenade, clear of the path.
  for (const x of [326, 1210]) {
    R(c, x, 347, 4, 50, '#423b35'); R(c, x - 3, 392, 10, 5, '#726458');
    R(c, x - 4, 342, 12, 8, '#40362e'); R(c, x - 2, 343, 8, 5, '#f6d485');
    R(c, x - 5, 340, 14, 3, '#423b35');
  }

  // Brickwork, temple ornament and richer old-town storefront details.
  for (let y = 270; y < 312; y += 7) {
    for (const gx of [173, 294]) {
      const inset = Math.floor((312 - y) / 12) * 3;
      for (let x = gx + inset; x < gx + 31 - inset; x += 9) {
        R(c, x, y, 7, 1, '#e07b54'); R(c, x + 7, y + 1, 1, 3, '#7e3020');
      }
    }
  }
  // Carved beams and colorful coffee-warung windows and counter.
  R(c, 434, 315, 148, 5, '#624332'); R(c, 440, 320, 5, 79, '#a47951');
  R(c, 572, 320, 5, 79, '#a47951');
  R(c, 453, 340, 48, 4, '#bd9465'); R(c, 460, 348, 34, 44, '#78563a');
  R(c, 463, 351, 12, 19, '#a67b4d'); R(c, 478, 351, 12, 19, '#a67b4d');
  R(c, 489, 376, 2, 3, '#f5db89');
  R(c, 512, 340, 52, 42, '#654934'); R(c, 516, 344, 44, 34, '#77948c');
  R(c, 519, 347, 15, 10, '#c3d2b8'); R(c, 536, 344, 4, 34, '#73543a');
  R(c, 516, 359, 44, 3, '#73543a'); R(c, 509, 381, 58, 5, '#bd9060');
  for (const x of [525, 538, 551]) { R(c, x, 375, 7, 6, '#ae6945'); R(c, x + 2, 371, 3, 4, '#5c9758'); }
  for (const x of [438, 568]) { R(c, x, 385, 10, 14, '#a35b3d'); R(c, x - 1, 384, 12, 3, '#ce8d62'); R(c, x + 2, 377, 7, 7, '#628c50'); }
  // Road drains, repairs and fine branching cracks remain visible in both cutscene and free roam.
  for (const x of [125, 514, 800, 1110, 1300]) { drawRoadDrain(c, x, 422); drawRoadDrain(c, x + 18, 542); }
  for (const [x, y] of [[188, 457], [357, 512], [580, 471], [817, 450], [937, 519], [1093, 477], [1238, 506]] as [number, number][]) {
    for (let i = 0; i < 5; i++) R(c, x + i * 4, y + (i % 2) * 2, 5, 1, '#343431');
    R(c, x + 8, y + 2, 1, 6, '#343431'); R(c, x + 15, y - 4, 1, 5, '#343431');
    R(c, x + 3, y + 3, 6, 1, '#77736a');
  }
  // Stone shrine courtyard floor and gold-red ornament remain distinct from the street.
  for (let x = 1080; x < 1204; x += 16) {
    R(c, x, 375, 14, 2, '#b9a383'); R(c, x + 7, 378, 1, 8, '#d2bd97');
  }
  R(c, 1105, 362, 70, 4, '#d0ad6f');
  drawOffering(c, 1107, 382); drawOffering(c, 1160, 382);

  // Shop and warung carved eave brackets and individual roof-edge tile ends.
  for (const [left, right, y] of [[418, 598, 310], [790, 970, 310]] as [number,number,number][]) {
    R(c, left + 2, y + 5, right - left - 4, 3, '#654431');
    for (let x = left + 7; x < right - 4; x += 10) {
      R(c, x, y - 2, 7, 2, '#e7905a'); R(c, x + 7, y - 1, 2, 3, '#7d3728');
      R(c, x + 1, y + 5, 3, 3, '#b87d4f');
    }
    for (const x of [left + 20, right - 23]) {
      R(c, x, y + 7, 6, 8, '#79513a'); R(c, x + 1, y + 8, 2, 5, '#d4a66d');
    }
  }
  // Shop shutters: slats, ironwork and aged wood grain below the sign.
  for (let y = 340; y < 386; y += 6) {
    R(c, 828, y, 44, 1, '#a5784d'); R(c, 828, y + 4, 44, 1, '#493329');
    R(c, 831 + ((y * 7) % 28), y + 2, 8, 1, '#86613d');
  }
  for (const y of [347, 372]) { R(c, 825, y, 4, 3, '#292d29'); R(c, 869, y, 4, 3, '#292d29'); }
  R(c, 897, 345, 30, 1, '#a77b51'); R(c, 897, 374, 30, 1, '#a77b51');
  R(c, 899, 347, 2, 25, '#9c714b'); R(c, 925, 347, 2, 25, '#463323');
  // Bolts, planks, tie ropes and posts on the harbour pier.
  for (let y = 103; y < 244; y += 12) {
    R(c, 221, y, 2, 2, '#483d2c'); R(c, 277, y, 2, 2, '#483d2c');
    R(c, 230 + (y % 3) * 5, y + 2, 19, 1, '#c79d6b');
    R(c, 255, y + 4, 13, 1, '#765439');
  }
  for (const y of [105, 154, 203]) {
    for (const x of [210, 283]) {
      R(c, x, y, 7, 9, '#493526'); R(c, x + 1, y, 4, 2, '#e1bd81');
      R(c, x + 1, y + 4, 5, 2, '#bd9b68');
    }
  }
  // More variation in garden decorations: baskets, flowerbeds and stone edging.
  for (const [x,y] of [[72,604],[748,604],[1280,604],[615,379],[1280,390]] as [number,number][]) {
    R(c, x, y, 30, 7, '#385c39'); R(c, x + 2, y + 5, 26, 2, '#bba67a');
    for (let dx = 2; dx < 29; dx += 5) {
      R(c, x + dx, y - 2, 4, 6, '#729b55'); R(c, x + dx + 1, y - 3, 2, 2, dx % 2 ? '#f4dfbf' : '#e59880');
    }
  }

  // Garden details are clustered away from house entrances and walkways.
  for (const [gx, gy, count] of [[80,690,8],[150,707,6],[725,700,7],[930,704,7],[1018,586,6],[1285,714,7]] as [number,number,number][]) {
    for(let i=0;i<count;i++) {
      const xx=gx+i*9, yy=gy+(i%3)*3;
      R(c,xx,yy,7,3,'#406d40'); R(c,xx+2,yy-3,3,4,'#6c9b57');
      R(c,xx+1,yy-4,2,2,i%3===0?'#f1d89f':i%3===1?'#eeb8a5':'#f8e8d2');
    }
  }
  // Pebbles, shells, driftwood and woven fishing baskets give the shore a lived-in edge.
  for (const [sx,sy] of [[390,229],[530,225],[700,236],[900,222],[1050,237],[1330,227]] as [number,number][]) {
    R(c,sx,sy,10,3,'#b79a6b'); R(c,sx+2,sy-1,5,1,'#f5e5bd');
    R(c,sx+15,sy+3,3,2,'#f8efd2'); R(c,sx+20,sy+5,2,1,'#a38a69');
  }
  for (const [bx,by] of [[350,234],[1180,238]] as [number,number][]) {
    R(c,bx,by,15,6,'#a3784b'); R(c,bx+1,by+1,13,1,'#dec08a');
    for(let dx=2;dx<14;dx+=4) R(c,bx+dx,by+2,1,3,'#e0ba80');
    R(c,bx+4,by-3,7,3,'#7d9d91'); R(c,bx+5,by-2,2,1,'#d2e1cb');
  }

  // Rebuilt architectural sprites share one consistent pixel-art palette.
  drawShopSprite(c, 432, 402, false);
  drawShopSprite(c, 804, 402, true);
  drawShrineSprite(c, 1140, 366);

  cachedBaliBg = cv;
  return cv;
}

/**
 * Dynamic Shop Sign + Donation Table on the Kota Singaraja Shopfront (`x=880, y=322`)!
 * Before replacement: crooked faded plank `"TOKO KOSONG"`.
 * After replacement (`replaced === true`): gleaming emerald-and-gold Balinese carved board
 * `"POSKO DONASI JALAN"` + red-white bunting + active wooden `KOTAK DONASI` table!
 */
function paintBaliShopSignAndBooth(
  c: CanvasRenderingContext2D,
  replaced: boolean,
  t: number,
  wind: Wind,
  motion: boolean,
) {
  const cx = 880, sy = 318;
  if (!replaced) {
    // Flat, pixel-aligned sign: both lines fit within the wooden frame.
    R(c, cx - 58, sy - 14, 116, 27, '#39291e');
    R(c, cx - 55, sy - 11, 110, 21, '#7d6954');
    R(c, cx - 55, sy - 11, 110, 2, '#b39b7a');
    return;
  }

  // Architectural highlights and hand-carved details belong only to the renewed post.
  // Pixel-sized roof accents, decorative ridge, eaves and carved entrance brackets.
  for (let row=0;row<7;row++) {
    const yy=269+row*4, inset=Math.max(0,20-row*3);
    for(let xx=812+inset+(row%2)*5;xx<947-inset;xx+=10) {
      R(c,xx,yy,5,1,row%2?'#e79963':'#e48959'); R(c,xx+6,yy+1,1,2,'#783b2b');
    }
  }
  R(c,850,264,60,2,'#e7b779'); R(c,855,262,50,2,'#795039');
  for(const px of [847,908]) { R(c,px,260,5,6,'#875537'); R(c,px+1,258,3,3,'#f0c989'); }
  for (const px of [808,945]) {
    R(c,px,331,5,51,'#694730'); R(c,px+1,332,2,48,'#d5a672');
    for(let yy=337;yy<378;yy+=8){R(c,px+1,yy,3,1,'#f3d199');R(c,px+2,yy+2,2,2,'#a76c43');}
    R(c,px-2,330,9,3,'#dcb781'); R(c,px-2,380,9,3,'#6d4830');
  }
  for(let xx=816;xx<945;xx+=8) { R(c,xx,329,5,2,'#edcc91'); R(c,xx+1,331,3,2,'#95603e'); }

  // REPLACED STATE: Gleaming Emerald & Balinese Gold Carved Signboard + Festive Bunting + Donation Box!
  // Fixed attachment points: only the lower cloth edge moves, without detached flags.
  R(c, 802, 313, 156, 1, '#ead4a6');
  for (let i = 0; i < 9; i++) {
    const bx = 805 + i * 17;
    const flutter = motion ? Math.round(Math.sin(t * 3 + i * .7)) : 0;
    R(c, bx, 314, 11, 2, i % 2 ? '#f5e3bd' : '#c74e36');
    R(c, bx + 1, 316, 9, 2, i % 2 ? '#f5e3bd' : '#c74e36');
    R(c, bx + 2 + flutter, 318, 6, 2, i % 2 ? '#dfc69b' : '#ae432f');
    R(c, bx + 4 + flutter, 320, 2, 2, i % 2 ? '#dfc69b' : '#ae432f');
  }

  // Grand carved signboard: "DONASI PERBAIKAN JALAN"
  R(c, cx - 72, sy - 16, 144, 28, '#1a2e22');
  R(c, cx - 70, sy - 14, 140, 24, '#246b43');
  R(c, cx - 70, sy - 14, 140, 3, '#f5c84c');
  R(c, cx - 70, sy + 7, 140, 3, '#f5c84c');
  // Gold corner Balinese lotus ornaments
  R(c, cx - 68, sy - 12, 5, 5, '#ffe28a');
  R(c, cx + 63, sy - 12, 5, 5, '#ffe28a');

  // Twenty small, coordinated details turn the formerly shuttered shop into an
  // inviting, open community post. They only appear after the sign is replaced.
  // 1–4: recessed service opening, lit interior, plaster reveals and raised shutter.
  R(c,823,338,58,53,'#523b2d'); R(c,826,340,52,48,'#2d4539');
  R(c,829,342,46,42,'#536e52'); R(c,830,343,44,5,'#789276');
  R(c,825,338,3,50,'#d5ae78'); R(c,876,338,3,50,'#825c3b');
  R(c,825,337,54,5,'#5a3b2a'); R(c,827,337,50,2,'#d0a06a');
  for(let xx=829;xx<875;xx+=6) { R(c,xx,339,4,2,'#a97a4e'); }
  // 5–8: shelf, road-repair supplies, ledger and a small framed road plan.
  R(c,830,353,44,3,'#7b5135'); R(c,830,353,44,1,'#d5ae75');
  for(let j=0;j<5;j++) { const xx=832+j*8; R(c,xx,347,5,6,j%2?'#d3ad70':'#a9503c'); R(c,xx+1,346,3,1,'#e6cf9e'); }
  R(c,830,359,13,15,'#d9c9a7'); R(c,831,360,11,1,'#f3e4c2');
  R(c,832,363,8,1,'#967d63'); R(c,832,366,7,1,'#967d63'); R(c,832,369,9,1,'#967d63');
  R(c,851,358,20,14,'#634c36'); R(c,853,360,16,10,'#d8c9a6');
  R(c,855,366,12,2,'#7a8d6c'); R(c,861,361,2,7,'#b1815d');
  // 9–12: counter, carved front, open guest book and pencil.
  R(c,824,377,56,5,'#59402d'); R(c,825,376,54,3,'#d6aa71');
  R(c,827,382,50,8,'#966747'); R(c,829,384,46,1,'#bd9161');
  for(let xx=832;xx<875;xx+=8) { R(c,xx,386,4,2,'#cc9b68'); R(c,xx+1,387,2,1,'#6e4b35'); }
  R(c,843,373,17,3,'#f2e5c5'); R(c,851,373,1,3,'#a89c83'); R(c,844,374,5,1,'#aa9a7d');
  R(c,861,374,8,1,'#513a2b'); R(c,868,374,2,1,'#ead09b');
  // 13–16: welcoming open doorway, door leaf, floor tiles and wall lantern.
  R(c,892,341,39,51,'#493529'); R(c,895,343,31,46,'#293e35');
  R(c,898,346,25,40,'#4b6250'); R(c,899,346,23,3,'#789077');
  R(c,920,343,8,46,'#8a5c3b'); R(c,921,345,5,42,'#ad7c50');
  for(let yy=349;yy<383;yy+=10){R(c,922,yy,3,6,'#c3945e');} R(c,921,368,2,3,'#f1d28b');
  R(c,897,386,26,4,'#b9a482'); for(let xx=898;xx<922;xx+=6)R(c,xx,388,1,2,'#8c806b');
  R(c,886,344,5,10,'#604730'); R(c,887,346,3,5,'#f3cf7a'); R(c,885,343,7,2,'#614a31');
  // Copper hinges, service ledge trim, woven display baskets and interior lamplight.
  for(const yy of [351,378]) {R(c,925,yy,3,2,'#e2bd7b'); R(c,926,yy,1,1,'#64472d');}
  R(c,858,347,3,4,'#f4d991'); R(c,857,346,5,1,'#73523b');
  for(const xx of [831,839,867]) { R(c,xx,370,6,4,'#b18250'); R(c,xx+1,371,4,1,'#e4bd7e'); R(c,xx+2,372,1,2,'#77523b'); }
  R(c,899,350,23,1,'#a2ac84'); R(c,899,352,1,30,'#70836c');
  R(c,903,377,13,7,'#d0b381'); R(c,905,378,9,1,'#f0d8a6');
  for(let xx=904;xx<916;xx+=4) R(c,xx,380,2,2,'#96794f');

  // 17–20: entrance mat, notice, hanging plant and welcoming flowers.
  R(c,891,397,37,3,'#5a4b38'); R(c,894,396,31,2,'#ae8b5b');
  for(let xx=896;xx<923;xx+=5)R(c,xx,397,3,1,'#e3c18a');
  R(c,934,344,13,17,'#73543a'); R(c,935,345,11,15,'#f1dfb7');
  R(c,937,348,7,1,'#b88958'); R(c,937,351,7,1,'#a99576'); R(c,937,354,6,1,'#a99576'); R(c,937,357,8,1,'#a99576');
  R(c,812,333,1,6,'#725737'); R(c,808,338,9,3,'#ae754c'); R(c,809,341,7,4,'#8b5639');
  R(c,808,335,3,5,'#588448'); R(c,813,334,3,5,'#7da65d'); R(c,806,336,4,3,'#8cb770');
  for(const fx of [809,946]) { R(c,fx,390,8,7,'#9a5037'); R(c,fx-1,389,10,2,'#d88a59'); R(c,fx+3,384,2,6,'#5b8b49'); R(c,fx+1,383,3,3,'#f0cf72'); R(c,fx+5,385,3,3,'#f6dfc2'); }

  // Wooden Community Donation Table & Glass-Front Kotak Donasi in front of shop (`x=926, y=396`)
  R(c, 904, 404, 46, 6, 'rgba(0,0,0,0.28)');
  R(c, 906, 386, 42, 18, '#8c6239');
  R(c, 904, 384, 46, 5, '#cfa16b');
  // Poleng cloth runner on donation table
  R(c, 916, 386, 22, 14, '#f5f2eb');
  R(c, 916, 386, 7, 7, '#1f2124'); R(c, 930, 386, 8, 7, '#1f2124'); R(c, 923, 393, 7, 7, '#1f2124');
  // Kotak Donasi box with golden coin slot & warm glow!
  R(c, 915, 370, 24, 15, '#2b5e3b');
  R(c, 916, 371, 22, 13, '#3c8554');
  R(c, 915, 370, 24, 2, '#ffd859');
  R(c, 923, 371, 8, 1, '#1a1a1a'); // coin slot
  R(c, 919, 376, 16, 6, '#aef0d2'); // donation notes visible inside!
  R(c, 917, 372, 1, 11, '#b7dec1'); R(c, 936, 372, 1, 11, '#19482e');
  R(c, 920, 378, 6, 2, '#f1e4b4'); R(c, 928, 379, 5, 2, '#e5c96f');
  R(c, 908, 400, 3, 4, '#523c2d'); R(c, 944, 400, 3, 4, '#523c2d');
  R(c, 907, 385, 40, 1, '#f0c58b');

  if (motion) {
    c.globalAlpha = 0.25 + 0.12 * Math.sin(t * 3.8 + wind.gust);
    R(c, cx - 74, sy - 18, 148, 2, '#ffe891');
    c.globalAlpha = 1;
  }
}

// Composite the storefront at native world resolution before camera scaling. This
// keeps animated bunting, sign lettering and the refreshed facade as crisp as the
// cached building, even when the camera zoom is fractional.
let shopLayer: HTMLCanvasElement | undefined;
// Text is rasterized separately at four times world resolution so small letters
// keep their shapes at fractional camera zoom rather than losing bitmap strokes.
const shopTextLayers: Partial<Record<'open' | 'closed', HTMLCanvasElement>> = {};
function getShopTextLayer(replaced: boolean): HTMLCanvasElement {
  const key = replaced ? 'open' : 'closed';
  if (shopTextLayers[key]) return shopTextLayers[key]!;
  const canvas = document.createElement('canvas');
  canvas.width = 140 * 4; canvas.height = 24 * 4;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(4, 4);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = replaced ? '#fff5cd' : '#f7eedb';
  ctx.font = 'bold 8px Arial, sans-serif';
  ctx.fillText(replaced ? 'BUKA DONASI' : 'TOKO KOSONG', 70, 8);
  ctx.font = 'bold 8px Arial, sans-serif';
  ctx.fillText(replaced ? 'PERBAIKAN JALAN' : 'TUTUP', 70, 16.5, 124);
  shopTextLayers[key] = canvas;
  return canvas;
}
export function drawBaliShopSignAndBooth(c: CanvasRenderingContext2D, replaced: boolean, t: number, wind: Wind, motion: boolean) {
  if (!shopLayer) { shopLayer = document.createElement('canvas'); shopLayer.width = 190; shopLayer.height = 170; }
  const layer = shopLayer.getContext('2d')!;
  layer.setTransform(1, 0, 0, 1, 0, 0);
  layer.clearRect(0, 0, shopLayer.width, shopLayer.height);
  layer.imageSmoothingEnabled = false;
  layer.save(); layer.translate(-785, -250);
  paintBaliShopSignAndBooth(layer, replaced, t, wind, motion);
  layer.restore();
  const smoothing = c.imageSmoothingEnabled;
  c.imageSmoothingEnabled = false;
  c.drawImage(shopLayer, 785, 250);
  // Only the lettering is filtered; the pixel-art building remains unsmoothed.
  c.imageSmoothingEnabled = true;
  c.drawImage(getShopTextLayer(replaced), 810, 304, 140, 24);
  c.imageSmoothingEnabled = smoothing;
}

// Houses are transparent, cached sprites: render them in the world depth queue,
// not the ground bitmap, so people and garden walls can pass behind their roofs.
const baliHouseLayers: HTMLCanvasElement[] = [];
export function drawBaliHouse(c: CanvasRenderingContext2D, index: number) {
  if (!baliHouseLayers[index]) {
    const layer = document.createElement('canvas');
    layer.width = 212; layer.height = 158;
    const ctx = layer.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    drawHouseSprite(ctx, 20, 140, index);
    baliHouseLayers[index] = layer;
  }
  c.drawImage(baliHouseLayers[index], (index === 0 ? 390 : 1140) - 20, 680 - 140);
}

/** Ambient city sprites stay on the pixel grid and respect reduced motion. */
// Drawn in the same depth queue as the player, using the same anchors as collision.
export function drawBaliDecor(c: CanvasRenderingContext2D, index: number, t: number, motion: boolean) {
  const d = BALI_DECORS[index], { x, y } = d;
  if (d.kind === 'tree') { drawFrangipaniTree(c, x, y, d.size); return; }
  if (d.kind === 'palm') { drawPalm(c, x, y, t, motion); return; }
  if (d.kind === 'wall') { drawCourtyardWall(c, x, y - 24, d.size); return; }
  if (d.kind === 'planter') {
    R(c,x-2,y-3,27,5,'#3b5537'); R(c,x,y-12,22,10,'#984f38');
    R(c,x-2,y-14,26,4,'#d48b5d'); R(c,x+2,y-9,3,6,'#d08055'); R(c,x+1,y-13,20,1,'#efb184');
    for(let dx=4;dx<20;dx+=5){R(c,x+dx,y-8,3,1,'#e5a06e');R(c,x+dx+1,y-6,1,3,'#713c2c');}
    for(let i=0;i<5;i++) { const xx=x+2+i*4, h=8+(i%3)*3;
      R(c,xx,y-14-h,2,h,'#537d46'); R(c,xx-2,y-14-h,5,4,i%2?'#f6e4bc':'#e99982');
      R(c,xx,y-13-h,2,2,'#edc75e'); R(c,xx-2,y-10-h,2,2,'#87b26c'); R(c,xx+2,y-12-h,2,2,'#cce2a2'); }
    return;
  }
  if (d.kind === 'stall') {
    R(c,x-3,y-2,56,5,'#395039');
    for(const dx of [3,44]) { R(c,x+dx,y-27,4,27,'#61462f'); R(c,x+dx+1,y-26,1,23,'#c39b68'); }
    R(c,x,y-33,50,9,'#efe1ba');
    for(let dx=0;dx<50;dx+=12) R(c,x+dx,y-33,6,9,'#be5840');
    R(c,x-2,y-35,54,3,'#6e4732'); R(c,x,y-34,50,1,'#f3c995');
    for(let dx=2;dx<50;dx+=6){R(c,x+dx,y-24,3,2,(dx/6|0)%2?'#e8d8b5':'#a84535'); R(c,x+dx,y-32,1,7,'#f6dfb4');}
    R(c,x+1,y-16,48,5,'#c09563');
    R(c,x+3,y-11,44,8,'#855637');
    for(let i=0;i<5;i++) { const xx=x+4+i*8; R(c,xx,y-23,7,7,'#ab7850');
      R(c,xx+1,y-25,3,3,i%2?'#eabf53':'#82a35b'); R(c,xx+4,y-23,3,3,i%2?'#dc7750':'#e9d47b');
      R(c,xx+1,y-20,5,1,'#e0b47a'); R(c,xx+2,y-18,1,2,'#e0b47a'); R(c,xx+4,y-25,1,1,'#f9dc88'); }
    R(c,x+6,y-7,38,1,'#d2a36a'); for(let dx=5;dx<45;dx+=8){R(c,x+dx,y-10,1,5,'#573b2b'); R(c,x+dx+2,y-9,3,1,'#bb8451');} return;
  }
  if (d.kind === 'bench') {
    R(c,x,y-22,3,22,'#4a392c'); R(c,x+25,y-22,3,22,'#4a392c');
    R(c,x-2,y-26,32,5,'#ad754a'); R(c,x-2,y-18,32,4,'#8a5d3c');
    for(let dx=3;dx<26;dx+=5) {R(c,x+dx,y-24,3,1,'#deb080'); R(c,x+dx,y-16,3,1,'#c08b5a');}
    R(c,x+1,y-25,25,1,'#d39d6b'); R(c,x+2,y-21,24,1,'#d09a67'); R(c,x+1,y-14,26,1,'#6d482f'); R(c,x+2,y-17,2,2,'#e2b783'); R(c,x+23,y-17,2,2,'#e2b783'); return;
  }
  R(c,x,y-61,2,61,'#765638'); R(c,x-2,y-3,6,3,'#5a4933');
  for(let i=0;i<18;i++) { const yy=y-62-Math.floor(i*i/42); R(c,x+i,yy,2,2,'#b9985e'); if(i%3===0) { R(c,x+i,yy-3,4,1,'#789358'); R(c,x+i+2,yy-5,3,2,'#9db274'); } }
  for(let yy=y-55;yy<y-5;yy+=12){R(c,x-1,yy,4,2,'#c6a76b'); R(c,x,yy+2,1,6,'#b99459');}
  const tipX=x+17, tipY=y-68, flap=motion?Math.round(Math.sin(t*2.4+x*.02)):0;
  R(c,tipX,tipY,2,10,'#ddc28d'); R(c,tipX+1,tipY+5,6,4,'#f2e3b9');
  R(c,tipX+1+flap,tipY+9,5,5,'#d4ad67'); R(c,tipX+2+flap,tipY+14,3,2,'#e5d5aa');
  R(c,tipX+2+flap,tipY+10,1,4,'#f9eac5'); R(c,tipX+5+flap,tipY+11,1,3,'#9b794d');
  R(c,tipX+3+flap,tipY+16,1,5,'#e4c58a'); R(c,tipX+1+flap,tipY+20,5,2,'#f1d7a2');
}

export function drawBaliAmbient(c: CanvasRenderingContext2D, t: number, motion: boolean, donated: boolean) {
  // Tide highlights and foam animate over the cached sea, leaving pier and boat clear.
  // With reduced motion enabled, the detailed cached sea remains completely still.
  if (motion) {
    for (let row = 0; row < 4; row++) {
      const yy = 142 + row * 12;
      for (let i = 0; i < 24; i++) {
        const xx = i * 62 + Math.round(Math.sin(t * .9 + i * 1.2 + row) * 5);
        if (xx > 190 && xx < 427 && yy > 75) continue;
        const width = 9 + (i * 7 + row * 3) % 18;
        const glint = Math.sin(t * 1.5 + i * .8 + row * 1.7) > -.15;
        if (glint) { R(c, xx, yy, width, 1, row > 1 ? '#b2e0d4' : '#82c9c2'); R(c,xx+3,yy+2,Math.max(4,width-9),1,'#70bcb6'); }
      }
    }
    for (let i = 0; i < 48; i++) {
      const xx = i * 31;
      if (xx > 194 && xx < 427) continue;
      const wave = Math.round(Math.sin(t * 1.25 + i * .31) * 2);
      const length = 10 + (i * 13) % 20;
      R(c,xx,187+wave,length,2,'#c5ebdc');
      if ((i + Math.floor(t * 1.5)) % 3 !== 0) R(c,xx+4,190+wave,Math.max(4,length-8),1,'#f4f7df');
    }
    for (let i = 0; i < 4; i++) {
      const x = 80 + i * 370 + Math.round(Math.sin(t * 1.7 + i * 4) * 15);
      const y = 575 + i % 2 * 24 + Math.round(Math.sin(t * 3 + i) * 3);
      R(c, x, y, 2, 2, '#f4dca1'); R(c, x + 3, y + ((t * 4 | 0) % 2), 2, 2, '#edd3a4');
    }
    if (donated && (Math.sin(t * 2.3) > .3)) {
      R(c, 939, 367, 2, 6, '#fff0a8'); R(c, 937, 369, 6, 2, '#fff0a8');
    }
  }
}

/**
 * Moored Masterwork Balinese Jukung Boat at Pelabuhan Singaraja (`x=296, y=154`)
 */
export function drawBaliPierBoat(c: CanvasRenderingContext2D, t: number, _wind: Wind, motion: boolean) {
  const bob = motion ? Math.round(Math.sin(t * 2.2) * 2) : 0;
  const bx = 294, by = 156 + bob;

  // Water shadow & turquoise hull ripples
  c.globalAlpha = 0.36; R(c, bx - 4, by + 7, 118, 12, '#0b2633');
  c.globalAlpha = 0.56;
  const lap = motion ? Math.round(Math.sin(t * 2.8) * 2) : 0;
  R(c, bx + 6 + lap, by + 14, 34, 2, '#d8fcf9');
  R(c, bx + 64 - lap, by + 14, 34, 2, '#d8fcf9');
  c.globalAlpha = 1;

  // Northern cadik outrigger + rattan lashings
  R(c, bx + 14, by - 25, 82, 4, '#d9bf7a');
  R(c, bx + 16, by - 24, 78, 2, '#f5e4b0');
  R(c, bx + 12, by - 24, 4, 3, '#cf3a27'); R(c, bx + 94, by - 24, 4, 3, '#cf3a27');
  for (const sx of [bx + 28, bx + 72]) {
    R(c, sx, by - 23, 3, 28, '#6e4c2e');
    R(c, sx - 1, by - 24, 5, 2, '#3b2414'); // rattan lashing knot
  }

  // Carved hull & Gajah-Mina dragon-elephant prow
  R(c, bx + 2, by - 9, 102, 16, '#47311e');
  poly(c, [[bx - 2, by - 3], [bx + 108, by - 3], [bx + 98, by + 11], [bx + 6, by + 11]], '#faf4e6');
  R(c, bx + 4, by, 98, 3, '#cf3a27');
  for (let gx = bx + 8; gx < bx + 96; gx += 8) R(c, gx, by + 3, 5, 2, '#f5c84c'); // gold ukiran Bali frieze!
  R(c, bx + 7, by + 5, 92, 4, '#1f6482');
  // Carved Gajah-Mina bow + Mata Perahu eye + stern lantern
  poly(c, [[bx + 100, by - 9], [bx + 116, by - 24], [bx + 120, by - 21], [bx + 106, by - 3]], '#faf4e6');
  R(c, bx + 115, by - 27, 6, 4, '#f5c84c');
  R(c, bx + 92, by - 1, 6, 4, '#ffffff'); R(c, bx + 94, by, 3, 2, '#181818');
  R(c, bx - 3, by - 18, 6, 15, '#faf4e6'); R(c, bx - 4, by - 21, 6, 3, '#f5c84c');
  R(c, bx - 7, by - 14, 4, 5, '#ffcf5c'); // warm harbor stern lantern

  // Mast + neatly furled striped Layar Tanjak + fluttering Merah-Putih pennant
  const mx = bx + 58;
  R(c, mx - 2, by - 76, 4, 72, '#785330'); R(c, mx - 2, by - 76, 2, 72, '#c79a5e');
  for (let s = 0; s < 5; s++) {
    const wv = motion ? Math.round(Math.sin(t * 5.6 - s * 0.8) * (0.6 + s * 0.25)) : 0;
    R(c, mx + 2 + s * 3, by - 76 + wv, 3, 3, s < 3 ? '#e03826' : '#ffffff');
  }
  for (let k = 0; k < 16; k++) {
    const sx = mx - 18 + k * 3, sy = by - 34 - Math.round(k * 1.45);
    R(c, sx, sy, 4, 2, '#7d5934');
    R(c, sx, sy + 2, 4, 4, k % 3 === 0 ? '#f5c34b' : k % 3 === 1 ? '#faf4e2' : '#cf3a27');
  }

  // Southern cadik outrigger
  R(c, bx + 14, by + 19, 82, 5, '#b89b58');
  R(c, bx + 16, by + 18, 78, 3, '#f0daa0');
  R(c, bx + 12, by + 19, 4, 3, '#cf3a27'); R(c, bx + 94, by + 19, 4, 3, '#cf3a27');
}
