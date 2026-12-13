import { RINJANI_FIRES, RINJANI_LAKE } from '../game/rinjaniMission';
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
function helicopter(c:CanvasRenderingContext2D,x:number,y:number,scale:number,t:number,reduced:boolean,door=0,crew=false,bank=0,w?:GameWorld) {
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
 c.save();c.translate(-103,-24);c.rotate(reduced?0:t*14);
 R(c,-1,-10,2,20,'#d6dbca');R(c,-9,-1,18,2,'#eee3ca');R(c,-2,-2,4,4,'#344642');c.restore();
 if(!reduced){c.save();c.globalAlpha=.14;R(c,-114,-34,22,20,'#dce8d5');c.restore();}
 const spin=reduced?0:Math.sin(t*18);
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
 // Sliding cabin door, including recessed interior when open.
 R(c,-28,-31,37,30,'#5a2c2b');R(c,-26,-29,33,26,door>.1?'#263d3c':'#b64235');
 if(door>.1){
   R(c,-24,-27,28,18,'#293a3b');R(c,-22,-26,5,16,'#50645f');R(c,-16,-17,18,2,'#82918a');R(c,-22,-4,25,2,'#d3b496');
   R(c,-28,-30,Math.round(door*15),27,'#c84b3b');R(c,-26,-28,Math.max(1,Math.round(door*15)-4),10,'#5b9296');
 } else {
   R(c,-25,-29,30,14,'#2a515a');R(c,-23,-27,26,10,'#7cb7b2');R(c,-21,-26,12,2,'#d2e8d7');R(c,-17,-19,15,1,'#a0d1c8');
   if(crew&&w){c.save();c.beginPath();c.rect(-23,-27,26,10);c.clip();const passenger=getFrame({who:'wira',avatar:w.avatar,dir:'right',pose:'stand',frame:0,blink:false,holding:false,newShoes:w.player.hasNewShoes,flutter:0,breath:0,mouth:false,glance:0,sway:0});c.drawImage(passenger,-29,-37,40,53.333);c.restore();}
   R(c,-25,-15,30,1,'#eac9a3');R(c,-25,-29,1,25,'#f08e72');
   R(c,-24,-9,27,4,'#f0dfc7');R(c,-14,-12,5,10,'#f0dfc7');
   R(c,-27,-32,1,29,'#f3a183');R(c,5,-31,1,28,'#722d29');R(c,-22,-3,24,1,'#e27458');
 }
 // Sliding rail, rubber seals, handle, step and individual fasteners.
 R(c,-30,-33,39,2,'#f5b895');R(c,-29,-32,37,1,'#693631');
 R(c,-30,-3,37,2,'#632e2c');R(c,-28,-2,33,1,'#e58b69');
 R(c,7,-33,3,31,'#db8c6e');R(c,1,-13,4,2,'#f4e4bc');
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
 const span=reduced?89:82+Math.round(Math.abs(spin)*27);
 if(!reduced){c.save();c.globalAlpha=.22;R(c,-span,-50,span*2,6,'#dfe8d3');R(c,-span+15,-52,span*2-30,2,'#eef0d7');c.restore();}
 R(c,-6,-53,3,4,'#393e39');R(c,-17,-50,21,2,'#b7b8a4');R(c,-13,-51,13,2,'#374441');
 R(c,-span,-48,span-9,2,'#3b4948');R(c,0,-48,span,2,'#dfdfc8');R(c,-span+7,-49,Math.max(4,span-20),1,'#eee9d3');R(c,13,-49,Math.max(4,span-22),1,'#687875');
 c.restore();
}
function person(c:CanvasRenderingContext2D,who:'uwais'|'wira',x:number,y:number,walking:boolean,age:number,w:GameWorld,dir:'left'|'right',portal=0) {
 const frame=getFrame({who,avatar:who==='wira'?w.avatar:undefined,dir,pose:walking?'walk':'stand',frame:walking?Math.floor(age*9)%8:0,blink:false,holding:false,newShoes:who==='wira'&&w.player.hasNewShoes,flutter:0,breath:0,mouth:false,glance:0,sway:0});
 c.save();
 // Doorway mask tightens only as the actor steps over the sill; the sprite is
 // never shrunk or faded, so head and body retain their normal world size.
 if(portal>0){const margin=(1-clamp(portal))*110;c.beginPath();c.rect(601-margin,405-margin,67+2*margin,66+2*margin);c.clip();}
 if(portal<.2){c.save();c.globalAlpha=.24*(1-portal*5);R(c,x-13,y-3,27,5,'#263e39');c.restore();}
 c.drawImage(frame,Math.round(x-36),Math.round(y-90),72,96);c.restore();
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
   helicopter(c,hx,hy,1.8,age,reduced,door,age>=14.4,depart*.035,w);
   // Walk to the doorway, step onto the skid, then pass behind its frame.
   // Reversing the same trajectory gives Uwais a grounded exit.
   const out=ease((age-5.05)/1.7), uwaisIn=ease((age-8.25)/2.35);
   const drawBoard=(who:'uwais'|'wira',fromX:number,fromY:number,amount:number,dir:'left'|'right')=>{
     const walk=ease(amount/.72),step=ease((amount-.72)/.28);
     const x=fromX+(625-fromX)*walk,y=fromY+18*Math.sin(walk*Math.PI)+(464-fromY)*step;
     if(amount<.998)person(c,who,x,y,!reduced && (amount>0.01),age,w,dir,step);
   };
   if(age>=5.05 && age<10.65){
     if(age<6.75)drawBoard('uwais',785,482,1-out,'right');
     else if(age<=8.25)person(c,'uwais',785,482,false,age,w,'right');
     else drawBoard('uwais',785,482,uwaisIn,'left');
   }
   const playerIn=ease((age-10.7)/2.9);
   if(age<10.7)person(c,'wira',px,py,!reduced&&age<6.1,age,w,age>=6.1?'left':start.x>destination?'left':'right');
   else if(age<13.65)drawBoard('wira',px,py,playerIn,'left');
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


/** Playable aerial firefighting view. Screen coordinates and action targets use the same map. */
export function renderRinjaniMission(c:CanvasRenderingContext2D,w:GameWorld,v:Viewport) {
 const m=w.rinjaniMission;if(!m)return;const t=w.time;
 c.setTransform(1,0,0,1,0,0);c.imageSmoothingEnabled=false;R(c,0,0,v.width,v.height,'#30463e');
 const k=Math.max(.01,Math.min(v.width/1000,v.height/560));c.save();c.translate((v.width-1000*k)/2,(v.height-560*k)/2);c.scale(k,k);c.beginPath();c.rect(0,0,1000,560);c.clip();
 R(c,0,0,1000,560,'#86aaa0');R(c,0,162,1000,398,'#74926d');
 poly(c,[[0,245],[108,170],[230,198],[360,155],[460,210],[570,177],[680,220],[790,155],[1000,220],[1000,560],[0,560]],'#607f66');
 // Broad, stepped highland cloud banks.
 for(let i=0;i<6;i++){const x=50+i*165,y=45+(i%3)*26;R(c,x,y,95,5,'#bdd0b7');R(c,x+16,y-5,53,5,'#d5ddc1');R(c,x+40,y+5,44,2,'#9dbca8');}
 // Main Rinjani massif with terraced forest, grounded on the landscape.
 poly(c,[[430,450],[490,350],[530,286],[586,246],[630,184],[670,166],[722,97],[760,136],[790,127],[826,171],[872,199],[913,261],[980,343],[1000,450],[1000,560],[430,560]],'#445d4e');
 poly(c,[[485,433],[565,284],[621,225],[666,171],[722,97],[738,142],[701,196],[680,256],[625,316],[590,410]],'#8b806b');
 poly(c,[[722,97],[760,136],[790,127],[826,171],[872,199],[913,261],[980,343],[1000,460],[900,420],[837,305],[788,266],[752,196]],'#667566');
 poly(c,[[715,139],[739,143],[763,163],[783,195],[811,230],[839,270],[865,320],[819,292],[776,251],[752,211],[729,198]],'#a29477');
 for(let i=0;i<115;i++){const x=480+(i*97)%500,y=248+(i*53)%235;R(c,x,y,8+i%4*3,4,i%3?'#57765a':'#91a477');R(c,x+3,y-4,5,4,i%3?'#476a50':'#a4b885');}
 // Layered tree crowns and uneven highland terraces.
 for(let i=0;i<44;i++){const x=465+(i*83)%515,y=321+(i*59)%112;R(c,x,y-12,3,12,'#655b44');R(c,x-6,y-17,15,8,'#345b45');R(c,x-4,y-20,11,5,'#5f855b');R(c,x-2,y-21,6,2,'#9bb67a');}
 for(let i=0;i<18;i++){const x=510+(i*71)%430,y=226+(i*37)%140;R(c,x,y,12+i%3*4,2,i%2?'#b09f82':'#667564');}
 // The lake is the one refill location; banks and animated highlights identify it.
 poly(c,[[30,348],[66,300],[145,282],[244,286],[305,310],[333,355],[305,402],[248,425],[138,430],[66,408]],'#324e49');
 poly(c,[[39,350],[78,307],[145,295],[241,298],[292,317],[318,356],[290,393],[238,411],[144,416],[76,399]],'#528e8e');
 poly(c,[[55,351],[83,319],[150,308],[239,311],[277,328],[303,355],[275,382],[233,395],[149,401],[85,387]],'#70b2ad');
 for(let i=0;i<13;i++){const x=73+(i*37+(w.reducedMotion?0:t*9))%205,y=326+(i*23)%65;R(c,x,y,15+i%3*7,2,i%2?'#a7d2c1':'#d2e4c6');}
 // Shore reeds and dark stones anchor the lake in the terrain.
 for(let i=0;i<12;i++){const x=65+i*19,y=404+(i%3)*4;R(c,x,y,2,8,'#4b6e4c');R(c,x+3,y+2,2,5,'#91a86d');}
 // Forest floor and dotted paths provide scale without obstructing targets.
 poly(c,[[0,455],[123,427],[257,450],[369,421],[495,448],[587,422],[670,455],[1000,455],[1000,560],[0,560]],'#67815a');
 for(let i=0;i<50;i++){const x=(i*113)%1000,y=451+(i*41)%100;R(c,x,y,15+i%3*5,3,i%2?'#91a977':'#4d7254');}
 RINJANI_FIRES.forEach((f,i)=>{if(m.fires[i]<=0)return;const flame=w.reducedMotion?0:Math.floor(t*6+i)%4;
  c.save();c.globalAlpha=.27;R(c,f.x-37,f.y+5,74,8,'#713e31');c.restore();
  for(let j=0;j<5;j++){const x=f.x-28+j*13,y=f.y-(j%2)*6;R(c,x,y-17-flame,9,22+flame,'#c84e31');R(c,x+3,y-11-flame,4,15+flame,'#f5ba55');}
  for(let j=0;j<3;j++){const rise=w.reducedMotion?j*15:(t*13+j*18)%60;c.save();c.globalAlpha=.55*(1-rise/85);R(c,f.x-10+j*7+rise*.12,f.y-36-rise,15,10,'#6a7269');c.restore();}
  R(c,f.x-25,f.y+15,50,5,'#433a31');R(c,f.x-24,f.y+16,48*m.fires[i]/100,3,'#f0a553');
 });
 // Water is released below an open belly hatch; refill intake reaches the lake.
 if(m.action==='spray'){poly(c,[[m.x-12,m.y+6],[m.x+4,m.y+6],[m.x+23,m.y+63],[m.x-31,m.y+63]],'#82c4cc');for(let j=0;j<12;j++){const yy=(j*11+(w.reducedMotion?0:t*75))%55;R(c,m.x-13+(j*17)%27,m.y+8+yy,3,7,j%2?'#dbf4dc':'#b0e1e2');}}
 if(m.action==='refill'){R(c,m.x-5,m.y+8,3,51,'#365e63');R(c,m.x-7,m.y+54,7,9,'#d6e1c5');for(let i=0;i<4;i++)R(c,m.x-24+i*12,m.y+63+(i%2)*3,10,2,'#e0eee0');}
 c.save();c.globalAlpha=.25;R(c,m.x-49,m.y+35,112,9,'#243d31');c.restore();
 helicopter(c,m.x,m.y,.82,t,w.reducedMotion,0,true,0,w);
 if(m.action==='spray'){R(c,m.x-13,m.y+5,17,3,'#293b3b');R(c,m.x-13,m.y+8,16,3,'#d8b79a');}
 text(c,'DANAU · ISI AIR',RINJANI_LAKE.x,457,'#f6efd0',12);text(c,'GUNUNG RINJANI',747,75,'#f6efd0',12);
 c.restore();
}
