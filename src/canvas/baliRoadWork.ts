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
    R(c,topX+3,topY-4,21,15,'#75392e');R(c,topX+4,topY-3,19,12,'#cf4d35');
    R(c,topX+6,topY+1,15,4,'#f7e5bc');R(c,topX+16,topY,2,6,'#ed8260');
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
  cv=makeSprite(112,65,c=>{
    // Tandem asphalt roller: two steel drums, articulated frame and open cab.
    // It is longer than the workers are tall and uses the same 2px art grid.
    R(c,8,46,96,5,'#43382c'); R(c,14,40,84,8,'#79532b');
    R(c,16,39,79,3,'#e4ae42'); R(c,15,43,79,2,'#f1c865');
    // Rear engine compartment, sloped cover, grille and exhaust.
    R(c,13,29,31,14,'#a16b27'); R(c,16,25,27,16,'#da9f36');
    R(c,19,22,22,4,'#efc466'); R(c,18,24,25,2,'#ffdc85');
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
    R(c,43,10,4,29,'#4c4130'); R(c,72,10,4,30,'#4c4130');
    R(c,40,9,39,4,'#624624'); R(c,43,6,34,4,'#d4a644');
    R(c,46,5,28,2,'#f4cd73'); R(c,42,10,36,1,'#ffe09a');
    R(c,76,5,4,3,'#ecb52c'); R(c,77,5,2,2,'#ffe483');
    // Operator seat and a helmeted driver at the game character scale.
    R(c,48,27,5,10,'#4a4133'); R(c,49,34,15,3,'#4b3c2e');
    R(c,52,15,10,2,'#674e2c'); R(c,53,13,8,3,'#f4d16e');
    R(c,52,17,10,2,'#d7ad48'); R(c,53,19,8,7,'#d5a276');
    R(c,54,19,6,5,'#eab98d'); R(c,58,20,2,1,'#3b3028');
    R(c,51,26,11,8,'#d16e2a'); R(c,52,28,9,2,'#f4dfa8');
    R(c,60,27,5,3,'#d6a27a'); R(c,64,25,3,3,'#e8b68a');
    R(c,65,24,6,2,'#3a3e31'); R(c,69,26,2,8,'#444638');
    R(c,52,34,10,2,'#405859'); R(c,58,36,8,2,'#334b49');
    // Both drums are broad cylindrical steel, in protective forks. Grime
    // bands move with the roller's displacement rather than independently.
    for(const x of [9,77]) {
      R(c,x+1,36,25,3,'#765b2e'); R(c,x+3,35,21,1,'#e6c47a');
      R(c,x,39,28,3,'#504d39');
      rounded(c,x,40,29,20,'#4a5b54'); rounded(c,x+2,41,25,18,'#7f9188');
      rounded(c,x+4,42,21,16,'#abbcb0'); R(c,x+5,43,4,12,'#d8deca');
      R(c,x+24,44,2,11,'#71877a'); R(c,x+4,57,21,2,'#61776d');
      for(let j=0;j<3;j++){const yy=43+(j*5+frame)%13;R(c,x+10,yy,11,1,'#8b9e90');}
      R(c,x+1,44,2,10,'#596a5f'); R(c,x+26,44,2,10,'#52685d');
      R(c,x+1,46,2,3,'#d6cc9b'); R(c,x+26,46,2,3,'#c6cba9');
      R(c,x+2,59,25,2,'#485c52'); R(c,x+4,60,21,1,'#9bafa0');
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
  cv=makeSprite(76,36,c=>{
    // Compact four-door car, consistent side view with the roller and crew.
    R(c,5,23,66,7,'#423c32'); R(c,7,19,63,9,shade);
    R(c,9,17,58,10,body); R(c,12,15,49,4,body);
    R(c,18,11,36,6,shade); R(c,22,8,27,5,body);
    R(c,24,7,22,2,light); R(c,13,16,47,1,light);
    if (variant % 2 === 1) {
      // Tall-roof minibus silhouette, common on local roads.
      R(c,16,7,39,10,shade); R(c,19,5,32,9,body);
      R(c,21,5,28,2,light); R(c,16,14,39,3,body);
    }
    // Window opening, two panes, pillars and reflected sky.
    R(c,19,12,35,5,'#394b47'); R(c,22,11,13,5,'#90afa3');
    R(c,38,11,11,5,'#a0b9a8'); R(c,22,12,2,3,'#d6dfc6');
    R(c,39,12,6,1,'#dae2cb'); R(c,35,10,3,8,'#544336');
    R(c,50,13,4,4,'#73958c'); R(c,51,15,4,2,shade);
    if (variant % 2 === 1) {
      R(c,19,9,34,7,'#394b47'); R(c,21,9,12,6,'#93b3a8');
      R(c,36,9,13,6,'#a3bfae'); R(c,33,8,3,9,shade);
      R(c,22,10,2,4,'#dce4cb'); R(c,39,10,7,1,'#dbe5ce');
    }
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
  R(c,x-83,y-3,166,6,'#202c2390');
  c.save();c.translate(Math.round(x),Math.round(y));if(reverse)c.scale(-1,1);
  c.drawImage(carSprite(i,frame),-86,-70,172,80);c.restore();
}
export function drawRepairedRoad(c:CanvasRenderingContext2D,width:number) {
  R(c,0,426,width,116,'#535d5c');
  for(let i=0;i<650;i++){const x=(i*197+17)%width,y=428+(i*43)%112;R(c,x,y,1+(i%3),1,i%2?'#64706c':'#485451');}
  R(c,0,431,width,2,'#d1cdb0'); R(c,0,536,width,2,'#d1cdb0');
  for(let x=5;x<width;x+=52){R(c,x,482,29,3,'#f2df9a');R(c,x,487,29,2,'#e9d58d');}
}
