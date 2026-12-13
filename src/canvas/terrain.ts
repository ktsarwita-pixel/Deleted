// Deterministic, hand-placed pixel clusters. These are baked into terrain layers,
// never painted over characters or changing the walkable world geometry.
type Kind = 'meadow' | 'tropical' | 'sand' | 'stone' | 'asphalt';
const palettes: Record<Kind, [string,string,string,string]> = {
  meadow: ['#526d3f','#718b50','#91a766','#c4be80'],
  tropical: ['#4f7545','#71975a','#91ae70','#e0d294'],
  sand: ['#b49e77','#cbb58d','#eddbb4','#f4e5c5'],
  stone: ['#928a76','#b3a58a','#d7caab','#e6d9ba'],
  asphalt: ['#445253','#596667','#707b77','#99a097'],
};
function random(n:number, salt:number) { const v=Math.sin(n*127.1+salt*311.7)*43758.5453; return v-Math.floor(v); }
function rect(c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,color:string) { c.fillStyle=color; c.fillRect(Math.round(x),Math.round(y),w,h); }
/** Multi-scale irregular texture: low-contrast islands, broken edges and tiny material marks. */
export function textureTerrain(c:CanvasRenderingContext2D,x:number,y:number,width:number,height:number,kind:Kind,seed:number) {
  if(width<=0 || height<=0)return;
  const [dark,mid,light,accent]=palettes[kind];
  c.save();c.beginPath();c.rect(x,y,width,height);c.clip();
  const grass=kind==='meadow'||kind==='tropical';
  // Broad broken patches anchor the small details, rather than uniform noise.
  const clusters=Math.ceil(width*height/(grass?1250:2200));
  for(let i=0;i<clusters;i++) {
    const px=x+random(i,seed)*width,py=y+random(i,seed+1)*height;
    const a=random(i,seed+2), tone=a>.57?light:dark;
    c.globalAlpha=grass?.21:.18;
    const w=grass?12+Math.floor(a*22):10+Math.floor(a*20);
    rect(c,px+3,py,w-6,2,tone);rect(c,px,py+2,w,3,tone);rect(c,px+4,py+5,w-9,2,tone);
    if(grass){rect(c,px+5,py-2,Math.max(3,w-12),2,tone);rect(c,px+8,py+7,Math.max(2,w-16),2,tone);}
  }
  c.globalAlpha=1;
  const details=Math.ceil(width*height/(grass?260:180));
  for(let i=0;i<details;i++) {
    const px=x+random(i,seed+5)*width,py=y+random(i,seed+6)*height,n=random(i,seed+7);
    if(grass){
      // Small layered blades, clover and occasional fallen leaves.
      rect(c,px,py,3+(i%3),1,n>.5?mid:dark);
      if(n>.38){rect(c,px+1,py-2,1,2,light);rect(c,px+4,py-1,1,2,dark);}
      if(n>.91){rect(c,px+2,py-3,2,1,accent);rect(c,px+1,py-2,4,1,accent);}
      if(n<.06){rect(c,px+3,py,4,2,'#b1a071');rect(c,px+4,py,2,1,'#d8c48d');}
    } else if(kind==='sand') {
      rect(c,px,py,1+i%3,1,n>.68?light:n>.25?mid:dark);
      if(n>.96){rect(c,px+2,py-1,4,1,accent);rect(c,px+1,py,6,1,light);rect(c,px+2,py+1,4,1,dark);}
      else if(n<.06){rect(c,px,py,7+i%6,1,light);rect(c,px+3,py+2,5,1,mid);}
    } else {
      rect(c,px,py,1+i%3,1,n>.7?light:n>.25?mid:dark);
      if(n>.94){rect(c,px+1,py-1,3,1,accent);rect(c,px,py,5,1,light);rect(c,px+1,py+1,3,1,dark);}
    }
  }
  c.restore();
}
