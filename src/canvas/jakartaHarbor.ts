import { R, poly, text } from './backgrounds';
import { getFrame } from './sprites';
import type { GameWorld, Viewport } from '../game/model';

/** Modern passenger ferry and its own concrete boarding pier. */
export function drawModernFerry(c: CanvasRenderingContext2D, x:number, y:number, t:number, motion:boolean) {
  const bob=motion?Math.round(Math.sin(t*1.8)):0; y+=bob;
  R(c,x-8,y+15,188,6,'#24535c'); R(c,x+4,y+20,158,2,'#a1d4cb');
  poly(c,[[x,y-9],[x+170,y-9],[x+158,y+15],[x+22,y+15],[x+8,y+9]],'#203b4b');
  poly(c,[[x+5,y-12],[x+169,y-12],[x+156,y+7],[x+17,y+7]],'#f0eee2');
  R(c,x+15,y-3,142,5,'#245e85'); R(c,x+22,y+6,128,3,'#c34737');
  R(c,x+31,y-31,100,19,'#d5e5de'); R(c,x+37,y-35,82,5,'#f8f4de');
  poly(c,[[x+117,y-30],[x+135,y-25],[x+143,y-12],[x+117,y-12]],'#c6dbd5');
  for(let i=0;i<6;i++){R(c,x+37+i*13,y-27,10,9,'#274f61');R(c,x+38+i*13,y-26,8,2,'#8ac3ca');}
  R(c,x+121,y-26,9,10,'#385f69'); R(c,x+130,y-22,7,6,'#6ca2a8');
  R(c,x+69,y-42,4,8,'#556f69'); R(c,x+61,y-44,20,3,'#ddd9c7');
  R(c,x+48,y-38,32,2,'#cc624d'); R(c,x+18,y-14,143,2,'#fff8e7');
  for(let i=0;i<6;i++){R(c,x+21+i*23,y-19,2,6,'#657e7c');} R(c,x+20,y-20,116,2,'#e8e9dc');
  R(c,x+13,y-2,8,3,'#e6b254'); R(c,x+154,y-5,7,3,'#f6d889');
}
export function drawJakartaDock(c:CanvasRenderingContext2D,t:number,motion:boolean){
  // The pier joins the beach and stays separate from the original jukung dock.
  R(c,1064,126,74,92,'#5a6861'); R(c,1068,130,66,84,'#b3b19b');
  for(let y=136;y<212;y+=12){R(c,1068,y,66,1,'#848e81');R(c,1072,y+2,58,1,'#d8d5ba');}
  for(let y=142;y<212;y+=20){R(c,1061,y,5,8,'#536566');R(c,1137,y,5,8,'#536566');}
  R(c,1060,215,84,4,'#d4c9a3');
  drawModernFerry(c,1145,156,t,motion);
  R(c,1067,207,68,14,'#2c4a49'); text(c,'JAKARTA',1101,214,'#f8e6a9',9);
}
export function renderJakarta(c:CanvasRenderingContext2D,w:GameWorld,v:Viewport) {
  const {width,height,scale,x,y}=v;
  c.setTransform(1,0,0,1,0,0); c.imageSmoothingEnabled=false; R(c,0,0,width,height,'#273a3b');
  c.setTransform(scale,0,0,scale,Math.round(width/2-x*scale),Math.round(height/2-y*scale));
  R(c,0,0,1440,190,'#4f98a4'); R(c,0,190,1440,38,'#d4c297');
  for(let i=0;i<120;i++){const xx=(i*127)%1440, yy=8+(i*37)%175; R(c,xx,yy,10+i%19,2,i%3?'#83c3c2':'#b7dad0');}
  R(c,0,228,1440,532,'#c6c6ac');
  // Waterfront promenade, city road and sidewalk.
  R(c,0,228,1440,50,'#b8a98a'); for(let i=0;i<90;i++)R(c,(i*71)%1440,230+(i*13)%45,12,1,'#e4d2a7');
  R(c,0,420,1440,108,'#515d60'); R(c,0,423,1440,3,'#ece0ba'); R(c,0,523,1440,3,'#ece0ba');
  for(let xx=0;xx<1440;xx+=70)R(c,xx,475,40,3,'#e9d998');
  for(let xx=70;xx<1440;xx+=210){
    const h=90+(xx%4)*16; R(c,xx,365-h,145,h,'#3d5b63'); R(c,xx+5,370-h,135,h-5,'#78999b');
    R(c,xx+9,359-h,128,6,'#c4cabe');
    for(let yy=378-h;yy<355;yy+=14)for(let dx=14;dx<130;dx+=19){R(c,xx+dx,yy,11,8,'#315c69');R(c,xx+dx+1,yy+1,8,2,'#a5c8c4');}
    R(c,xx-5,359,155,9,'#53685e'); R(c,xx+5,368,135,6,'#e1d5b6');
    R(c,xx+52,339,36,29,'#2b4952'); R(c,xx+55,342,14,25,'#739e9d'); R(c,xx+72,342,13,25,'#739e9d');
    R(c,xx+59,346,2,18,'#c6d8c5'); R(c,xx+78,346,2,18,'#c6d8c5');
    R(c,xx+16,334,30,4,'#e1ceb1'); R(c,xx+95,334,30,4,'#e1ceb1');
    for(let roof=xx+12;roof<xx+130;roof+=25){R(c,roof,365-h,14,2,'#e9e0c8');}

  }
  // A clear Monas silhouette makes the destination recognizable.
  R(c,675,265,72,10,'#a5a798');R(c,686,250,50,15,'#dedac8');R(c,704,150,14,100,'#f2e8cb');
  R(c,702,144,18,8,'#d3ccb5');R(c,708,130,6,15,'#e9b54e');R(c,710,124,3,8,'#ffdb6c');
  for(let xx=50;xx<1440;xx+=160){
    R(c,xx-17,411,38,6,'#63745c');R(c,xx-14,412,32,3,'#a3a98b');
    R(c,xx,387,5,25,'#6d5941');R(c,xx-15,374,34,16,'#315e47');
    R(c,xx-20,380,44,9,'#40764f');R(c,xx-12,369,24,8,'#54895b');
    R(c,xx-10,373,12,3,'#8fb77b');R(c,xx+8,380,10,2,'#a4c78a');
  }
  for(let xx=120;xx<1440;xx+=300){
    R(c,xx,382,4,37,'#475953');R(c,xx-5,379,14,4,'#475953');R(c,xx-3,375,10,5,'#f1d58d');
  }
  // Paving joints, small benches and a red-and-white harbor flag.
  for(let xx=0;xx<1440;xx+=24){R(c,xx,531,1,20,'#a7ac9b');R(c,xx+12,551,1,14,'#a7ac9b');}
  for(let xx=380;xx<1440;xx+=410){R(c,xx,401,34,5,'#674a35');R(c,xx+2,397,30,3,'#ba8c5b');R(c,xx+3,405,3,7,'#514333');R(c,xx+28,405,3,7,'#514333');}
  R(c,345,190,3,37,'#58675f');R(c,348,190,16,5,'#c74438');R(c,348,195,16,5,'#f4f0dc');
  R(c,232,122,74,108,'#81918b'); R(c,236,126,66,100,'#d4cfb6'); for(let yy=132;yy<226;yy+=12)R(c,238,yy,62,1,'#a3a795');
  drawModernFerry(c,307,158,w.time,!w.reducedMotion);
  R(c,228,220,82,16,'#264d4d');text(c,'BALI',269,228,'#f7e7b1',10);
  const p=w.player; const frame=getFrame({who:'wira',dir:p.dir,pose:p.isMoving?'walk':'stand',frame:Math.floor(p.animFrame/10.5)%8,blink:false,holding:false,newShoes:p.hasNewShoes,flutter:0,breath:0,mouth:false,glance:0,sway:0});
  R(c,p.x-15,p.y-3,30,5,'#253f3580');c.drawImage(frame,p.x-36,p.y-96,72,96);
  c.setTransform(1,0,0,1,0,0);
}
export function renderModernVoyage(c:CanvasRenderingContext2D,w:number,h:number,age:number,returning:boolean,reduced:boolean){
  c.setTransform(1,0,0,1,0,0);R(c,0,0,w,h,'#83b6bc');R(c,0,h*.42,w,h*.58,'#397e8d');
  for(let i=0;i<45;i++){const x=((i*137+(reduced?0:age*35*(i%2?1:-1)))% (w+100)+w+100)%(w+100)-50;R(c,x,h*.46+(i*43)%(h*.5),18+i%30,2,i%2?'#80bfc0':'#b1d7cc');}
  c.save();c.translate(w*.5-80,h*.62); if(returning){c.translate(170,0);c.scale(-1,1);} drawModernFerry(c,0,0,age,!reduced);c.restore();
  R(c,0,0,w,36,'#172e32');R(c,0,h-36,w,36,'#172e32');
  text(c,returning?'JAKARTA  →  BALI':'BALI  →  JAKARTA',w/2,19,'#f9e7b8',13);
  text(c,'PENYEBERANGAN NUSANTARA',w/2,h-18,'#f9e7b8',10);
}
