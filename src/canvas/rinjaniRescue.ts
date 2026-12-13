import { crashPose, crashPoint, CRASH_AIRCRAFT_SCALE, CRASH_IMPACT_TIME, CRASH_GROUND_Y } from '../game/rinjaniCrash';
import { RINJANI_FIRES, RINJANI_LAKE } from '../game/rinjaniMission';
import { R, poly, text, getBackground } from './backgrounds';
import { drawCharacter, getFrame } from './sprites';
import { renderLombok } from './lombokHarbor';
import type { GameWorld, Viewport } from '../game/model';

export const RESCUE_DIALOGUE_TIME=7;
export const RESCUE_FLIGHT_TIME=19;
export const RESCUE_DURATION=37;
export const DREAM_BLACK_START=11;
export const DREAM_BLACK_END=15;
export const DREAM_DURATION=19;
const clamp=(v:number)=>Math.max(0,Math.min(1,v));
const ease=(v:number)=>{v=clamp(v);return v*v*(3-2*v);};

/** Crisp, layered firefighting helicopter. All components share the same aircraft rig. */
function helicopter(c:CanvasRenderingContext2D,x:number,y:number,scale:number,t:number,reduced:boolean,door=0,crew=false,bank=0,w?:GameWorld,cabinActor?:()=>void,rotorStopped=false) {
 const rotorStatic=reduced||rotorStopped;
 c.save();c.translate(Math.round(x),Math.round(y));c.rotate(reduced?0:bank);c.scale(scale,scale);
 // Far skid and supports are behind the hull; near skid is painted last.
 // Far landing gear is offset in depth; the near skid is added over the cabin.
 poly(c,[[-29,1],[-25,-1],[-21,7],[-25,8]],'#354843');poly(c,[[18,0],[22,-2],[26,6],[22,8]],'#354843');
 poly(c,[[-38,7],[-32,5],[48,5],[54,3],[50,8],[-37,10]],'#354e4a');R(c,-32,6,77,1,'#91a9a1');
 // Tapered tail boom, fin and tailplane all attach to the fuselage.
 poly(c,[[-36,-23],[-91,-30],[-99,-40],[-105,-41],[-106,-17],[-42,-7]],'#302d2b');
 poly(c,[[-39,-23],[-93,-29],[-101,-37],[-102,-20],[-42,-11]],'#9f302e');
 poly(c,[[-43,-24],[-93,-30],[-99,-34],[-98,-26],[-42,-18]],'#e4614d');
 poly(c,[[-43,-16],[-100,-23],[-101,-20],[-43,-11]],'#753130');
 R(c,-88,-29,3,10,'#f3d6b6');R(c,-84,-28,2,10,'#fff0d5');
 poly(c,[[-100,-32],[-106,-45],[-100,-47],[-91,-30]],'#4c3030');
 poly(c,[[-100,-33],[-104,-43],[-100,-44],[-94,-30]],'#d14a39');R(c,-105,-45,6,2,'#f1d4ad');
 poly(c,[[-105,-21],[-87,-23],[-81,-21],[-87,-18],[-104,-17]],'#4e3531');R(c,-103,-22,17,2,'#e08a68');
 // Counter-torque rotor spins around a fixed centre instead of flickering blocks.
 R(c,-105,-29,4,12,'#283937');
 c.save();c.translate(-103,-24);c.rotate(rotorStatic?0:t*14);
 R(c,-1,-10,2,20,'#d6dbca');R(c,-9,-1,18,2,'#eee3ca');R(c,-2,-2,4,4,'#344642');c.restore();
 if(!rotorStatic){c.save();c.globalAlpha=.14;R(c,-114,-34,22,20,'#dce8d5');c.restore();}
 const spin=rotorStatic?0:Math.sin(t*18);
 // Aerodynamic cabin: roof, rounded nose, side belly, underside and highlights.
 // Roof and nose bevels create an oblique, dimensional hull silhouette.
 poly(c,[[-45,-23],[-39,-34],[-25,-42],[14,-45],[35,-39],[49,-31],[58,-20],[62,-10],[59,-1],[48,6],[23,10],[-27,9],[-44,3],[-50,-8]],'#303130');
 poly(c,[[-39,-34],[-25,-42],[14,-45],[35,-39],[29,-35],[-26,-36]],'#f07c5e');
 poly(c,[[35,-39],[49,-31],[58,-20],[62,-10],[59,-1],[48,6],[46,0],[54,-8],[51,-19],[43,-28],[29,-35]],'#81352e');
 poly(c,[[-45,-23],[-38,-33],[-27,-40],[13,-42],[34,-37],[48,-29],[56,-19],[59,-8],[54,0],[44,5],[21,8],[-28,7],[-44,1],[-48,-8]],'#3d2929');
 poly(c,[[-43,-23],[-36,-32],[-25,-37],[13,-39],[33,-34],[46,-27],[53,-18],[55,-8],[50,-2],[40,1],[-29,2],[-43,-4]],'#a52f2c');
 poly(c,[[-40,-24],[-34,-32],[-24,-35],[13,-37],[32,-32],[42,-27],[-38,-20]],'#e45a47');
 poly(c,[[-39,-19],[47,-19],[53,-14],[53,-9],[-41,-9]],'#f0dfc7');
 R(c,-39,-9,90,3,'#bfb7a5');R(c,-37,-6,88,5,'#ac332e');R(c,-27,1,65,3,'#762c2b');
 // Faceted belly and cabin framing give the aircraft depth and a readable silhouette.
 poly(c,[[-44,-23],[-37,-34],[-28,-39],[4,-40],[4,-37],[-28,-34],[-36,-29],[-39,-20]],'#f17f63');
 poly(c,[[9,-39],[30,-35],[45,-28],[53,-19],[55,-11],[49,-14],[40,-24],[27,-31],[9,-34]],'#d76b51');
 poly(c,[[-42,-17],[-39,-10],[49,-10],[53,-15],[53,-8],[-41,-7]],'#faf0d8');
 R(c,-35,-7,9,1,'#f9dbb3');R(c,14,-7,25,1,'#f9dbb3');
 // Structural contours, access panels and rescue livery, integrated with the hull.
 poly(c,[[-43,-6],[-29,3],[39,3],[49,-2],[43,6],[-28,8],[-43,2]],'#682b2a');
 R(c,-36,-3,75,2,'#ee8263');R(c,-32,1,59,1,'#f4bd94');
 R(c,-39,-20,3,13,'#f0a180');R(c,-36,-22,2,6,'#ffad82');
 R(c,-42,-8,2,5,'#792a28');R(c,-38,-8,2,5,'#d87555');
 R(c,41,-14,9,1,'#faf0d6');R(c,44,-6,7,2,'#e4815c');
 for(let i=0;i<6;i++){R(c,-80+i*6,-24,4,1,'#f58a65');R(c,-78+i*6,-14,3,1,'#71332f');}
 R(c,-70,-20,2,4,'#f4d7b5');R(c,-67,-20,1,4,'#72342e');
 // Rivets, intake louvers, roof housing, emergency beacon.
 R(c,-30,-40,43,4,'#513434');R(c,-24,-42,30,3,'#aa4339');R(c,-19,-44,19,2,'#70403a');
 for(let i=0;i<5;i++)R(c,-24+i*4,-41,2,1,'#d89a78');
 for(let i=0;i<7;i++)R(c,-36+i*12,-5,2,1,'#f2b495');
 R(c,-28,-39,15,3,'#302e2e');for(let i=0;i<5;i++)R(c,-27+i*3,-39,1,2,'#9c8675');R(c,-3,-41,15,3,'#333636');R(c,-2,-40,12,1,'#c4b6a0');
 R(c,9,-42,5,3,'#623234');R(c,10,-44,3,2,Math.floor(t*2)%2||reduced?'#ffc46b':'#bc5745');
 // The whole glazed door slides along its rails. The opening and the actor
 // behind it are clipped by the fixed cabin aperture, not by screen coordinates.
 R(c,-29,-32,39,30,'#552e2c');R(c,-27,-30,34,26,'#263c3b');
 R(c,-25,-28,30,20,'#304a49');R(c,-24,-27,6,17,'#526a60');
 R(c,-17,-18,19,2,'#81958a');R(c,-22,-6,25,3,'#6e7b6d');R(c,-25,-3,31,2,'#d7b997');
 if(cabinActor){c.save();c.beginPath();c.rect(-26,-30,33,27);c.clip();cabinActor();c.restore();}
 c.save();c.beginPath();c.rect(-45,-32,52,30);c.clip();
 const slide=Math.round(clamp(door)*33),panelX=-26-slide;
 R(c,panelX,-30,33,27,'#9e3931');R(c,panelX+1,-29,31,25,'#d35340');
 R(c,panelX+2,-28,29,14,'#294c51');R(c,panelX+4,-26,25,10,'#78b2ad');
 if(crew&&w&&door<.08){c.save();c.beginPath();c.rect(panelX+4,-26,25,10);c.clip();const passenger=getFrame({who:'wira',avatar:w.avatar,dir:'right',pose:'stand',frame:0,blink:false,holding:false,newShoes:w.player.hasNewShoes,flutter:0,breath:0,mouth:false,glance:0,sway:0});c.drawImage(passenger,panelX-2,-37,40,53.333);c.restore();}
 R(c,panelX+5,-25,12,2,'#d5e7d5');R(c,panelX+3,-14,27,1,'#f4c5a5');
 R(c,panelX+2,-10,29,4,'#f3e1c8');R(c,panelX+12,-13,5,10,'#f3e1c8');
 R(c,panelX+1,-29,1,25,'#ff9d7b');R(c,panelX+31,-29,2,25,'#73312d');
 R(c,panelX+25,-13,4,2,'#f8dfb7');R(c,panelX+2,-4,28,1,'#f18c69');c.restore();
 // Sliding rail, rubber seals, handle, step and individual fasteners.
 R(c,-30,-33,39,2,'#f5b895');R(c,-29,-32,37,1,'#693631');
 R(c,-30,-3,37,2,'#632e2c');R(c,-28,-2,33,1,'#e58b69');
 R(c,7,-33,3,31,'#db8c6e');
 R(c,-32,-28,2,2,'#f6c2a0');R(c,-32,-23,2,2,'#f6c2a0');R(c,-32,-18,2,2,'#f6c2a0');
 for(let i=0;i<6;i++)R(c,-24+i*5,-5,1,1,'#ffd9b3');
 R(c,-23,4,26,2,'#3c4b46');R(c,-20,4,21,1,'#d5c7a8');
 // A small rescue registration and high-visibility markings on the boom.
 R(c,-75,-25,3,4,'#fae8cb');R(c,-71,-24,3,4,'#fae8cb');R(c,-67,-24,3,3,'#fae8cb');
 R(c,-59,-22,8,1,'#f9d8bc');R(c,-56,-23,2,3,'#f9d8bc');
 // Cockpit, windscreen glazing, person at controls and nose searchlight.
 poly(c,[[13,-34],[30,-30],[44,-22],[48,-16],[13,-16]],'#294750');
 poly(c,[[16,-32],[29,-28],[40,-22],[42,-19],[16,-19]],'#72afb0');
 R(c,18,-30,9,2,'#d0e6d1');R(c,31,-24,7,1,'#b6ded2');
 if(crew&&w){c.save();c.beginPath();c.moveTo(16,-32);c.lineTo(29,-28);c.lineTo(42,-19);c.lineTo(16,-19);c.closePath();c.clip();const pilot=getFrame({who:'uwais',dir:'right',pose:'stand',frame:0,blink:false,holding:false,newShoes:false,flutter:0,breath:0,mouth:false,glance:0,sway:0});c.drawImage(pilot,3,-40,40,53.333);c.restore();}
 R(c,39,-15,11,1,'#fbe5c0');R(c,-38,-7,4,1,'#ffdfb1');R(c,35,-7,4,1,'#ffdfb1');
 // Glazing dividers and mirrored sky edge, leaving the pilot visible.
 poly(c,[[15,-33],[29,-30],[43,-22],[45,-19],[39,-22],[28,-28],[15,-30]],'#a7d3c9');
 R(c,18,-29,1,11,'#ddf0dc');R(c,18,-18,22,1,'#4b7878');R(c,29,-27,1,6,'#b0dcd0');
 R(c,14,-17,32,2,'#efc6a6');R(c,13,-34,2,19,'#e7a079');R(c,47,-10,5,3,'#fbe9a6');R(c,44,-11,2,1,'#fff4c9');
 // Near skid, braces, anti-slip ribs and defined ground-contact edge.
 R(c,-27,0,4,11,'#344342');R(c,27,0,4,11,'#344342');R(c,-29,1,5,2,'#d5c4ac');R(c,26,1,5,2,'#d5c4ac');
 R(c,-34,6,5,3,'#303d3b');R(c,31,6,5,3,'#303d3b');R(c,-20,7,1,3,'#d8c6aa');R(c,21,7,1,3,'#d8c6aa');
 R(c,-43,10,94,4,'#222e30');R(c,-44,8,7,4,'#c9c5ac');R(c,43,8,9,4,'#c9c5ac');R(c,-36,10,76,1,'#a7aaa0');
 // Rotor hub and translucent multi-blade disk: varying foreshortening, not resizing the aircraft.
 R(c,-11,-46,5,8,'#4b514c');R(c,-14,-49,12,4,'#273536');R(c,-11,-50,6,2,'#aaa99a');
 const span=rotorStatic?89:82+Math.round(Math.abs(spin)*27);
 if(!rotorStatic){c.save();c.globalAlpha=.22;R(c,-span,-50,span*2,6,'#dfe8d3');R(c,-span+15,-52,span*2-30,2,'#eef0d7');c.restore();}
 R(c,-6,-53,3,4,'#393e39');R(c,-17,-50,21,2,'#b7b8a4');R(c,-13,-51,13,2,'#374441');
 R(c,-span,-48,span-9,2,'#3b4948');R(c,0,-48,span,2,'#dfdfc8');R(c,-span+7,-49,Math.max(4,span-20),1,'#eee9d3');R(c,13,-49,Math.max(4,span-22),1,'#687875');
 c.restore();
}
function person(c:CanvasRenderingContext2D,who:'uwais'|'wira',x:number,y:number,walking:boolean,age:number,w:GameWorld,dir:'left'|'right',depth=0) {
 const frame=getFrame({who,avatar:who==='wira'?w.avatar:undefined,dir,pose:walking?'walk':'stand',frame:walking?Math.floor(age*9)%8:0,blink:false,holding:false,newShoes:who==='wira'&&w.player.hasNewShoes,flutter:0,breath:0,mouth:false,glance:0,sway:0});
 const size=1-ease(depth)*.35;
 c.drawImage(frame,Math.round(x-36*size),Math.round(y-96*size),72*size,96*size);
}

export function renderRinjaniRescue(c:CanvasRenderingContext2D,w:GameWorld,v:Viewport) {
 const age=w.rinjaniRescueAge??0, reduced=w.reducedMotion, width=v.width,height=v.height;
 if(age<RESCUE_FLIGHT_TIME){
   const approach=ease(age/5.2), start=w.rinjaniRescueStart??{x:600,y:470};
   const walkingIn=ease((age-.5)/5.6), destination=865;
   const px=start.x+(destination-start.x)*walkingIn,py=start.y+(482-start.y)*walkingIn;
   // The camera frames the street; both actors are explicitly layered around the door.
   const cityWorld={...w,cinematicHidePlayer:true,rinjaniAnnouncementOpen:false};
   const cameraMove=ease((age-15)/4);
   const cityView={...v,x:735+cameraMove*55,y:458-cameraMove*42,scale:Math.max(.1,Math.min(width/850,height/550))*(1+cameraMove*.08)};
   renderLombok(c,cityWorld,cityView);
   c.setTransform(cityView.scale,0,0,cityView.scale,Math.round(width/2-cityView.x*cityView.scale),Math.round(height/2-cityView.y*cityView.scale));
   const lift=ease((age-15)/2), depart=ease((age-16.2)/2.8), altitude=(1-approach)*235+lift*195;
   const hx=650-(1-ease(age/4))*120+depart*185, hy=472-altitude;
   const door=ease((age-4.9)/.5)*(1-ease((age-14.2)/.8));
   // A detached, widening shadow cannot float with the skids.
   c.save();c.globalAlpha=.27*(1-clamp(altitude/300)*.65);R(c,hx-82,489,165,8,'#253b39');R(c,hx-60,485,123,4,'#2f4641');c.restore();
   if(!reduced && age<15.6){
     const strength=clamp(1-altitude/120);
     for(let i=0;i<18;i++){const phase=(age*.75+i/18)%1,side=i%2?1:-1;const xx=hx+side*(35+phase*115),yy=486-(i%4)*3-phase*14;c.save();c.globalAlpha=strength*(1-phase)*.35;R(c,xx,yy,5+(i%3)*4,2,i%2?'#e1d7b6':'#9aab97');c.restore();}
   }
   // Work out both characters before drawing the aircraft, then composite the
   // doorway part inside the cabin and the remaining body in front of the hull.
   type BoardingActor={who:'uwais'|'wira';x:number;y:number;moving:boolean;dir:'left'|'right';depth:number};
   const actors:BoardingActor[]=[];
   const board=(who:'uwais'|'wira',fromX:number,fromY:number,amount:number,dir:'left'|'right')=>{
     const walk=ease(amount/.67),step=ease((amount-.67)/.33);
     if(amount<.998)actors.push({who,x:fromX+(627-fromX)*walk,y:fromY-12*ease((amount-.54)/.2)-5*step,moving:!reduced&&amount>0.01,dir,depth:step});
   };
   const out=ease((age-5.05)/1.7),uwaisIn=ease((age-8.25)/2.35);
   if(age>=5.05&&age<10.65){
     if(age<6.75)board('uwais',785,482,1-out,'right');
     else if(age<=8.25)actors.push({who:'uwais',x:785,y:482,moving:false,dir:'right',depth:0});
     else board('uwais',785,482,uwaisIn,'left');
   }
   const playerIn=ease((age-10.7)/2.9);
   if(age<10.7)actors.push({who:'wira',x:px,y:py,moving:!reduced&&age<6.1,dir:age>=6.1?'left':start.x>destination?'left':'right',depth:0});
   else if(age<13.65)board('wira',px,py,playerIn,'left');
   const paint=(a:BoardingActor)=>person(c,a.who,a.x,a.y,a.moving,age,w,a.dir,a.depth);
   helicopter(c,hx,hy,1.8,age,reduced,door,age>=14.4,depart*.035,w,()=>{
     c.save();c.scale(1/1.8,1/1.8);c.translate(-hx,-hy);
     for(const actor of actors)if(actor.depth>0)paint(actor);c.restore();
   });
   for(const actor of actors){
     c.save();
     if(actor.depth>0){
       // The hull hides body parts outside the doorway; the aperture itself
       // was already painted inside the cabin behind the door and frame.
       c.beginPath();c.rect(-5000,-5000,10000,10000);c.rect(hx-48*1.8,hy-42*1.8,108*1.8,56*1.8);c.clip('evenodd');
       c.globalAlpha=1-ease(actor.depth);
     } else {c.save();c.globalAlpha=.2;R(c,actor.x-13,actor.y-3,27,5,'#263e39');c.restore();}
     paint(actor);c.restore();
   }
   c.setTransform(1,0,0,1,0,0);
   // Discreet cinema mattes frame the action without covering dialogue controls.
   const matte=Math.min(14,Math.round(height*.025));
   R(c,0,0,width,matte,'#172923');R(c,0,height-matte,width,matte,'#172923');
   if(age>RESCUE_FLIGHT_TIME-.65){c.save();c.globalAlpha=ease((age-(RESCUE_FLIGHT_TIME-.65))/.65);R(c,0,0,width,height,'#283d40');c.restore();}
 } else {
   // A consistent side view: the aircraft faces the direction of travel while
   // distant ridges drift slowly and the nearer fields move past more quickly.
   const u=clamp((age-RESCUE_FLIGHT_TIME)/(RESCUE_DURATION-RESCUE_FLIGHT_TIME));
   c.setTransform(1,0,0,1,0,0);c.imageSmoothingEnabled=false;
   // Extend the world beyond the cinematic frame on tall screens, not black bars.
   R(c,0,0,width,height,'#91b8b7');R(c,0,height*.66,width,height*.34,'#718f60');
   const k=Math.max(.01,Math.min(width/700,height/400));c.save();c.translate((width-700*k)/2,(height-400*k)/2);c.scale(k,k);c.beginPath();c.rect(0,0,700,400);c.clip();
   R(c,0,0,700,400,'#91b8b7');R(c,0,120,700,105,'#ddc7a4');
   const travel=reduced?0:age-RESCUE_FLIGHT_TIME;
   for(let i=0;i<8;i++){const xx=((i*137-travel*(4+i%3))%850+850)%850-70, yy=48+(i*29)%90;R(c,xx,yy,68,5,'#dce2ce');R(c,xx+14,yy-5,34,5,'#f0e5cc');R(c,xx+28,yy+5,52,3,'#c7d2bd');}
   // Rinjani: an asymmetric volcanic massif with a caldera rim, broken ridges,
   // tree-covered lower slopes and smoke from the forest fire, not an eruption.
   const mx=505-u*82, ms=.72+u*.30;
   c.save();c.translate(mx,258);c.scale(ms,ms);
   const ridge=[[-365,50],[-307,17],[-260,-1],[-215,-30],[-178,-44],[-145,-75],[-121,-88],[-100,-119],[-77,-133],[-62,-157],[-44,-170],[-26,-193],[-12,-185],[0,-174],[20,-179],[35,-164],[55,-155],[75,-131],[101,-110],[130,-83],[170,-62],[209,-34],[255,-13],[325,50]] as [number,number][];
   poly(c,ridge,'#465d55');
   c.save();c.beginPath();c.moveTo(ridge[0][0],ridge[0][1]);for(const p of ridge.slice(1))c.lineTo(p[0],p[1]);c.closePath();c.clip();
   poly(c,[[-320,50],[-214,-20],[-155,-56],[-104,-109],[-61,-158],[-26,-193],[-12,-182],[-36,-139],[-47,-94],[-91,-35],[-128,50]],'#778074');
   poly(c,[[-118,50],[-84,-25],[-59,-82],[-35,-133],[-26,-180],[-10,-164],[11,-151],[31,-121],[59,-101],[87,-68],[139,-33],[225,50]],'#8a7a66');
   poly(c,[[4,-171],[32,-166],[53,-151],[77,-126],[109,-104],[131,-82],[173,-60],[229,-22],[290,50],[182,50],[117,-24],[68,-59],[29,-112]],'#66736b');
   poly(c,[[-35,-146],[-19,-167],[-5,-150],[3,-121],[25,-90],[45,-62],[79,-35],[115,22],[82,50],[35,11],[7,-24],[-9,-66]],'#a28b71');
   // Eroded ravines are tapered shapes rather than random floating marks.
   poly(c,[[-24,-159],[-32,-112],[-46,-80],[-57,-34],[-90,12],[-61,-12],[-37,-41],[-20,-95]],'#615f57');
   poly(c,[[15,-144],[32,-121],[45,-94],[77,-68],[96,-37],[69,-55],[39,-72],[22,-103]],'#665e56');
   poly(c,[[-157,39],[-119,3],[-92,-49],[-79,-73],[-90,-31],[-112,10]],'#a8a08b');
   // Stepped rock strata follow the slopes and stay inside the mountain silhouette.
   for(let i=0;i<52;i++){const y=-156+i*3.8, spread=18+(y+160)*1.18;const x=-25+((i*73)%Math.max(1,Math.floor(spread*2)))-spread;R(c,Math.round(x),Math.round(y),6+(i%5)*4,2,i%3===0?'#b4a38a':i%3===1?'#6b6c60':'#928b77');}
   poly(c,[[-360,50],[-272,3],[-219,-10],[-167,-27],[-111,-12],[-58,11],[12,5],[74,-12],[127,-6],[189,-24],[247,-2],[325,30],[325,65],[-360,65]],'#59745b');
   for(let i=0;i<130;i++){const x=-325+(i*47)%640,y=-42+(i*29)%95;const col=i%3===0?'#77916c':i%3===1?'#3d624f':'#668363';R(c,x,y,8+i%3*4,3,col);R(c,x+3,y-3,4+i%3,4,col);R(c,x+4,y-4,3,2,'#92aa7f');}
   // Patches of darker highland forest track the rising flanks.
   for(let i=0;i<45;i++){const x=-230+(i*31)%455,y=-42-(i*11)%38;R(c,x,y,5,3,'#536d59');R(c,x+1,y-3,3,3,'#71886a');}
   c.restore();
   // Recessed caldera rim and illuminated rock ledges.
   poly(c,[[-52,-166],[-26,-194],[-13,-187],[1,-178],[20,-181],[36,-164],[20,-166],[4,-171],[-10,-170],[-24,-180],[-36,-165]],'#343f3b');
   poly(c,[[-35,-166],[-24,-178],[-10,-169],[3,-169],[18,-173],[28,-164],[8,-161],[-11,-159]],'#9c9885');
   R(c,-15,-163,22,3,'#6f9087');R(c,-11,-163,13,1,'#bad0bd');
   for(let i=0;i<5;i++){const phase=reduced?0:(age*3+i*7)%12;const x=85+i*16,y=-60+i%2*9;R(c,x,y,5,6,'#b65332');R(c,x+1,y-3-phase%3,3,5,'#efb15b');}
   for(let i=0;i<7;i++){const rise=(i*11+(reduced?0:age*3))%67;const x=118+(i%3)*7+rise*.25,y=-72-rise;c.save();c.globalAlpha=.54*(1-rise/95);R(c,x,y,14+i%3*4,9,'#777d76');R(c,x+3,y-3,10,4,'#9b9c8d');c.restore();}
   c.restore();
   // Solid overlapping silhouettes conceal the mountain's lower edge.
   poly(c,[[0,218],[80,201],[170,218],[250,199],[345,220],[430,198],[520,211],[620,197],[700,213],[700,400],[0,400]],'#718a71');
   poly(c,[[0,250],[90,225],[185,238],[280,218],[370,239],[472,220],[570,238],[700,217],[700,400],[0,400]],'#5b7c5f');
   poly(c,[[0,286],[100,263],[230,267],[340,245],[450,260],[565,244],[700,267],[700,400],[0,400]],'#7b995f');
   R(c,0,300,700,100,'#809d67');
   for(let row=0;row<5;row++){const y=280+row*23;R(c,0,y,700,3,row%2?'#557956':'#b3b878');R(c,0,y+4,700,1,'#9cb77a');}
   // Groups of traditional tile-roof homes sit behind the fields at varied depths.
   const homes=[{x:20,y:284,s:1},{x:92,y:286,s:.72},{x:266,y:289,s:.86},{x:343,y:286,s:1},{x:396,y:288,s:.64},{x:606,y:286,s:.92},{x:678,y:290,s:.7}];
   for(let loop=-1;loop<=1;loop++)for(let i=0;i<homes.length;i++){
     const h=homes[i],x=h.x+loop*800-(travel*12)%800,y=h.y;
     if(x < -100 || x > 800)continue;
     c.save();c.translate(Math.round(x),y);c.scale(h.s,h.s);
     // Masonry, shaded side wall, deep tiled roof and small veranda.
     R(c,-5,1,76,3,'#426448');R(c,0,-18,57,19,'#c4a983');
     poly(c,[[57,-18],[67,-22],[67,-3],[57,1]],'#9a856c');
     R(c,1,-18,56,4,'#e5cfaa');R(c,1,-3,56,2,'#9d866b');
     for(let j=0;j<5;j++){R(c,2+(j%2)*4,-13+j*2,51,1,j%2?'#b69a76':'#ceb693');}
     R(c,8,-15,11,10,'#514b3e');R(c,9,-14,9,8,'#648882');R(c,13,-14,1,8,'#ddc49a');R(c,9,-10,9,1,'#ddc49a');
     R(c,39,-15,11,10,'#514b3e');R(c,40,-14,9,8,'#648882');R(c,44,-14,1,8,'#ddc49a');R(c,40,-10,9,1,'#ddc49a');
     R(c,24,-15,9,15,'#544536');R(c,26,-13,5,13,'#836749');R(c,29,-8,1,1,'#e7c890');
     poly(c,[[-6,-18],[8,-33],[48,-33],[65,-19],[70,-19],[53,-36],[5,-36],[-9,-19]],'#553b32');
     poly(c,[[-4,-20],[9,-32],[48,-32],[62,-20]],i%3===0?'#965042':'#ad6250');
     for(let row=0;row<4;row++){const yy=-30+row*3;R(c,9-row*2,yy,39+row*4,1,'#d99370');for(let j=0;j<5;j++)R(c,11+j*8-(row%2)*3,yy,1,3,'#7d4539');}
     R(c,-5,-20,70,2,'#553b32');R(c,-1,-18,2,18,'#715440');R(c,56,-18,2,19,'#715440');
     R(c,-5,0,70,2,'#e5cf9e');R(c,0,2,59,2,'#7c755e');c.restore();
   }
   // Perspective terrace edges converge behind the aircraft; alternating
   // field planes and nearer shadows create depth without stretching sprites.
   poly(c,[[0,318],[210,292],[299,292],[148,340],[0,350]],'#759861');
   poly(c,[[700,318],[527,293],[461,293],[575,340],[700,350]],'#668c5c');
   for(let i=0;i<4;i++){
     const y=307+i*15;poly(c,[[0,y+9],[280,y-9],[290,y-8],[0,y+12]],i%2?'#95aa71':'#507b59');
     poly(c,[[700,y+7],[491,y-8],[480,y-8],[700,y+10]],i%2?'#91a773':'#507857');
   }
   // Palms and roadside foliage retain the same pixel-art visual language as Lombok.
   for(let i=0;i<14;i++){const x=((i*93-travel*22)%1300+1300)%1300-80,y=320+(i%3)*18;R(c,x-2,y-29,5,29,'#755b45');R(c,x-1,y-27,2,25,'#b08a5b');poly(c,[[x,y-30],[x-16,y-39],[x-24,y-35],[x-13,y-34],[x-2,y-28]],'#315d45');poly(c,[[x,y-30],[x+12,y-42],[x+22,y-39],[x+14,y-36],[x+4,y-28]],'#3c7049');R(c,x-5,y-36,12,4,'#638e53');}
   R(c,0,368,700,12,'#57785a');for(let i=0;i<24;i++){const x=((i*47-travel*35)%800+800)%800;R(c,x,369,18,3,i%2?'#92aa69':'#436b4d');}
   // A light atmospheric band separates distant landscape from the aircraft.
   c.save();c.globalAlpha=.13;R(c,0,217,700,24,'#f4dfb7');c.restore();
   // The whole aircraft travels toward the mountain; engine/rotor motion is independent.
   const flyIn=ease((age-RESCUE_FLIGHT_TIME)/3);
   helicopter(c,205+flyIn*58+u*34,254+(reduced?0:Math.sin(age*1.4)*1.5),1.35,age,reduced,0,true,.015,w);
   if(age<RESCUE_FLIGHT_TIME+.65){c.save();c.globalAlpha=1-ease((age-RESCUE_FLIGHT_TIME)/.65);R(c,0,0,700,400,'#283d40');c.restore();}
   R(c,0,0,700,20,'#1b2c30');R(c,0,380,700,20,'#1b2c30');text(c,'PENERBANGAN MENUJU RINJANI',350,12,'#f5e3ba',10);
   c.restore();
 }
}


let cachedRinjaniLandscape:HTMLCanvasElement|null=null;
function paintRinjaniLandscape(c:CanvasRenderingContext2D) {
 // Warm tropical atmosphere and parallax cloud banks.
 R(c,0,0,1000,560,'#8bb8b2');R(c,0,100,1000,72,'#aac8b3');R(c,0,158,1000,48,'#d2c9a6');
 for(let i=0;i<9;i++){const x=((i*151-0)%1250+1250)%1250-120,y=25+i%4*26;
  R(c,x,y,105,7,'#c5d8c5');R(c,x+15,y-5,64,5,'#e0e2cd');R(c,x+30,y-9,29,4,'#edf0d9');R(c,x+31,y+7,76,3,'#a9c8b9');}
 // Distant overlapping volcanic ridges, with atmospheric edges.
 poly(c,[[0,218],[68,185],[116,178],[176,196],[231,174],[280,186],[344,159],[387,173],[441,201],[515,181],[571,196],[639,162],[696,192],[754,177],[811,196],[889,169],[1000,203],[1000,350],[0,350]],'#759995');
 poly(c,[[0,252],[80,211],[146,214],[219,192],[296,220],[372,185],[431,212],[492,196],[559,220],[625,197],[681,220],[754,194],[830,221],[912,199],[1000,219],[1000,385],[0,385]],'#607f76');
 for(let i=0;i<55;i++){const x=(i*97)%1000,y=220+(i*37)%56;R(c,x,y,15+i%4*4,2,i%2?'#7c9c89':'#8eab94');}
 // The volcano is one contiguous silhouette. Faceted ridges and gullies converge
 // on an uneven crater, with terraces and forest clipped to the slopes.
 const mountain:[[number,number],...[number,number][]]=[[392,469],[449,416],[493,351],[532,308],[558,265],[596,238],[620,200],[649,181],[674,145],[701,133],[719,102],[737,114],[750,129],[778,125],[803,146],[828,164],[849,194],[882,213],[910,250],[936,285],[978,322],[1000,351],[1000,530],[392,530]];
 poly(c,mountain,'#364f48');c.save();c.beginPath();c.moveTo(...mountain[0]);for(const pt of mountain.slice(1))c.lineTo(...pt);c.closePath();c.clip();
 poly(c,[[394,469],[493,351],[558,265],[620,200],[674,145],[719,102],[725,129],[704,167],[679,202],[655,241],[619,290],[586,358],[552,447],[510,520]],'#7e8270');
 poly(c,[[510,510],[580,370],[618,290],[665,227],[695,173],[719,117],[737,114],[750,132],[778,125],[791,153],[822,189],[848,228],[888,272],[935,326],[1000,375],[1000,530]],'#747866');
 poly(c,[[715,132],[735,139],[762,160],[782,201],[804,225],[823,255],[864,295],[895,359],[850,329],[810,303],[773,264],[747,223],[730,189]],'#a29277');
 poly(c,[[720,130],[706,178],[695,212],[674,246],[665,284],[634,326],[614,375],[638,359],[667,320],[687,274],[708,231],[725,175]],'#555e54');
 poly(c,[[772,152],[790,166],[802,187],[822,204],[838,227],[857,252],[844,245],[821,231],[802,205],[785,192]],'#525e54');
 poly(c,[[880,320],[855,305],[823,274],[802,247],[817,280],[844,311],[869,345]],'#4f6257');
 for(let i=0;i<150;i++){const x=424+(i*79)%580,y=145+(i*47)%345;R(c,x,y,5+i%5*3,2,i%3===0?'#b7a287':i%3===1?'#66766a':'#92917d');}
 // Interlocking bands of highland woodland, not scattered symbols on empty rock.
 for(let row=0;row<4;row++)for(let i=0;i<38;i++){
  const x=390+i*19+(row%2)*9,y=345+row*28+((i*13+row*7)%15),h=12+(i*7+row*3)%12;
  R(c,x+7,y-h+8,3,h-6,'#554e3c');poly(c,[[x,y-h+11],[x+5,y-h+4],[x+8,y-h],[x+13,y-h+5],[x+17,y-h+12],[x+13,y-h+17],[x+5,y-h+17]],i%3===0?'#355d4a':i%3===1?'#456b50':'#517451');
  R(c,x+4,y-h+3,8,3,'#78956a');R(c,x+1,y-h+9,5,3,'#668961');R(c,x+10,y-h+12,5,3,'#294f40');
 }
 c.restore();
 // Recessed summit crater and the small lake within its rim.
 poly(c,[[682,148],[701,132],[719,102],[735,111],[750,128],[777,125],[796,143],[776,141],[758,137],[738,139],[720,128],[705,146]],'#354b47');
 poly(c,[[701,142],[719,119],[731,128],[741,132],[757,132],[772,133],[783,140],[763,147],[737,147],[719,140]],'#a29980');
 poly(c,[[720,139],[738,138],[752,140],[764,139],[774,142],[756,146],[737,145]],'#689b93');R(c,738,141,19,2,'#c0d2b9');
 // Continuous foothills fill the valley between the water and the massif.
 poly(c,[[0,320],[58,288],[116,277],[176,294],[239,270],[300,292],[351,279],[402,299],[464,276],[530,297],[581,280],[644,304],[695,293],[752,311],[818,296],[889,314],[941,299],[1000,310],[1000,500],[0,500]],'#5a7962');
 for(let row=0;row<3;row++)for(let i=0;i<54;i++){const x=(i*127+row*53)%1010-5,y=294+row*24+(i*37+row*11)%21,h=11+(i*7+row*5)%8;R(c,x+6,y-8,3,10,'#5a5941');R(c,x,y-h,13+i%4,8,i%3?'#476c52':'#688866');R(c,x+3,y-h-3,8,4,'#8aa67a');}
 // Foreground wooded banks wrap around a deeply inset lake.
 poly(c,[[0,338],[56,316],[109,302],[161,300],[235,302],[298,317],[343,351],[365,389],[396,403],[440,399],[494,418],[551,408],[602,427],[652,411],[697,429],[747,415],[800,431],[857,413],[911,430],[957,418],[1000,432],[1000,560],[0,560]],'#506f50');
 poly(c,[[18,359],[46,321],[94,300],[149,291],[233,294],[288,307],[329,333],[346,360],[332,393],[302,416],[254,432],[145,438],[87,426],[48,406]],'#344e44');
 poly(c,[[29,359],[55,329],[99,309],[151,301],[230,303],[282,316],[316,337],[332,359],[320,387],[294,405],[250,420],[146,427],[93,416],[56,399]],'#8f9b72');
 poly(c,[[38,358],[63,332],[101,318],[151,311],[228,313],[278,324],[307,342],[319,359],[307,380],[284,395],[248,408],[148,415],[98,407],[65,391]],'#3c7776');
 poly(c,[[48,357],[70,337],[107,325],[154,319],[227,321],[273,331],[297,346],[306,360],[296,375],[275,386],[246,397],[150,404],[101,398],[73,386]],'#559998');
 poly(c,[[63,356],[83,341],[112,332],[155,327],[224,329],[267,338],[285,349],[292,361],[281,374],[260,384],[220,390],[151,397],[106,390],[82,381]],'#6eb4ac');
 c.save();c.beginPath();c.moveTo(48,357);for(const p of [[70,337],[107,325],[154,319],[227,321],[273,331],[297,346],[306,360],[296,375],[275,386],[246,397],[150,404],[101,398],[73,386]])c.lineTo(p[0],p[1]);c.closePath();c.clip();
 for(let i=0;i<28;i++){const x=55+(i*47+0)%245,y=333+(i*31)%60;R(c,x,y,6+(i%4)*6,2,i%3?'#a8d8c1':'#d4ead0');R(c,x+5,y+3,9,1,'#77c4b6');}c.restore();
 // Individual boulders, shore grasses and a few fallen logs give the shore scale.
 for(let i=0;i<20;i++){const x=42+(i*19)%295,y=409+(i*7)%13;R(c,x,y,12,4,'#65745c');R(c,x+2,y-2,8,3,'#c4bea0');R(c,x+1,y+3,13,2,'#344f42');}
 for(let i=0;i<23;i++){const x=20+(i*31)%350,y=426+(i*17)%23;R(c,x,y-7,2,9,'#385f45');R(c,x+3,y-11,2,12,'#75945e');R(c,x+6,y-5,2,7,'#a6b879');}
 // Layered lowland canopy and anchored foreground details.
 poly(c,[[0,468],[70,447],[130,460],[200,449],[275,464],[348,443],[405,458],[475,442],[540,458],[613,444],[680,457],[755,441],[830,456],[906,442],[1000,458],[1000,560],[0,560]],'#52764e');
 poly(c,[[0,500],[85,478],[169,491],[247,474],[320,493],[400,473],[480,492],[567,476],[648,493],[728,475],[818,493],[910,476],[1000,487],[1000,560],[0,560]],'#6d8b57');
 for(let i=0;i<85;i++){const x=(i*67)%1000,y=466+(i*37)%90;R(c,x,y,9+i%4*4,2,i%3?'#8ca570':'#3f6a4b');R(c,x+4,y-3,2,3,'#aec18b');}
 for(let i=0;i<15;i++){const x=i*76-15,y=482+(i%3)*12;R(c,x+12,y-25,5,27,'#685d42');R(c,x+13,y-23,2,23,'#af8d63');poly(c,[[x,y-23],[x+4,y-33],[x+12,y-38],[x+20,y-34],[x+27,y-24],[x+23,y-15],[x+4,y-15]],i%2?'#3d6b4d':'#315d47');R(c,x+5,y-32,12,4,'#76965e');R(c,x+1,y-23,9,4,'#5f8857');}
}
function rinjaniLandscape(c:CanvasRenderingContext2D) {
 if(typeof document==='undefined'){paintRinjaniLandscape(c);return;}
 if(!cachedRinjaniLandscape){const canvas=document.createElement('canvas');canvas.width=1000;canvas.height=560;const ctx=canvas.getContext('2d');if(!ctx){paintRinjaniLandscape(c);return;}ctx.imageSmoothingEnabled=false;paintRinjaniLandscape(ctx);cachedRinjaniLandscape=canvas;}
 c.drawImage(cachedRinjaniLandscape,0,0);
}

/** Side-on mountain rescue, rendered in the same crisp pixel language as Lombok. */
export function renderRinjaniMission(c:CanvasRenderingContext2D,w:GameWorld,v:Viewport) {
 const m=w.rinjaniMission;if(!m)return;
 const t=w.time, still=w.reducedMotion, anim=still?0:t;
 c.setTransform(1,0,0,1,0,0);c.imageSmoothingEnabled=false;R(c,0,0,v.width,v.height,'#243e3d');
 const k=Math.max(.01,Math.min(v.width/1000,v.height/560));c.save();c.translate((v.width-1000*k)/2,(v.height-560*k)/2);c.scale(k,k);c.beginPath();c.rect(0,0,1000,560);c.clip();
 rinjaniLandscape(c);
 // Small animated surface glints, over the cached lake rather than redrawing terrain.
 if(!still)for(let i=0;i<12;i++){const x=85+(i*41+anim*(4+i%3))%185,y=338+(i*19)%48;R(c,x,y,7+i%3*3,2,'#cce8d2');}
 // Fire burns in the canopy, with animated tongues, embers and rising smoke.
 RINJANI_FIRES.forEach((f,i)=>{const health=m.fires[i];if(health<=0)return;const strength=.55+.45*health/100;
  poly(c,[[f.x-42,f.y+7],[f.x-30,f.y-7],[f.x+18,f.y-10],[f.x+42,f.y+5],[f.x+26,f.y+13],[f.x-24,f.y+13]],'#443f32');
  for(let j=0;j<8;j++){const x=f.x-34+j*9,y=f.y+3-(j%3)*3, flick=still?2:Math.floor((Math.sin(anim*9+j*2+i)*.5+.5)*8),h=(17+(j%3)*5+flick)*strength;
   poly(c,[[x,y],[x+2,y-h*.65],[x+5,y-h],[x+8,y-h*.48],[x+10,y]],'#b53f2d');poly(c,[[x+2,y],[x+4,y-h*.55],[x+6,y-h*.75],[x+8,y]],'#f1853e');R(c,x+4,y-6,3,6,'#ffd16d');}
  for(let j=0;j<8;j++){const rise=still?j*9:(anim*(10+j%3*3)+j*13)%85,x=f.x-10+(j%4)*8+rise*.22,y=f.y-27-rise;c.save();c.globalAlpha=.52*(1-rise/108);R(c,x-7,y,15+j%3*4,9,'#59635d');R(c,x-4,y-4,10+j%2*4,5,'#83877a');c.restore();}
  if(!still)for(let j=0;j<5;j++){const rise=(anim*27+j*21)%60;R(c,f.x-22+(j*13)%48+rise*.15,f.y-15-rise,2,3,'#ffd479');}
  R(c,f.x-28,f.y+18,56,7,'#293f36');R(c,f.x-26,f.y+20,52*health/100,3,'#ef9c51');
 });
 // The actual release footprint matches the targeting calculation; water falls
 // from a visibly opening hatch, fans outward, and splashes at the ground.
 const bob=still?0:Math.sin(anim*3)*1.6, hx=m.x,hy=m.y+bob;
 if(m.action==='spray'){
  const deploy=ease(m.actionAge/.4),target=RINJANI_FIRES[m.target]??{x:hx,y:m.y+52},impact=target.y,impactX=target.x;
  c.save();c.globalAlpha=.5*deploy;poly(c,[[hx-8,hy+8],[hx+7,hy+8],[impactX+25,impact+7],[impactX-27,impact+7]],'#b8e4df');c.restore();
  for(let j=0;j<22;j++){const q=still?(j%8)/8:((anim*1.6+j*.137)%1),spread=3+q*19,x=hx+(impactX-hx)*q+Math.sin(j*17)*spread,y=hy+9+q*(impact-hy-9);R(c,x,y,2+j%2,5+j%4,j%3?'#b9e7e1':'#f0f5d9');}
  for(let j=0;j<8;j++){const p=still?j/8:(anim*1.3+j/8)%1;R(c,impactX-30+p*60,impact+4+(j%3)*2,4+j%3*2,2,'#e5f4de');}
 }
 if(m.action==='refill'){
  const targetLength=Math.max(12,RINJANI_LAKE.y-(hy+16)),length=12+(targetLength-12)*ease(m.actionAge/.7);R(c,hx-3,hy+9,3,length,'#324e50');R(c,hx,hy+9,1,length,'#9eb6a6');R(c,hx-6,hy+length+6,9,7,'#c4ceba');
  if(m.actionAge>=.6)for(let j=0;j<5;j++){const phase=still?j/5:(anim*1.2+j/5)%1;c.save();c.globalAlpha=(1-phase)*.8;R(c,hx-5-phase*20,RINJANI_LAKE.y+phase*3,10+phase*40,2,'#dff1d8');c.restore();}
 }
 // Rotor wash and a gentle hover make the aircraft feel airborne; no floating ground shadow.
 if(!still)for(let i=0;i<7;i++){const q=(anim*.8+i/7)%1;c.save();c.globalAlpha=.18*(1-q);R(c,hx-15-q*52,hy+31+q*10,10+q*30,2,'#dae8cd');R(c,hx+15+q*24,hy+31+q*10,10+q*25,2,'#dae8cd');c.restore();}
 c.save();c.translate(hx,hy);if(m.facing===-1)c.scale(-1,1);helicopter(c,0,0,.88,t,still,0,true,still?0:Math.sin(anim*1.4)*.018,w);c.restore();
 // External belly tank / hatch belongs to the same aircraft rig and opens on action.
 R(c,hx-20,hy+5,39,4,'#443e36');R(c,hx-16,hy+7,30,4,'#b0a78a');R(c,hx-12,hy+10,22,3,'#59645b');
 if(m.action==='spray'){poly(c,[[hx-11,hy+10],[hx-3,hy+10],[hx-8,hy+16],[hx-15,hy+16]],'#354a48');poly(c,[[hx+1,hy+10],[hx+9,hy+10],[hx+13,hy+16],[hx+6,hy+16]],'#354a48');R(c,hx-4,hy+10,8,3,'#d3e7d6');}
 // Discrete map labels sit on grounded signboards, rather than floating captions.
 R(c,93,432,177,19,'#2e4a40');R(c,95,434,173,15,'#456c59');text(c,'DANAU · ISI AIR',RINJANI_LAKE.x,443,'#fff0c8',10);

 c.restore();
}


/** Return flight, accident and waking in the actual Kalimantan house. */
export function renderRinjaniDream(c:CanvasRenderingContext2D,w:GameWorld,v:Viewport) {
 const age=w.rinjaniDreamAge??0,still=w.reducedMotion,width=v.width,height=v.height;
 c.setTransform(1,0,0,1,0,0);c.imageSmoothingEnabled=false;R(c,0,0,width,height,'#000000');
 if(age>=DREAM_BLACK_START&&age<DREAM_BLACK_END)return; // A full four seconds of black.
 if(age>=DREAM_BLACK_END){
   const wake=age-DREAM_BLACK_END;
   // Use the normal house camera by the end, so the sprite does not jump in
   // size or position when control returns to the player.
   const close=Math.max(.01,Math.min(width/500,height/380));
   const fit=Math.min(width/840,height/570),normal=Math.max(width>=600?.65:.72,fit),zoomOut=ease((wake-1.8)/2.1);
   const k=close+(normal-close)*zoomOut,halfW=width/normal/2,halfH=height/normal/2;
   const bound=(n:number,half:number,total:number)=>total<=half*2?total/2:Math.max(half,Math.min(total-half,n));
   const cx=255+(bound(285,halfW,880)-255)*zoomOut,cy=285+(bound(340,halfH,620)-285)*zoomOut;
   c.save();c.translate(width/2-cx*k,height/2-cy*k);c.scale(k,k);
   const background=getBackground('house');c.drawImage(background,-200,0);
   const sit=ease((wake-.35)/1.2),rise=ease((wake-2.1)/1.4);
   const x=181+rise*104,y=300-sit*8+ease((wake-2.85)/.65)*73;
   // Identical 72×96 world sprite and foot anchor to ordinary gameplay;
   // the real quilt and footboard occlude the lower body while getting up.
   const walking=wake>2.1&&wake<3.5&&!still;
   drawCharacter(c,x,y,{who:'wira',avatar:w.avatar,dir:'down',pose:walking?'walk':'stand',frame:walking?Math.floor(wake*8)%8:0,blink:false,holding:false,newShoes:w.player.hasNewShoes,flutter:0,breath:0,mouth:false,glance:0,sway:0});
   c.drawImage(background,345,254,96,92,145,254,96,92);
   c.drawImage(background,337,343,112,28,137,343,112,28);
   c.restore();
   c.save();c.globalAlpha=1-ease(wake/1.25);R(c,0,0,width,height,'#000000');c.restore();return;
 }
 const k=Math.max(.01,Math.min(width/700,height/400));c.save();c.translate((width-700*k)/2,(height-400*k)/2);c.scale(k,k);c.beginPath();c.rect(0,0,700,400);c.clip();
 const pose=crashPose(age,still),ground=CRASH_GROUND_Y;
 // Terrain drifts beneath the returning aircraft, then settles at impact.
 const travel=still?0:Math.min(age,CRASH_IMPACT_TIME)*12;
 R(c,0,0,700,400,'#9bc0ba');R(c,0,93,700,53,'#b5ccba');R(c,0,146,700,52,'#d7caa7');
 for(let i=0;i<8;i++){const x=((i*131+travel*(.35+i%3*.1))%850)-70,y=34+(i*27)%100;R(c,x,y,80,5,'#c5d9c8');R(c,x+18,y-5,43,5,'#e8e9d2');R(c,x+32,y-8,25,3,'#f2edda');R(c,x+40,y+5,45,2,'#a5c5b6');}
 poly(c,[[0,261],[71,235],[142,245],[218,209],[289,236],[358,203],[432,228],[500,191],[566,218],[633,197],[700,223],[700,400],[0,400]],'#789488');
 poly(c,[[0,293],[90,257],[173,273],[251,239],[334,272],[412,236],[491,260],[571,239],[648,254],[700,244],[700,400],[0,400]],'#62816c');
 poly(c,[[0,329],[75,307],[148,320],[235,295],[320,316],[399,293],[488,313],[566,293],[644,310],[700,296],[700,400],[0,400]],'#557b59');
 // Forest layers and tiled farm roofs, painted behind the aircraft and ground.
 for(let i=0;i<48;i++){const x=((i*59+travel*1.1)%790)-45,y=308+(i*17)%36;R(c,x+6,y-5,3,9,'#665a43');R(c,x,y-13,15+i%3*3,9,i%2?'#416b4b':'#6b9060');R(c,x+4,y-16,8,5,i%2?'#638a5a':'#a1b57e');}
 for(let i=0;i<5;i++){const x=((i*162+travel*.8)%850)-60,y=340+(i%2)*5;R(c,x-3,y,46,3,'#425e46');R(c,x,y-13,34,13,'#c9ab82');R(c,x+23,y-11,7,11,'#654c3c');R(c,x+6,y-10,8,6,'#6b8e87');poly(c,[[x-5,y-13],[x+6,y-23],[x+29,y-23],[x+40,y-13]],'#804b3d');R(c,x+5,y-21,24,2,'#d69570');R(c,x-4,y-14,42,2,'#5b4133');}
 poly(c,[[0,366],[90,350],[170,360],[250,345],[335,361],[427,347],[520,360],[603,346],[700,354],[700,400],[0,400]],'#779563');
 // Continuous level landing surface, visible beneath every skid on impact.
 R(c,0,ground,700,13,'#708a5c');R(c,0,ground+12,700,19,'#496f51');
 for(let i=0;i<60;i++){const x=((i*73+travel*1.6)%760)-30,y=ground+1+(i*11)%10;R(c,x,y,5+(i%4)*4,1,i%2?'#a3b87e':'#4d7654');}
 for(let i=0;i<18;i++){const x=((i*97+travel*1.6)%760)-30;R(c,x,ground-3,2,4,'#b9c28b');R(c,x+4,ground-2,2,3,'#527551');}
 // A growing shadow stays on the ground; it never follows the aircraft through the sky.
 const altitude=Math.max(0,ground-(pose.y+20));c.save();c.globalAlpha=.28*(1-Math.min(1,altitude/240)*.65);R(c,pose.x-52,ground-2,104,4,'#2f4d3c');R(c,pose.x-38,ground-4,75,3,'#38573f');c.restore();
 if(age>=3){
   // Smoke is emitted from previous aircraft positions, not glued to an arbitrary
   // screen offset, so it trails behind the falling/tilting engine naturally.
   for(let i=0;i<18;i++){
     const lag=still?i*.055:((age*.7+i*.067)%1)*1.6,then=Math.max(3,age-lag),previous=crashPose(then,still),source=crashPoint(previous.x,previous.y,previous.bank,-6,-42),rise=lag*35;
     c.save();c.globalAlpha=.57*ease((age-3)/.35)*(1-Math.min(1,lag/1.7));const x=source.x+lag*17+(i%3)*3,y=source.y-rise;R(c,x-7,y,12+i%3*4,8+i%2*3,'#59625b');R(c,x-4,y-4,9+i%3*3,5,'#8a8e7f');c.restore();
   }
 }
 // Impact dust is behind the wreck; foreground dust and sparks are painted later.
 if(pose.crashed){const q=clamp(pose.impact/.85);for(let i=0;i<9;i++){const side=i%2?1:-1,x=pose.x+side*(18+q*(20+i*4)),y=ground-2-q*(7+i%3*5);c.save();c.globalAlpha=.48*(1-q);R(c,x,y,12+i%3*5,6,'#b9aa82');R(c,x+3,y-4,9,4,'#ddc7a1');c.restore();}}
 c.save();c.translate(pose.x,pose.y);c.scale(-1,1);helicopter(c,0,0,CRASH_AIRCRAFT_SCALE,age,still,0,true,pose.bank,w,undefined,pose.crashed);c.restore();
 if(age>=3){
   const source=crashPoint(pose.x,pose.y,pose.bank,-6,-42);
   for(let i=0;i<6;i++){const x=source.x-13+i*5,y=source.y+3-(i%2)*3,h=9+(still?3:Math.floor((Math.sin(age*11+i*2)+1)*4));poly(c,[[x,y],[x+2,y-h*.6],[x+4,y-h],[x+6,y-h*.45],[x+9,y]],'#ae3d2b');poly(c,[[x+2,y],[x+4,y-h*.6],[x+7,y]],'#f9b85c');R(c,x+3,y-4,2,4,'#ffe096');}
   if(!still)for(let i=0;i<7;i++){const q=(age*31+i*17)%65;R(c,source.x+q*.7+(i%2)*4,source.y-q*.35,2,2,'#ffd27a');}
 }
 if(pose.crashed){
   const q=clamp(pose.impact/.85);
   for(let i=0;i<11;i++){const side=i%2?1:-1,x=pose.x+side*(10+q*(22+i*4)),y=ground-1-q*(3+i%4*3);c.save();c.globalAlpha=.7*(1-q);R(c,x,y,9+i%3*4,5,'#c1ad83');R(c,x+2,y-3,7,3,'#e1c99b');c.restore();}
   if(!still&&pose.impact<.5)for(let i=0;i<8;i++){const u=pose.impact/.5,x=pose.x-18-i*5-u*(12+i*4),y=ground-3-Math.sin(u*Math.PI)*(5+i*2);R(c,x,y,3,2,'#ffcc71');}
 }
 R(c,0,0,700,19,'#1a2c2c');R(c,0,382,700,18,'#1a2c2c');
 text(c,age<3?'PULANG KE LOMBOK':age<CRASH_IMPACT_TIME?'DARURAT · HELIKOPTER TERBAKAR':'',350,11,'#f4e5bd',9);
 c.restore();
 if(age>=9){c.save();c.globalAlpha=ease((age-9)/2);R(c,0,0,width,height,'#000000');c.restore();}
}
