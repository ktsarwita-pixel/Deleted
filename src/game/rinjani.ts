export const RINJANI_MONEY_THRESHOLD = 2_000_000;
export const RINJANI_WARNING = 'Gunung Rinjani telah terbakar! Tolong semua warga segera dievakuasi ke arah kanan!';
/** Reconstruct each resident's walking position at the instant of the alert. */
export function evacuationX(baseX:number, index:number, now:number, alertAge:number, reducedMotion:boolean) {
  const start=Math.max(0,now-alertAge), distance=(start*62+index*29)%152;
  const oldWalk=!reducedMotion && index%3!==1;
  const origin=baseX+(oldWalk ? Math.round((distance<76?distance:152-distance)-38) : 0);
  return origin + Math.max(0,alertAge-Math.min(index%5*.11,.44))*(140+(index%4)*14);
}
