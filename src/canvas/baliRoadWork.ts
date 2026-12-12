import { R } from './backgrounds';

// Pixel-stepped lines keep the tools crisp while following the workers' hand strokes.
function pixelLine(c:CanvasRenderingContext2D,x0:number,y0:number,x1:number,y1:number,color:string,width=2) {
  const steps=Math.max(Math.abs(x1-x0),Math.abs(y1-y0));
  for(let j=0;j<=steps;j++){const x=Math.round(x0+(x1-x0)*j/steps),y=Math.round(y0+(y1-y0)*j/steps);R(c,x,y,width,width,color);}
}
export function drawRoadTools(c:CanvasRenderingContext2D,x:number,y:number,i:number,frame:number) {
  const stroke=[0,1,2,1][frame&3];
  const sweep=[0,4,8,4][frame&3];
  const tipX=x+19+(i===1 ? -sweep : i===3 ? 0 : sweep), tipY=y+(i===2 ? -[0,4,8,4][frame&3] : 0);
  const topX=x+15, topY=y-48+(i===3 ? stroke*2 : 0);
  pixelLine(c,topX-1,topY,tipX-1,tipY,'#493629',4);
  pixelLine(c,topX,topY,tipX,tipY,'#b98a54',2);
  R(c,topX-3,topY-3,9,4,'#543a29'); R(c,topX-2,topY-3,7,2,'#e0bb7d');
  // Grip collar and polished hand-worn shaft.
  R(c,topX-1,topY+6,3,2,'#e3bb7c'); R(c,topX,topY+10,1,5,'#8c623e');
  if(i===0) { // shovel blade digs and lifts asphalt
    R(c,tipX-6,tipY-1,13,4,'#3b4540'); R(c,tipX-8,tipY+2,17,5,'#77877e');
    R(c,tipX-6,tipY+7,13,3,'#a8b4a5'); R(c,tipX-3,tipY+10,7,2,'#66756f');
    R(c,tipX-5,tipY+3,11,1,'#c3cec0'); R(c,tipX-4,tipY+6,8,1,'#596c62');
    if(frame===2){R(c,tipX-8,tipY+2,15,3,'#43403a');R(c,tipX-4,tipY,7,2,'#746859');}
  } else if(i===1) { // rake drags from side to side
    R(c,tipX-13,tipY,27,3,'#343d38'); R(c,tipX-12,tipY,25,1,'#bbc6b3');
    for(let j=-10;j<=10;j+=5)R(c,tipX+j,tipY+3,2,5,'#89998b');
    R(c,tipX-11,tipY+1,23,1,'#d4d7bd'); R(c,tipX-2,tipY-2,4,2,'#b3b69b');
  } else if(i===2) { // rammer rises, then lands on the road
    R(c,tipX-5,tipY-1,11,5,'#46534c'); R(c,tipX-12,tipY+4,25,5,'#323e38'); R(c,tipX-10,tipY+4,21,2,'#aab7a7');
    if(frame===0){R(c,tipX-17,tipY+8,4,2,'#a39778');R(c,tipX+14,tipY+6,3,2,'#a39778');}
    R(c,tipX-7,tipY+5,15,1,'#d3d4b7'); R(c,tipX-10,tipY+8,20,1,'#566258');
  } else { // signal flag waves on its pole
    R(c,topX+3,topY-2,16,11,'#75392e');R(c,topX+4,topY-1,14,8,'#cf4d35');
    R(c,topX+5,topY+2,12,3,'#f7e5bc');R(c,topX+16,topY,2,6,'#ed8260');
    R(c,topX+5,topY,1,7,'#f5ad7a'); R(c,topX+14,topY+5,2,2,'#a3382c');
  }
}

/** Ground-level repair material, kept beneath the tools and separated from feet. */
export function drawRoadMaterials(c:CanvasRenderingContext2D,x:number,y:number,i:number,frame:number) {
  if(i===3) return;
  const xx=x+(i===1?-37:28), yy=y+4;
  R(c,xx-12,yy-1,27,4,'#343831'); R(c,xx-8,yy-4,18,3,'#514b3d');
  R(c,xx-5,yy-6,11,2,'#6c6250');
  for(let k=0;k<5;k++){R(c,xx-9+k*4,yy-2-(k%2)*2,2,1,k%2?'#9d8e72':'#746a56');}
  R(c,xx-6,yy-3,3,1,'#c0ae89'); R(c,xx+5,yy-4,2,1,'#b2a17e');
  if(i===0 && frame===2){R(c,xx-2,yy-9,3,2,'#8a7d62');R(c,xx+6,yy-12,2,2,'#9e9073');}
  if(i===2 && frame===0){R(c,xx-13,yy-6,3,2,'#a79a7c');R(c,xx+13,yy-8,3,2,'#a79a7c');}
}

// Like characters and trees, vehicles are painted on a small transparent canvas,
// outlined pixel-by-pixel, then enlarged 2x with nearest-neighbour sampling.
const rollerFrames = new Map<number, HTMLCanvasElement>();
const carFrames = new Map<string, HTMLCanvasElement>();
function makeSprite(w:number,h:number,paint:(c:CanvasRenderingContext2D)=>void) {
  const sprite=document.createElement('canvas'); sprite.width=w; sprite.height=h;
  const c=sprite.getContext('2d')!; c.imageSmoothingEnabled=false; paint(c);
  const image=c.getImageData(0,0,w,h), src=new Uint8ClampedArray(image.data), dst=image.data;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++) {
    const p=(y*w+x)*4;if(src[p+3]) continue;
    const hit=(x>0&&src[p-1*4+3])||(x<w-1&&src[p+1*4+3])||(y>0&&src[p-w*4+3])||(y<h-1&&src[p+w*4+3]);
    if(hit){dst[p]=39;dst[p+1]=31;dst[p+2]=24;dst[p+3]=255;}
  }
  c.putImageData(image,0,0);return sprite;
}
function rounded(c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,color:string) {
  R(c,x+2,y,w-4,h,color);R(c,x+1,y+1,w-2,h-2,color);R(c,x,y+3,w,h-6,color);
}
function rollerSprite(frame:number) {
  let cv=rollerFrames.get(frame);if(cv)return cv;
  cv=makeSprite(88,55,c=>{
    // Outlined iron chassis and heavy rear tire: warm earthy shadows match roofs and people.
    R(c,6,38,75,8,'#4b3b2e');R(c,8,36,70,6,'#7c562c');
    rounded(c,10,36,19,16,'#292d29');rounded(c,12,37,15,13,'#4d5145');
    rounded(c,15,39,9,9,'#86897a');R(c,17,41,5,5,'#c2bda3');R(c,19,42,2,3,'#5f665d');
    for(let j=0;j<4;j++)R(c,11+j*4,48-(j%2),2,2,'#77766a');
    // Angled engine housing and hood, in the same stepped geometry as the local roofs.
    R(c,8,27,30,11,'#875a25');R(c,10,23,25,15,'#c58d38');
    R(c,13,21,18,3,'#e5b95b');R(c,9,28,28,2,'#f4d083');
    R(c,11,32,19,7,'#9c6c30');R(c,12,33,16,5,'#4c5043');
    for(let j=0;j<5;j++)R(c,13+j*3,33,1,4,'#b7ad80');
    R(c,31,31,3,5,'#a86f28');R(c,32,32,1,2,'#edca78');R(c,15,24,11,1,'#f5d48b');
    R(c,10,35,1,3,'#ecc278');R(c,27,37,2,1,'#e9c77d');
    // Engine casing seams, latches, tiny weathered paint chips and access plate.
    R(c,15,25,14,1,'#f3cf85');R(c,16,27,12,1,'#a36d2f');
    R(c,29,25,1,5,'#956129');R(c,30,26,2,2,'#e9c37c');
    for(const [dx,dy] of [[13,29],[21,24],[26,29],[30,37]]) {R(c,dx,dy,2,1,'#f3d58f');R(c,dx+1,dy+1,1,1,'#8e5d2b');}
    R(c,9,38,28,3,'#664723');R(c,11,26,3,2,'#f8de9d');
    R(c,12,16,3,7,'#454337');R(c,11,15,5,2,'#716b50');R(c,12,15,3,1,'#b3ab87');
    // Operator station, with a complete driver (head, shoulder, hands) and steering wheel.
    R(c,32,12,4,27,'#544637');R(c,56,12,4,26,'#544637');
    R(c,35,14,22,21,'#6d8c83');R(c,37,16,18,17,'#a1b5a0');
    R(c,38,17,2,12,'#cfceb0');R(c,42,17,8,1,'#d6d9bd');
    // Driver matches the same warm, dark-outlined human palette as the crew.
    R(c,39,20,15,13,'#654635');R(c,40,21,13,10,'#be8059');
    R(c,41,22,10,8,'#dfa979');R(c,41,28,11,2,'#ac704b');
    R(c,39,19,15,3,'#92702c');R(c,40,17,13,3,'#ddbc62');R(c,42,16,9,2,'#f4d890');
    R(c,42,24,2,2,'#3b3028');R(c,49,24,2,2,'#3b3028');R(c,45,28,3,1,'#754a35');
    R(c,38,31,18,7,'#b86830');R(c,40,32,14,2,'#f3d499');
    R(c,53,31,5,2,'#cd966c');R(c,57,28,2,8,'#42483b');R(c,54,28,7,2,'#42483b');
    R(c,36,35,22,4,'#695138');R(c,37,36,18,1,'#c39353');
    // Handrail, footstep and dark seat distinguish the cab from a shop window.
    R(c,34,29,2,10,'#544535');R(c,33,29,4,1,'#d4ad6c');
    R(c,34,38,20,2,'#553e2d');R(c,36,39,16,1,'#e0ba73');
    R(c,50,33,4,2,'#533e2d');R(c,52,34,3,3,'#6f4b30');
    // Roof is offset, shaded, highlighted and edged like Bali building eaves.
    R(c,30,11,33,4,'#624a30');R(c,32,9,29,3,'#c69a4a');
    R(c,35,8,23,2,'#e5c176');R(c,33,11,27,1,'#f3dc9e');R(c,61,8,3,3,'#72542b');R(c,61,8,2,2,'#f3cb5d');
    R(c,30,14,33,1,'#332c24');R(c,32,15,2,2,'#997548');R(c,59,15,2,2,'#997548');
    // Massive steel drum, drum frame and scraper bar. Its broad cylindrical surface
    // carries bands, bolts and slowly rolling grime rather than spinning in place.
    R(c,56,33,5,13,'#775626');R(c,58,30,4,4,'#d0a44d');
    rounded(c,57,33,26,18,'#4e5b55');rounded(c,59,34,22,15,'#84948a');
    rounded(c,61,35,18,13,'#a8b8a8');R(c,62,36,3,10,'#d5d9c0');
    R(c,78,37,2,9,'#71887d');R(c,61,47,19,2,'#62766d');
    R(c,63,35,15,1,'#d5ddc8');R(c,67,38,2,1,'#d8e2ce');R(c,74,44,3,1,'#a1b3a3');
    R(c,57,38,2,7,'#746d50');R(c,80,38,2,7,'#566b60');
    R(c,59,34,21,1,'#e4d5a0');R(c,60,46,20,1,'#7b8c80');
    R(c,60,36,2,2,'#454f43');R(c,78,36,2,2,'#454f43');
    R(c,61,36,1,1,'#e3dcb6');R(c,79,36,1,1,'#e3dcb6');
    for(let j=0;j<3;j++){const yy=37+(j*4+frame)%10;R(c,66,yy,10,1,'#8e9f91');}
    R(c,58,33,24,2,'#5f6c5e');R(c,60,32,20,1,'#d2c590');
    R(c,60,48,22,2,'#4f5c51');R(c,60,43,2,3,'#dfd2a3');
    R(c,35,40,23,3,'#624b2e');R(c,37,40,18,1,'#e6c16e');
    for(let j=0;j<4;j++){R(c,39+j*4,42,2,2,'#3c3c31');R(c,41+j*4,42,2,2,'#dbad4b');}
    R(c,5,28,3,4,'#f6df9f');R(c,7,30,1,2,'#fff3ca');
    // Hood rivets and access plate.
    R(c,12,30,1,1,'#f8dc96'); R(c,28,30,1,1,'#694923'); R(c,19,26,5,1,'#ffe1a2');
    // Exhaust clamp and soot cap.
    R(c,11,19,5,1,'#b5a375'); R(c,13,14,2,1,'#302e28');
    // Cab glazing reflections and window gasket.
    R(c,36,15,1,13,'#455d55'); R(c,37,18,1,7,'#d5dfc4'); R(c,53,16,2,1,'#d5dfc4');
    // Operator hardhat rim and reflective vest tab.
    R(c,40,20,13,1,'#f7dc89'); R(c,40,32,3,2,'#fce2a5'); R(c,48,32,3,2,'#fce2a5');
    // Steering-column hardware and control lever.
    R(c,56,29,1,5,'#a69c78'); R(c,54,30,2,1,'#d4bf8a'); R(c,54,27,2,2,'#393e34');
    // Canopy lip, bolts and underside shade.
    R(c,34,10,25,1,'#f9df9f'); R(c,35,13,1,1,'#e3c681'); R(c,58,13,1,1,'#e3c681');
    // Tread blocks and wheel hub highlights.
    R(c,11,42,2,3,'#2e352e'); R(c,26,42,2,3,'#2e352e'); R(c,17,40,4,1,'#d6d1b5');
    // Drum end caps and bearing bolts.
    R(c,59,40,1,4,'#d9d8b7'); R(c,80,40,1,4,'#45594f'); R(c,60,45,1,1,'#eee3b9');
    // Scraper bracket, hose and hydraulic pivot.
    R(c,55,35,3,1,'#d0ab63'); R(c,55,36,1,4,'#403d30'); R(c,56,39,2,2,'#a18d5e');
    // Chassis warning stripe and service step.
    R(c,37,43,2,1,'#efca70'); R(c,45,43,2,1,'#efca70'); R(c,37,45,13,1,'#9c8357');
    for(const [px,py] of [[12,24],[31,24],[34,38],[54,38],[59,36],[79,36]]) R(c,px,py,1,1,'#f6dda0');
  });rollerFrames.set(frame,cv);return cv;
}
export function drawRoadRoller(c:CanvasRenderingContext2D,x:number,y:number,t:number,motion:boolean) {
  // Actual displacement drives drum rotation; no independent bobbing or sliding wheels.
  const travel=motion?Math.sin(t*.65)*15:0;
  const frame=motion?Math.floor((travel+15)/4)%8:0;
  const px=Math.round(x+travel);
  R(c,px-79,y-4,155,7,'#202c2390');
  c.drawImage(rollerSprite(frame),px-88,Math.round(y)-102,176,110);
}
function carSprite(variant:number,frame:number) {
  const key=variant+':'+frame;let cv=carFrames.get(key);if(cv)return cv;
  const palette=[['#a94e3b','#d47a5a','#71392d'],['#4b7e81','#80a9a1','#365b60'],['#bd9954','#e0c181','#816b42'],['#70855a','#9eaf7d','#506044']][variant%4];
  const [body,light,shade]=palette;
  cv=makeSprite(68,36,c=>{
    // Complete vehicle with wheels, windows, grille and material details at citizen pixel density.
    R(c,4,21,59,9,'#4c4034'); R(c,6,18,55,11,shade);R(c,8,16,52,11,body);
    R(c,10,14,46,3,light);R(c,15,11,31,4,shade);
    R(c,19,8,22,4,body);R(c,21,6,18,3,shade);R(c,22,6,15,1,light);
    R(c,17,12,28,5,'#414e49');R(c,19,11,10,5,'#8aaba1');R(c,31,11,10,5,'#a7c2ae');
    R(c,20,12,2,3,'#d3d9bc');R(c,32,12,6,1,'#d4dfc9');R(c,29,10,2,8,'#483c30');
    // Headrests and a small driver silhouette make the cabin less empty.
    R(c,34,13,4,3,'#627f75');R(c,35,12,3,3,'#ba8c69');R(c,35,12,3,1,'#40372e');
    R(c,40,16,2,2,'#50443a');R(c,41,17,3,1,'#e5d4a3');
    R(c,8,18,50,2,light);R(c,8,22,48,4,body);R(c,29,19,1,7,shade);
    R(c,32,20,5,1,'#e6cda1');R(c,12,20,5,1,'#e6cda1');
    R(c,43,19,1,7,shade);R(c,47,21,5,1,light);R(c,9,23,3,1,light);
    R(c,7,26,3,1,'#d4c19c');R(c,52,24,5,1,light);
    R(c,10,17,8,1,'#f0d1a5'); R(c,20,18,6,1,light);
    R(c,44,22,1,4,shade); R(c,11,22,1,4,shade);
    R(c,54,22,4,1,'#fff0b2'); R(c,57,22,2,2,'#b68d61');
    R(c,57,26,3,1,'#6c7060');R(c,58,27,2,1,'#dbd5b8');
    R(c,55,20,4,3,'#f5e4a3');R(c,6,19,2,4,'#d07758');
    R(c,59,24,3,4,'#3e4840');R(c,56,28,8,2,'#c4bda1');R(c,4,27,4,2,'#c4bda1');
    R(c,9,25,47,2,shade);
    for(const xx of [13,45]){
      rounded(c,xx,24,11,10,'#282f2a');rounded(c,xx+2,25,7,7,'#626f63');
      R(c,xx+4,27,3,3,'#c8cdb5');R(c,xx+4+(frame%2)*2,27+Math.floor(frame/2)*2,1,1,'#485a50');
    }
  });carFrames.set(key,cv);return cv;
}
export function drawRoadCar(c:CanvasRenderingContext2D,x:number,y:number,i:number,reverse:boolean,distance:number) {
  const frame=Math.floor(distance/6)%4;
  R(c,x-63,y-3,126,6,'#202c2390');
  c.save();c.translate(Math.round(x),Math.round(y));if(reverse)c.scale(-1,1);
  c.drawImage(carSprite(i,frame),-68,-62,136,72);c.restore();
}
export function drawRepairedRoad(c:CanvasRenderingContext2D,width:number) {
  R(c,0,426,width,116,'#535d5c');
  for(let i=0;i<650;i++){const x=(i*197+17)%width,y=428+(i*43)%112;R(c,x,y,1+(i%3),1,i%2?'#64706c':'#485451');}
  R(c,0,431,width,2,'#d1cdb0'); R(c,0,536,width,2,'#d1cdb0');
  for(let x=5;x<width;x+=52){R(c,x,482,29,3,'#f2df9a');R(c,x,487,29,2,'#e9d58d');}
}
