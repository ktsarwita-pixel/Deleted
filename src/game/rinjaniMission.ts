/** Personal, local helicopter mission. Coordinates are on a 1000 × 560 map. */
export const RINJANI_LAKE={x:190,y:355};
export const RINJANI_FIRES=[{x:650,y:312},{x:750,y:250},{x:850,y:330}] as const;
export interface RinjaniMission { x:number;y:number;water:number;fires:number[];action:'refill'|'spray'|null;actionAge:number;target:number;complete:boolean;facing?:1|-1; }
export const newRinjaniMission=():RinjaniMission=>({x:425,y:410,water:0,fires:[100,100,100],action:null,actionAge:0,target:-1,complete:false,facing:1});
export function restoreRinjaniMission(data:unknown):RinjaniMission|null {
 if(!data||typeof data!=='object')return null;const d=data as Partial<RinjaniMission>;
 if(!Number.isFinite(d.x)||!Number.isFinite(d.y)||!Array.isArray(d.fires)||d.fires.length!==3||d.fires.some(v=>!Number.isFinite(v)))return null;
 const clamp=(n:number,a:number,b:number)=>Math.max(a,Math.min(b,n));
 const fires=d.fires.map(n=>clamp(n,0,100));
 return {x:clamp(d.x!,65,935),y:clamp(d.y!,120,470),water:clamp(Number(d.water)||0,0,100),fires,action:null,actionAge:0,target:-1,complete:fires.every(n=>n<=0),facing:d.facing===-1?-1:1};
}
export function missionTarget(m:RinjaniMission):number {let best=-1,dist=105;RINJANI_FIRES.forEach((f,i)=>{const d=Math.hypot(m.x-f.x,m.y+52-f.y);if(m.fires[i]>0&&f.y>=m.y+18&&d<dist){best=i;dist=d;}});return best;}
export function nearRinjaniLake(m:RinjaniMission):boolean {return ((m.x-RINJANI_LAKE.x)/105)**2+((m.y+55-RINJANI_LAKE.y)/38)**2<1;}
export function missionAction(m:RinjaniMission):boolean {
 if(m.complete||m.action)return false;
 if(nearRinjaniLake(m)&&m.water<100){m.action='refill';m.actionAge=0;return true;}
 const target=missionTarget(m);if(target>=0&&m.water>0){m.action='spray';m.actionAge=0;m.target=target;return true;}return false;
}
export function stepRinjaniMission(m:RinjaniMission,dt:number,dx:number,dy:number) {
 dt=Math.max(0,Math.min(dt,1));if(m.complete)return;
 if(m.action){
  const used=Math.min(dt,3-m.actionAge);m.actionAge+=used;
  if(m.action==='refill')m.water=Math.min(100,m.water+used*100/3);
  else {const amount=Math.min(m.water,used*100/3);m.water-=amount;m.fires[m.target]=Math.max(0,m.fires[m.target]-amount*.5);}
  if(m.actionAge>=3-1e-6||m.action==='spray'&&(m.water<=.001||m.fires[m.target]<=.001)){m.action=null;m.actionAge=0;m.target=-1;}
  if(m.fires.every(v=>v<=.001)){m.fires=m.fires.map(()=>0);m.complete=true;m.action=null;}return;
 }
 const len=Math.hypot(dx,dy);if(len){if(Math.abs(dx)>.1)m.facing=dx<0?-1:1;const v=Math.min(1,len)*165*dt;m.x=Math.max(65,Math.min(935,m.x+dx/len*v));m.y=Math.max(120,Math.min(470,m.y+dy/len*v));}
}
