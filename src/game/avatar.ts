export interface Avatar { name:string; skin:number; outfit:number; hair:number; style:number }
export const DEFAULT_AVATAR:Avatar={name:'Wira',skin:0,outfit:0,hair:0,style:0};
export const SKINS=[['#e5aa78','#be7d53','#f8d7ad'],['#f2c7a1','#ce9770','#ffe0c1'],['#b97850','#8d5336','#db9d6e'],['#805035','#5d3526','#ac7652']] as const;
export const OUTFITS=[['#bc432e','#872c1d','#df6b4e'],['#427b69','#295447','#76aa8d'],['#526f9f','#364a70','#8ca6cc'],['#b27e3d','#805328','#e3b770'],['#8e5c83','#613f60','#bd8bab']] as const;
export const HAIRS=[['#291f1c','#614538'],['#4c3023','#80573c'],['#181e21','#485459'],['#8b6542','#c29a66']] as const;
export function normalizeAvatar(value:unknown):Avatar {
  const a=value && typeof value==='object'?value as Record<string,unknown>:{};
  const index=(v:unknown,length:number)=>typeof v==='number'&&Number.isInteger(v)&&v>=0&&v<length?v:0;
  return {name:typeof a.name==='string'&&a.name.trim()?a.name.trim().slice(0,16):'Wira',skin:index(a.skin,SKINS.length),outfit:index(a.outfit,OUTFITS.length),hair:index(a.hair,HAIRS.length),style:index(a.style,3)};
}

/** Replace the original protagonist's name without interpreting player input as a replacement pattern. */
export function playerText(text:string,name:string):string { return text.replace(/\bWira\b/g,()=>name); }
