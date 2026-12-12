import { R, hash } from './backgrounds';

// Each sprite is drawn at world scale on whole pixels; feet and collision footprints
// are deliberately kept separate from the overhanging roof and eaves.
function clayRoof(c: CanvasRenderingContext2D, x: number, y: number, width: number, height: number) {
  R(c, x - 4, y + height - 2, width + 8, 7, '#42322a');
  for (let row = 0; row < height; row += 4) {
    const inset = Math.floor((height - row) * .58 / 2) * 2;
    R(c, x + inset, y + row, width - inset * 2, 4, row % 8 ? '#9e4934' : '#ad563b');
    for (let dx = inset + (row % 8 ? 5 : 0); dx < width - inset - 5; dx += 10) {
      R(c, x + dx, y + row, 8, 1, '#d98155');
      R(c, x + dx + 8, y + row + 1, 1, 3, '#743929');
      R(c, x + dx + 1, y + row + 2, 4, 1, '#c56b46');
    }
  }
  for(let dx=10;dx<width-10;dx+=8) { R(c,x+dx,y+height-4,2,3,'#75402d'); R(c,x+dx+2,y+height-4,3,1,'#e3955f'); }
  R(c, x + 3, y + height - 1, width - 6, 2, '#e7b66e');
  R(c, x + 7, y + height + 3, width - 14, 2, '#795239');
  const inset = Math.floor(height * .58 / 2) * 2;
  R(c, x + inset, y - 3, width - inset * 2, 3, '#66402b');
  R(c, x + inset + 2, y - 4, width - inset * 2 - 4, 1, '#e0aa6e');
  for (const fx of [x + inset, x + width - inset - 5]) {
    R(c, fx, y - 8, 5, 6, '#8b5e3a'); R(c, fx + 1, y - 10, 3, 3, '#ebc17a');
  }
}
function column(c: CanvasRenderingContext2D, x: number, y: number, height: number) {
  R(c,x,y,7,height,'#5b3b2b'); R(c,x+1,y,2,height,'#c49c6d');
  R(c,x-2,y,11,3,'#d5af76'); R(c,x-2,y+height-4,11,4,'#704b33');
}
function windowSprite(c: CanvasRenderingContext2D, x: number, y: number) {
  R(c,x-4,y-4,39,41,'#49372b'); R(c,x-2,y-2,35,37,'#b88c5e');
  R(c,x,y,31,32,'#507b80'); R(c,x+2,y+2,12,12,'#96b7aa');
  R(c,x+19,y+3,8,2,'#d6d7b8'); R(c,x+2,y+20,11,8,'#678f8c');
  R(c,x+4,y+4,2,8,'#d2e4ce'); R(c,x+20,y+7,7,1,'#b4d0bd');
  R(c,x+14,y,3,32,'#6c4c34'); R(c,x,y+15,31,3,'#6c4c34');
  R(c,x-5,y+33,41,4,'#59402e'); R(c,x-3,y+33,37,2,'#d9ad6f');
  R(c,x-2,y+37,35,5,'#945d40');
  for(let i=0;i<5;i++) { const xx=x+i*7; R(c,xx,y+34,5,3,'#5e8a4d'); R(c,xx+1,y+33,2,2,i%2?'#f5dca4':'#dc8c79'); }
}
function masonry(c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number) {
  R(c,x,y,w,h,'#6c6252'); R(c,x,y,w,2,'#c5ad85');
  for(let row=2;row<h;row+=5) for(let xx=(row%10?2:9);xx<w-4;xx+=16) {
    R(c,x+xx,y+row,13,1,'#aa9a7e'); R(c,x+xx+13,y+row+1,1,3,'#534d43');
  }
}
function door(c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number) {
  R(c,x-4,y-4,w+8,h+4,'#463326');R(c,x-2,y-2,w+4,h+2,'#b58d5d');R(c,x,y,w,h,'#765039');
  R(c,x+3,y+4,w-6,h-8,'#936a45'); R(c,x+Math.floor(w/2)-1,y,2,h,'#593b2b');
  for(let xx=4;xx<w-4;xx+=Math.max(6,Math.floor(w/2))) {
    R(c,x+xx,y+6,Math.max(3,Math.floor(w/2)-8),11,'#b38758');
    R(c,x+xx,y+21,Math.max(3,Math.floor(w/2)-8),h-27,'#805738');
  }
  for(let yy=y+8;yy<y+h-5;yy+=9) { R(c,x+2,yy,2,1,'#d2aa70'); R(c,x+w-4,yy,2,1,'#d2aa70'); }
  R(c,x+w-7,y+Math.floor(h/2),2,3,'#f1d383');
}
function pot(c:CanvasRenderingContext2D,x:number,y:number) {
  R(c,x-8,y-2,17,4,'#cb8a60');R(c,x-6,y+2,13,10,'#a9573c');R(c,x-4,y+4,3,6,'#d88a5a');
  R(c,x-1,y-15,2,13,'#497540');R(c,x-10,y-10,10,4,'#4e8247');R(c,x+1,y-12,10,4,'#689a51');
  R(c,x-5,y-14,6,4,'#80ad63');R(c,x-3,y-16,3,3,'#f8e9d0');R(c,x+5,y-11,3,3,'#e3a39b');
}
export function drawHouseSprite(c:CanvasRenderingContext2D,x:number,base:number,variant:number) {
  R(c,x-8,base+4,190,9,'#36513b');
  R(c,x,base-83,172,83,'#49372d');R(c,x+5,base-79,162,69,variant?'#d4b99b':'#ded0b2');
  R(c,x+5,base-79,162,7,'#aa957c');R(c,x+8,base-72,3,60,'#ead8b9');R(c,x+157,base-72,8,60,'#b59c80');
  for(let i=0;i<55;i++) {const xx=7+Math.floor(hash(i,x)*156), yy=12+Math.floor(hash(i,base)*51);R(c,x+xx,base-yy,2+i%4,1,i%2?'#e7d5b5':'#c9b394');}
  masonry(c,x+5,base-12,162,12);clayRoof(c,x-10,base-126,192,51);
  for(const xx of [x+7,x+158]) column(c,xx,base-70,59);
  windowSprite(c,x+18,base-57);windowSprite(c,x+119,base-57);
  door(c,x+69,base-57,34,57);
  for (const dx of [13,151]) for(let yy=base-66;yy<base-18;yy+=8) { R(c,x+dx,yy,2,1,'#ebd3ad'); R(c,x+dx+2,yy+3,2,1,'#9e8268'); }
  R(c,x+59,base,54,4,'#c2ab85');R(c,x+55,base+4,62,4,'#897961');
  pot(c,x+1,base-11);pot(c,x+170,base-11);
}
export function drawShopSprite(c:CanvasRenderingContext2D,x:number,base:number,donation:boolean) {
  R(c,x-8,base+1,168,8,'#344c39');R(c,x,base-89,152,89,'#48372c');
  R(c,x+5,base-84,142,72,donation?'#d1c1a3':'#dfcba8');
  R(c,x+5,base-84,142,6,'#ab9272'); R(c,x+6,base-78,5,62,'#eddbb9');R(c,x+139,base-78,7,62,'#af9979');
  for(let i=0;i<40;i++){let xx=8+Math.floor(hash(i,x)*135), yy=16+Math.floor(hash(i,base)*54);R(c,x+xx,base-yy,3,1,i%2?'#e7d4b1':'#bea98b');}
  masonry(c,x+4,base-12,144,12);clayRoof(c,x-14,base-136,180,44);
  for(const xx of [x+4,x+141]) column(c,xx,base-80,68);
  if(donation) {
    R(c,x+20,base-61,54,49,'#503a2b');R(c,x+23,base-58,48,43,'#79573a');
    for(let y=base-56;y<base-13;y+=6){R(c,x+24,y,46,3,'#9c714b');R(c,x+25,y+3,44,1,'#4a3528');}
    door(c,x+90,base-60,36,60);
  } else { door(c,x+30,base-60,34,60); windowSprite(c,x+88,base-58); }
  for(let xx=x+14;xx<x+138;xx+=9) { R(c,xx,base-86,5,2,'#dfbf85'); R(c,xx+1,base-83,3,1,'#6d5037'); }
  R(c,x+12,base,128,3,'#bcaa8d');R(c,x+21,base+3,111,3,'#796c59');
  pot(c,x+2,base-12);pot(c,x+150,base-12);
}
export function drawShrineSprite(c: CanvasRenderingContext2D, x: number, base: number) {
  // Individually stepped volcanic-stone foundation and carved terracotta altar.
  R(c,x-56,base+3,112,6,'#675b4b'); R(c,x-52,base-2,104,6,'#9f9684');
  masonry(c,x-48,base-12,96,10); R(c,x-51,base-15,102,4,'#d5bd92');
  R(c,x-43,base-30,86,15,'#833f2d'); R(c,x-45,base-32,90,3,'#deb679');
  for(let xx=x-40;xx<x+40;xx+=8) {
    R(c,xx,base-28,6,2,'#d69b5b'); R(c,xx+1,base-25,4,5,'#b7613a');
    R(c,xx+2,base-24,2,2,'#efc77f'); R(c,xx,base-17,6,1,'#572f25');
  }
  // Shrine chamber with recessed double doors, gilded relief and patterned cloth.
  R(c,x-27,base-56,54,26,'#402c23'); R(c,x-23,base-53,46,22,'#825438');
  R(c,x-13,base-52,26,20,'#483124'); R(c,x-11,base-50,9,17,'#ab7345');
  R(c,x+2,base-50,9,17,'#ab7345'); R(c,x-1,base-51,2,19,'#d0a364');
  for(const dx of [-25,18]) { column(c,x+dx,base-55,25); R(c,x+dx-1,base-47,9,2,'#dbb675'); }
  for(let dx=-9;dx<=9;dx+=6) { R(c,x+dx,base-48,3,2,'#e9c57c'); R(c,x+dx,base-39,3,2,'#e9c57c'); }
  R(c,x-22,base-33,44,3,'#d5ac6b');
  for(let dx=-20;dx<20;dx+=5) { R(c,x+dx,base-32,4,4,(dx/5)%2?'#eee8d6':'#262723'); R(c,x+dx,base-28,4,3,(dx/5)%2?'#262723':'#eee8d6'); }
  // Four distinct, tapered ijuk roof tiers with fine overlapping thatch and fringe.
  for(const [w,yy] of [[96,base-67],[76,base-85],[56,base-103],[36,base-119]] as [number,number][]) {
    R(c,x-w/2+7,yy-2,w-14,2,'#68513b');
    for(let row=0;row<13;row+=2) {
      const inset=Math.max(0,10-row); const left=x-w/2+inset, right=x+w/2-inset;
      R(c,left,yy+row,right-left,2,row%4?'#282721':'#3c382d');
      for(let xx=left+3+(row%4);xx<right-3;xx+=6) R(c,xx,yy+row,3,1,row%4?'#5c4e39':'#746046');
    }
    R(c,x-w/2,yy+12,w,3,'#1f2421'); R(c,x-w/2+2,yy+12,w-4,1,'#b89a61');
    for(let xx=x-w/2+2;xx<x+w/2-2;xx+=4) R(c,xx,yy+15,2,2,'#574937');
    R(c,x-w/2-2,yy+10,4,3,'#aa8650'); R(c,x+w/2-2,yy+10,4,3,'#aa8650');
  }
  R(c,x-2,base-128,4,9,'#b88b4a'); R(c,x-4,base-125,8,2,'#e8c77c');
  R(c,x-1,base-132,2,5,'#f6d78a');
  // Guardian plinths and tiny canang offerings frame the stairs.
  for(const dx of [-52,44]) {
    R(c,x+dx,base-8,8,8,'#777264'); R(c,x+dx-1,base-10,10,3,'#c1b094');
    R(c,x+dx+2,base-16,4,6,'#9d9480'); R(c,x+dx+1,base-17,6,2,'#d3c09c');
  }
  for(const dx of [-34,27]) {R(c,x+dx,base+1,8,3,'#bd9158'); R(c,x+dx+1,base,2,2,'#f3d774'); R(c,x+dx+4,base,2,2,'#f5e7d4');}
}
