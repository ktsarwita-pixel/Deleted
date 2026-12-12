import { R } from './backgrounds';

// Small, hand-built sprites at world-pixel resolution; all equipment is decorative.
export function drawRoadWorker(c: CanvasRenderingContext2D, x:number, y:number, i:number, t:number, motion:boolean) {
  const phase = motion ? Math.sin(t * 4 + i * 1.8) : 0;
  const skin = ['#b87548','#d89b68','#96613e','#c88b59'][i];
  const vest = ['#f27425','#efaa27','#e75c22','#e99b20'][i];
  c.save(); c.translate(Math.round(x), Math.round(y));
  R(c,-12,-3,25,4,'#343a32');
  R(c,-8,-15,6,13,'#243a51'); R(c,2,-15,6,13,'#314b5c');
  R(c,-9,-3,8,3,'#252b2a'); R(c,2,-3,8,3,'#252b2a');
  R(c,-9,-30,18,16,vest); R(c,-7,-28,14,2,'#ffc567');
  R(c,-8,-22,16,3,'#f5e5a4'); R(c,-3,-30,3,15,'#ffda58'); R(c,3,-30,3,15,'#ffda58');
  R(c,-7,-41,14,12,skin); R(c,-8,-42,16,3,'#573c2d');
  R(c,-9,-45,18,5,i%2?'#f4d049':'#f9e2a0'); R(c,-6,-48,12,4,i%2?'#e4b72d':'#f7ce43');
  R(c,3,-38,2,2,'#252c29'); R(c,-5,-35,9,2,'#9e603f');
  const arm = Math.round(phase * 3);
  R(c,8,-28+arm,5,10,skin); R(c,11,-20+arm,4,5,skin);
  R(c,-13,-29-arm,5,10,skin);
  // Shovel, rake, tamping rammer, or flag paddle, each with moving hands.
  c.save(); c.translate(13,-21+arm); c.rotate(phase * .16 + (i%2 ? -.25 : .25));
  R(c,0,-9,2,28,'#8a653d');
  if(i===0){R(c,-4,16,10,5,'#9fa6a3');R(c,-2,21,6,3,'#717b79');}
  else if(i===1){R(c,-7,16,16,3,'#9ba4a0');for(let j=-6;j<9;j+=4)R(c,j,18,2,4,'#afb7ad');}
  else if(i===2){R(c,-5,15,12,6,'#656f6b');R(c,-7,20,16,3,'#a1aaa1');}
  else {R(c,-2,-12,12,9,'#df4330'); R(c,0,-10,8,2,'#fff0cd');}
  c.restore(); c.restore();
}
export function drawRoadRoller(c:CanvasRenderingContext2D,x:number,y:number,t:number,motion:boolean) {
  const bob = motion ? Math.round(Math.sin(t*7)*.6) : 0;
  c.save(); c.translate(Math.round(x),Math.round(y)+bob);
  R(c,-46,-4,99,6,'#343b34'); R(c,-42,-23,84,18,'#d89320');
  R(c,-37,-28,48,9,'#f4bb3a'); R(c,-34,-25,35,3,'#ffe075');
  R(c,-26,-55,4,30,'#4a5350'); R(c,4,-55,4,30,'#4a5350');
  R(c,-31,-58,44,5,'#e5ac34'); R(c,-29,-60,40,2,'#ffe27c');
  R(c,-21,-49,23,17,'#769899'); R(c,-19,-47,19,2,'#bad1ca');
  R(c,-11,-42,8,10,'#865738'); R(c,-12,-45,10,4,'#f7cf47'); R(c,-13,-32,14,9,'#e57926');
  R(c,9,-29,26,17,'#e7a929'); R(c,13,-26,18,2,'#ffdf72');
  for(let j=0;j<4;j++)R(c,16+j*4,-21,2,5,'#93671d');
  R(c,-42,-12,28,12,'#58666a'); R(c,-39,-14,22,15,'#9da9a5'); R(c,-36,-12,3,12,'#c3cbc1');
  R(c,20,-13,25,14,'#4c5655'); R(c,23,-15,20,16,'#adb6ac'); R(c,26,-13,3,13,'#d9d9c8');
  R(c,32,-34,3,7,'#39443d'); R(c,30,-37,7,3,'#343c35');
  if(motion && Math.sin(t*3)>0.4){R(c,30,-43,3,3,'#b0b4a2');R(c,33,-47,4,3,'#c7c8b4');}
  c.restore();
}
export function drawRoadCar(c:CanvasRenderingContext2D,x:number,y:number,i:number,reverse:boolean) {
  c.save(); c.translate(Math.round(x),y); if(reverse)c.scale(-1,1);
  const body=['#ca5745','#4b91a2','#d7bc72','#71965d'][i%4];
  R(c,-35,-3,70,5,'#343b37'); R(c,-32,-17,64,14,body);
  R(c,-20,-27,36,12,body); R(c,-16,-25,13,8,'#a9d4d3'); R(c,0,-25,13,8,'#8bb8bd');
  R(c,-30,-15,59,2,'#e7d4a7'); R(c,-29,-5,13,7,'#252c2b'); R(c,15,-5,13,7,'#252c2b');
  R(c,-26,-3,7,3,'#aebcb5'); R(c,18,-3,7,3,'#aebcb5');
  R(c,28,-13,4,4,'#fff0b1'); R(c,-32,-13,3,4,'#e78b68'); c.restore();
}
export function drawRepairedRoad(c:CanvasRenderingContext2D,width:number) {
  R(c,0,426,width,116,'#535d5c');
  for(let i=0;i<650;i++){const x=(i*197+17)%width,y=428+(i*43)%112;R(c,x,y,1+(i%3),1,i%2?'#64706c':'#485451');}
  R(c,0,431,width,2,'#d1cdb0'); R(c,0,536,width,2,'#d1cdb0');
  for(let x=5;x<width;x+=52){R(c,x,482,29,3,'#f2df9a');R(c,x,487,29,2,'#e9d58d');}
}
