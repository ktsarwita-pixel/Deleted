import { R } from './backgrounds';
import { getFrame, type Who } from './sprites';

// Use the actual citizen atlas at native pixel scale, clipped by the vehicle.
// No redrawn or shrunken substitute faces: occupants share citizens' features.
function citizenFrame(who:Who) {
  return getFrame({ who, dir:'right', pose:'stand', frame:0, blink:false,
    holding:false, newShoes:false, flutter:0, breath:0, mouth:false, glance:0, sway:0 });
}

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
    R(c,topX+3,topY-4,21,15,'#75392e');R(c,topX+4,topY-3,19,12,'#cf4d35');
    R(c,topX+6,topY+1,15,4,'#f7e5bc');R(c,topX+16,topY,2,6,'#ed8260');
    R(c,topX+5,topY,1,7,'#f5ad7a'); R(c,topX+14,topY+5,2,2,'#a3382c');
  }
}

/** Repaint the hand above the foreground tool so the shaft sits in the grip. */
export function drawRoadToolGrip(c:CanvasRenderingContext2D,x:number,y:number,i:number,frame:number) {
  const yy=y-34+(i===3 ? [0,2,4,2][frame&3] : 0);
  R(c,x+12,yy,8,6,'#917f65');
  R(c,x+12,yy,7,3,'#d6c5a0');
  R(c,x+14,yy+3,5,2,'#eee0b8');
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
  cv=makeSprite(112,65,c=>{
    // Tandem asphalt roller: two steel drums, articulated frame and open cab.
    // It is longer than the workers are tall and uses the same 2px art grid.
    // Far-side chassis and top deck project away from the near face.
    R(c,12,40,94,5,'#57482e'); R(c,16,37,84,4,'#b18438');
    R(c,21,35,75,2,'#e5bd68'); R(c,96,37,6,4,'#80602d');
    R(c,8,46,96,5,'#43382c'); R(c,14,40,84,8,'#79532b');
    R(c,16,39,79,3,'#e4ae42'); R(c,15,43,79,2,'#f1c865');
    // Rear engine compartment, sloped cover, grille and exhaust.
    R(c,13,29,31,14,'#a16b27'); R(c,16,25,27,16,'#da9f36');
    // Sunlit hood top and darker far end make the housing a solid volume.
    R(c,22,19,22,3,'#ad7d30'); R(c,20,21,24,3,'#f2c66d');
    R(c,19,22,22,4,'#efc466'); R(c,18,24,25,2,'#ffdc85');
    R(c,41,24,4,3,'#a26d28'); R(c,43,27,3,11,'#865926');
    R(c,17,30,19,9,'#5d5941'); R(c,18,31,17,1,'#c8b278');
    for(let j=0;j<6;j++) R(c,19+j*3,33,1,5,'#b8b18a');
    R(c,37,29,4,8,'#bb842d'); R(c,38,30,2,2,'#f7d27d');
    R(c,12,27,3,3,'#fce8ae'); R(c,16,17,3,7,'#423e32');
    R(c,15,16,5,2,'#8a805e'); R(c,17,14,2,2,'#292d28');
    // Platform and articulated joint, with prominent black-and-gold steps.
    R(c,42,38,28,6,'#4a4032'); R(c,44,37,25,2,'#e2af4a');
    R(c,46,44,20,4,'#a57830'); R(c,48,45,16,2,'#292d29');
    for(let j=0;j<4;j++) R(c,49+j*4,45,2,2,'#f2c25b');
    R(c,68,34,5,12,'#514637'); R(c,69,38,3,3,'#e5c478');
    // Tall rollover frame and deep canopy, independent rear supports.
    // Far cab uprights remain visible inside the near rollover frame.
    R(c,48,8,2,29,'#78633e'); R(c,75,8,2,30,'#78633e');
    R(c,43,10,4,29,'#4c4130'); R(c,72,10,4,30,'#4c4130');
    R(c,47,3,31,3,'#98712f'); R(c,44,5,35,3,'#eac36b');
    R(c,40,9,39,4,'#624624'); R(c,43,6,34,4,'#d4a644');
    R(c,46,5,28,2,'#f4cd73'); R(c,42,10,36,1,'#ffe09a');
    R(c,76,5,4,3,'#ecb52c'); R(c,77,5,2,2,'#ffe483');
    // The operator is the same hard-hatted crew sprite, at the same pixel
    // density. The cab edge and platform occlude the seated lower body.
    R(c,48,27,5,10,'#4a4133'); R(c,49,34,15,3,'#4b3c2e');
    c.save(); c.beginPath(); c.rect(47,11,24,27); c.clip();
    c.drawImage(citizenFrame('road_worker_a'),6,4,26,28,47,11,26,28);
    c.restore();
    R(c,65,24,6,2,'#3a3e31'); R(c,69,26,2,8,'#444638');
    R(c,63,27,4,3,'#d6a27a');
    R(c,52,36,14,2,'#334b49');
    // Both drums are broad cylindrical steel, in protective forks. Grime
    // bands move with the roller's displacement rather than independently.
    for(const x of [9,77]) {
      // Three-quarter cylinder: broad curved tread, with its circular end
      // facing the machine's front (right), and a fork outside the drum.
      R(c,x+4,35,21,2,'#745d38'); R(c,x+2,37,25,2,'#d8b76f');
      R(c,x+1,39,27,2,'#544d3c');
      R(c,x+4,40,18,1,'#52665c'); R(c,x+2,41,23,2,'#657b6e');
      R(c,x+1,43,25,14,'#82998b'); R(c,x+2,57,23,2,'#566e61');
      R(c,x+4,59,19,2,'#435a50');
      R(c,x+4,42,17,2,'#cdd9c5'); R(c,x+3,44,18,3,'#b2c4b3');
      R(c,x+3,47,18,5,'#9bb09f'); R(c,x+3,52,18,4,'#849d8d');
      R(c,x+4,56,17,2,'#708b79');
      for(let j=0;j<3;j++) {
        const yy=44+(j*5+frame)%13;
        R(c,x+6,yy,12,1,yy<49?'#a3b9a7':'#718b7b');
      }
      // Stepped oval end plate, inset bearing and attachment bolt.
      R(c,x+21,41,4,1,'#536c5e'); R(c,x+20,42,6,2,'#4d6559');
      R(c,x+20,44,8,12,'#506b5d'); R(c,x+21,56,6,3,'#43594f');
      R(c,x+22,43,4,2,'#9fb4a2'); R(c,x+21,45,7,9,'#8ba491');
      R(c,x+22,54,5,3,'#698573'); R(c,x+24,47,3,5,'#c3d0b9');
      R(c,x+25,48,2,3,'#4c6759'); R(c,x+25,48,1,1,'#ecdfb0');
      R(c,x+1,43,2,12,'#d0d9bf'); R(c,x+3,59,20,1,'#a0b3a1');
    }
    // Fork fasteners and work lights.
    R(c,38,40,4,4,'#d9b365'); R(c,39,41,1,1,'#fff0bb');
    R(c,74,40,4,4,'#d9b365'); R(c,75,41,1,1,'#fff0bb');
    R(c,100,34,4,3,'#fce6a6'); R(c,101,35,2,1,'#fff9d4');
  });
  rollerFrames.set(frame,cv); return cv;
}
export function drawRoadRoller(c:CanvasRenderingContext2D,x:number,y:number,t:number,motion:boolean) {
  // Actual displacement drives drum rotation; no independent bobbing or sliding wheels.
  const travel=motion?Math.sin(t*.65)*15:0;
  const frame=motion?Math.floor((travel+15)/4)%8:0;
  const px=Math.round(x+travel);
  R(c,px-109,y-4,218,7,'#202c2390');
  c.drawImage(rollerSprite(frame),px-112,Math.round(y)-122,224,130);
}
function carSprite(variant:number,frame:number) {
  const key=variant+':'+frame; let cv=carFrames.get(key); if(cv) return cv;
  const [body,light,shade]=[['#a94e3b','#dc8762','#733d31'],['#4b7e81','#8db4a9','#355c60'],['#b99654','#e2c68b','#796441'],['#72845b','#a7b887','#4f6046']][variant%4];
  cv=makeSprite(92,42,c=>{
    // Longer body and higher windows: roughly a car length of 2.5 citizen heights.
    // Offset top and nose planes echo the world's three-quarter pixel buildings.
    R(c,8,26,76,8,'#423c32'); R(c,10,21,72,11,shade);
    R(c,12,19,67,11,body); R(c,15,17,58,4,body);
    R(c,20,13,43,6,shade); R(c,24,9,33,5,body);
    R(c,27,7,28,3,light); R(c,24,9,33,1,'#e7c69a');
    if(variant%2===1){ R(c,20,8,43,11,shade); R(c,23,5,36,10,body); R(c,25,5,32,2,light); }
    R(c,21,14,40,5,'#354945'); R(c,24,12,14,6,'#8aafa2');
    R(c,41,12,15,6,'#9cbcae'); R(c,25,13,2,4,'#dae5cf');
    R(c,43,13,8,1,'#dce6d0'); R(c,38,11,3,9,shade);
    R(c,56,14,5,4,'#769a90'); R(c,59,15,4,4,shade);
    if(variant%2===1){
      R(c,23,9,15,7,'#8aafa2'); R(c,41,9,15,7,'#9cbcae');
      R(c,38,8,3,10,shade); R(c,24,10,2,5,'#dce4cd');
      R(c,43,10,8,1,'#dce4cd');
    }
    // Raise the driver's window enough to show a real citizen head at its
    // native 1x atlas size, rather than a tiny anonymous face.
    R(c,40,3,20,2,shade); R(c,41,2,18,2,light);
    R(c,40,5,20,14,'#354945'); R(c,41,5,18,14,'#9cbcae');
    c.save(); c.beginPath(); c.rect(41,5,18,14); c.clip();
    const driver:Who = (['bali_man_blue','bali_woman','bali_man_ochre','bali_woman_gold'] as Who[])[variant%4];
    c.drawImage(citizenFrame(driver),9,7,18,14,41,5,18,14);
    c.restore();
    R(c,39,4,2,15,shade); R(c,59,4,2,15,shade);
    R(c,14,20,57,2,light); R(c,14,23,56,6,body);
    R(c,39,20,1,10,shade); R(c,59,20,1,10,shade);
    R(c,26,23,6,1,'#ead2aa'); R(c,47,23,6,1,'#ead2aa');
    R(c,63,19,4,2,'#4b4739'); R(c,64,19,2,1,'#d7cba4');
    // Three-quarter front nose, headlights, grille and license plate.
    R(c,74,21,8,8,shade); R(c,77,22,6,6,body);
    R(c,78,22,5,2,'#f7e3a3'); R(c,80,25,4,3,'#4a5045');
    R(c,80,26,3,1,'#a8b4a2'); R(c,78,29,7,2,'#c6c2a5');
    R(c,80,29,3,1,'#ece6c7'); R(c,10,22,3,4,'#d77d5e');
    R(c,9,29,7,2,'#c5b99a'); R(c,14,30,62,2,shade);
    for(const x of [17,64]){
      rounded(c,x-1,27,15,13,'#342e27'); rounded(c,x,28,13,12,'#252e29');
      rounded(c,x+2,29,9,9,'#63756a'); R(c,x+4,31,5,5,'#c4ceb8');
      R(c,x+5+(frame%2),32+Math.floor(frame/2),1,1,'#4d6158');
      R(c,x+3,29,6,1,'#9aa996');
    }
  });
  carFrames.set(key,cv); return cv;
}
export function drawRoadCar(c:CanvasRenderingContext2D,x:number,y:number,i:number,reverse:boolean,distance:number) {
  const frame=Math.floor(distance/6)%4;
  R(c,x-88,y-3,176,6,'#202c2390');
  c.save();c.translate(Math.round(x),Math.round(y));if(reverse)c.scale(-1,1);
  c.drawImage(carSprite(i,frame),-92,-80,184,84);c.restore();
}
export function drawRepairedRoad(c:CanvasRenderingContext2D,width:number) {
  R(c,0,426,width,116,'#535d5c');
  for(let i=0;i<650;i++){const x=(i*197+17)%width,y=428+(i*43)%112;R(c,x,y,1+(i%3),1,i%2?'#64706c':'#485451');}
  R(c,0,431,width,2,'#d1cdb0'); R(c,0,536,width,2,'#d1cdb0');
  for(let x=5;x<width;x+=52){R(c,x,482,29,3,'#f2df9a');R(c,x,487,29,2,'#e9d58d');}
}
