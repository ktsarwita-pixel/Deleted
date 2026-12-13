/** Shared world-space motion for the return-flight crash, in the 700×400 scene. */
export const CRASH_IMPACT_TIME = 8.4;
export const CRASH_GROUND_Y = 369;
export const CRASH_AIRCRAFT_SCALE = 1.28;
const clamp=(v:number)=>Math.max(0,Math.min(1,v));
const ease=(v:number)=>{v=clamp(v);return v*v*(3-2*v);};
export function crashPose(age:number,reduced:boolean) {
 const trouble=ease((age-3)/2),fall=ease((age-5.5)/(CRASH_IMPACT_TIME-5.5));
 const hit=Math.max(0,age-CRASH_IMPACT_TIME),settle=ease(hit/.7);
 const bank=reduced?0:fall*.20+(1-settle)*trouble*Math.sin(age*7)*.025;
 // Furthest lower skid corner after the same rotation and scale as the rig.
 const lowest=CRASH_AIRCRAFT_SCALE*(52*Math.abs(Math.sin(bank))+14*Math.cos(bank));
 const groundCenter=CRASH_GROUND_Y-lowest;
 const bounce=reduced?0:Math.sin(Math.PI*clamp(hit/.7))*5*(1-clamp(hit/.7));
 const x=420-Math.min(age,CRASH_IMPACT_TIME)*11-23*ease(hit/.65);
 const y=178+(groundCenter-178)*fall-bounce+(age<5.5&&!reduced?Math.sin(age*2)*1.5*(1-fall):0);
 return {x,y,bank,ground:CRASH_GROUND_Y,impact:hit,crashed:age>=CRASH_IMPACT_TIME};
}
/** Local aircraft point transformed through the mirrored, tilted flight rig. */
export function crashPoint(x:number,y:number,bank:number,lx:number,ly:number) {
 const cos=Math.cos(bank),sin=Math.sin(bank),s=CRASH_AIRCRAFT_SCALE;
 return {x:x-s*(cos*lx-sin*ly),y:y+s*(sin*lx+cos*ly)};
}
