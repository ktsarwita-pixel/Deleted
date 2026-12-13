import { R, poly, text } from './backgrounds';
import { getFrame } from './sprites';
import { renderLombok } from './lombokHarbor';
import type { GameWorld, Viewport } from '../game/model';

export const RESCUE_DIALOGUE_TIME=7;
export const RESCUE_FLIGHT_TIME=19;
export const RESCUE_DURATION=37;
const clamp=(v:number)=>Math.max(0,Math.min(1,v));
const ease=(v:number)=>{v=clamp(v);return v*v*(3-2*v);};

/** Crisp, layered firefighting helicopter. All components share the same aircraft rig. */
function helicopter(c:CanvasRenderingContext2D,x:number,y:number,scale:number,t:number,reduced:boolean,door=0,crew=false,bank=0) {
 c.save();c.translate(Math.round(x),Math.round(y));c.rotate(reduced?0:bank);c.scale(scale,scale);
 // Far skid and supports are behind the hull; near skid is painted last.
 R(c,-30,0,4,9,'#263a3a');R(c,22,0,4,9,'#263a3a');R(c,-39,7,90,3,'#53655f');
 // Tail: double-outlined taper, boom band, stabilizer and tail rotor guard.
 poly(c,[[-36,-20],[-91,-27],[-100,-35],[-105,-35],[-104,-17],[-42,-7]],'#402d2c');
 poly(c,[[-39,-22],[-92,-29],[-99,-33],[-100,-20],[-41,-11]],'#a52f2b');
 poly(c,[[-42,-22],[-91,-28],[-95,-30],[-97,-25],[-42,-17]],'#e75b45');
 R(c,-91,-26,3,8,'#e9dfc5');R(c,-87,-25,2,7,'#fff0ce');
 poly(c,[[-99,-27],[-105,-42],[-99,-44],[-91,-29]],'#a9362f');R(c,-104,-43,5,3,'#f1d3a1');
 R(c,-103,-19,21,3,'#532f2d');R(c,-105,-21,18,3,'#e1664b');
 R(c,-105,-30,4,14,'#272f30');R(c,-107,-27,8,8,'#d0b899');
 const spin=reduced?0:Math.sin(t*18);R(c,-108,-24,10,2,'#f6e8cd');R(c,-104,-30,2,14,'#f0d9ba');
 if(!reduced){c.save();c.globalAlpha=.32;R(c,-112,-28,17,9,'#ddd7bd');c.restore();}
 // Aerodynamic cabin: roof, rounded nose, side belly, underside and highlights.
 poly(c,[[-45,-23],[-38,-33],[-27,-40],[13,-42],[34,-37],[48,-29],[56,-19],[59,-8],[54,0],[44,5],[21,8],[-28,7],[-44,1],[-48,-8]],'#3d2929');
 poly(c,[[-43,-23],[-36,-32],[-25,-37],[13,-39],[33,-34],[46,-27],[53,-18],[55,-8],[50,-2],[40,1],[-29,2],[-43,-4]],'#a52f2c');
 poly(c,[[-40,-24],[-34,-32],[-24,-35],[13,-37],[32,-32],[42,-27],[-38,-20]],'#e45a47');
 poly(c,[[-39,-19],[47,-19],[53,-14],[53,-9],[-41,-9]],'#f0dfc7');
 R(c,-39,-9,90,3,'#bfb7a5');R(c,-37,-6,88,5,'#ac332e');R(c,-27,1,65,3,'#762c2b');
 // Rivets, intake louvers, roof housing, emergency beacon.
 R(c,-30,-40,43,4,'#513434');R(c,-24,-42,30,3,'#aa4339');R(c,-19,-44,19,2,'#70403a');
 for(let i=0;i<5;i++)R(c,-24+i*4,-41,2,1,'#d89a78');
 for(let i=0;i<7;i++)R(c,-36+i*12,-5,2,1,'#f2b495');
 R(c,9,-42,5,3,'#623234');R(c,10,-44,3,2,Math.floor(t*2)%2||reduced?'#ffc46b':'#bc5745');
 // Sliding cabin door, including recessed interior when open.
 R(c,-28,-31,37,30,'#5a2c2b');R(c,-26,-29,33,26,door>.1?'#263d3c':'#b64235');
 if(door>.1){
   R(c,-24,-27,28,18,'#293a3b');R(c,-22,-26,5,16,'#50645f');R(c,-16,-17,18,2,'#82918a');R(c,-22,-4,25,2,'#d3b496');
   R(c,-28,-30,Math.round(door*15),27,'#c84b3b');R(c,-26,-28,Math.max(1,Math.round(door*15)-4),10,'#5b9296');
 } else {
   R(c,-25,-29,30,14,'#2a515a');R(c,-23,-27,26,10,'#7cb7b2');R(c,-21,-26,12,2,'#d2e8d7');R(c,-17,-19,15,1,'#a0d1c8');
   if(crew){R(c,-15,-25,5,5,'#c89b72');R(c,-15,-26,5,2,'#333532');R(c,-16,-20,7,4,'#b44d38');}
   R(c,-24,-9,27,4,'#f0dfc7');R(c,-14,-12,5,10,'#f0dfc7');
 }
 R(c,7,-33,3,31,'#db8c6e');R(c,1,-13,4,2,'#f4e4bc');
 // Cockpit, windscreen glazing, person at controls and nose searchlight.
 poly(c,[[13,-34],[30,-30],[44,-22],[48,-16],[13,-16]],'#294750');
 poly(c,[[16,-32],[29,-28],[40,-22],[42,-19],[16,-19]],'#72afb0');
 R(c,18,-30,9,2,'#d0e6d1');R(c,31,-24,7,1,'#b6ded2');
 if(crew){R(c,24,-24,4,4,'#c78d64');R(c,23,-20,7,2,'#344347');}
 R(c,13,-34,2,19,'#e7a079');R(c,47,-10,5,3,'#fbe9a6');R(c,44,-11,2,1,'#fff4c9');
 // Near skid, braces, anti-slip ribs and defined ground-contact edge.
 R(c,-27,0,4,11,'#344342');R(c,27,0,4,11,'#344342');R(c,-29,1,5,2,'#d5c4ac');R(c,26,1,5,2,'#d5c4ac');
 R(c,-43,10,94,4,'#222e30');R(c,-44,8,7,4,'#c9c5ac');R(c,43,8,9,4,'#c9c5ac');R(c,-36,10,76,1,'#a7aaa0');
 // Rotor hub and translucent multi-blade disk: varying foreshortening, not resizing the aircraft.
 R(c,-11,-46,5,8,'#4b514c');R(c,-14,-49,12,4,'#273536');R(c,-11,-50,6,2,'#aaa99a');
 const span=reduced?89:82+Math.round(Math.abs(spin)*27);
 if(!reduced){c.save();c.globalAlpha=.22;R(c,-span,-50,span*2,6,'#dfe8d3');R(c,-span+15,-52,span*2-30,2,'#eef0d7');c.restore();}
 R(c,-span,-48,span-9,2,'#3b4948');R(c,0,-48,span,2,'#dfdfc8');R(c,-span+7,-49,Math.max(4,span-20),1,'#eee9d3');R(c,13,-49,Math.max(4,span-22),1,'#687875');
 c.restore();
}
function person(c:CanvasRenderingContext2D,who:'uwais'|'wira',x:number,y:number,walking:boolean,age:number,w:GameWorld,dir:'left'|'right',alpha=1) {
 const frame=getFrame({who,avatar:who==='wira'?w.avatar:undefined,dir,pose:walking?'walk':'stand',frame:walking?Math.floor(age*9)%8:0,blink:false,holding:false,newShoes:false,flutter:0,breath:0,mouth:false,glance:0,sway:0});
 c.save();c.globalAlpha=clamp(alpha);R(c,x-13,y-3,27,4,'#263e39');c.drawImage(frame,Math.round(x-36),Math.round(y-90),72,96);c.restore();
}

export function renderRinjaniRescue(c:CanvasRenderingContext2D,w:GameWorld,v:Viewport) {
 const age=w.rinjaniRescueAge??0, reduced=w.reducedMotion, width=v.width,height=v.height;
 if(age<RESCUE_FLIGHT_TIME){
   const approach=ease(age/5.2), start=w.rinjaniRescueStart??{x:600,y:470};
   const walkingIn=ease((age-.5)/5.6), destination=830;
   const px=start.x+(destination-start.x)*walkingIn,py=start.y+(482-start.y)*walkingIn;
   // The camera frames the street; both actors are explicitly layered around the door.
   const cityWorld={...w,cinematicHidePlayer:true,rinjaniAnnouncementOpen:false};
   const cityView={...v,x:735,y:458,scale:Math.max(.55,Math.min(width/850,height/550))};
   renderLombok(c,cityWorld,cityView);
   c.setTransform(cityView.scale,0,0,cityView.scale,Math.round(width/2-cityView.x*cityView.scale),Math.round(height/2-cityView.y*cityView.scale));
   const depart=ease((age-15)/4), altitude=(1-approach)*235+depart*195;
   const hx=710-depart*185, hy=472-altitude;
   const door=ease((age-4.9)/.5)*(1-ease((age-14.2)/.8));
   // A detached, widening shadow cannot float with the skids.
   c.save();c.globalAlpha=.27*(1-clamp(altitude/300)*.65);R(c,hx-82,489,165,8,'#253b39');R(c,hx-60,485,123,4,'#2f4641');c.restore();
   if(!reduced && age<15.6){
     const strength=clamp(1-altitude/120);
     for(let i=0;i<18;i++){const phase=(age*.75+i/18)%1,side=i%2?1:-1;const xx=hx+side*(35+phase*115),yy=486-(i%4)*3-phase*14;c.save();c.globalAlpha=strength*(1-phase)*.35;R(c,xx,yy,5+(i%3)*4,2,i%2?'#e1d7b6':'#9aab97');c.restore();}
   }
   helicopter(c,hx,hy,1.8,age,reduced,door,age>=14.4,depart*-.055);
   // Uwais steps out, invites the player, turns and enters before the player.
   const out=ease((age-5.2)/1.55), uwaisIn=ease((age-8.25)/2.35);
   if(age>=5.05 && age<10.65)person(c,'uwais',690+116*out-116*uwaisIn,482,!reduced && (age<6.75||age>8.25),age,w,age>8.25?'left':'right',age<5.45?out:1-uwaisIn*.98);
   const playerIn=ease((age-10.4)/3.2),playerX=px+(690-px)*playerIn;
   if(age<13.65)person(c,'wira',playerX,py+(486-py)*playerIn,!reduced && (age<6.1||age>10.4),age,w,age>10.4?'left':start.x>destination?'left':'right',1-playerIn*.98);
   c.setTransform(1,0,0,1,0,0);
   if(age>RESCUE_FLIGHT_TIME-.65){c.save();c.globalAlpha=ease((age-(RESCUE_FLIGHT_TIME-.65))/.65);R(c,0,0,width,height,'#283d40');c.restore();}
 } else {
   // Layered perspective fly-through: hills, roads and plantations converge on the horizon.
   const u=clamp((age-RESCUE_FLIGHT_TIME)/(RESCUE_DURATION-RESCUE_FLIGHT_TIME));
   c.setTransform(1,0,0,1,0,0);c.imageSmoothingEnabled=false;
   const k=Math.max(.01,Math.min(width/700,height/400));c.save();c.translate((width-700*k)/2,(height-400*k)/2);c.scale(k,k);c.beginPath();c.rect(0,0,700,400);c.clip();
   R(c,0,0,700,400,'#819da2');R(c,0,0,700,115,'#8fb5b6');R(c,0,115,700,65,'#d7b894');
   // Low, stepped clouds sweep across the sky at different speeds.
   for(let i=0;i<9;i++){const xx=((i*139-(reduced?0:age*(4+i%3)*2))%810+810)%810-55,yy=24+(i*23)%105;R(c,xx,yy,65+i%3*10,4,'#c4c5b5');R(c,xx+12,yy-4,38,4,'#e0d0b5');R(c,xx+30,yy+4,48,2,'#a5b5ab');}

   // Distant mountain grows as the helicopter approaches; asymmetric ridges create depth.
   const m=.88+u*.22;c.save();c.translate(400,205);c.scale(m,m);poly(c,[[-230,0],[-170,-39],[-127,-68],[-94,-105],[-62,-123],[-43,-151],[-25,-163],[-8,-151],[14,-142],[49,-101],[91,-76],[130,-49],[204,0]],'#686b69');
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
   // Three-dimensional rice terraces and roofed villages, all placed on the ground plane.
   for(let i=0;i<24;i++){
     const z=((i/24+(reduced?0:(age-RESCUE_FLIGHT_TIME)*.035))%1), yy=227+z*z*174, side=i%2?1:-1;
     const offset=42+z*(92+(i%4)*33), xx=350+side*offset, sc=.15+z*.85;
     c.save();c.translate(Math.round(xx),Math.round(yy));c.scale(sc,sc);
     // Stone shadow, warm front, dark side and a red-tile hip roof.
     poly(c,[[-15,1],[0,-4],[19,0],[4,5]],'#385946');
     poly(c,[[-12,-10],[4,-13],[4,1],[-12,3]],'#c8b390');
     poly(c,[[4,-13],[15,-9],[15,2],[4,1]],'#8e7b65');
     poly(c,[[-16,-10],[-4,-19],[8,-19],[18,-10],[4,-7]],'#763c36');
     poly(c,[[-14,-11],[-4,-17],[7,-17],[14,-11],[4,-9]],'#bd6551');
     R(c,-11,-10,2,2,'#edc5a1');R(c,-7,-8,2,2,'#edc5a1');R(c,-4,-6,4,7,'#493f38');R(c,7,-7,4,4,'#486e6b');
     c.restore();
   }
   // Layered tree crowns and moving foreground pass at different speeds.
   for(let i=0;i<22;i++){
     const z=((i/22+(reduced?0:(age-RESCUE_FLIGHT_TIME)*.052))%1), yy=228+z*z*185, side=i%2?1:-1;
     const xx=350+side*(70+z*(180+(i%3)*45)),sc=.2+z*1.5;
     c.save();c.translate(Math.round(xx),Math.round(yy));c.scale(sc,sc);
     R(c,-1,-9,3,9,'#665746');R(c,-8,-16,16,8,'#315c46');R(c,-6,-20,12,6,'#4e8154');R(c,-4,-21,7,2,'#9fb66e');R(c,2,-16,4,2,'#73a061');c.restore();
   }
   // Atmospheric foreground haze softens the mountains without obscuring pixel edges.
   c.save();c.globalAlpha=.17;R(c,0,207,700,8,'#e7cfaa');R(c,0,215,700,3,'#b9bba6');c.restore();
   // Aircraft stays fixed-size in frame while the terrain streams below it.
   const flyIn=ease((age-RESCUE_FLIGHT_TIME)/2.5);
   helicopter(c,255+flyIn*37,270+(reduced?0:Math.sin(age*1.9)*2),1.65,age,reduced,0,true,-.025+Math.sin(age*.7)*.012);
   if(age<RESCUE_FLIGHT_TIME+.65){c.save();c.globalAlpha=1-ease((age-RESCUE_FLIGHT_TIME)/.65);R(c,0,0,700,400,'#283d40');c.restore();}
   R(c,0,0,700,20,'#1b2c30');R(c,0,380,700,20,'#1b2c30');text(c,'PENERBANGAN MENUJU RINJANI',350,12,'#f5e3ba',10);
   c.restore();
 }
}
