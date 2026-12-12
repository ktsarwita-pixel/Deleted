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
  let cv=rollerFrames.get(frame); if(cv) return cv;
  cv=makeSprite(96,56,c=>{
    // Side-elevation single-drum roller: rear traction wheel, engine, open
    // operator platform and a wide front compaction drum with fork and scraper.
    R(c,5,38,83,6,'#45392d'); R(c,9,36,71,4,'#8f652e');
    R(c,8,39,75,2,'#d5a354'); R(c,30,42,31,4,'#413d32');
    // Rear traction tire with deep, staggered tread and bolted hub.
    rounded(c,9,33,22,20,'#272e29'); rounded(c,11,35,18,16,'#454d41');
    for(let k=0;k<5;k++){R(c,10+k*4,35,2,2,'#222a25');R(c,10+k*4,49,2,2,'#222a25');}
    R(c,11,40,2,3,'#202823'); R(c,27,40,2,3,'#202823');
    rounded(c,15,38,10,10,'#858c78'); R(c,18,40,5,5,'#c5c6a9');
    R(c,19,41,3,3,'#68796c'); R(c,20,42,1,1,'#e6dfbe');
    // Engine hood, service grille, latch, lights and exhaust stack.
    R(c,7,27,30,10,'#8b5b26'); R(c,10,23,24,14,'#c18b37');
    R(c,13,21,19,3,'#e0b65d'); R(c,10,26,26,2,'#f2cd7d');
    R(c,10,30,18,7,'#4b4c3b'); R(c,11,30,17,1,'#d6b46d');
    for(let k=0;k<5;k++) R(c,12+k*3,32,1,4,'#b0ad86');
    R(c,29,29,5,6,'#aa742d'); R(c,30,30,3,1,'#e2be75');
    R(c,9,24,2,3,'#f9dda0'); R(c,8,16,3,8,'#4a4537'); R(c,7,15,5,2,'#746e54');
    // Real open station, not a glazed cab: roll-over posts and canopy.
    R(c,35,11,3,28,'#4b4131'); R(c,62,11,3,28,'#4b4131');
    R(c,32,9,35,4,'#6f512c'); R(c,35,7,29,3,'#cba253');
    R(c,37,7,25,1,'#f2d48d'); R(c,33,12,33,1,'#302e25');
    R(c,64,7,3,3,'#edc25d'); R(c,65,7,1,1,'#ffdc86');
    // Seat, steering column, and small seated operator at the same pixel
    // scale as the standing crew (a seated figure is shorter, not a giant face).
    R(c,40,28,5,8,'#554538'); R(c,40,34,12,3,'#5f4b37');
    R(c,45,18,8,2,'#dfbe67'); R(c,46,16,6,2,'#f5d886');
    R(c,46,20,7,6,'#ba8058'); R(c,47,20,5,4,'#dfab79');
    R(c,50,21,1,1,'#3c3028'); R(c,52,23,2,1,'#8d5a3c');
    R(c,44,26,9,7,'#b86531'); R(c,45,27,7,1,'#f3d391');
    R(c,51,27,4,2,'#c58c64'); R(c,54,25,2,4,'#dca476');
    R(c,55,24,5,2,'#373d32'); R(c,58,26,1,8,'#41473a');
    R(c,45,33,8,2,'#405453'); R(c,50,35,6,2,'#34433c');
    R(c,36,37,28,3,'#77542d'); R(c,37,38,26,1,'#d1a45b');
    R(c,37,41,23,2,'#604b32'); for(let k=0;k<5;k++) R(c,39+k*4,41,2,1,'#e0b65e');
    // Fork and scraper wrap around the steel drum, rather than an unsupported box.
    R(c,61,30,4,14,'#a47731'); R(c,62,29,4,3,'#dbb35c');
    R(c,64,32,26,3,'#594e37'); R(c,65,31,23,1,'#d4bd7e');
    rounded(c,64,34,27,18,'#4d5d55'); rounded(c,66,35,23,16,'#82948a');
    rounded(c,68,36,19,14,'#acbbab'); R(c,69,37,3,10,'#d5ddc8');
    R(c,85,38,2,9,'#788e80'); R(c,68,48,19,2,'#60766c');
    for(let k=0;k<3;k++){const yy=37+(k*4+frame)%11; R(c,73,yy,10,1,'#8fa396');}
    R(c,65,35,2,13,'#617267'); R(c,88,35,2,13,'#4d6258');
    R(c,65,39,2,3,'#dacd9c'); R(c,88,39,2,3,'#b4b995');
    R(c,66,50,24,2,'#526359'); R(c,67,51,21,1,'#a9b6a3');
    R(c,61,34,4,3,'#d6b772'); R(c,62,35,1,1,'#f3dea7');
  });
  rollerFrames.set(frame,cv); return cv;
}
export function drawRoadRoller(c:CanvasRenderingContext2D,x:number,y:number,t:number,motion:boolean) {
  // Actual displacement drives drum rotation; no independent bobbing or sliding wheels.
  const travel=motion?Math.sin(t*.65)*15:0;
  const frame=motion?Math.floor((travel+15)/4)%8:0;
  const px=Math.round(x+travel);
  R(c,px-91,y-4,182,7,'#202c2390');
  c.drawImage(rollerSprite(frame),px-96,Math.round(y)-104,192,112);
}
function carSprite(variant:number,frame:number) {
  const key=variant+':'+frame; let cv=carFrames.get(key); if(cv) return cv;
  const [body,light,shade]=[['#a94e3b','#dc8762','#733d31'],['#4b7e81','#8db4a9','#355c60'],['#b99654','#e2c68b','#796441'],['#72845b','#a7b887','#4f6046']][variant%4];
  cv=makeSprite(76,36,c=>{
    // Compact four-door car, consistent side view with the roller and crew.
    R(c,5,23,66,7,'#423c32'); R(c,7,19,63,9,shade);
    R(c,9,17,58,10,body); R(c,12,15,49,4,body);
    R(c,18,11,36,6,shade); R(c,22,8,27,5,body);
    R(c,24,7,22,2,light); R(c,13,16,47,1,light);
    // Window opening, two panes, pillars and reflected sky.
    R(c,19,12,35,5,'#394b47'); R(c,22,11,13,5,'#90afa3');
    R(c,38,11,11,5,'#a0b9a8'); R(c,22,12,2,3,'#d6dfc6');
    R(c,39,12,6,1,'#dae2cb'); R(c,35,10,3,8,'#544336');
    R(c,50,13,4,4,'#73958c'); R(c,51,15,4,2,shade);
    // Small occupant silhouette, not a full-sized head in the window.
    R(c,43,12,3,3,'#b78a69'); R(c,43,12,3,1,'#43392f');
    R(c,42,15,5,1,'#50695e');
    // Door seams, handles, sill, mirrors and bumpers.
    R(c,13,18,47,2,light); R(c,13,21,46,5,body);
    R(c,35,18,1,8,shade); R(c,51,18,1,8,shade);
    R(c,25,20,5,1,'#ead2aa'); R(c,41,20,5,1,'#ead2aa');
    R(c,16,23,5,1,light); R(c,54,23,5,1,light);
    R(c,53,16,4,2,'#4c4939'); R(c,54,16,2,1,'#d7caa3');
    R(c,7,19,3,3,'#d77d5e'); R(c,64,19,4,3,'#f4dfa0');
    R(c,6,26,6,2,'#c5b99a'); R(c,64,26,7,2,'#c5b99a');
    R(c,11,26,55,2,shade); R(c,26,27,24,1,'#d5ab78');
    // Tires have wheel arches, shaded hubs and distance-linked hub detail.
    for(const x of [14,54]){
      rounded(c,x-1,23,14,12,'#342e27'); rounded(c,x,24,12,11,'#282f2a');
      rounded(c,x+2,25,8,8,'#647368'); R(c,x+4,27,4,4,'#c5cdb6');
      R(c,x+5+(frame%2),28+Math.floor(frame/2),1,1,'#4d6158');
      R(c,x+3,25,5,1,'#8b9986');
    }
  });
  carFrames.set(key,cv); return cv;
}
export function drawRoadCar(c:CanvasRenderingContext2D,x:number,y:number,i:number,reverse:boolean,distance:number) {
  const frame=Math.floor(distance/6)%4;
  R(c,x-73,y-3,146,6,'#202c2390');
  c.save();c.translate(Math.round(x),Math.round(y));if(reverse)c.scale(-1,1);
  c.drawImage(carSprite(i,frame),-76,-62,152,72);c.restore();
}
export function drawRepairedRoad(c:CanvasRenderingContext2D,width:number) {
  R(c,0,426,width,116,'#535d5c');
  for(let i=0;i<650;i++){const x=(i*197+17)%width,y=428+(i*43)%112;R(c,x,y,1+(i%3),1,i%2?'#64706c':'#485451');}
  R(c,0,431,width,2,'#d1cdb0'); R(c,0,536,width,2,'#d1cdb0');
  for(let x=5;x<width;x+=52){R(c,x,482,29,3,'#f2df9a');R(c,x,487,29,2,'#e9d58d');}
}
