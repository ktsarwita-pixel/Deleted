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
   if(crew&&w){c.save();c.beginPath();c.rect(-23,-27,26,10);c.clip();const passenger=getFrame({who:'wira',avatar:w.avatar,dir:'right',pose:'stand',frame:0,blink:false,holding:false,newShoes:w.player.hasNewShoes,flutter:0,breath:0,mouth:false,glance:0,sway:0});c.drawImage(passenger,-17,-29,20,27);c.restore();}
   R(c,-25,-15,30,1,'#eac9a3');R(c,-25,-29,1,25,'#f08e72');
   R(c,-24,-9,27,4,'#f0dfc7');R(c,-14,-12,5,10,'#f0dfc7');
 }
 R(c,7,-33,3,31,'#db8c6e');R(c,1,-13,4,2,'#f4e4bc');
 // Cockpit, windscreen glazing, person at controls and nose searchlight.
 poly(c,[[13,-34],[30,-30],[44,-22],[48,-16],[13,-16]],'#294750');
 poly(c,[[16,-32],[29,-28],[40,-22],[42,-19],[16,-19]],'#72afb0');
 R(c,18,-30,9,2,'#d0e6d1');R(c,31,-24,7,1,'#b6ded2');
 if(crew&&w){c.save();c.beginPath();c.moveTo(16,-32);c.lineTo(29,-28);c.lineTo(42,-19);c.lineTo(16,-19);c.closePath();c.clip();const pilot=getFrame({who:'uwais',dir:'right',pose:'stand',frame:0,blink:false,holding:false,newShoes:false,flutter:0,breath:0,mouth:false,glance:0,sway:0});c.drawImage(pilot,18,-31,19,26);c.restore();}
 R(c,39,-15,11,1,'#fbe5c0');R(c,-38,-7,4,1,'#ffdfb1');R(c,35,-7,4,1,'#ffdfb1');
 R(c,13,-34,2,19,'#e7a079');R(c,47,-10,5,3,'#fbe9a6');R(c,44,-11,2,1,'#fff4c9');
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
function person(c:CanvasRenderingContext2D,who:'uwais'|'wira',x:number,y:number,walking:boolean,age:number,w:GameWorld,dir:'left'|'right',alpha=1) {
 const frame=getFrame({who,avatar:who==='wira'?w.avatar:undefined,dir,pose:walking?'walk':'stand',frame:walking?Math.floor(age*9)%8:0,blink:false,holding:false,newShoes:who==='wira'&&w.player.hasNewShoes,flutter:0,breath:0,mouth:false,glance:0,sway:0});
 c.save();c.globalAlpha=clamp(alpha);R(c,x-13,y-3,27,4,'#263e39');c.drawImage(frame,Math.round(x-36),Math.round(y-90),72,96);c.restore();
}

export function renderRinjaniRescue(c:CanvasRenderingContext2D,w:GameWorld,v:Viewport) {
 const age=w.rinjaniRescueAge??0, reduced=w.reducedMotion, width=v.width,height=v.height;
 if(age<RESCUE_FLIGHT_TIME){
   const approach=ease(age/5.2), start=w.rinjaniRescueStart??{x:600,y:470};
   const walkingIn=ease((age-.5)/5.6), destination=865;
   const px=start.x+(destination-start.x)*walkingIn,py=start.y+(482-start.y)*walkingIn;
   // The camera frames the street; both actors are explicitly layered around the door.
   const cityWorld={...w,cinematicHidePlayer:true,rinjaniAnnouncementOpen:false};
   const cityView={...v,x:735,y:458,scale:Math.max(.55,Math.min(width/850,height/550))};
   renderLombok(c,cityWorld,cityView);
   c.setTransform(cityView.scale,0,0,cityView.scale,Math.round(width/2-cityView.x*cityView.scale),Math.round(height/2-cityView.y*cityView.scale));
   const depart=ease((age-15)/4), altitude=(1-approach)*235+depart*195;
   const hx=650+depart*185, hy=472-altitude;
   const door=ease((age-4.9)/.5)*(1-ease((age-14.2)/.8));
   // A detached, widening shadow cannot float with the skids.
   c.save();c.globalAlpha=.27*(1-clamp(altitude/300)*.65);R(c,hx-82,489,165,8,'#253b39');R(c,hx-60,485,123,4,'#2f4641');c.restore();
   if(!reduced && age<15.6){
     const strength=clamp(1-altitude/120);
     for(let i=0;i<18;i++){const phase=(age*.75+i/18)%1,side=i%2?1:-1;const xx=hx+side*(35+phase*115),yy=486-(i%4)*3-phase*14;c.save();c.globalAlpha=strength*(1-phase)*.35;R(c,xx,yy,5+(i%3)*4,2,i%2?'#e1d7b6':'#9aab97');c.restore();}
   }
   helicopter(c,hx,hy,1.8,age,reduced,door,age>=14.4,depart*.025,w);
   // Uwais steps out, invites the player, turns and enters before the player.
   const out=ease((age-5.2)/1.55), uwaisIn=ease((age-8.25)/2.35);
   if(age>=5.05 && age<10.65)person(c,'uwais',625+160*out-160*uwaisIn,482,!reduced && (age<6.75||age>8.25),age,w,age>8.25?'left':'right',age<5.45?out:1-ease((uwaisIn-.82)/.18));
   const playerIn=ease((age-10.7)/2.9),playerX=px+(625-px)*playerIn;
   if(age<13.65)person(c,'wira',playerX,py+(482-py)*playerIn,!reduced && (age<6.1||age>10.7),age,w,age>=6.1?'left':start.x>destination?'left':'right',1-ease((playerIn-.82)/.18));
   c.setTransform(1,0,0,1,0,0);
   if(age>RESCUE_FLIGHT_TIME-.65){c.save();c.globalAlpha=ease((age-(RESCUE_FLIGHT_TIME-.65))/.65);R(c,0,0,width,height,'#283d40');c.restore();}
 } else {
   // A consistent side view: the aircraft faces the direction of travel while
   // distant ridges drift slowly and the nearer fields move past more quickly.
   const u=clamp((age-RESCUE_FLIGHT_TIME)/(RESCUE_DURATION-RESCUE_FLIGHT_TIME));
   c.setTransform(1,0,0,1,0,0);c.imageSmoothingEnabled=false;
   R(c,0,0,width,height,'#203334');
   const k=Math.max(.01,Math.min(width/700,height/400));c.save();c.translate((width-700*k)/2,(height-400*k)/2);c.scale(k,k);c.beginPath();c.rect(0,0,700,400);c.clip();
   R(c,0,0,700,400,'#91b8b7');R(c,0,120,700,105,'#ddc7a4');
   const travel=reduced?0:age-RESCUE_FLIGHT_TIME;
   for(let i=0;i<8;i++){const xx=((i*137-travel*(4+i%3))%850+850)%850-70, yy=48+(i*29)%90;R(c,xx,yy,68,5,'#dce2ce');R(c,xx+14,yy-5,34,5,'#f0e5cc');R(c,xx+28,yy+5,52,3,'#c7d2bd');}
   // The volcanic slopes extend well below the foothills: no sky gap at the base.
   const mx=505-u*88, ms=.70+u*.34;
   c.save();c.translate(mx,258);c.scale(ms,ms);
   poly(c,[[-350,45],[-250,-16],[-190,-50],[-139,-95],[-98,-127],[-58,-175],[-29,-199],[0,-182],[32,-172],[75,-119],[126,-84],[205,-35],[310,45]],'#5c6d67');
   poly(c,[[-255,45],[-177,-39],[-126,-79],[-78,-145],[-29,-199],[-11,-166],[19,-150],[54,-105],[116,-62],[220,45]],'#806c60');
   poly(c,[[-120,45],[-90,-24],[-58,-72],[-29,-163],[-9,-142],[4,-115],[37,-73],[90,-32],[143,45]],'#9a7963');
   for(let i=0;i<32;i++){const yy=-150+i*5, half=20+(yy+165)*1.4;R(c,-half*.8+(i*43)%Math.max(1,half*1.5),yy,11+i%4*5,2,i%3?'#b09073':'#6e675d');}
   poly(c,[[-85,22],[-44,-34],[-20,-114],[-11,-126],[-19,-60],[4,-11],[45,35]],'#876a5b');
   poly(c,[[25,-135],[45,-111],[71,-72],[112,-47],[168,23],[143,12],[95,-31],[62,-46]],'#6d6259');
   for(let i=0;i<18;i++){const yy=-125+i*8,xx=-48+(i%4)*27+(i*13)%16;R(c,xx,yy,2,6+i%3*3,i%2?'#bd9675':'#5f635b');R(c,xx+2,yy+7,7,2,'#ae896c');}
   R(c,-48,-194,49,5,'#4f514c');R(c,-38,-198,28,4,'#d37b48');
   for(let i=0;i<6;i++){const flick=reduced?0:Math.floor((age*5+i*3)%5);R(c,-37+i*6,-202-flick-(i%2)*4,4,7,'#e79854');}
   for(let i=0;i<6;i++){const rise=(i*13+(reduced?0:age*4))%72;R(c,-34+(i%3)*9,-208-rise,17+i%3*5,10,i%2?'#767978':'#97928a');}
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
   // Palms and roadside foliage retain the same pixel-art visual language as Lombok.
   for(let i=0;i<14;i++){const x=((i*93-travel*22)%1300+1300)%1300-80,y=320+(i%3)*18;R(c,x-2,y-29,5,29,'#755b45');R(c,x-1,y-27,2,25,'#b08a5b');poly(c,[[x,y-30],[x-16,y-39],[x-24,y-35],[x-13,y-34],[x-2,y-28]],'#315d45');poly(c,[[x,y-30],[x+12,y-42],[x+22,y-39],[x+14,y-36],[x+4,y-28]],'#3c7049');R(c,x-5,y-36,12,4,'#638e53');}
   R(c,0,368,700,12,'#57785a');for(let i=0;i<24;i++){const x=((i*47-travel*35)%800+800)%800;R(c,x,369,18,3,i%2?'#92aa69':'#436b4d');}
   // The whole aircraft travels toward the mountain; engine/rotor motion is independent.
   const flyIn=ease((age-RESCUE_FLIGHT_TIME)/3);
   helicopter(c,205+flyIn*58+u*34,254+(reduced?0:Math.sin(age*1.4)*1.5),1.35,age,reduced,0,true,.015,w);
   if(age<RESCUE_FLIGHT_TIME+.65){c.save();c.globalAlpha=1-ease((age-RESCUE_FLIGHT_TIME)/.65);R(c,0,0,700,400,'#283d40');c.restore();}
   R(c,0,0,700,20,'#1b2c30');R(c,0,380,700,20,'#1b2c30');text(c,'PENERBANGAN MENUJU RINJANI',350,12,'#f5e3ba',10);
   c.restore();
 }
}
