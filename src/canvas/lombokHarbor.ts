import { R, poly, text } from './backgrounds';
import { getFrame } from './sprites';
import { getArchipelagoAtlas } from './nusantaraVoyage';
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
export function drawLombokDock(c:CanvasRenderingContext2D,t:number,motion:boolean){
  // The pier joins the beach and stays separate from the original jukung dock.
  R(c,1064,126,74,92,'#5a6861'); R(c,1068,130,66,84,'#b3b19b');
  for(let y=136;y<212;y+=12){R(c,1068,y,66,1,'#848e81');R(c,1072,y+2,58,1,'#d8d5ba');}
  for(let y=142;y<212;y+=20){R(c,1061,y,5,8,'#536566');R(c,1137,y,5,8,'#536566');}
  R(c,1060,215,84,4,'#d4c9a3');
  drawModernFerry(c,1145,156,t,motion);
  R(c,1067,207,68,14,'#2c4a49'); text(c,'LOMBOK',1101,214,'#f8e6a9',9);
}
export function renderLombok(c:CanvasRenderingContext2D,w:GameWorld,v:Viewport) {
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
  // Sasak-inspired waterfront houses with stepped thatch roofs and timber walls.
  for(let xx=70;xx<1440;xx+=210){
    R(c,xx+5,300,135,68,'#71533c'); R(c,xx+10,305,125,57,'#d2b184');
    for(let yy=309;yy<360;yy+=7){R(c,xx+11,yy,123,1,'#ae885f');for(let dx=16;dx<125;dx+=18)R(c,xx+dx+(yy%2)*4,yy,1,6,'#e1c69c');}
    for(let row=0;row<16;row++) { const inset=Math.abs(row-8)*6; R(c,xx-4+inset,267+row*3,152-inset*2,4,row%3?'#725337':'#a58154'); }
    R(c,xx+4,313,137,5,'#4a392c');R(c,xx+9,310,128,2,'#d0a76b');
    R(c,xx+53,330,32,36,'#45372d');R(c,xx+56,333,26,35,'#886b4d');R(c,xx+68,333,2,34,'#4e3c2e');R(c,xx+73,350,2,2,'#edc57d');
    for(const dx of [19,100]){R(c,xx+dx,330,23,18,'#614d38');R(c,xx+dx+2,332,19,14,'#9dc1ad');R(c,xx+dx+11,332,2,14,'#6b5740');R(c,xx+dx+2,337,19,2,'#6b5740');}
    R(c,xx-4,364,152,7,'#665442'); R(c,xx+2,369,140,4,'#e2cfaa');
  }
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
export const MODERN_VOYAGE_DURATION = 14;
const smooth = (v:number) => { const u=Math.max(0,Math.min(1,v)); return u*u*(3-2*u); };
function voyagePlayer(c:CanvasRenderingContext2D,x:number,y:number,frame:number,walking:boolean) {
  const sprite=getFrame({who:'wira',dir:'right',pose:walking?'walk':'stand',frame:frame&7,blink:false,holding:false,newShoes:false,flutter:0,breath:0,mouth:false,glance:0,sway:0});
  c.drawImage(sprite,Math.round(x)-36,Math.round(y)-96,72,96);
}
function harborBackdrop(c:CanvasRenderingContext2D, t:number, departing:boolean, reduced:boolean) {
  R(c,0,0,700,390,'#9cc7bf'); R(c,0,150,700,240,'#438b98');
  // Distant islands and sea give the ship movement depth.
  poly(c,[[0,150],[0,125],[95,108],[170,130],[240,150]],'#719c87');
  poly(c,[[390,150],[470,128],[540,101],[640,132],[700,142],[700,150]],'#688e7a');
  for(let i=0;i<28;i++){const xx=((i*97+(reduced?0:t*22*(i%2?1:-1)))%760+760)%760-30; R(c,xx,158+(i*37)%210,15+i%20,2,i%2?'#9bd3c9':'#d1e9d5');}
  if(departing) {
    R(c,0,205,178,118,'#7d8171');R(c,0,207,170,104,'#c6c0a6');
    for(let yy=213;yy<310;yy+=14)R(c,0,yy,170,1,'#949d8c');
    R(c,0,308,180,6,'#565f55');R(c,150,188,5,26,'#535d53');R(c,146,184,14,5,'#cbb47a');
  } else {
    R(c,520,205,180,118,'#7d8171');R(c,530,207,170,104,'#c6c0a6');
    for(let yy=213;yy<310;yy+=14)R(c,530,yy,170,1,'#949d8c');
    R(c,520,308,180,6,'#565f55');R(c,535,188,5,26,'#535d53');R(c,531,184,14,5,'#cbb47a');
  }
}
export function renderModernVoyage(c:CanvasRenderingContext2D,w:number,h:number,age:number,returning:boolean,reduced:boolean){
  c.setTransform(1,0,0,1,0,0); c.imageSmoothingEnabled=false;
  R(c,0,0,w,h,'#133c48');
  const origin=returning?'LOMBOK':'BALI', destination=returning?'BALI':'LOMBOK';
  if(age < 4 || age >= 11) {
    // Port-to-ship boarding, visible departure, docking, and disembarkation.
    const departing=age<4, local=departing?age:age-11;
    const scale=Math.min(w/700,(h-76)/390); c.save();c.translate((w-700*scale)/2,(h-390*scale)/2);c.scale(scale,scale);
    harborBackdrop(c,age,departing,reduced);
    let bx:number;
    if(departing) bx=190 + (reduced?0:smooth((local-2.1)/1.9)*390);
    else bx=-170+smooth(local/1.2)*520;
    if(!departing) { c.save(); c.translate(bx+170,0); c.scale(-1,1); drawModernFerry(c,0,229,age,!reduced); c.restore(); }
    else drawModernFerry(c,bx,229,age,!reduced);
    // Gangway connects ship and dock. Wira walks aboard before sailing,
    // then steps ashore after the ferry has arrived.
    if(departing && local<2.1) {
      R(c,152,230,77,5,'#6e705b');R(c,152,229,77,2,'#dfd7ae');
      const u=smooth(local/1.8);voyagePlayer(c,115+u*100,253,Math.floor(local*7),!reduced);
    }
    if(!departing && local>1.15) {
      R(c,495,230,45,4,'#938c72');R(c,495,229,45,2,'#dfd7ae');
      const u=smooth((local-1.2)/1.5);voyagePlayer(c,465+u*90,253,Math.floor(local*7),!reduced);
    }
    c.restore();
  } else {
    // The existing high-resolution atlas remains unchanged. A fixed-world-size
    // ferry crosses open water north of Bali and Lombok, not over the islands.
    const atlas=getArchipelagoAtlas(), u=smooth((age-4)/7);
    const P=(lon:number,lat:number):[number,number]=>[32+(lon-94.2)/47.6*1536,34+(6.8-lat)/18.2*732];
    const [ax,ay]=P(115.14,-7.96), [bx,by]=P(116.18,-8.12);
    const start=returning?[bx,by]:[ax,ay], end=returning?[ax,ay]:[bx,by];
    const sx=start[0]+(end[0]-start[0])*u, sy=start[1]+(end[1]-start[1])*u;
    const zoom=Math.min(w/155,(h-72)/100), cx=(ax+bx)/2, cy=(ay+by)/2;
    c.save();c.translate(w/2,h/2);c.scale(zoom,zoom);c.translate(-cx,-cy); c.drawImage(atlas,0,0);
    for(let i=0;i<=20;i++){const q=i/20,xx=start[0]+(end[0]-start[0])*q,yy=start[1]+(end[1]-start[1])*q;R(c,xx,yy,1,1,q<=u?'#ffe083':'#b2d6d0');}
    R(c,ax-2,ay-2,4,4,'#ffd56a');R(c,bx-2,by-2,4,4,'#ffd56a');
    // World-size modern ferry icon and little animated wake.
    c.save();c.translate(sx,sy);if(returning)c.scale(-1,1);
    if(!reduced){R(c,-14-Math.floor(age*3)%3,2,8,1,'#def6e4');R(c,-11,4,5,1,'#b4e4df');}
    R(c,-9,-2,18,4,'#243c4a');R(c,-8,-4,16,3,'#f4eee0');R(c,-4,-7,9,4,'#e4eee2');R(c,-2,-6,5,2,'#315a68');R(c,-7,0,14,1,'#cc493b');
    c.restore(); c.restore();
    text(c,'BALI',Math.round(w/2+(ax-cx)*zoom),Math.round(h/2+(ay-cy)*zoom)-16,'#fff1c4',11);
    text(c,'LOMBOK',Math.round(w/2+(bx-cx)*zoom),Math.round(h/2+(by-cy)*zoom)-16,'#fff1c4',11);
  }
  c.setTransform(1,0,0,1,0,0);R(c,0,0,w,36,'#172e32');R(c,0,h-36,w,36,'#172e32');
  text(c,`${origin}  →  ${destination}`,w/2,19,'#f9e7b8',13);
  const caption=age<2.1?'WIRA NAIK KE KAPAL':age<4?'KAPAL MENINGGALKAN DERMAGA':age<11?'MENYEBERANGI SELAT LOMBOK':age<12.3?'TIBA DI PELABUHAN':'WIRA TURUN KE DERMAGA';
  text(c,caption,w/2,h-18,'#f9e7b8',10);
}
