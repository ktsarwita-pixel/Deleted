import { R } from './backgrounds';

// The worker itself uses the same sprite factory as Bali citizens. These tools are
// sized for its hands and animated independently without changing collision.
export function drawRoadTools(c:CanvasRenderingContext2D,x:number,y:number,i:number,t:number,motion:boolean) {
  const beat = motion ? Math.sin(t*3+i*2) : 0;
  c.save(); c.translate(Math.round(x+19),Math.round(y-27)); c.rotate(beat*.12+(i===3 ? -.18 : .2));
  R(c,-2,-23,5,51,'#523a29'); R(c,-1,-22,2,48,'#bd8d58'); R(c,1,-20,1,37,'#e3b880');
  if(i===0) { // steel shovel
    R(c,-6,24,13,5,'#303b3b'); R(c,-8,27,17,5,'#718583'); R(c,-6,32,13,4,'#aebbb0'); R(c,-3,36,7,3,'#687a77'); R(c,-5,28,3,4,'#d1d4bd');
  } else if(i===1) { // rake
    R(c,-12,25,25,4,'#3a4543'); R(c,-11,25,23,2,'#abb7ad');
    for(let k=-10;k<=10;k+=5) {R(c,k,28,2,6,'#687a76');R(c,k,29,1,4,'#c3cbbd');}
  } else if(i===2) { // hand tamper
    R(c,-5,23,11,7,'#46524e'); R(c,-12,29,25,5,'#343f3c'); R(c,-10,29,21,2,'#b2beb0'); R(c,-8,34,17,2,'#6e7f77');
  } else { // traffic marshal paddle
    R(c,-9,-32,18,12,'#79322a'); R(c,-7,-30,14,8,'#e65d3d'); R(c,-5,-28,10,3,'#fff0c6'); R(c,-4,-23,8,1,'#f9bb91');
  }
  c.restore();
}

// Road roller is approximately twice a worker's width and slightly taller.
export function drawRoadRoller(c:CanvasRenderingContext2D,x:number,y:number,t:number,motion:boolean) {
  const bob=motion ? Math.round(Math.sin(t*8)*.6) : 0;
  c.save(); c.translate(Math.round(x),Math.round(y)+bob);
  R(c,-72,-5,147,7,'#303b37'); R(c,-67,-30,132,25,'#5b4c30');
  // bodywork with bevels and a dark undercarriage
  R(c,-63,-36,123,26,'#bc801f'); R(c,-59,-41,113,26,'#e0a731');
  R(c,-55,-39,103,3,'#f8d063'); R(c,-61,-16,121,4,'#85601e');
  R(c,-3,-46,53,30,'#d99a27'); R(c,2,-43,43,3,'#ffe07c');
  R(c,8,-38,36,16,'#a66e1d'); R(c,10,-36,32,12,'#414a43');
  for(let j=0;j<6;j++) R(c,12+j*5,-35,2,10,'#9d9c76');
  R(c,49,-31,7,5,'#f8edb7'); R(c,50,-29,5,2,'#fff9dc');
  // cab, windows and driver
  R(c,-45,-82,6,43,'#393f38'); R(c,0,-82,6,43,'#393f38');
  R(c,-50,-87,63,7,'#674f27'); R(c,-47,-90,56,4,'#e5b444'); R(c,-45,-88,53,2,'#f9dc80');
  R(c,-39,-78,35,32,'#769997'); R(c,-37,-75,31,27,'#a0c2bb');
  R(c,-35,-74,2,18,'#d1e1c9'); R(c,-31,-72,11,2,'#d1e1c9');
  R(c,-23,-68,11,14,'#865d41'); R(c,-25,-72,15,5,'#e7bd46'); R(c,-23,-74,11,3,'#ffe081');
  R(c,-27,-54,20,12,'#d66b2c'); R(c,-25,-51,16,2,'#f9e0a4'); R(c,-8,-49,7,3,'#594534');
  R(c,-5,-57,3,16,'#3b4944'); R(c,-9,-57,11,2,'#4e5545');
  // two outlined heavy steel drums, with hubs and rim highlights
  for(const dx of [-62,30]) {
    R(c,dx,-21,34,20,'#35413e'); R(c,dx+3,-25,28,24,'#6c7c76');
    R(c,dx+5,-23,24,20,'#a7b5a9'); R(c,dx+7,-21,3,16,'#d1d8c4');
    R(c,dx+26,-20,3,14,'#72877d'); R(c,dx+3,-3,28,3,'#4b5952');
    R(c,dx+14,-16,5,8,'#8b9b90');
  }
  R(c,40,-53,4,14,'#3d4740'); R(c,38,-57,8,4,'#343e39'); R(c,39,-57,6,1,'#879287');
  if(motion && Math.sin(t*3)>.3){R(c,39,-64,5,4,'#abb6a7');R(c,42,-69,4,3,'#c3cbb6');}
  c.restore();
}

// Four recognisable two-tone city cars, sized against the same 70px citizens.
export function drawRoadCar(c:CanvasRenderingContext2D,x:number,y:number,i:number,reverse:boolean) {
  const colors=[['#c75842','#e88a68','#873e34'],['#4e91a0','#87bbc0','#326677'],['#d5b96e','#f0d893','#9c8249'],['#74955c','#a4bd80','#506e49']][i%4];
  const [body,light,shade]=colors;
  c.save(); c.translate(Math.round(x),Math.round(y)); if(reverse)c.scale(-1,1);
  R(c,-58,-4,116,6,'#343c36');
  // silhouette, chassis, bonnet and gently sloped cabin
  R(c,-57,-25,112,20,'#383d36'); R(c,-54,-30,104,23,shade);
  R(c,-49,-37,92,28,body); R(c,-38,-47,58,13,shade); R(c,-33,-52,45,16,body);
  R(c,-27,-55,34,5,shade); R(c,-24,-53,28,2,light); R(c,-45,-35,87,3,light);
  // glazing, pillars and reflected sky
  R(c,-30,-48,19,12,'#3c656d'); R(c,-8,-48,19,12,'#3c656d');
  R(c,-28,-46,15,9,'#90bcc0'); R(c,-6,-46,15,9,'#a8cdca');
  R(c,-26,-45,3,7,'#d2e3d0'); R(c,-4,-45,10,2,'#d2e3d0');
  R(c,-10,-49,3,17,'#493f37'); R(c,12,-39,8,2,shade);
  // door seams, handles, grille and chrome bumper
  R(c,-10,-33,2,20,shade); R(c,-6,-30,7,2,'#eadcb5'); R(c,-44,-30,6,2,'#eadcb5');
  R(c,-50,-13,98,3,shade); R(c,46,-26,6,6,'#fff0ac'); R(c,-54,-25,4,6,'#db6650');
  R(c,49,-16,5,7,'#364341'); R(c,46,-9,11,3,'#c0c4ae'); R(c,-57,-9,7,3,'#b2b9a9');
  for (const dx of [-39,24]) {
    R(c,dx-3,-13,19,13,'#303937'); R(c,dx-1,-15,15,15,'#242d2d');
    R(c,dx+2,-12,9,9,'#8b9b94'); R(c,dx+4,-10,5,5,'#d1d6c5'); R(c,dx+5,-9,2,2,'#697b72');
  }
  c.restore();
}
export function drawRepairedRoad(c:CanvasRenderingContext2D,width:number) {
  R(c,0,426,width,116,'#535d5c');
  for(let i=0;i<650;i++){const x=(i*197+17)%width,y=428+(i*43)%112;R(c,x,y,1+(i%3),1,i%2?'#64706c':'#485451');}
  R(c,0,431,width,2,'#d1cdb0'); R(c,0,536,width,2,'#d1cdb0');
  for(let x=5;x<width;x+=52){R(c,x,482,29,3,'#f2df9a');R(c,x,487,29,2,'#e9d58d');}
}
