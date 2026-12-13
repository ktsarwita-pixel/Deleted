import { R, poly, text } from './backgrounds';
import { getFrame } from './sprites';
import { renderLombok } from './lombokHarbor';
import type { GameWorld, Viewport } from '../game/model';

export const RESCUE_DIALOGUE_TIME=7;
export const RESCUE_FLIGHT_TIME=15;
export const RESCUE_DURATION=31;
const clamp=(v:number)=>Math.max(0,Math.min(1,v));
const ease=(v:number)=>{v=clamp(v);return v*v*(3-2*v);};

/** Side-view rescue helicopter, with layered fuselage, tail, skids, glazing and rotor. */
function helicopter(c:CanvasRenderingContext2D,x:number,y:number,scale:number,t:number,reduced:boolean) {
 c.save();c.translate(Math.round(x),Math.round(y));c.scale(scale,scale);
 // Tail boom and stabilizer, behind the cabin.
 poly(c,[[-36,-19],[-91,-26],[-100,-34],[-105,-34],[-103,-17],[-39,-8]],'#7b2826');
 poly(c,[[-39,-21],[-94,-29],[-99,-32],[-99,-26],[-38,-13]],'#d94b3d');
 R(c,-96,-33,4,19,'#e6b98a');R(c,-105,-20,22,3,'#cf4b3b');R(c,-103,-24,3,10,'#512a2b');
 R(c,-106,-34,3,17,'#d9d5bc');if(!reduced && Math.floor(t*12)%2)R(c,-110,-29,11,2,'#f3e6c7');
 // Landing skid struts and shadows.
 R(c,-27,1,4,10,'#2f3539');R(c,25,0,4,11,'#2f3539');R(c,-40,10,90,4,'#252d31');R(c,-43,8,6,4,'#e2cbb0');R(c,42,8,9,4,'#e2cbb0');
 // Main body nose points right.
 poly(c,[[-43,-23],[-30,-37],[14,-39],[37,-33],[51,-22],[55,-6],[48,1],[22,4],[-28,3],[-43,-4]],'#582a2b');
 poly(c,[[-40,-23],[-28,-34],[14,-36],[35,-30],[48,-20],[51,-8],[45,-2],[-29,0],[-40,-6]],'#bd392f');
 poly(c,[[-34,-28],[-26,-34],[13,-35],[32,-30],[40,-25],[-34,-23]],'#e05b49');
 R(c,-37,-15,83,5,'#ece1ca');R(c,-37,-10,87,3,'#b6ae9c');R(c,-34,-6,81,5,'#a9312c');
 // Cockpit glazing and separate sliding cabin door.
 poly(c,[[15,-32],[31,-28],[41,-21],[43,-16],[14,-16]],'#284c58');
 poly(c,[[18,-30],[30,-27],[37,-21],[37,-19],[18,-19]],'#72b6ba');R(c,20,-28,10,2,'#b8e3d4');
 R(c,-26,-29,32,25,'#742d2d');R(c,-24,-27,28,14,'#315b65');R(c,-22,-25,24,10,'#74b4b3');R(c,-20,-24,9,2,'#c1e2d1');
 R(c,7,-30,3,27,'#e59a72');R(c,-1,-12,4,2,'#eed9b8');R(c,-19,-8,14,4,'#f0ddd0');R(c,-14,-11,4,10,'#f0ddd0');
 R(c,-39,-20,5,3,'#f6cd84');R(c,43,-11,6,3,'#ffdf92');R(c,-30,-38,43,3,'#432d30');R(c,-10,-44,5,7,'#564543');
 // Rotor is visually spinning rather than rotating the whole aircraft.
 const spread=reduced?88:70+Math.round(Math.abs(Math.sin(t*15))*43);
 R(c,-spread,-46,spread*2,2,'#e3dfca');R(c,-spread+5,-48,Math.max(6,spread-5),2,'#596165');R(c,9,-48,Math.max(6,spread-18),2,'#9a9d94');R(c,-13,-49,11,4,'#2d3539');
 c.restore();
}
function person(c:CanvasRenderingContext2D,who:'uwais'|'wira',x:number,y:number,walking:boolean,age:number,w:GameWorld) {
 const frame=getFrame({who,avatar:who==='wira'?w.avatar:undefined,dir:'right',pose:walking?'walk':'stand',frame:walking?Math.floor(age*9)%8:0,blink:false,holding:false,newShoes:false,flutter:0,breath:0,mouth:false,glance:0,sway:0});
 c.drawImage(frame,Math.round(x-36),Math.round(y-90),72,96);
}

export function renderRinjaniRescue(c:CanvasRenderingContext2D,w:GameWorld,v:Viewport) {
 const age=w.rinjaniRescueAge??0, reduced=w.reducedMotion, width=v.width,height=v.height;
 if(age<RESCUE_FLIGHT_TIME){
   const approach=ease(age/5), start=w.rinjaniRescueStart??{x:600,y:470};
   const playerWalk=age>8.5 && age<12.8, p=ease((age-8.5)/4.3);
   const px=start.x+(780-start.x)*p,py=start.y+(480-start.y)*p;
   const cityWorld={...w,player:{...w.player,x:px,y:py,dir:'right' as const,isMoving:playerWalk,animFrame:age*95},rinjaniAnnouncementOpen:false};
   const cityView={...v,x:720,y:460,scale:Math.max(.65,Math.min(width/850,height/550))};
   renderLombok(c,cityWorld,cityView);
   c.setTransform(cityView.scale,0,0,cityView.scale,Math.round(width/2-cityView.x*cityView.scale),Math.round(height/2-cityView.y*cityView.scale));
   const altitude=(1-approach)*230 + (age>13?ease((age-13)/2)*135:0);
   c.save();c.globalAlpha=.23*(1-altitude/450);R(c,628,486,187,11,'#152d31');c.restore();
   helicopter(c,710,472-altitude,1.35,age,reduced);
   if(age>=5.1 && age<11.7){const walk=ease((age-5.2)/1.5),back=ease((age-8.5)/3.2);person(c,'uwais',758+70*walk-65*back,481,age<6.7||age>8.5,age,w);}
   if(age>11.7 && age<12.8)person(c,'uwais',763,480,true,age,w);
   c.setTransform(1,0,0,1,0,0);
 } else {
   // Layered perspective fly-through: hills, roads and plantations converge on the horizon.
   const u=clamp((age-RESCUE_FLIGHT_TIME)/(RESCUE_DURATION-RESCUE_FLIGHT_TIME));
   c.setTransform(1,0,0,1,0,0);c.imageSmoothingEnabled=false;
   const k=Math.max(.01,Math.min(width/700,height/400));c.save();c.translate((width-700*k)/2,(height-400*k)/2);c.scale(k,k);
   R(c,0,0,700,400,'#819da2');R(c,0,0,700,115,'#8fb5b6');R(c,0,115,700,65,'#d7b894');
   // Low, stepped clouds sweep across the sky at different speeds.
   for(let i=0;i<9;i++){const xx=((i*139-(reduced?0:age*(4+i%3)*2))%810+810)%810-55,yy=24+(i*23)%105;R(c,xx,yy,65+i%3*10,4,'#c4c5b5');R(c,xx+12,yy-4,38,4,'#e0d0b5');R(c,xx+30,yy+4,48,2,'#a5b5ab');}

   // Distant mountain grows as the helicopter approaches; asymmetric ridges create depth.
   const m=1+u*.45;c.save();c.translate(400,195);c.scale(m,m);poly(c,[[-230,0],[-170,-39],[-127,-68],[-94,-105],[-62,-123],[-43,-151],[-25,-163],[-8,-151],[14,-142],[49,-101],[91,-76],[130,-49],[204,0]],'#686b69');
   poly(c,[[-158,0],[-118,-49],[-75,-84],[-43,-145],[-25,-163],[-15,-142],[1,-130],[24,-98],[53,-75],[94,-32],[150,0]],'#845f57');
   poly(c,[[-80,0],[-62,-44],[-35,-73],[-22,-122],[-12,-107],[3,-88],[24,-62],[51,-43],[72,0]],'#a56e5a');
   // Clipped terraced rock ridges give the volcanic slope a textured satellite feel.
   c.save();c.beginPath();c.moveTo(-230,0);c.lineTo(-170,-39);c.lineTo(-127,-68);c.lineTo(-94,-105);c.lineTo(-62,-123);c.lineTo(-43,-151);c.lineTo(-25,-163);c.lineTo(-8,-151);c.lineTo(14,-142);c.lineTo(49,-101);c.lineTo(91,-76);c.lineTo(130,-49);c.lineTo(204,0);c.closePath();c.clip();
   for(let i=0;i<130;i++){const xx=((i*83)%390)-195,yy=-155+(i*47)%150;R(c,xx,yy,7+(i%5)*4,1+(i%3===0?1:0),i%3?'#a27d68':'#675d58');if(i%4===0)R(c,xx+4,yy+2,9,1,'#c49070');}c.restore();
   for(let i=0;i<7;i++){const flick=reduced?0:Math.floor((age*6+i*7)%5);R(c,-40+i*5,-155-flick-(i%3)*8,5,8+i%4*3,i%2?'#f5ae59':'#db6540');}
   for(let i=0;i<7;i++){const dy=(i*13+(reduced?0:age*6))%75;R(c,-35+(i%3)*10,-177-dy,16+(i%3)*5,11,i%2?'#5e5960':'#77706f');}c.restore();
   // Near hills and moving roads, clipped in their own perspective planes.
   poly(c,[[0,185],[135,158],[228,194],[316,221],[700,180],[700,400],[0,400]],'#607e69');
   poly(c,[[0,240],[190,196],[326,231],[463,204],[700,228],[700,400],[0,400]],'#55765b');
   poly(c,[[0,286],[206,219],[322,229],[0,400]],'#71905f');poly(c,[[700,262],[510,205],[357,230],[700,400]],'#66885a');
   poly(c,[[235,400],[337,227],[349,227],[470,400]],'#ae9b76');poly(c,[[288,400],[340,231],[347,231],[409,400]],'#cabb94');
   for(let i=0;i<11;i++){const z=((i/11+(reduced?0:(age-15)*.07))%1),yy=230+z*z*170,spread=z*320;R(c,Math.round(343-spread),Math.round(yy),Math.round(13+z*31),Math.max(2,Math.round(z*4)),'#a0ad72');R(c,Math.round(357+spread*.7),Math.round(yy),Math.round(12+z*27),Math.max(2,Math.round(z*4)),'#355d48');}
   for(let i=0;i<16;i++){const z=((i/16+(reduced?0:(age-15)*.045))%1),yy=230+z*z*175,side=i%2?-1:1,xx=350+side*(35+z*320),s=2+z*8;R(c,Math.round(xx),Math.round(yy-s),Math.round(s),Math.round(s),'#385c47');R(c,Math.round(xx+2),Math.round(yy-s-2),Math.round(s*.7),Math.round(s*.5),'#78945c');}
   // Small forest patches and sunlit field rows rush past at varying depths.
   for(let i=0;i<80;i++){const z=((i/80+(reduced?0:(age-15)*.035))%1),yy=232+z*z*170,side=i%2?-1:1,xx=350+side*(22+((i*47)%100)/100*z*350),sz=Math.max(1,Math.round(z*5));R(c,Math.round(xx),Math.round(yy),sz*2,sz,i%3?'#83a06a':'#45694e');if(i%3===0)R(c,Math.round(xx+sz),Math.round(yy-sz),sz,sz,'#bdd092');}
   // Aircraft stays fixed-size in frame while the terrain streams below it.
   helicopter(c,292,268+(reduced?0:Math.sin(age*2)*2),1.65,age,reduced);
   R(c,0,0,700,20,'#1b2c30');R(c,0,380,700,20,'#1b2c30');text(c,'PENERBANGAN MENUJU RINJANI',350,12,'#f5e3ba',10);
   c.restore();
 }
}
