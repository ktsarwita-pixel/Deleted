import { R, poly } from './backgrounds';

// Pixel-stepped lines keep the tools crisp while following the workers' hand strokes.
function pixelLine(c:CanvasRenderingContext2D,x0:number,y0:number,x1:number,y1:number,color:string,width=2) {
  const steps=Math.max(Math.abs(x1-x0),Math.abs(y1-y0));
  for(let j=0;j<=steps;j++){const x=Math.round(x0+(x1-x0)*j/steps),y=Math.round(y0+(y1-y0)*j/steps);R(c,x,y,width,width,color);}
}
export function drawRoadTools(c:CanvasRenderingContext2D,x:number,y:number,i:number,frame:number) {
  const sweep=[0,3,6,3][frame&3];
  const tipX=x+19+(i===1 ? -sweep : sweep), tipY=y+(i===2 ? -[0,3,7,3][frame&3] : 0);
  const topX=x+15, topY=y-48-[0,2,4,2][frame&3];
  pixelLine(c,topX-1,topY,tipX-1,tipY,'#493629',4);
  pixelLine(c,topX,topY,tipX,tipY,'#b98a54',2);
  R(c,topX-3,topY-3,9,4,'#543a29'); R(c,topX-2,topY-3,7,2,'#e0bb7d');
  if(i===0) { // shovel blade digs and lifts asphalt
    R(c,tipX-6,tipY-1,13,4,'#3b4540'); R(c,tipX-8,tipY+2,17,5,'#77877e');
    R(c,tipX-6,tipY+7,13,3,'#a8b4a5'); R(c,tipX-3,tipY+10,7,2,'#66756f');
    if(frame===2){R(c,tipX-8,tipY+2,15,3,'#43403a');R(c,tipX-4,tipY,7,2,'#746859');}
  } else if(i===1) { // rake drags from side to side
    R(c,tipX-13,tipY,27,3,'#343d38'); R(c,tipX-12,tipY,25,1,'#bbc6b3');
    for(let j=-10;j<=10;j+=5)R(c,tipX+j,tipY+3,2,5,'#89998b');
  } else if(i===2) { // rammer rises, then lands on the road
    R(c,tipX-5,tipY-1,11,5,'#46534c'); R(c,tipX-12,tipY+4,25,5,'#323e38'); R(c,tipX-10,tipY+4,21,2,'#aab7a7');
    if(frame===0){R(c,tipX-17,tipY+8,4,2,'#a39778');R(c,tipX+14,tipY+6,3,2,'#a39778');}
  } else { // signal flag waves on its pole
    R(c,topX+3,topY-2,16,11,'#75392e');R(c,topX+4,topY-1,14,8,'#cf4d35');
    R(c,topX+5,topY+2,12,3,'#f7e5bc');R(c,topX+16,topY,2,6,'#ed8260');
  }
}

// A three-quarter road roller: separate roof, cab, hood, side face and cylindrical drum.
export function drawRoadRoller(c:CanvasRenderingContext2D,x:number,y:number,t:number,motion:boolean) {
  c.save(); c.translate(Math.round(x),Math.round(y));
  const drum=motion ? Math.floor((Math.sin(t*.65)*15+15)/4)%6 : 0;
  // Ground shadow and near/far chassis in the same oblique view as the buildings.
  R(c,-76,-4,150,9,'#28362ecc'); R(c,-66,1,125,5,'#26352b88');
  poly(c,[[-69,-29],[-54,-39],[53,-39],[69,-29],[69,-15],[-69,-15]],'#493a28');
  poly(c,[[-65,-35],[-53,-43],[50,-43],[64,-35],[50,-29],[-65,-29]],'#e2a632');
  R(c,-65,-29,115,15,'#b77920'); R(c,-62,-27,110,3,'#efbc4c');
  poly(c,[[50,-29],[64,-35],[64,-18],[50,-12]],'#8b5a20');
  R(c,-60,-17,109,4,'#684720'); R(c,-55,-26,38,2,'#ffe18b');
  // Rear engine housing, with exposed cast-metal grill and riveted access panels.
  poly(c,[[6,-61],[48,-61],[61,-53],[61,-34],[48,-29],[6,-31]],'#584127');
  poly(c,[[9,-60],[47,-60],[57,-54],[46,-49],[9,-49]],'#f1c354');
  R(c,8,-49,39,17,'#d49427'); poly(c,[[47,-49],[59,-54],[59,-35],[47,-31]],'#a8681e');
  R(c,14,-46,28,11,'#4c4b38'); R(c,16,-44,24,1,'#c0a461');
  for(let k=0;k<5;k++) R(c,17+k*5,-43,2,6,'#b7a264');
  R(c,11,-33,30,2,'#f5c457'); R(c,52,-43,5,4,'#ffe3a0');
  R(c,42,-68,4,9,'#303b35'); R(c,40,-70,8,3,'#4b5044'); R(c,41,-70,5,1,'#96a294');
  // Rear open cab has an offset roof and depth, transparent frame, and seated operator.
  poly(c,[[-51,-86],[-37,-93],[3,-93],[14,-86],[2,-81],[-51,-81]],'#473d2a');
  poly(c,[[-48,-87],[-35,-92],[2,-92],[10,-87],[-1,-84],[-48,-84]],'#dbac42');
  R(c,-45,-87,42,2,'#ffe39a'); R(c,-50,-82,5,36,'#3b4138');
  R(c,-8,-82,5,36,'#39443d'); R(c,5,-86,4,35,'#5d5038');
  poly(c,[[-44,-79],[-11,-79],[-11,-53],[-44,-53]],'#648785');
  poly(c,[[-42,-77],[-14,-77],[-14,-55],[-42,-55]],'#9ab9ac');
  R(c,-40,-75,3,15,'#c7d6bc'); R(c,-35,-74,12,2,'#c7d6bc');
  // Driver seated behind the steering wheel, not a floating stick figure.
  R(c,-32,-70,14,5,'#554332'); R(c,-31,-73,12,4,'#e2b944'); R(c,-30,-74,9,2,'#ffe49b');
  R(c,-30,-67,11,10,'#be8960'); R(c,-28,-66,7,6,'#dfae80'); R(c,-20,-64,2,2,'#3f3029');
  R(c,-32,-57,17,11,'#cf6a2b'); R(c,-30,-54,13,2,'#f5d99d');
  R(c,-18,-54,7,3,'#bd865c'); R(c,-12,-57,2,10,'#35473d'); R(c,-14,-57,7,2,'#35473d');
  R(c,-37,-48,28,4,'#524838'); R(c,-37,-44,3,6,'#333e36');
  // The wide front steel drum has a shaded cylindrical face and rolling marks.
  poly(c,[[-72,-28],[-59,-34],[-27,-34],[-21,-28],[-21,-5],[-30,0],[-65,0],[-72,-5]],'#374440');
  poly(c,[[-69,-27],[-58,-31],[-29,-31],[-24,-26],[-24,-7],[-31,-3],[-65,-3],[-69,-7]],'#687c77');
  R(c,-66,-27,37,21,'#97aaa2'); R(c,-64,-26,5,19,'#c7d5c4'); R(c,-58,-28,24,2,'#d2dbcb');
  R(c,-31,-25,4,17,'#6d847d'); R(c,-65,-7,37,3,'#61756e');
  for(let k=0;k<3;k++){const yy=-24+((k*7+drum*2)%19);R(c,-55,yy,17,1,'#7f938b');}
  poly(c,[[-24,-26],[-18,-30],[-18,-8],[-24,-5]],'#495c55');
  // Rear smaller wheel, fender, steps and hazard stripes.
  R(c,30,-20,24,20,'#343b34'); R(c,33,-23,19,22,'#64736b'); R(c,36,-21,14,18,'#aab6a5');
  R(c,39,-19,3,14,'#d0d6c2'); R(c,34,-4,19,3,'#45534b');
  R(c,-12,-15,22,3,'#53442d'); R(c,-9,-12,14,2,'#d1bd8b');
  for(let j=0;j<4;j++){R(c,-2+j*4,-26,2,4,'#3e3c2d'); R(c,-1+j*4,-26,2,4,'#eac257');}
  R(c,-69,-35,6,4,'#fff0b4'); R(c,57,-29,4,4,'#df6a3e');
  if(motion && Math.sin(t*3)>.4) {R(c,41,-76,4,3,'#b1b8a7');R(c,44,-80,5,3,'#c1c7b6');}
  c.restore();
}

// Oblique car body: visible roof, windshield and hood, with distance-driven wheels.
export function drawRoadCar(c:CanvasRenderingContext2D,x:number,y:number,i:number,reverse:boolean,distance:number) {
  const colors=[['#c75842','#e99672','#873e34'],['#4d8d99','#90bec0','#356576'],['#d2b36d','#f1d897','#95804e'],['#77925d','#b1c58d','#506d49']][i%4];
  const [body,light,shade]=colors;
  c.save();c.translate(Math.round(x),Math.round(y));if(reverse)c.scale(-1,1);
  R(c,-61,-5,122,8,'#26352eb3');
  poly(c,[[-57,-27],[-48,-35],[-36,-37],[-27,-49],[9,-49],[24,-37],[46,-33],[57,-26],[57,-12],[49,-7],[-55,-9]],'#343b36');
  poly(c,[[-54,-28],[-45,-35],[-32,-36],[-23,-47],[8,-47],[20,-36],[44,-32],[53,-26],[44,-22],[-54,-22]],light);
  poly(c,[[-55,-23],[44,-23],[44,-9],[-55,-9]],body);
  poly(c,[[44,-23],[54,-27],[54,-13],[44,-9]],shade);
  poly(c,[[-31,-36],[-23,-47],[8,-47],[19,-36]],'#455c5a');
  poly(c,[[-27,-37],[-21,-45],[-8,-45],[-8,-37]],'#8fb9b8');
  poly(c,[[-5,-45],[7,-45],[16,-37],[-5,-37]],'#a3c7bf');
  R(c,-7,-46,2,11,'#4c554c'); R(c,-24,-43,3,5,'#d6e2cb'); R(c,-3,-44,7,1,'#dce8d0');
  R(c,-48,-21,87,2,light);R(c,-7,-21,2,12,shade);R(c,-4,-19,7,2,'#f2dfbd');
  R(c,-48,-12,89,2,shade); R(c,-55,-21,3,5,'#d27a5a');
  R(c,45,-23,6,4,'#ffecaa');R(c,49,-16,4,4,'#45544a');R(c,46,-10,10,2,'#c8cdb8');
  const spin=Math.floor(distance/6)%4;
  for(const dx of [-39,24]) {
    R(c,dx-4,-14,19,13,'#303b35'); R(c,dx-2,-16,15,15,'#293430');
    R(c,dx+1,-13,9,9,'#879b8e'); R(c,dx+3,-11,5,5,'#d2d9c6');
    R(c,dx+3+(spin%2)*3,-10+Math.floor(spin/2)*3,2,2,'#5a7168');
  }
  c.restore();
}
export function drawRepairedRoad(c:CanvasRenderingContext2D,width:number) {
  R(c,0,426,width,116,'#535d5c');
  for(let i=0;i<650;i++){const x=(i*197+17)%width,y=428+(i*43)%112;R(c,x,y,1+(i%3),1,i%2?'#64706c':'#485451');}
  R(c,0,431,width,2,'#d1cdb0'); R(c,0,536,width,2,'#d1cdb0');
  for(let x=5;x<width;x+=52){R(c,x,482,29,3,'#f2df9a');R(c,x,487,29,2,'#e9d58d');}
}
