import { drawEmoteGround, drawEmoteOverlay, emoteVisual } from './emotes';
import { evacuationX } from '../game/rinjani';
import { textureTerrain } from './terrain';
import { R, poly, text } from './backgrounds';
import { getFrame } from './sprites';
import { getArchipelagoAtlas } from './nusantaraVoyage';
import { SHOP_VISITOR_ENTER, SHOP_VISITOR_INSIDE, SHOP_VISITOR_EXIT, SHOP_VISITOR_WALK_AWAY, SHOP_VISITOR_END, type GameWorld, type Viewport } from '../game/model';

// Small integer-pixel lettering avoids antialiased canvas fonts at game zoom.
const PIXEL_LETTERS: Record<string,string[]> = {
  A:['010','101','111','101','101'], B:['110','101','110','101','110'], C:['011','100','100','100','011'],
  D:['110','101','101','101','110'], E:['111','100','110','100','111'], F:['111','100','110','100','100'],
  G:['011','100','101','101','011'], H:['101','101','111','101','101'], I:['111','010','010','010','111'],
  J:['001','001','001','101','010'], K:['101','101','110','101','101'], L:['100','100','100','100','111'],
  M:['101','111','111','101','101'], N:['101','111','111','111','101'], O:['010','101','101','101','010'],
  P:['110','101','110','100','100'], Q:['010','101','101','111','011'], R:['110','101','110','101','101'],
  S:['011','100','010','001','110'], T:['111','010','010','010','010'], U:['101','101','101','101','111'],
  V:['101','101','101','101','010'], W:['101','101','111','111','101'], X:['101','101','010','101','101'],
  Y:['101','101','010','010','010'], Z:['111','001','010','100','111'], ' ':['000','000','000','000','000'],
};
function pixelLabel(c:CanvasRenderingContext2D,label:string,x:number,y:number,color:string,unit=1){
  const letters=label.toUpperCase(), left=Math.round(x-(letters.length*4-1)*unit/2), top=Math.round(y-2.5*unit);
  for(let i=0;i<letters.length;i++){const glyph=PIXEL_LETTERS[letters[i]] ?? PIXEL_LETTERS[' '];
    for(let row=0;row<5;row++)for(let col=0;col<3;col++)if(glyph[row][col]==='1')R(c,left+(i*4+col)*unit,top+row*unit,unit,unit,color);
  }
}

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
  for(let y=136;y<212;y+=12){R(c,1068,y,66,1,'#848e81');R(c,1072,y+2,58,1,'#d8d5ba');
    R(c,1068+(Math.floor(y/12)%2)*30,y-11,1,11,'#999f90');}
  R(c,1067,130,3,82,'#d8d4b9');R(c,1132,130,3,82,'#6f8178');
  for(let y=135;y<205;y+=18){R(c,1074,y,3,3,'#e7dbb9');R(c,1126,y,3,3,'#e7dbb9');}
  R(c,1072,157,5,8,'#526b65');R(c,1071,155,8,2,'#ede0b8');
  R(c,1125,157,5,8,'#526b65');R(c,1124,155,8,2,'#ede0b8');
  for(let y=142;y<212;y+=20){R(c,1061,y,5,8,'#536566');R(c,1137,y,5,8,'#536566');}
  R(c,1060,215,84,4,'#d4c9a3');
  drawModernFerry(c,1145,156,t,motion);
  R(c,1067,207,68,14,'#2c4a49'); pixelLabel(c,'LOMBOK',1101,214,'#f8e6a9',1);
}
// Hand-drawn fruit: lobed shoulders, tapered tip, calyx, seeds and sunlit skin.
function strawberry(c:CanvasRenderingContext2D,x:number,y:number,small=false) {
  x=Math.round(x);y=Math.round(y);
  if(small){R(c,x+1,y+1,4,4,'#9b3032');R(c,x,y,5,3,'#d54840');R(c,x+1,y,2,2,'#f07861');R(c,x+2,y+4,2,1,'#b33533');R(c,x+1,y-1,4,1,'#61914b');R(c,x+2,y+2,1,1,'#ffdd91');return;}
  R(c,x+1,y+1,7,5,'#913035');R(c,x,y+1,8,4,'#bd3437');R(c,x+1,y,6,6,'#db4940');
  R(c,x+2,y+6,5,2,'#b63535');R(c,x+3,y+8,3,1,'#8e2e32');R(c,x+1,y+1,3,3,'#f4775b');R(c,x+2,y+1,2,1,'#ff9c78');
  R(c,x+1,y-1,7,1,'#416f3c');R(c,x+2,y-2,2,2,'#82ad5b');R(c,x+5,y-2,2,2,'#61944a');
  R(c,x+2,y+3,1,1,'#ffe09b');R(c,x+5,y+2,1,1,'#ffe39a');R(c,x+6,y+4,1,1,'#f4c781');R(c,x+3,y+6,1,1,'#ffda8b');
}

// Pixel-stepped cast shadow: diffuse penumbra, firmer contact at the feet.
function lombokShadow(c:CanvasRenderingContext2D,x:number,y:number,width:number,length:number) {
  const px=Math.round(x),py=Math.round(y),half=width/2;
  c.fillStyle='rgba(31,43,36,0.10)';
  poly(c,[[px-half,py-2],[px+half,py-2],[px+half+length*.55,py+length*.55],[px-half+length*.65,py+length*.55]],'rgba(31,43,36,0.10)');
  R(c,px-half+3,py-2,width-6,4,'rgba(29,37,31,0.23)');
  R(c,px-half+7,py+2,width-14,2,'rgba(29,37,31,0.14)');
}
let lombokTerrain: HTMLCanvasElement | undefined;
function getLombokTerrain() {
  if (lombokTerrain) return lombokTerrain;
  const canvas=document.createElement('canvas');canvas.width=1440;canvas.height=760;
  const c=canvas.getContext('2d')!;c.imageSmoothingEnabled=false;
  textureTerrain(c,0,195,1440,29,'sand',501);
  textureTerrain(c,0,229,1440,48,'stone',502);
  textureTerrain(c,0,278,1440,141,'stone',503);
  textureTerrain(c,0,427,1440,92,'asphalt',504);
  textureTerrain(c,0,529,1440,35,'stone',505);
  textureTerrain(c,0,566,1440,194,'tropical',506);
  // Individual irregular stone slabs on the broad harbor promenade.
  for(let row=0;row<9;row++) for(let col=0;col<39;col++) {
    const x=col*39+(row%2)*19, y=282+row*15;
    const v=(col*17+row*23)%7;
    R(c,x+1,y+12,35,1,'#968e79');R(c,x+37,y+3,1,9,'#a59c85');
    R(c,x+3,y+2,25+(v%3)*3,1,v%2?'#e1d3b0':'#d6c8a7');
    if(v===1){R(c,x+13,y+6,8,1,'#ada58d');R(c,x+19,y+7,3,1,'#ada58d');}
    if(v===4){R(c,x+29,y+10,4,1,'#829677');R(c,x+31,y+9,1,2,'#829677');}
  }
  lombokTerrain=canvas; return canvas;
}
export function renderLombok(c:CanvasRenderingContext2D,w:GameWorld,v:Viewport) {
  const {width,height,scale,x,y}=v;
  c.setTransform(1,0,0,1,0,0); c.imageSmoothingEnabled=false; R(c,0,0,width,height,'#273a3b');
  c.setTransform(scale,0,0,scale,Math.round(width/2-x*scale),Math.round(height/2-y*scale));
  // Ground is always painted first; everything with height is sorted by its feet.
  R(c,0,0,1440,190,'#498f9b');R(c,0,0,1440,15,'#6cabb0');
  for(let i=0;i<160;i++){const xx=(i*127)%1440, yy=8+(i*37)%175, wave=w.reducedMotion?0:Math.round(Math.sin(w.time*.7+i)*2);R(c,xx+wave,yy,7+i%19,1,i%3?'#88c3be':'#c1ded1');if(i%4===0)R(c,xx+4+wave,yy+2,5,1,'#6aa9a8');}
  // Turquoise shallows, translucent sandbars and a gently advancing foam edge.
  R(c,0,151,1440,39,'#65aeb0'); R(c,0,174,1440,16,'#82c0b8');
  for(let i=0;i<72;i++){const xx=(i*173)%1440, yy=153+(i*11)%32;R(c,xx,yy,17+i%15,1,i%2?'#a3d4c4':'#75bab3');}
  R(c,0,190,1440,38,'#d8c69e');R(c,0,190,1440,5,'#e7d7b3');R(c,0,226,1440,3,'#9f9277');
  for(let i=0;i<90;i++){const xx=(i*83)%1440,phase=w.reducedMotion?0:Math.sin(w.time*1.05+xx*.018),yy=188+Math.round(phase*2);R(c,xx,yy,12+(i%4)*3,1,'#f0ead0');if(i%3===0)R(c,xx+5,yy+2,6,1,'#d0e3cc');}
  // A few shells and damp sand flecks sit above, not in front of, the surf.
  for(let i=0;i<48;i++){const xx=(i*193+30)%1440,yy=199+(i*13)%22;R(c,xx,yy,3,2,i%3?'#ede0c2':'#b68c73');R(c,xx+1,yy,1,1,'#fff0d5');}
  for(let i=0;i<200;i++){const xx=(i*97)%1440,yy=192+(i*17)%33;R(c,xx,yy,2+i%5,1,i%3?'#e8d7ad':'#b7a47e');}
  R(c,0,228,1440,192,'#c7b999');R(c,0,228,1440,50,'#bbac8c');
  for(let yy=232;yy<276;yy+=12)for(let xx=(yy%24)*2;xx<1440;xx+=38){R(c,xx,yy,37,1,'#a99d82');R(c,xx,yy,1,12,'#a99d82');R(c,xx+3,yy+2,17,1,'#e1d2ad');}
  R(c,0,420,1440,108,'#566367');R(c,0,420,1440,6,'#ded1ae');R(c,0,522,1440,6,'#dbcfaa');
  for(let xx=0;xx<1440;xx+=70){R(c,xx,474,39,4,'#ecdcaa');R(c,xx+3,479,33,1,'#49575b');}
  for(let i=0;i<160;i++){const xx=(i*113)%1440, yy=430+(i*43)%87;R(c,xx,yy,2+i%4,1,i%2?'#667175':'#4d5b5d');}
  R(c,0,528,1440,37,'#bcb79d');for(let yy=531;yy<565;yy+=12)for(let xx=(yy%24);xx<1440;xx+=28){R(c,xx,yy,27,1,'#9d9e8d');R(c,xx,yy,1,12,'#9d9e8d');R(c,xx+3,yy+2,13,1,'#e3d8b7');}
  R(c,0,565,1440,195,'#8a9f6b');
  for(let i=0;i<470;i++){const xx=(i*101)%1440,yy=567+(i*43)%190;R(c,xx,yy,2+i%4,1,i%3?'#9bad79':'#6d8b5b');}
  c.drawImage(getLombokTerrain(),0,0);
  // Pier foundation and boat are fixed to the waterfront.
  R(c,232,122,74,108,'#81918b');R(c,236,126,66,100,'#d4cfb6');
  for(let yy=132;yy<226;yy+=12){R(c,238,yy,62,1,'#a3a795');R(c,238+(Math.floor(yy/12)%2)*30,yy-10,1,10,'#b5b9a5');}
  R(c,235,126,3,99,'#e7ddbe');R(c,301,126,3,99,'#74877e');
  for(let yy=136;yy<220;yy+=18){R(c,240,yy,3,3,'#f4e7c7');R(c,296,yy,3,3,'#f4e7c7');}
  drawModernFerry(c,307,158,w.time,!w.reducedMotion);
  R(c,228,220,82,16,'#264d4d');pixelLabel(c,'BALI',269,228,'#f7e7b1',1);
  type Layer = {y:number; draw:()=>void}; const layers:Layer[]=[];
  const add=(y:number,draw:()=>void)=>layers.push({y,draw});
  // Each house has its own roof, woven facade, windows and grounded steps.
  for(let xx=70;xx<1440;xx+=210){
    if(xx===700)continue;
    add(372,()=>lombokShadow(c,xx+72,373,145,24));
    add(373,()=>{
      // Match the full-size citizen used in Bali; enlarge the building, not Wira.
      c.save();c.translate(xx+72,373);c.scale(1.12,1.55);c.translate(-xx-72,-373);
      R(c,xx-5,366,155,7,'#796749');R(c,xx+1,372,142,4,'#a89a77');
      R(c,xx+5,299,135,67,'#6c5039');R(c,xx+10,305,125,57,'#d1af80');
      for(let yy=309;yy<360;yy+=6){R(c,xx+11,yy,123,1,'#aa855d');for(let dx=14;dx<125;dx+=12){R(c,xx+dx+(yy%2)*3,yy+1,2,4,'#e2c69b');R(c,xx+dx+4,yy+2,3,1,'#b28e65');}}
      // Pitched Sasak thatch: broad eaves, narrow ridge, individual straw courses.
      const variant=Math.floor((xx-70)/210)%3;
      poly(c,[[xx-7,312],[xx+21,272],[xx+54,262],[xx+91,262],[xx+124,272],[xx+151,312]],variant===1?'#694d37':'#715139');
      for(let row=0;row<16;row++){const ry=264+row*3,inset=Math.max(0,47-row*3);R(c,xx+inset,ry,144-inset*2,2,row%3?'#84613f':'#a98759');for(let k=inset+3;k<141-inset;k+=11)R(c,xx+k,ry+1,6,1,(k+row)%2?'#bf9a68':'#5c4531');}
      R(c,xx+46,261,53,3,'#583f2e');R(c,xx+50,260,45,1,'#c1a072');
      R(c,xx-7,311,158,4,'#523e30');
      R(c,xx+4,312,137,5,'#49392d');R(c,xx+9,310,128,2,'#d8b37b');
      R(c,xx+53,330,32,36,'#45372d');R(c,xx+56,333,26,33,'#8a6949');for(let j=0;j<3;j++)R(c,xx+59+j*8,334,1,30,'#634b38');R(c,xx+73,350,2,2,'#edc57d');
      for(const dx of [19,100]){R(c,xx+dx-2,328,27,22,'#6a4c36');R(c,xx+dx,330,23,18,'#3c5d57');R(c,xx+dx+2,332,19,14,'#9dc1ad');R(c,xx+dx+11,332,2,14,'#6b5740');R(c,xx+dx+2,337,19,2,'#6b5740');R(c,xx+dx-3,349,29,3,'#60462f');}
      R(c,xx+49,366,39,3,'#725740');R(c,xx+45,369,47,3,'#c9af83');
      // Porch columns, hanging lanterns and patterned timber panels.
      for(const dx of [4,136]){R(c,xx+dx,318,4,47,'#634631');R(c,xx+dx+1,319,1,44,'#c79c68');R(c,xx+dx-2,364,8,3,'#4f3b2d');}
      R(c,xx+45,319,2,5,'#6f513b');R(c,xx+42,324,8,8,'#ab6745');R(c,xx+44,325,4,5,'#f5cb78');
      for(let j=0;j<4;j++){R(c,xx+10+j*31,320,19,3,'#ae8156');R(c,xx+13+j*31,321,3,1,'#e8c897');}
      for(const dx of [8,130]){R(c,xx+dx,356,7,9,'#aa593e');R(c,xx+dx-2,352,11,5,'#54834d');R(c,xx+dx+1,350,5,3,'#d77c67');}
      // Deep eaves and carved end beams make each facade read at walking scale.
      R(c,xx-4,313,151,3,'#3e3027');for(let n=0;n<14;n++){R(c,xx+2+n*10,313,5,2,'#c29b6b');R(c,xx+4+n*10,315,2,3,'#755035');}
      for(const dx of [19,100]){R(c,xx+dx-3,351,29,2,'#d7af7a');R(c,xx+dx+4,333,5,2,'#d4eee0');R(c,xx+dx+3,342,7,1,'#7fb0a1');}
      c.restore();
    });
  }
  // Claimed shop is a separate depth-sorted building, not painted over passers-by.
  add(372,()=>lombokShadow(c,770,373,145,24));
  add(373,()=>{
    c.save();c.translate(770,373);c.scale(1.12,1.55);c.translate(-770,-373);
    const open=!!w.lombokShopOpened;
    // A proper pitched roof, with stepped clay tiles and a carved ridge.
    poly(c,[[693,299],[708,277],[727,267],[808,267],[829,277],[847,299]],'#4b3028');
    for(let row=0;row<9;row++){
      const yy=270+row*3, inset=Math.max(0,27-row*3), x0=700+inset, ww=140-inset*2;
      R(c,x0,yy,ww,3,row%2?'#a84c3b':'#bf5b45');
      for(let dx=(row%2)*5;dx<ww-5;dx+=10){R(c,x0+dx,yy,8,1,'#e18d66');R(c,x0+dx+8,yy+1,1,2,'#77362c');R(c,x0+dx+2,yy+2,4,1,'#ce6b50');}
    }
    R(c,725,265,85,4,'#59372a');R(c,728,264,79,1,'#e2b477');
    for(const xx of [721,810]){R(c,xx,263,5,5,'#7f5034');R(c,xx+1,261,3,2,'#e1b271');}
    R(c,690,297,158,5,'#4e3228');R(c,694,297,150,2,'#d48d61');
    // Stucco walls, raised stone plinth, quoins and warm timber framing.
    R(c,696,301,148,67,'#553c30');R(c,700,302,140,63,open?'#efc99c':'#c9b49a');
    for(let yy=303;yy<361;yy+=6){R(c,701,yy,138,1,open?'#d8ad81':'#b49c83');for(let xx=703+(yy%12?0:9);xx<837;xx+=18)R(c,xx,yy+1,1,5,'#e8c39c');}
    R(c,694,364,152,8,'#655140');R(c,696,365,148,2,'#c4a580');
    for(let xx=698;xx<842;xx+=13){R(c,xx,368,11,2,'#aa9272');R(c,xx+11,368,1,3,'#55483a');}
    for(const xx of [698,835]){R(c,xx,302,6,63,'#6e4934');R(c,xx+1,303,2,60,'#d4a775');R(c,xx-2,302,10,3,'#e0b682');R(c,xx-2,361,10,4,'#583c2d');}
    // A substantial framed sign, with berry medallions flanking the name.
    R(c,698,289,144,24,'#503328');R(c,700,290,140,20,open?'#9e3835':'#7d6a53');
    R(c,702,292,136,16,open?'#fff0cf':'#c4b396');R(c,703,293,134,1,'#fff6dc');R(c,703,307,134,1,'#c7936c');
    if(open){
      for(const bx of [708,830]){R(c,bx-3,297,7,7,'#ad3034');R(c,bx-2,296,5,6,'#e9544a');R(c,bx-1,294,3,2,'#538549');R(c,bx-1,299,1,1,'#ffe3a1');}
      pixelLabel(c,`STRAWBERRY ${(w.avatar?.name??'Wira').toUpperCase().slice(0,10)}`,769,300,'#983435',1);
    } else {pixelLabel(c,'RUKO KOSONG',770,300,'#665545',1);R(c,706,294,1,13,'#aa9378');R(c,829,294,1,13,'#aa9378');}
    // Deep striped canvas awning: scallops, rods and cast shadow.
    R(c,702,314,136,3,'#6b4031');
    for(let k=0;k<10;k++){
      const xx=703+k*13;R(c,xx,317,13,11,open?(k%2?'#bd4f46':'#f6e1c2'):'#b7aa91');
      R(c,xx,326,13,3,open?(k%2?'#8d3b37':'#d5b992'):'#8e806a');
      R(c,xx+1,317,2,9,open?(k%2?'#e6816e':'#fff1d5'):'#d5c6aa');R(c,xx+3,329,8,2,open?(k%2?'#ae4740':'#eed5ae'):'#a6987e');
    }
    R(c,703,331,134,3,'#614332');
    // Two deep display windows, with reflected glass, shelves and stock.
    for(const wx of [710,785]){
      R(c,wx-2,334,38,28,'#4d352b');R(c,wx,336,34,23,'#bc8a5d');R(c,wx+2,338,30,19,'#426d6a');
      R(c,wx+4,339,26,15,'#89b7a7');R(c,wx+5,340,7,2,'#d9efe0');R(c,wx+7,342,2,6,'#c4e4d4');R(c,wx+23,340,5,1,'#e3f0dc');
      R(c,wx+3,350,28,2,'#5e5140');R(c,wx+16,338,2,19,'#704c35');
      if(open)for(let j=0;j<3;j++){R(c,wx+4+j*9,346,6,4,'#e2b789');R(c,wx+5+j*9,347,4,3,'#d34840');R(c,wx+6+j*9,345,2,2,'#598e52');}
      R(c,wx-3,359,40,3,'#66432f');R(c,wx-2,359,38,1,'#e2b17a');
    }
    // Full-height paneled door with individual panes, hardware and entry step.
    const doorOpen=open && !w.rinjaniEvacuation && (w.strawberryCustomers ?? []).some(v => (v.age >= SHOP_VISITOR_ENTER-.08 && v.age < SHOP_VISITOR_INSIDE+.08) || (v.age >= SHOP_VISITOR_EXIT-.08 && v.age < SHOP_VISITOR_WALK_AWAY+.08));
    // Portal is aligned with the customers' path and sized for a citizen silhouette.
    R(c,748,332,44,34,'#402d25');
    if (doorOpen) {
      R(c,751,334,38,32,'#2c2c24');R(c,753,336,34,29,'#373c2d');R(c,754,356,32,8,'#69513b');
      R(c,748,334,4,32,'#986744');R(c,748,336,3,10,'#a5cec0');R(c,748,349,3,13,'#694532');R(c,750,349,1,2,'#f5db91');
    } else {
      R(c,751,334,38,32,open?'#986744':'#806a53');
      R(c,754,336,32,11,'#496c67');R(c,756,337,28,8,'#a5cec0');R(c,769,336,2,11,'#6c4d38');
      R(c,754,349,32,13,'#694532');R(c,756,351,12,8,'#ae8055');R(c,772,351,12,8,'#ae8055');R(c,782,348,2,3,'#f5db91');
    }
    R(c,746,365,34,3,'#51392b');R(c,743,368,40,3,'#c9a781');R(c,740,371,46,2,'#e0c49b');
    if(open){
      // Side-hung strawberry sign and warm lanterns frame the entrance.
      R(c,827,332,2,4,'#674534');R(c,823,335,10,14,'#55372a');R(c,824,336,8,12,'#f4deb7');R(c,825,339,6,6,'#c73539');R(c,826,338,4,2,'#63954c');R(c,826,341,1,1,'#ffdc87');R(c,829,343,1,1,'#ffdc87');
      for(const lx of [705,830]){R(c,lx,332,2,3,'#58402f');R(c,lx-2,335,6,8,'#78513a');R(c,lx-1,336,4,5,'#f7cf7b');R(c,lx,337,2,3,'#ffecb2');}
      // Fruit crates, woven baskets and flower planters at the storefront.
      for(const bx of [706,814]){R(c,bx,357,20,8,'#68432e');R(c,bx+1,358,18,6,'#b58355');R(c,bx+2,360,16,1,'#775033');for(let j=0;j<3;j++){R(c,bx+2+j*6,354,5,5,'#bd3637');R(c,bx+3+j*6,355,3,3,'#ef5b4d');R(c,bx+3+j*6,353,3,2,'#568747');}}
      for(const fx of [704,832]){R(c,fx,361,5,4,'#a65d3e');R(c,fx-2,358,9,3,'#548447');R(c,fx,356,2,2,'#f4c4b3');R(c,fx+4,357,2,2,'#fff0c4');}
      if(w.rinjaniEvacuation){R(c,753,342,34,10,'#5a302b');R(c,754,343,32,8,'#f8e4c3');pixelLabel(c,'TUTUP',770,347,'#a02f2f');}
      else {R(c,711,351,17,7,'#ede4c5');pixelLabel(c,'OPEN',719,355,'#863b35');}
    }else{
      // Keep the abandoned-shop state distinct until Wira claims it.
      R(c,713,341,26,3,'#8d775a');R(c,788,344,26,3,'#8d775a');R(c,790,347,1,6,'#6e6252');
      R(c,811,354,12,9,'#968b79');R(c,814,352,5,2,'#b6a991');
    }
    c.restore();
  });
  // Raised beds are split by row so the character can walk behind and in front.
  for(let plot=0;plot<5;plot++){
    const cx=[180,450,750,1050,1270][plot],left=cx-118,picked=(w.strawberryPicked??[]).includes(`strawberry_${plot}`) && !(w.action?.type==='pick_strawberry' && w.action.target.x===cx && w.action.age<.8);
    // Layered, hand-tended beds with crumbly soil, mulch and irrigation channels.
    R(c,left,568,236,136,'#5f7a4d');R(c,left+3,571,230,130,'#73543b');
    R(c,left+6,573,224,124,'#986e49');
    for(let row=0;row<4;row++){const yy=578+row*29;
      R(c,left+7,yy+2,222,18,'#6b4934');R(c,left+8,yy+3,220,14,'#916443');
      R(c,left+10,yy+4,216,2,'#b58a5a');R(c,left+8,yy+17,220,3,'#bf9160');R(c,left+7,yy+20,222,4,'#684a36');
      R(c,left+9,yy+24,218,3,'#547d7c');R(c,left+10,yy+24,216,1,'#9dc2ae');
      for(let j=0;j<25;j++){const sx=left+10+j*8+(row%2)*2;R(c,sx,yy+5+(j*7)%11,3,1,j%3?'#be9462':'#503d30');}
      // Animated glints stay within the irrigation channel, not over the plants.
      if(!w.reducedMotion){const glint=(Math.floor(w.time*17+plot*31+row*19)%210);R(c,left+12+glint,yy+24,5,1,'#d4e9d1');}
      add(yy+19,()=>{for(let col=0;col<10;col++){
        const xx=left+15+col*21+(row%2)*5;
        const phase=w.time*1.2+plot*.9+row*.65+col*.47;
        const sway=w.reducedMotion?0:Math.round(Math.sin(phase)*1.3);
        // Soft soil contact and stems anchor every plant to its own depth row.
        R(c,xx-6,yy+14,15,3,'#4f5433');R(c,xx-1,yy+7,2,8,'#345e38');R(c,xx+2,yy+5,1,10,'#4e7d3d');
        const lx=xx+sway;
        // Layered serrated leaves and veins: darker undersides, sunlit tips.
        R(c,lx-7,yy+7,7,4,'#285c3a');R(c,lx-8,yy+6,5,3,'#3f7f44');R(c,lx-6,yy+5,4,2,'#67a25b');R(c,lx-5,yy+8,5,1,'#8abf70');
        R(c,lx-3,yy+3,5,6,'#346c3b');R(c,lx-2,yy+1,3,4,'#5e9d54');R(c,lx-1,yy+2,1,4,'#a4c978');
        R(c,lx+3,yy+5,7,5,'#285e3a');R(c,lx+5,yy+4,5,3,'#55964b');R(c,lx+6,yy+5,3,1,'#a7cd78');R(c,lx+3,yy+8,5,1,'#80b368');
        R(c,lx-2,yy+8,7,4,'#4d8846');R(c,lx,yy+8,2,2,'#a1c779');
        if(!picked){
          // Fruit moves with its supporting stem; a second smaller berry ripens nearby.
          const bob=w.reducedMotion?0:Math.round(Math.sin(phase*.85+.4)*.55);
          const bx=lx+(col%2?2:-4), by=yy+9+bob;
          R(c,bx+3,yy+7,1,Math.max(1,by-yy-6),'#47743d');
          strawberry(c,bx,by);
          if((col+row)%3===0)strawberry(c,lx+5,yy+11+bob,true);
        } else if((col+row)%2===0){
          // Harvested beds remain leafy and carry small blossoms, never ripe fruit.
          R(c,lx+3,yy+9,3,1,'#eee8ca');R(c,lx+4,yy+8,1,3,'#f7efd7');R(c,lx+4,yy+9,1,1,'#eac36e');
        }
        if((col+row+plot)%5===0){R(c,lx-7,yy+3,3,1,'#f8eedb');R(c,lx-6,yy+2,1,3,'#fff4df');R(c,lx-6,yy+3,1,1,'#e2bd60');}
      }});
    }
    // Short red fence sections have their own depths instead of overlaying the player.
    for(let yy=570;yy<700;yy+=26)add(yy+13,()=>{for(const side of [left,left+231]){R(c,side,yy,5,17,'#963b30');R(c,side-2,yy,9,4,'#ea7560');R(c,side-1,yy+4,7,9,'#c54e40');R(c,side+1,yy+5,2,7,'#e16a54');}});
    add(710,()=>{for(let xx=left;xx<left+236;xx+=24){R(c,xx,699,5,12,'#963a30');R(c,xx-1,698,7,3,'#f17964');}R(c,left,703,236,3,'#cc5040');R(c,left,706,236,1,'#963a30');});
    add(586,()=>{R(c,left+8,573,42,10,'#634735');pixelLabel(c,picked?'SUDAH':'KEBUN',left+29,578,'#f5dcb1');});
  }
  // Coastal palms are rooted in the sand and gently sway, with shadows and coconuts.
  for(const px of [105,540,930,1260]) add(221,()=>{
    const sway=w.reducedMotion?0:Math.round(Math.sin(w.time*.8+px)*2);
    lombokShadow(c,px+3,220,30,42);R(c,px-18,218,41,4,'#bdab87');
    for(let j=0;j<8;j++){const yy=214-j*6,lean=Math.round(j*.75);R(c,px+lean,yy,8,7,j%2?'#8b6646':'#a57b50');R(c,px+lean+1,yy+2,6,1,'#d0aa73');}
    const top=px+6+sway;R(c,top-5,164,11,6,'#4b6840');
    for(const dir of [-1,1])for(let j=0;j<5;j++){const xx=top+dir*(j*6+3),yy=165+j*3;R(c,xx-(dir<0?5:0),yy,8,4,j%2?'#40764b':'#568b52');R(c,xx-(dir<0?5:0),yy+4,4,3,'#315f40');}
    R(c,top-5,166,5,5,'#765638');R(c,top+1,167,5,5,'#6b4b32');R(c,top-4,167,2,1,'#c29b64');
  });
  // Beach umbrellas and woven loungers set back on the sand, clear of the pier.
  for(const bx of [420,760,1140,1380])add(224,()=>{
    R(c,bx-15,220,34,3,'#b8a17c');R(c,bx-1,190,2,31,'#705b43');
    R(c,bx-23,190,46,4,'#994b40');R(c,bx-19,186,38,5,'#e8765d');R(c,bx-12,182,24,4,'#f1dbb1');R(c,bx-4,179,8,3,'#dd6a54');
    for(let j=0;j<5;j++)R(c,bx-20+j*9,191,5,2,j%2?'#f5dfb8':'#c55749');
    R(c,bx+8,213,23,3,'#73563c');R(c,bx+10,210,18,3,'#e1c18b');R(c,bx+10,216,2,4,'#694e38');R(c,bx+27,216,2,4,'#694e38');
  });
  // Street flower boxes and market baskets give each block a lived-in foreground.
  for(const dx of [210,560,1020,1370])add(414,()=>{
    R(c,dx-14,407,29,7,'#6e4b37');R(c,dx-12,404,25,5,'#a66e4a');R(c,dx-10,401,21,4,'#467d4b');
    for(let j=0;j<5;j++){R(c,dx-9+j*5,399-(j%2)*2,3,3,j%2?'#f2b3a2':'#f4d88f');R(c,dx-8+j*5,400-(j%2)*2,1,1,'#fff3cb');}
  });
  // Trees, lights, benches and produce crates all sort at their actual ground contact.
  for(let xx=50;xx<1440;xx+=160)add(415,()=>{
    lombokShadow(c,xx+2,414,32,32);R(c,xx-17,411,38,6,'#63745c');R(c,xx-14,412,32,3,'#a3a98b');R(c,xx,385,5,27,'#76573a');R(c,xx+1,388,2,19,'#b28958');
    R(c,xx-16,374,35,16,'#315e47');R(c,xx-21,380,45,9,'#40764f');R(c,xx-12,369,24,8,'#54895b');
    for(let i=0;i<9;i++)R(c,xx-15+(i*9)%34,374+(i*7)%17,5,2,i%2?'#84ad70':'#2c6243');
  });
  for(let xx=120;xx<1440;xx+=300)add(419,()=>{R(c,xx,382,4,37,'#475953');R(c,xx-5,379,14,4,'#475953');R(c,xx-3,375,10,5,'#f1d58d');R(c,xx-1,376,6,2,'#fff0ba');});
  for(let xx=380;xx<1440;xx+=410)add(411,()=>{R(c,xx,401,34,5,'#674a35');R(c,xx+2,397,30,3,'#ba8c5b');R(c,xx+3,405,3,7,'#514333');R(c,xx+28,405,3,7,'#514333');R(c,xx+5,398,22,1,'#e0b781');});
  for(let xx=265;xx<1440;xx+=300)add(565,()=>{R(c,xx,551,25,14,'#674b34');R(c,xx+2,553,21,10,'#b88a5c');R(c,xx+3,555,19,1,'#765336');for(let j=0;j<4;j++){R(c,xx+3+j*5,549,4,4,'#d84a42');R(c,xx+4+j*5,548,2,2,'#588447');}});
  add(228,()=>{R(c,345,190,3,37,'#58675f');R(c,348,190,16,5,'#c74438');R(c,348,195,16,5,'#f4f0dc');});
  // Community warning speaker on its own street pole, facing over the village.
  add(419,()=>{
    R(c,603,364,5,55,'#394b42');R(c,604,365,2,52,'#9aab8b');
    R(c,594,361,22,12,'#394940');R(c,597,363,14,8,'#b9b9a1');
    poly(c,[[611,364],[628,354],[628,378],[611,371]],'#52645b');
    poly(c,[[613,365],[625,359],[625,373],[613,370]],'#d8d7bb');R(c,625,357,3,19,'#74877b');
    R(c,593,362,3,11,'#61776c');R(c,600,374,11,2,'#263d34');
    if(w.rinjaniEvacuation && (w.rinjaniEvacuationAge??60)<8){const flash=w.reducedMotion||Math.floor(w.time*3)%2===0;if(flash){R(c,633,360,3,3,'#f8dc89');R(c,639,355,3,3,'#f8dc89');R(c,639,371,3,3,'#f8dc89');}}
  });
  const residents=[{x:120,y:408},{x:330,y:402},{x:510,y:410},{x:650,y:410},{x:900,y:406},{x:1100,y:408},{x:1310,y:410},{x:95,y:555},{x:360,y:554},{x:610,y:555},{x:920,y:554},{x:1190,y:555},{x:1370,y:555},{x:310,y:686},{x:585,y:680},{x:895,y:686},{x:1195,y:682}];
  const people=['bali_woman','bali_man_blue','bu_sari','bali_man_ochre','bali_woman_rose','budi','bali_woman_gold','pak_rt'] as const;
  residents.forEach((npc,i)=>{
    const evacuating=!!w.rinjaniEvacuation, age=w.rinjaniEvacuationAge??0;
    const walking=!w.reducedMotion && (evacuating || i%3!==1), span=76, speed=62;
    const distance=(w.time*speed+i*29)%(span*2), goingRight=distance<span;
    const dx=walking?Math.round((goingRight?distance:span*2-distance)-span/2):0;
    const x=evacuating?evacuationX(npc.x,i,w.time,age,w.reducedMotion):npc.x+dx;
    if(x>1515)return;
    const dir=evacuating?'right':walking?(goingRight?'right':'left'):(i%2?'right':'left');
    add(npc.y,()=>{
      const img=getFrame({who:people[i%people.length],dir,pose:walking?'walk':'stand',frame:walking?Math.floor((evacuating?age*160+i*13:w.time*speed+i*29)/10.5)%8:0,blink:false,holding:false,newShoes:false,flutter:0,breath:0,mouth:false,glance:0,sway:0});
      lombokShadow(c,x,npc.y,28,20);c.drawImage(img,x-36,npc.y-90,72,96);
    });
  });
  // Customers approach on the street, enter through the door, shop, then leave.
  for (const shopper of w.strawberryCustomers ?? []) {
    const t=shopper.age, side=shopper.side ?? -1;
    if(!w.rinjaniEvacuation && t>=SHOP_VISITOR_INSIDE && t<SHOP_VISITOR_EXIT) continue; // inside the shop
    const entering=t>=SHOP_VISITOR_ENTER && t<SHOP_VISITOR_INSIDE;
    const exiting=t>=SHOP_VISITOR_EXIT && t<SHOP_VISITOR_WALK_AWAY;
    let x=770, y=410;
    if(t<SHOP_VISITOR_ENTER) x=770+side*150*(1-t/SHOP_VISITOR_ENTER);
    else if(entering) y=410-37*(t-SHOP_VISITOR_ENTER)/(SHOP_VISITOR_INSIDE-SHOP_VISITOR_ENTER);
    else if(exiting) y=373+37*(t-SHOP_VISITOR_EXIT)/(SHOP_VISITOR_WALK_AWAY-SHOP_VISITOR_EXIT);
    else x=770+side*150*(t-SHOP_VISITOR_WALK_AWAY)/(SHOP_VISITOR_END-SHOP_VISITOR_WALK_AWAY);
    if(w.rinjaniEvacuation){x=Math.max(620,x)+(w.rinjaniEvacuationAge??0)*158;y=410;if(x>1515)continue;}
    const dir=w.rinjaniEvacuation?'right':entering?'up':exiting?'down':t<SHOP_VISITOR_ENTER?(side<0?'right':'left'):(side<0?'left':'right');
    const walking=!w.reducedMotion, opacity=Math.min(1,t/.3,(SHOP_VISITOR_END-t)/.3);
    // Keep crossing actors in front of the facade; the aperture below masks the wall.
    add(entering||exiting ? Math.max(374,y) : y,()=>{
      c.save();
      const portalFade=entering ? Math.min(1,(SHOP_VISITOR_INSIDE-t)/.16) : exiting ? Math.min(1,(t-SHOP_VISITOR_EXIT)/.16) : 1;
      c.globalAlpha*=w.rinjaniEvacuation?1:Math.max(0,opacity*portalFade);
      if(!w.rinjaniEvacuation && (entering||exiting)){
        // Union of doorway and pavement: head and torso remain visible in the opening,
        // while the wall and door frame hide anything outside the aperture.
        c.beginPath();c.rect(748,312,43,61);c.rect(0,373,1600,500);c.clip();
      }
      const frame=getFrame({who:people[shopper.variant%people.length],dir,pose:w.rinjaniEvacuation?(walking?'walk':'stand'):shopper.sold && t>=SHOP_VISITOR_EXIT?'carry_strawberries':walking?'walk':'stand',frame:walking?Math.floor((w.rinjaniEvacuation?(w.rinjaniEvacuationAge??0)*14:t*6))%8:2,blink:false,holding:false,newShoes:false,flutter:0,breath:0,mouth:false,glance:0,sway:0});
      lombokShadow(c,x,y,28,20);c.drawImage(frame,Math.round(x)-36,Math.round(y)-90,72,96);
      c.restore();
    });
  }
  const p=w.player;if(!w.cinematicHidePlayer)add(p.y,()=>{
    const pick=w.action?.type==='pick_strawberry' ? w.action : null;
    const emote=!pick&&!p.isMoving&&w.emote?emoteVisual(w.emote):null;
    const frame=getFrame({who:'wira',avatar:w.avatar,dir:emote?'down':p.dir,pose:pick?'pick_strawberry':emote?.pose??(p.isMoving?'walk':'stand'),frame:pick?Math.min(7,Math.floor(pick.age/0.2)):emote?.frame??Math.floor(p.animFrame/10.5)%8,blink:false,holding:false,newShoes:p.hasNewShoes,flutter:0,breath:0,mouth:false,glance:0,sway:0});
    drawEmoteGround(c,w.emote??null,p.x,p.y,w.reducedMotion);lombokShadow(c,p.x,p.y,30,20);c.drawImage(frame,p.x-36,p.y-90,72,96);
  });
  for(const peer of (w.remotePlayers??[])) if(peer.scene==='lombok') add(peer.y,()=>{
    const emote=peer.emote&&!peer.moving?emoteVisual(peer.emote):null;
    const frame=getFrame({who:'wira',avatar:peer.avatar,dir:emote?'down':peer.dir,pose:peer.action??emote?.pose??(peer.moving?'walk':'stand'),frame:emote?.frame??Math.floor(peer.frame/10.5)%8,blink:false,holding:false,newShoes:false,flutter:0,breath:0,mouth:false,glance:0,sway:0});
    drawEmoteGround(c,peer.emote??null,peer.x,peer.y,w.reducedMotion);lombokShadow(c,peer.x,peer.y,30,20);c.drawImage(frame,peer.x-36,peer.y-90,72,96);
    c.save();c.font='600 10px sans-serif';c.textAlign='center';R(c,peer.x-34,peer.y-105,68,15,'#18372b');c.fillStyle='#fff3d3';c.fillText(peer.name,peer.x,peer.y-94,64);c.restore();
  });
  layers.sort((a,b)=>a.y-b.y);for(const layer of layers)layer.draw();
  if(w.emote)drawEmoteOverlay(c,w.emote,p.x,p.y,0,w.reducedMotion);
  for(const peer of w.remotePlayers??[])if(peer.scene==='lombok'&&peer.emote)drawEmoteOverlay(c,peer.emote,peer.x,peer.y,0,w.reducedMotion);
  c.setTransform(1,0,0,1,0,0);
}
export const MODERN_VOYAGE_DURATION = 20;
const smooth = (v:number) => { const u=Math.max(0,Math.min(1,v)); return u*u*(3-2*u); };
function voyagePlayer(c:CanvasRenderingContext2D,x:number,y:number,frame:number,walking:boolean) {
  const sprite=getFrame({who:'wira',dir:'right',pose:walking?'walk':'stand',frame:frame&7,blink:false,holding:false,newShoes:false,flutter:0,breath:0,mouth:false,glance:0,sway:0});
  c.drawImage(sprite,Math.round(x)-18,Math.round(y)-48,36,48);
}
function harborBackdrop(c:CanvasRenderingContext2D, t:number, departing:boolean, reduced:boolean, island:string) {
  // Shore, water, causeway and quay are separate depth layers. The buildings
  // sit on the far shore, never over open water.
  R(c,0,0,700,390,'#afd3cc');R(c,0,100,700,54,'#d5e4d2');
  R(c,568,31,25,25,'#f6e2ae');R(c,573,27,15,33,'#f6e2ae');
  for(let i=0;i<5;i++){const x=((i*181+(reduced?0:t*1.5))%820)-80,y=34+(i%3)*22;
    R(c,x,y,64,4,'#e5eee1');R(c,x+10,y-4,39,4,'#e5eee1');R(c,x+21,y+4,33,2,'#d0e4da');}
  for(let i=0;i<3;i++){const bx=((i*180+(reduced?0:t*5))%760)-30,by=67+i*12,wing=reduced?0:Math.round(Math.sin(t*4+i));
    R(c,bx,by+wing,4,1,'#678e89');R(c,bx+4,by+1,3,1,'#678e89');R(c,bx+7,by+wing,4,1,'#678e89');}
  poly(c,[[0,154],[0,136],[47,128],[97,94],[145,126],[216,145],[271,154]],'#95b5a3');
  poly(c,[[297,154],[365,138],[405,140],[476,99],[523,128],[590,139],[700,147],[700,154]],'#7da493');
  poly(c,[[0,154],[0,146],[82,140],[155,149],[225,143],[306,153],[394,144],[469,149],[568,139],[700,148],[700,158]],'#628879');
  // Shaded ridges and a continuous distant shoreline establish depth.
  poly(c,[[46,137],[97,94],[114,108],[94,103],[77,122]],'#a7c2ac');
  poly(c,[[424,132],[476,99],[491,112],[475,108],[453,125]],'#8fb2a0');
  R(c,0,150,700,6,'#5e8173');
  for(let i=0;i<58;i++){const x=(i*67)%700, y=146+(i*13)%5;
    R(c,x,y,8+i%6,5,'#577c6b');R(c,x+2,y-2,5,3,i%2?'#6b9179':'#668b74');}
  R(c,0,154,700,236,'#478e9a');R(c,0,154,700,10,'#77b3b1');
  for(let i=0;i<85;i++){
    const y=165+(i*43)%220, speed=3+(y-155)*.07;
    const x=((i*109+(reduced?0:t*speed*(i%3===0?-1:1)))%780+780)%780-40;
    R(c,Math.round(x),y,7+(i*7)%29,1+(y>280?1:0),i%3?'#86c5bd':'#c3ded0');
  }
  // Solid shoreline continues behind the building and widens into the pier.
  const shore=departing?[[0,148],[55,148],[85,155],[122,182],[153,199],[0,199]]:[[645,148],[700,148],[700,199],[547,199],[578,182],[615,155]];
  poly(c,shore as [number,number][],'#678a76');
  const beach=departing?[[0,169],[82,168],[126,190],[153,199],[0,199]]:[[618,168],[700,169],[700,199],[547,199],[574,190]];
  poly(c,beach as [number,number][],'#c7bd98');
  // Clip ground textures to the actual shore, before drawing buildings and trees.
  c.save();c.beginPath();c.moveTo(shore[0][0],shore[0][1]);for(let i=1;i<shore.length;i++)c.lineTo(shore[i][0],shore[i][1]);c.closePath();c.clip();
  for(let i=0;i<11;i++){const px=departing?i*12:700-i*12,py=177+(i%3)*5;R(c,px,py,8,1,'#a9a988');}
  for(let i=0;i<10;i++){const px=departing?5+i*10:695-i*10,py=160+(i%3)*3;R(c,px,py,6,2,i%2?'#648b68':'#7b9e75');}
  c.restore();
  // Palm is behind the building; its trunk reaches solid ground.
  const palm=departing?72:612;
  R(c,palm,140,3,19,'#846b50');R(c,palm+2,137,2,6,'#a28b61');
  poly(c,[[palm+2,137],[palm-12,133],[palm-18,137],[palm-8,136]],'#477657');
  poly(c,[[palm+2,137],[palm+8,130],[palm+17,132],[palm+9,134]],'#578861');
  poly(c,[[palm+2,137],[palm+16,137],[palm+20,141],[palm+9,139]],'#3d7154');
  const hx=departing?12:625;
  // Buildings have their own foundations and do not intersect other sprites.
  R(c,hx,136,48,14,'#9c8e70');R(c,hx+3,138,42,12,'#cfbf9c');
  if(island==='BALI') {poly(c,[[hx-4,137],[hx+24,120],[hx+52,137]],'#76564a');R(c,hx+23,115,3,8,'#635447');R(c,hx+18,121,13,2,'#635447');}
  else {poly(c,[[hx-4,137],[hx+7,132],[hx+24,119],[hx+40,132],[hx+53,137]],'#806447');R(c,hx+2,136,44,2,'#b69b70');}
  R(c,hx+20,140,8,10,'#635c4b');R(c,hx+7,140,7,5,'#71918a');R(c,hx+34,140,7,5,'#71918a');
  R(c,hx-3,150,54,3,'#8c9879');R(c,hx+2,138,44,1,'#e4d5ae');R(c,hx+19,139,10,1,'#655a49');
  R(c,hx+6,139,9,1,'#e3d3ad');R(c,hx+33,139,9,1,'#e3d3ad');
  R(c,hx+22,141,1,9,'#ad9a76');R(c,hx+26,144,1,1,'#e2ce94');
  // Shelter sits on the lower shore, clear of the house, palm and flag.
  const sx=departing?95:570;
  R(c,sx,187,35,7,'#7c866c');R(c,sx+2,178,3,10,'#6b5e4e');R(c,sx+29,178,3,10,'#6b5e4e');
  poly(c,[[sx-2,179],[sx+6,172],[sx+29,172],[sx+37,179]],'#875f4c');
  R(c,sx+1,179,32,2,'#dfc89f');R(c,sx+5,185,23,2,'#957655');
  const fx=departing?139:559,flag=reduced?0:Math.round(Math.sin(t*5));
  R(c,fx,170,2,25,'#64796a');R(c,fx+2,171,9+flag,3,'#bd4b3f');R(c,fx+2,174,9+flag,3,'#f2e9d4');
  // The quay has a visible top, front thickness, end face and support piles.
  const x=departing?0:520;
  const top=departing?[[0,194],[155,194],[180,205],[180,224],[0,224]]:[[545,194],[700,194],[700,224],[520,224],[520,205]];
  for(let i=0;i<4;i++){const px=x+18+i*46;R(c,px,250,9,61,'#3c605d');R(c,px+2,253,3,53,'#769083');R(c,px-4,307,17,3,'#85b9ad');}
  // Cross-braced understructure, footings and water reflections.
  for(let i=0;i<3;i++){const px=x+24+i*46;
    poly(c,[[px,255],[px+3,255],[px+43,301],[px+40,301]],'#668378');
    poly(c,[[px+38,255],[px+41,255],[px+3,301],[px,301]],'#55796f');}
  R(c,x,249,180,5,'#425f59');R(c,x,252,180,2,'#91a596');
  for(let i=0;i<4;i++){const px=x+18+i*46;R(c,px-4,312,19,2,'#b1d4bf');R(c,px-1,316,12,1,'#76b0a9');}
  R(c,x,223,180,30,'#78877b');R(c,x,225,180,20,'#a5a993');R(c,x,245,180,5,'#63796e');
  for(let xx=x;xx<x+180;xx+=28){R(c,xx,226,1,18,'#8a9a87');R(c,xx+3,237,20,1,'#bdc0a6');}
  poly(c,top as [number,number][],'#c9c3a8');
  c.save();c.beginPath();c.moveTo(top[0][0],top[0][1]);for(let i=1;i<top.length;i++)c.lineTo(top[i][0],top[i][1]);c.closePath();c.clip();
  for(let yy=197;yy<224;yy+=7){R(c,x,yy,180,1,'#9fa898');for(let xx=x+(yy%14?14:0);xx<x+180;xx+=28)R(c,xx,yy,1,7,'#aab1a0');}
  // Safety stripe and small anti-slip seams follow the waterfront edge.
  R(c,x,219,180,4,'#d9c48d');
  for(let i=0;i<9;i++)R(c,x+i*22,220,9,2,'#705e46');
  for(let i=0;i<11;i++){const px=x+6+i*16;R(c,px,203+(i%3)*5,2,1,'#e6dec2');}
  c.restore();
  // Rails stay at the back of the deck; the front is open to the ferry.
  for(let i=0;i<4;i++){const px=x+20+i*43;R(c,px,184,3,12,'#637771');R(c,px-2,182,7,3,'#ddd4b5');}
  R(c,x+20,187,130,2,'#ded1ae');R(c,x+20,192,130,1,'#899d8f');
  // Working harbor details are behind the walking route, not blocking it.
  const lamp=x+(departing?16:164);
  R(c,lamp,160,3,34,'#576e65');R(c,lamp-4,158,11,3,'#4a615d');
  R(c,lamp-2,155,7,4,'#ecd9a0');R(c,lamp-1,156,4,2,'#fff0bd');
  const life=x+(departing?72:105);
  R(c,life,183,11,10,'#bd5041');R(c,life+2,185,7,6,'#f0dcb4');R(c,life+4,187,3,2,'#668c79');
  R(c,life+4,183,3,2,'#f6e9cf');R(c,life+4,191,3,2,'#f6e9cf');
  const edge=departing?174:520;
  for(const yy of [226,237,246]){R(c,edge,yy,6,8,'#344d4a');R(c,edge+1,yy+1,3,6,'#6d8075');}
  R(c,x+148,212,14,4,'#566b61');R(c,x+151,207,8,6,'#394f4b');R(c,x+149,206,12,2,'#9dab97');
  // Fender chains, deck bolts, rope coils and weathering articulate the quay.
  for(let i=0;i<5;i++){const px=x+8+i*36;R(c,px,226,3,2,'#e5dac0');R(c,px+1,231,1,3,'#768b80');}
  for(let i=0;i<3;i++){const px=x+25+i*52;R(c,px,242,7,1,'#7a9081');R(c,px+9,239,3,1,'#c7c8ae');}
  const coil=x+(departing?120:55);
  R(c,coil,214,13,3,'#84785a');R(c,coil+2,213,9,1,'#d8c598');R(c,coil+3,215,7,1,'#c1b085');
  R(c,x+36,228,108,17,'#315752');R(c,x+39,230,102,13,'#476e61');text(c,island,x+90,237,'#f9e5ae',8);
}
function gangway(c:CanvasRenderingContext2D,x1:number,y1:number,x2:number,y2:number) {
  const dx=x2-x1,dy=y2-y1,len=Math.hypot(dx,dy); if(len<1)return;
  c.save(); c.translate(x1,y1); c.rotate(Math.atan2(dy,dx));
  R(c,0,1,len,5,'#4c5a57');R(c,0,-1,len,3,'#e8d9b4');
  for(let x=5;x<len;x+=7)R(c,x,-1,1,3,'#9a8e76');
  R(c,0,-9,len,1,'#d9d8c2');for(let x=1;x<len;x+=12)R(c,x,-9,1,9,'#c8cbb7');
  R(c,0,0,3,3,'#59635d');R(c,len-3,0,3,3,'#59635d');c.restore();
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
function harborAttendant(c:CanvasRenderingContext2D,x:number,departing:boolean,t:number,reduced:boolean) {
  const signaling=!reduced && (departing ? t>2.7 && t<4.3 : t<2.65);
  const frame=getFrame({who:'road_worker_a',dir:departing?'right':'left',pose:signaling?'wave':'stand',frame:Math.floor(t*4)%8,blink:false,holding:false,newShoes:false,flutter:0,breath:0,mouth:false,glance:0,sway:0});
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
export function renderModernVoyage(c:CanvasRenderingContext2D,w:number,h:number,age:number,returning:boolean,reduced:boolean,playerName='Wira'){
  c.setTransform(1,0,0,1,0,0); c.imageSmoothingEnabled=false;
  R(c,0,0,w,h,'#133c48');
  const origin=returning?'LOMBOK':'BALI', destination=returning?'BALI':'LOMBOK';
  if(age < 6 || age >= 13) {
    // A complete berth cycle: board, lift gangway, release lines, sail;
    // approach slowly, secure lines, lower gangway, and walk ashore.
    const departing=age<6, local=departing?age:age-13;
    const scale=Math.max(.01,Math.min(w/700,(h-76)/390)); c.save();c.translate((w-700*scale)/2,(h-390*scale)/2);c.scale(scale,scale);
    harborBackdrop(c,age,departing,reduced,departing?origin:destination);
    harborAttendant(c,departing?52:645,departing,local,reduced);
    const bx=departing ? 174+smooth((local-3.4)/2.6)*500 : -120+smooth(local/2.65)*470;
    const movement=departing?smooth((local-3.4)/.7):1-smooth((local-1.7)/.95);
    const bob=reduced?0:Math.round(Math.sin(age*2.1)*movement);
    // Water and vessel must not overpaint the pier face at the berth edge.
    c.save();c.beginPath();c.rect(departing?180:0,0,departing?520:520,390);c.clip();
    harborWake(c,bx,age,movement,reduced);
    // Long soft reflection and broken foam sit under the hull, not the pier.
    for(let i=0;i<12;i++) {const q=i/12, jitter=reduced?0:Math.sin(age*2+i)*3;
      R(c,Math.round(bx+24+i*10+jitter),250+Math.round(q*15),4+(i%4)*3,1,i%2?'#6aa6a5':'#92c8bd');}
    drawModernFerry(c,bx,229+bob,age,false);
    if(movement>0 && !reduced){
      if(Math.floor(age*2)%2===0) R(c,bx+72,182+bob,2,2,'#ffe5a3');
      for(let i=0;i<5;i++){
      const q=(age*.8+i/5)%1;
      R(c,Math.round(bx+161+q*12),Math.round(243+q*5+(i%2)*3),Math.max(2,Math.round(7*(1-q))),2,'#c5e8d8');}}
    c.restore();

    if(departing) {
      if(local<3.4) {
        const retract=smooth((local-2.65)/.65);
        // Hinged at the ferry: lift the gangway rather than shrinking it.
        const angle=retract*Math.PI*.46;
        gangway(c,207-57*Math.cos(angle),217-57*Math.sin(angle),207,217);
        if(local<3.25) mooring(c,182,221,158,211);
      }
      if(local>=3.4 && local<3.7) gangway(c,bx+33,217+bob,bx+33-7,160+bob);
      const u=smooth((local-.15)/2.05);
      if(local<2.3) voyagePlayer(c,92+u*94,216+u,Math.floor(local*8),!reduced && local>.15 && local<2.2);
      else voyagePlayer(c,bx+12,217+bob,0,false);
    } else {
      if(local>=2.65) {
        mooring(c,510,221,540,211);
        const lower=smooth((local-2.9)/.8);
        const angle=(1-lower)*Math.PI*.46;
        gangway(c,505,217,505+40*Math.cos(angle),217-40*Math.sin(angle));
      }
      const u=smooth((local-3.8)/2.05);
      if(local<3.8) voyagePlayer(c,bx+151,217+bob,0,false);
      else voyagePlayer(c,501+u*70,217-u,Math.floor(local*8),!reduced && local<5.85);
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
    const cameraEase=smooth(Math.min((age-6)/1.1,(13-age)/1.1));
    const zoom=Math.min(w/155,(h-72)/100)*(1.12-.12*cameraEase), cx=(ax+bx)/2+(sx-(ax+bx)/2)*.12, cy=(ay+by)/2+(sy-(ay+by)/2)*.12;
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
  const caption=age<2.3?`${playerName.toUpperCase()} NAIK KE KAPAL`:age<3.4?'BERSIAP BERANGKAT':age<6?'KAPAL MENINGGALKAN DERMAGA':age<13?'MENYEBERANGI SELAT LOMBOK':age<15.65?'KAPAL MENDEKATI DERMAGA':age<16.8?'KAPAL BERSANDAR':`${playerName.toUpperCase()} TURUN KE DERMAGA`;
  text(c,caption,w/2,h-18,'#f9e7b8',10);
}
