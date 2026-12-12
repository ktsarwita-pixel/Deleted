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
  // Rails, lifesaving equipment and a shaded hull keep the close-up readable.
  R(c,x+24,y+9,125,2,'#648e9b'); R(c,x+32,y+12,116,2,'#172f40');
  for(let i=0;i<5;i++){R(c,x+31+i*24,y-18,2,5,'#95afaa');R(c,x+30+i*24,y-20,7,1,'#f7f2dd');}
  for(const dx of [46,101]){R(c,x+dx,y-19,7,7,'#c94c3c');R(c,x+dx+2,y-17,3,3,'#f7e8c8');}
  R(c,x+44,y-32,72,2,'#819f9d'); R(c,x+71,y-46,2,4,'#dae9df');
  R(c,x+73,y-45,11,3,'#d34c3c');R(c,x+73,y-42,11,2,'#f5efdf');
  for(let i=0;i<6;i++)R(c,x+40+i*13,y-21,5,1,'#bddbd6');
  // Cabin mullions, window reflections, boarding door, fenders and deck fittings.
  for(let i=0;i<6;i++) { const wx=x+37+i*13;
    R(c,wx+1,y-25,1,6,'#729ea4'); R(c,wx+5,y-24,3,1,'#d7efdf');
    R(c,wx,y-17,10,1,'#f8f3df');
  }
  R(c,x+112,y-27,5,15,'#536f72');R(c,x+113,y-26,3,13,'#b8d5cc');
  R(c,x+115,y-20,1,2,'#f9dd9c');
  for(const dx of [27,145]){R(c,x+dx,y-9,7,11,'#30494d');R(c,x+dx+2,y-8,3,8,'#708b84');}
  R(c,x+19,y+3,137,1,'#fff7dc');R(c,x+36,y+10,8,1,'#e1c484');
  R(c,x+85,y-40,12,3,'#758e86');R(c,x+88,y-42,7,2,'#f2e8cd');
  R(c,x+65,y-46,2,3,'#5b706c');R(c,x+58,y-47,16,1,'#70877f');
  R(c,x+158,y-9,6,2,'#e7b667');R(c,x+16,y-10,5,2,'#f5dfac');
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
export const MODERN_VOYAGE_DURATION = 20;
const smooth = (v:number) => { const u=Math.max(0,Math.min(1,v)); return u*u*(3-2*u); };
function voyagePlayer(c:CanvasRenderingContext2D,x:number,y:number,frame:number,walking:boolean) {
  const sprite=getFrame({who:'wira',dir:'right',pose:walking?'walk':'stand',frame:frame&7,blink:false,holding:false,newShoes:false,flutter:0,breath:0,mouth:false,glance:0,sway:0});
  c.drawImage(sprite,Math.round(x)-18,Math.round(y)-48,36,48);
}
function harborBackdrop(c:CanvasRenderingContext2D, t:number, departing:boolean, reduced:boolean, island:string) {
  // Layers are deliberately pixel-aligned and move at different speeds.
  R(c,0,0,700,390,'#aed8d0');R(c,0,100,700,50,'#d2e5d0');
  R(c,568,29,27,27,'#f8e4ad');R(c,573,25,17,35,'#f8e4ad');
  for(let i=0;i<5;i++){const x=((i*181+(reduced?0:t*2))%820)-80,y=35+(i%3)*21;R(c,x,y,68,5,'#e3eee0');R(c,x+12,y-4,42,4,'#e3eee0');}
  poly(c,[[0,151],[0,132],[40,125],[100,91],[142,119],[199,139],[250,151]],'#92b5a2');
  poly(c,[[321,151],[380,127],[414,133],[483,91],[520,119],[566,125],[630,151]],'#789f8c');
  poly(c,[[0,151],[0,143],[80,136],[145,144],[220,138],[300,150],[390,140],[465,145],[555,135],[700,145],[700,157]],'#597e70');
  R(c,0,151,700,239,'#408b99');R(c,0,152,700,12,'#72b4b5');
  for(let i=0;i<75;i++){
    const y=162+(i*43)%220, speed=3+(y-150)*.08;
    const x=((i*109+(reduced?0:t*speed*(i%3===0?-1:1)))%780+780)%780-40;
    R(c,Math.round(x),y,8+(i*7)%32,1+(y>280?1:0),i%3?'#86c8c4':'#d3e9d4');
  }
  const dockX=departing?0:520;
  R(c,dockX,221,180,105,'#485e5c');R(c,dockX,216,180,90,'#b3b29c');
  R(c,dockX,216,180,5,'#e3d5b4');R(c,dockX,305,180,6,'#747f71');
  for(let yy=230;yy<305;yy+=14){R(c,dockX,yy,180,1,'#8e9a89');for(let j=0;j<4;j++)R(c,dockX+((j*51+(yy%28)*2)%180),yy-13,1,13,'#a5aa96');}
  for(let j=0;j<4;j++){const x=dockX+12+j*48;R(c,x,311,8,38,'#475f5d');R(c,x+2,315,2,31,'#8b9b84');}
  // Harbor bollards, rope rail and place-name make each end recognizable.
  for(let j=0;j<3;j++){let x=dockX+20+j*58;R(c,x,205,4,13,'#58665f');R(c,x-3,203,10,3,'#e0c490');}
  R(c,dockX+20,207,120,2,'#e2d1a3');R(c,dockX+34,250,110,24,'#294e4e');R(c,dockX+37,253,104,18,'#37665e');
  text(c,island,dockX+89,262,'#f9e5ae',10);
  // Rubber quay fenders and bollards make the berth readable from the water.
  const edge=departing?174:520;
  for(const yy of [227,250,273]) { R(c,edge,yy,6,14,'#344d4a');R(c,edge+1,yy+2,3,9,'#6e8176'); }
  R(c,dockX+148,213,14,4,'#54635b');R(c,dockX+151,208,8,6,'#394f4b');R(c,dockX+149,207,12,2,'#889788');
  // Buildings on the far bank distinguish Bali and Lombok without changing the map.
  const hx=departing?12:618;
  R(c,hx,151,60,16,'#ad9370');
  if(island==='BALI') {poly(c,[[hx-7,151],[hx+30,126],[hx+68,151]],'#715149');R(c,hx+27,116,5,17,'#685347');R(c,hx+21,123,17,3,'#685347');}
  else {poly(c,[[hx-8,151],[hx+8,141],[hx+28,123],[hx+49,141],[hx+68,151]],'#785d40');R(c,hx+4,149,50,2,'#d4b283');}
}
function gangway(c:CanvasRenderingContext2D,x1:number,y1:number,x2:number,y2:number) {
  c.strokeStyle='#535f58';c.lineWidth=5;c.beginPath();c.moveTo(x1,y1+3);c.lineTo(x2,y2+3);c.stroke();
  c.strokeStyle='#e4d5ad';c.lineWidth=3;c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke();
  for(let i=1;i<6;i++){const u=i/6,x=x1+(x2-x1)*u,y=y1+(y2-y1)*u;R(c,x,y-1,2,3,'#a2906e');}
  c.strokeStyle='#c7c9ae';c.lineWidth=1;c.beginPath();c.moveTo(x1,y1-7);c.lineTo(x2,y2-7);c.stroke();
  for(let i=0;i<=4;i++){const u=i/4,x=x1+(x2-x1)*u,y=y1+(y2-y1)*u;R(c,x,y-7,1,7,'#d6d5b9');}
}
function harborWake(c:CanvasRenderingContext2D,x:number,t:number,strength:number,reduced:boolean) {
  if(strength<=0)return;
  for(let i=0;i<13;i++){
    const phase=reduced?i/13:((t*0.48+i/13)%1), xx=x-12-phase*100*strength, yy=242+(i%5)*4;
    R(c,Math.round(xx),yy,Math.max(2,Math.round((1-phase)*16)),2,i%2?'#d1eee1':'#a5d9d1');
  }
}
function mooring(c:CanvasRenderingContext2D,x1:number,y1:number,x2:number,y2:number) {
  c.strokeStyle='#524c3b';c.lineWidth=2;c.beginPath();c.moveTo(x1,y1);c.quadraticCurveTo((x1+x2)/2,Math.max(y1,y2)+6,x2,y2);c.stroke();
  c.strokeStyle='#e2cb99';c.lineWidth=1;c.beginPath();c.moveTo(x1,y1-1);c.quadraticCurveTo((x1+x2)/2,Math.max(y1,y2)+5,x2,y2-1);c.stroke();
}
function harborAttendant(c:CanvasRenderingContext2D,x:number) {
  const frame=getFrame({who:'road_worker_a',dir:'right',pose:'stand',frame:0,blink:false,holding:false,newShoes:false,flutter:0,breath:0,mouth:false,glance:0,sway:0});
  c.drawImage(frame,x-12,180,24,36);
}
/** A side-on passage shot complements the atlas rather than resizing its map icon. */
function renderPassage(c:CanvasRenderingContext2D,age:number,returning:boolean,reduced:boolean){
  const t=age-8, drift=reduced?0:t;
  // Long atmospheric layers give the vessel a sense of scale and distance.
  R(c,0,0,700,390,'#a7d3cf');R(c,0,92,700,57,'#c8ded0');
  R(c,543,32,23,23,'#f8e1a3');R(c,547,28,15,31,'#f8e1a3');
  for(let i=0;i<7;i++) {const x=((i*151-drift*3+800)%800)-80,y=38+(i%3)*20;
    R(c,x,y,68,5,'#e6eee0');R(c,x+12,y-5,37,5,'#e6eee0');R(c,x+20,y+5,42,2,'#cee4db');}
  poly(c,[[0,151],[0,143],[67,132],[120,135],[177,112],[222,129],[275,137],[340,150]],'#a3c3ae');
  poly(c,[[245,151],[300,138],[342,140],[396,110],[440,128],[483,133],[550,146],[700,145],[700,151]],'#89ae9b');
  R(c,0,151,700,239,'#317d8d');R(c,0,151,700,9,'#6fb4b6');R(c,0,160,700,23,'#529daa');
  for(let i=0;i<110;i++){
    const y=165+(i*47)%222, depth=(y-155)/235;
    const x=((i*131-drift*(10+depth*50)*(returning?-1:1))%800+800)%800-50;
    R(c,Math.round(x),y,5+Math.round(depth*25)+(i%9),depth>.6?2:1,i%3?'#75bbb9':'#c1e2d5');
  }
  // Foam streams aft, expanding and fading as it trails away from the hull.
  const left=returning?535:165, sign=returning?1:-1;
  for(let i=0;i<28;i++){
    const q=reduced?i/28:(t*.27+i/28)%1;
    const x=left+sign*(8+q*220),y=266+(i%7-3)*(4+q*4);
    R(c,Math.round(x),Math.round(y),Math.max(2,Math.round(17*(1-q))),2,i%3?'#c8eee0':'#8fd2cb');
  }
  // The whole ship and its passengers share the same small heave.
  const bob=reduced?0:Math.round(Math.sin(age*2.2)*2);
  c.save();c.translate(returning?535:165,248+bob);if(returning)c.scale(-1,1);c.scale(2,2);
  drawModernFerry(c,0,0,age,false);
  // Wira stands on the open deck, facing the direction of travel.
  voyagePlayer(c,23,-12,0,false);
  // Fluttering red-and-white ensign and a subtle engine exhaust plume.
  const flutter=reduced?0:Math.round(Math.sin(age*7));
  R(c,73,-45,10+flutter,2,'#c64638');R(c,73,-43,10+flutter,2,'#faf1dc');
  for(let i=0;i<4;i++) {const q=reduced?i/4:(age*.22+i/4)%1;
    R(c,Math.round(82-q*15),Math.round(-48-q*18),Math.max(2,Math.round(5-q*3)),2,i%2?'#c0d3cb':'#d6e2d5');}
  c.restore();
  // Bow spray and water pass in front of the hull, not over the cabin.
  for(let i=0;i<9;i++){const q=reduced?i/9:(age*.75+i/9)%1;
    const x=(returning?187:513)+(returning?-1:1)*q*24;
    R(c,Math.round(x),Math.round(274+q*8+(i%3)*3),Math.round(4+(1-q)*9),2,'#d9f0df');}
  for(let i=0;i<18;i++){const x=((i*91-drift*37)%780+780)%780-35;
    R(c,Math.round(x),316+(i*23)%67,18+(i%5)*8,2,i%2?'#87c6bf':'#c6e5d8');}
}
export function renderModernVoyage(c:CanvasRenderingContext2D,w:number,h:number,age:number,returning:boolean,reduced:boolean){
  c.setTransform(1,0,0,1,0,0); c.imageSmoothingEnabled=false;
  R(c,0,0,w,h,'#133c48');
  const origin=returning?'LOMBOK':'BALI', destination=returning?'BALI':'LOMBOK';
  if(age < 6 || age >= 13) {
    // A complete berth cycle: board, lift gangway, release lines, sail;
    // approach slowly, secure lines, lower gangway, and walk ashore.
    const departing=age<6, local=departing?age:age-13;
    const scale=Math.max(.01,Math.min(w/700,(h-76)/390)); c.save();c.translate((w-700*scale)/2,(h-390*scale)/2);c.scale(scale,scale);
    harborBackdrop(c,age,departing,reduced,departing?origin:destination);
    harborAttendant(c,departing?52:645);
    const bx=departing ? 174+smooth((local-3.4)/2.6)*500 : -120+smooth(local/2.65)*470;
    const movement=departing?smooth((local-3.4)/.7):1-smooth((local-1.7)/.95);
    const bob=reduced?0:Math.round(Math.sin(age*2.1)*movement);
    harborWake(c,bx,age,movement,reduced);
    drawModernFerry(c,bx,229+bob,age,false);
    if(departing) {
      if(local<3.4) {
        const retract=smooth((local-2.65)/.65);
        gangway(c,150+54*retract,216+retract,204,217);
        if(local<2.65) mooring(c,182,221,158,211);
      }
      const u=smooth((local-.15)/2.05);
      if(local<2.3) voyagePlayer(c,92+u*122,216+u,Math.floor(local*8),!reduced && local>.15);
      else voyagePlayer(c,bx+40,217+bob,0,false);
    } else {
      if(local>=2.65) {
        mooring(c,510,221,540,211);
        const lower=smooth((local-2.9)/.8);
        gangway(c,505,217,505+40*lower,217-lower);
      }
      const u=smooth((local-3.8)/2.05);
      if(local<3.8) voyagePlayer(c,bx+138,217+bob,0,false);
      else voyagePlayer(c,488+u*83,217-u,Math.floor(local*8),!reduced && local<5.85);
    }
    c.restore();
  } else if(age>=8 && age<11) {
    const scale=Math.max(.01,Math.min(w/700,(h-76)/390));
    c.save();c.translate((w-700*scale)/2,(h-390*scale)/2);c.scale(scale,scale);
    renderPassage(c,age,returning,reduced);c.restore();
  } else {
    // The existing high-resolution atlas remains unchanged. A fixed-world-size
    // ferry crosses open water north of Bali and Lombok, not over the islands.
    const atlas=getArchipelagoAtlas(), u=smooth((age-6)/7);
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
  c.setTransform(1,0,0,1,0,0);
  const cutDistance=Math.min(Math.abs(age-6),Math.abs(age-8),Math.abs(age-11),Math.abs(age-13));
  if(cutDistance<.22){c.save();c.globalAlpha=1-cutDistance/.22;R(c,0,0,w,h,'#173d45');c.restore();}
  R(c,0,0,w,36,'#172e32');R(c,0,h-36,w,36,'#172e32');
  text(c,`${origin}  →  ${destination}`,w/2,19,'#f9e7b8',13);
  const caption=age<2.3?'WIRA NAIK KE KAPAL':age<3.4?'BERSIAP BERANGKAT':age<6?'KAPAL MENINGGALKAN DERMAGA':age<13?'MENYEBERANGI SELAT LOMBOK':age<15.65?'KAPAL MENDEKATI DERMAGA':age<16.8?'KAPAL BERSANDAR':'WIRA TURUN KE DERMAGA';
  text(c,caption,w/2,h-18,'#f9e7b8',10);
}
