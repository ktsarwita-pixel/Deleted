import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { BALI_REPAIR_COST, BALI_DONATION_AMOUNT, newBaliDonationState, stepBaliDonations } from '../src/game/baliDonation';
import { GameEngine } from '../src/game/engine';

const sequence = (...values: number[]) => () => values.shift() ?? 0;
test('one half of encounters visit, one donation on arrival only', () => {
  const s = newBaliDonationState();
  assert.equal(stepBaliDonations(s, 3, true, true, sequence(.5)), false);
  assert.equal(s.donor, null);
  stepBaliDonations(s, 8, true, true, sequence(.49, 0, .2));
  assert.ok(s.donor);
  assert.equal(stepBaliDonations(s, 3, true, true), false);
  assert.equal(stepBaliDonations(s, 2, true, true), true);
  assert.equal(stepBaliDonations(s, 1, true, true), false);
  stepBaliDonations(s, 20, true, true);
  assert.equal(s.donor, null);
});
test('no donation while away, closed, or leaving before arrival', () => {
  const s = newBaliDonationState();
  stepBaliDonations(s, 30, true, false, sequence(0));
  assert.equal(s.donor, null);
  stepBaliDonations(s, 3, true, true, sequence(0, 0, 0));
  assert.ok(s.donor);
  assert.equal(stepBaliDonations(s, 10, true, false), false);
  assert.equal(stepBaliDonations(s, 1, true, true), false);
  stepBaliDonations(s, 1, false, true);
  assert.equal(s.donor, null);
});
test('engine pays, checks affordability, spends once, and restores hired state', () => {
  const store = new Map<string,string>();
  Object.assign(globalThis, {
    localStorage: { setItem: (k:string,v:string)=>store.set(k,v), getItem: (k:string)=>store.get(k) ?? null, removeItem:(k:string)=>store.delete(k) },
    window: { matchMedia: ()=>({ matches:false }), location: { search:'?admin' } },
  });
  const game = new GameEngine();
  game.adminVisitBali();
  assert.equal(game.world.scene, 'bali');
  assert.equal(game.hireBaliRoadCrew().ok, false);
  const before=game.world.player.rupiah;
  game.world.baliDonations!.donor={x:858,y:419,fromX:650,age:4.33,paid:false,appearance:0};
  game.update(.1);
  assert.equal(game.world.player.rupiah,before+BALI_DONATION_AMOUNT);
  game.update(.1);
  assert.equal(game.world.player.rupiah,before+BALI_DONATION_AMOUNT);
  assert.equal(game.adminAddMoney(-1), false);
  assert.equal(game.adminAddMoney(BALI_REPAIR_COST), true);
  const total=game.world.player.rupiah;
  assert.equal(game.hireBaliRoadCrew().ok, true);
  assert.equal(game.world.player.rupiah,total-BALI_REPAIR_COST);
  assert.equal(game.hireBaliRoadCrew().ok, false);
  const restored = new GameEngine();
  assert.equal(restored.world.baliCrewHired,true);
  assert.equal(restored.world.player.rupiah,total-BALI_REPAIR_COST);
  (globalThis as unknown as {window:{location:{search:string}}}).window.location.search='';
  assert.equal(game.adminAddMoney(100),false);
});

test('repair waits for five visible seconds, transitions once, and persists', () => {
  const store = new Map<string,string>();
  Object.assign(globalThis, { localStorage: { setItem:(k:string,v:string)=>store.set(k,v), getItem:(k:string)=>store.get(k)??null, removeItem:(k:string)=>store.delete(k) }, window: { matchMedia:()=>({matches:false}), location:{search:'?admin'} } });
  const game = new GameEngine(); game.adminVisitBali();
  game.world.baliCrewHired = true;
  game.view = { x: 100, y: 700, width: 100, height: 100, scale: 1 };
  game.update(6); assert.equal(game.world.baliRepairTransitionAge, null);
  game.view = { x: 750, y: 470, width: 400, height: 300, scale: 1 };
  game.update(4.9); assert.equal(game.world.baliRepairTransitionAge, null);
  game.update(.11); assert.equal(game.world.baliRepairTransitionAge, 0);
  game.update(2.4); assert.equal(game.world.baliRoadRepaired, false);
  game.update(.2); assert.equal(game.world.baliRoadRepaired, true);
  game.update(1.7); assert.equal(game.world.baliRepairTransitionAge, null);
  const restored = new GameEngine(); assert.equal(restored.world.baliRoadRepaired, true);
  restored.update(8); assert.equal(restored.world.baliRepairTransitionAge, null);
});

test('Uwais meets Wira after repairs, completes once and survives reload', () => {
  const store = new Map<string,string>();
  Object.assign(globalThis, { localStorage: { setItem:(k:string,v:string)=>store.set(k,v), getItem:(k:string)=>store.get(k)??null, removeItem:(k:string)=>store.delete(k) }, window: { matchMedia:()=>({matches:false}), location:{search:'?admin'} } });
  const game = new GameEngine(); game.adminVisitBali();
  game.world.baliRoadRepaired = true;
  game.world.baliRepairTransitionAge = 0;
  game.update(4.3); assert.equal(game.world.uwaisScene, null);
  game.update(.1); assert.equal(game.world.uwaisScene, -1);
  assert.equal(game.blocked, true); assert.equal(game.world.dialogue, null);
  game.update(2.4); assert.equal(game.world.uwaisScene, 0);
  assert.equal(game.world.dialogue?.speaker, 'UWAIS');
  assert.ok(game.world.uwaisPosition);
  game.setPanel('map'); assert.equal(game.world.panel, null);
  game.advanceDialogue(); assert.equal(game.world.dialogue?.speaker, 'Wira');
  game.advanceDialogue(); assert.match(game.world.dialogue!.text, /Pulau Lombok/);
  game.advanceDialogue(); game.advanceDialogue();
  assert.equal(game.world.uwaisScene, 4); assert.equal(game.world.dialogue, null);
  game.update(1); assert.equal(game.world.uwaisScene, 5);
  game.update(2.4); assert.equal(game.world.uwaisMet, true);
  const restored = new GameEngine(); restored.update(.1);
  assert.equal(restored.world.uwaisMet, true); assert.equal(restored.world.uwaisScene, null);
  assert.deepEqual(restored.world.uwaisPosition, game.world.uwaisPosition);
});

test('repaired saves encounter Uwais and skipping does not repeat', () => {
  const store = new Map<string,string>();
  Object.assign(globalThis, { localStorage: { setItem:(k:string,v:string)=>store.set(k,v), getItem:(k:string)=>store.get(k)??null, removeItem:(k:string)=>store.delete(k) }, window: { matchMedia:()=>({matches:false}), location:{search:'?admin'} } });
  const game = new GameEngine(); game.adminVisitBali(); game.world.baliRoadRepaired = true;
  game.update(.1); game.skipCutscene(); game.update(.1);
  assert.equal(game.world.uwaisMet, true); assert.equal(game.world.dialogue, null);
  const restored = new GameEngine(); restored.update(.1);
  assert.equal(restored.world.uwaisScene, null);
});

test('Lombok ferry unlocks after Uwais and travels both ways with saved destination', () => {
  const store = new Map<string,string>();
  Object.assign(globalThis, { localStorage: { setItem:(k:string,v:string)=>store.set(k,v), getItem:(k:string)=>store.get(k)??null, removeItem:(k:string)=>store.delete(k) }, window: { matchMedia:()=>({matches:false}), location:{search:'?admin'} } });
  const game = new GameEngine(); game.adminVisitBali();
  game.world.baliRoadRepaired = true;
  assert.equal(game.interactions().some(i=>i.id==='bali_ferry'),false);
  game.world.uwaisMet = true;
  assert.equal(game.interactions().some(i=>i.id==='bali_ferry'),true);
  game.world.player.x=1100; game.world.player.y=200;
  game.interact('bali_ferry'); assert.equal(game.world.modernVoyageAge,0); assert.equal(game.blocked,true);
  game.update(8); assert.equal(game.world.scene,'bali');
  game.update(11.9); assert.equal(game.world.scene,'bali');
  game.update(.1); assert.equal(game.world.scene,'lombok');
  assert.equal(new GameEngine().world.scene,'lombok');
  assert.equal(game.world.lombokCutsceneAge,0); game.skipCutscene(); game.advanceDialogue();
  game.world.player.x=270; game.world.player.y=220; game.interact('lombok_boat'); assert.equal(game.world.modernVoyageReturning,true);
  game.update(19.9); assert.equal(game.world.scene,'lombok'); assert.equal(game.blocked,true);
  game.update(.1); assert.equal(game.world.scene,'bali'); assert.equal(game.blocked,false);
  assert.equal(game.world.uwaisMet,true); assert.equal(new GameEngine().world.scene,'bali');
});

test('older Jakarta saves migrate to Lombok without losing progress', () => {
  const store = new Map<string,string>();
  Object.assign(globalThis, { localStorage: { setItem:(k:string,v:string)=>store.set(k,v), getItem:(k:string)=>store.get(k)??null, removeItem:(k:string)=>store.delete(k) }, window: { matchMedia:()=>({matches:false}), location:{search:'?admin'} } });
  const game = new GameEngine(); game.adminVisitBali(); game.world.uwaisMet=true; game.world.baliRoadRepaired=true;
  game.world.player.x=1100; game.world.player.y=200; game.interact('bali_ferry'); game.skipCutscene();
  const saved=JSON.parse(store.get('karhutla-wira-v3')!); saved.scene='jakarta'; store.set('karhutla-wira-v3',JSON.stringify(saved));
  const restored=new GameEngine(); assert.equal(restored.world.scene,'lombok'); assert.equal(restored.world.uwaisMet,true);
});


test('Lombok first arrival, strawberry harvest, sale and persistence', () => {
  const store=new Map<string,string>();
  Object.assign(globalThis,{localStorage:{setItem:(k:string,v:string)=>store.set(k,v),getItem:(k:string)=>store.get(k)??null,removeItem:(k:string)=>store.delete(k)},window:{matchMedia:()=>({matches:false}),location:{search:'?admin'}}});
  const game=new GameEngine();game.adminVisitBali();game.world.uwaisMet=true;
  game.world.player.x=1100;game.world.player.y=200;game.interact('bali_ferry');game.skipCutscene();
  assert.equal(game.world.lombokCutsceneAge,0);assert.equal(game.blocked,true);
  game.update(15.5);assert.equal(game.world.lombokShopOpened,true);assert.equal(game.world.lombokCutsceneAge,null);
  game.advanceDialogue();game.world.player.x=180;game.world.player.y=625;game.interact('strawberry_0');
  assert.equal(game.world.strawberryInventory,5);assert.equal(game.world.action?.type,'pick_strawberry');assert.equal(game.blocked,true);game.interact('strawberry_0');assert.equal(game.world.strawberryInventory,5);
  game.update(.6);assert.equal(game.world.action?.type,'pick_strawberry');game.update(1.01);assert.equal(game.world.action,null);
  const restored=new GameEngine();assert.equal(restored.world.strawberryInventory,5);assert.deepEqual(restored.world.strawberryPicked,['strawberry_0']);
  const old=game.world.player.rupiah;game.world.player.x=770;game.world.player.y=393;game.interact('lombok_shop');
  assert.equal(game.world.panel,'strawberry_shop');assert.equal(game.world.player.rupiah,old);
  const random=Math.random;
  try { Math.random=()=>0; game.world.strawberryCustomerClock=0; game.update(3); assert.equal(game.world.strawberryCustomers?.length,1); game.update(3.75);
    assert.equal(game.world.player.rupiah,old);assert.equal(game.world.strawberryInventory,5);assert.equal(game.world.strawberryShopStock ?? 0,0);
    assert.equal(game.stockStrawberryShop(),true);assert.equal(game.world.strawberryInventory,0);assert.equal(game.world.strawberryShopStock,5);
    const stocked=new GameEngine();assert.equal(stocked.world.strawberryShopStock,5);assert.equal(stocked.world.strawberryInventory,0);
    game.world.strawberryCustomerClock=0;game.world.strawberryCustomers=[];game.update(3);game.update(3.75);
    assert.equal(game.world.player.rupiah,old+50000);assert.equal(game.world.strawberryShopStock,0);assert.deepEqual(game.world.strawberryPicked,[]);assert.equal(game.world.strawberrySold,5);
    game.world.strawberryShopStock=4;game.world.strawberryCustomerClock=0;game.world.strawberryCustomers=[];game.update(3);game.update(3.75);assert.equal(game.world.strawberryShopStock,4);assert.equal(game.world.player.rupiah,old+50000);
    Math.random=()=>.99;game.world.strawberryCustomers=[];game.world.strawberryCustomerClock=0;game.update(3);assert.equal(game.world.strawberryCustomers?.length,0);
  } finally { Math.random=random; }
  assert.equal(new GameEngine().world.strawberryRevenue,50000);
  game.world.strawberryInventory=5;game.setPanel(null);assert.equal(game.stockStrawberryShop(),false);assert.equal(game.world.strawberryInventory,5);
  const legacy=JSON.parse(store.get('karhutla-wira-v3')!);delete legacy.strawberryShopStock;legacy.strawberryInventory=12;store.set('karhutla-wira-v3',JSON.stringify(legacy));
  const migrated=new GameEngine();assert.equal(migrated.world.strawberryShopStock,12);assert.equal(migrated.world.strawberryInventory,0);
  assert.equal(new GameEngine().world.lombokShopOpened,true);
});

test('shopper buys once inside, exits and disappears after walking away', () => {
  const game=new GameEngine(), w=game.world;
  w.scene='lombok';w.lombokShopOpened=true;w.lombokCutsceneAge=null;w.dialogue=null;w.panel=null;w.strawberryShopStock=10;w.strawberryCustomerClock=0;
  w.strawberryCustomers=[{age:0,quantity:5,sold:false,checked:false,variant:0,side:-1}];
  const old=w.player.rupiah, random=Math.random;
  try { Math.random=()=>.99;
    game.update(3);assert.equal(w.player.rupiah,old);assert.equal(w.strawberryShopStock,10);
    game.update(.75);assert.equal(w.player.rupiah,old+50000);assert.equal(w.strawberryShopStock,5);assert.equal(w.strawberryCustomers![0].sold,true);
    game.update(1.1);assert.equal(w.player.rupiah,old+50000);assert.equal(w.strawberryCustomers!.length,1);
    game.update(2.4);assert.equal(w.strawberryCustomers!.length,0);assert.equal(w.player.rupiah,old+50000);
  } finally { Math.random=random; }
});

test('multiplayer fire progress merges once without changing personal money', () => {
  const store = new Map<string,string>();
  Object.assign(globalThis,{localStorage:{setItem:(k:string,v:string)=>store.set(k,v),getItem:(k:string)=>store.get(k)??null,removeItem:(k:string)=>store.delete(k)},window:{matchMedia:()=>({matches:false})}});
  const game=new GameEngine();
  const fire=game.world.fires[0], money=game.world.player.rupiah;
  game.mergeRemoteFires([fire.id,'not-a-real-fire']);
  assert.equal(fire.intensity,0);assert.equal(game.world.player.rupiah,money);assert.equal(game.getSnapshot().progress,10);
  game.mergeRemoteFires([fire.id]);assert.equal(game.getSnapshot().progress,10);
  assert.equal(new GameEngine().world.fires[0].intensity,0);
});

test('combined admin test URL enables local cheats', () => {
  Object.assign(globalThis,{window:{matchMedia:()=>({matches:false}),location:{search:'?admin/?test'}}});
  const game=new GameEngine();const money=game.world.player.rupiah;
  assert.equal(game.adminAddMoney(25),true);assert.equal(game.world.player.rupiah,money+25);
});

test('character customizations persist, survive reset and sanitize invalid choices', () => {
  const store=new Map<string,string>();
  Object.assign(globalThis,{localStorage:{setItem:(k:string,v:string)=>store.set(k,v),getItem:(k:string)=>store.get(k)??null,removeItem:(k:string)=>store.delete(k)},window:{matchMedia:()=>({matches:false})}});
  const game=new GameEngine();
  game.setAvatar({name:'  Rani  ',skin:2,outfit:4,hair:1,style:2});
  assert.deepEqual(game.getSnapshot().avatar,{name:'Rani',skin:2,outfit:4,hair:1,style:2});
  assert.deepEqual(new GameEngine().getSnapshot().avatar,game.getSnapshot().avatar);
  game.reset();assert.equal(game.getSnapshot().avatar.name,'Rani');
  game.setAvatar({name:' ',skin:999,outfit:-1,hair:NaN,style:9});
  assert.deepEqual(game.getSnapshot().avatar,{name:'Wira',skin:0,outfit:0,hair:0,style:0});
});

test('Rinjani warning triggers once in Lombok at four million and persists', () => {
  const store=new Map<string,string>();
  Object.assign(globalThis,{localStorage:{setItem:(k:string,v:string)=>store.set(k,v),getItem:(k:string)=>store.get(k)??null,removeItem:(k:string)=>store.delete(k)},window:{matchMedia:()=>({matches:false})}});
  const game=new GameEngine();game.world.scene='lombok';game.world.lombokShopOpened=true;game.world.lombokCutsceneAge=null;
  game.world.player.rupiah=3_999_999;game.update(.01);assert.equal(!!game.world.rinjaniEvacuation,false);
  game.world.scene='bali';game.world.player.rupiah=4_000_000;game.update(.01);assert.equal(!!game.world.rinjaniEvacuation,false);
  game.world.scene='lombok';game.world.panel='strawberry_shop';game.update(.01);
  assert.equal(game.getSnapshot().rinjaniEvacuation,true);assert.equal(game.getSnapshot().rinjaniAnnouncementOpen,true);assert.equal(game.world.panel,null);
  game.dismissRinjaniAnnouncement();game.update(.1);assert.equal(game.getSnapshot().rinjaniAnnouncementOpen,false);
  game.world.player.x=770;game.world.player.y=393;game.interact('lombok_shop');assert.equal(game.world.panel,null);
  game.world.panel='strawberry_shop';game.world.strawberryInventory=5;assert.equal(game.stockStrawberryShop(),false);game.world.panel=null;
  const restored=new GameEngine();assert.equal(restored.getSnapshot().rinjaniEvacuation,true);assert.equal(restored.getSnapshot().rinjaniAnnouncementOpen,false);assert.ok((restored.world.rinjaniEvacuationAge??0)<15);
});

test('shop sale can trigger Rinjani alarm immediately and prevents further customers', () => {
  const store=new Map<string,string>();Object.assign(globalThis,{localStorage:{setItem:(k:string,v:string)=>store.set(k,v),getItem:(k:string)=>store.get(k)??null,removeItem:(k:string)=>store.delete(k)},window:{matchMedia:()=>({matches:false})}});
  const game=new GameEngine();const w=game.world;w.scene='lombok';w.lombokShopOpened=true;w.player.rupiah=3_950_000;w.panel='strawberry_shop';w.strawberryShopStock=100;
  w.strawberryCustomers=[{age:3.74,quantity:5,sold:false,checked:false,variant:0,side:1}];game.update(.1);
  assert.equal(w.player.rupiah,4_000_000);assert.equal(w.rinjaniEvacuation,true);assert.equal(w.panel,null);
  const after=w.player.rupiah;game.update(20);assert.equal(w.player.rupiah,after);assert.equal(w.strawberryCustomers!.length,1);
});

test('leaving burning Lombok produces a persistent bad ending even when voyage is skipped', () => {
  const store=new Map<string,string>();Object.assign(globalThis,{localStorage:{setItem:(k:string,v:string)=>store.set(k,v),getItem:(k:string)=>store.get(k)??null,removeItem:(k:string)=>store.delete(k)},window:{matchMedia:()=>({matches:false})}});
  const game=new GameEngine();const w=game.world;w.scene='lombok';w.lombokShopOpened=true;w.rinjaniEvacuation=true;w.player.x=270;w.player.y=220;
  game.interact('lombok_boat');assert.equal(w.modernVoyageReturning,true);game.skipCutscene();assert.equal(w.scene,'bali');assert.equal(w.panel,'bad_ending');
  game.setPanel(null);assert.equal(w.panel,'bad_ending');const restored=new GameEngine();assert.equal(restored.world.panel,'bad_ending');
  restored.returnFromBadEnding();assert.equal(restored.world.scene,'lombok');assert.equal(restored.world.panel,null);assert.equal(restored.world.rinjaniEvacuation,true);
  assert.equal(new GameEngine().world.scene,'lombok');
});

test('dialogue, notices and prompts use the current player name without changing Uwais', () => {
  const store=new Map<string,string>();Object.assign(globalThis,{localStorage:{setItem:(k:string,v:string)=>store.set(k,v),getItem:(k:string)=>store.get(k)??null,removeItem:(k:string)=>store.delete(k)},window:{matchMedia:()=>({matches:false})}});
  const game=new GameEngine();game.setAvatar({name:'Ayu $&',skin:0,outfit:0,hair:0,style:0});
  game.world.dialogue={speaker:'Wira',role:'Strawberry Wira',portrait:'wira',text:'Halo Wira, sampai jumpa Uwais!'};
  game.world.prompt={id:'x',kind:'lombok_shop',x:0,y:0,radius:10,label:'Toko Wira'};
  game.notify('Wira menuju toko!', 'info');let s=game.getSnapshot();
  assert.equal(s.dialogue?.speaker,'Ayu $&');assert.equal(s.dialogue?.role,'Strawberry Ayu $&');assert.equal(s.dialogue?.text,'Halo Ayu $&, sampai jumpa Uwais!');
  assert.equal(s.prompt?.label,'Toko Ayu $&');assert.equal(s.notice?.text,'Ayu $& menuju toko!');
  game.setAvatar({name:'Budi',skin:0,outfit:0,hair:0,style:0});s=game.getSnapshot();assert.equal(s.dialogue?.speaker,'Budi');assert.equal(s.dialogue?.text,'Halo Budi, sampai jumpa Uwais!');
});


test('Uwais arrives after 15 seconds and the flight waits for dialogue and persists', () => {
 const store=new Map<string,string>();Object.assign(globalThis,{localStorage:{setItem:(k:string,v:string)=>store.set(k,v),getItem:(k:string)=>store.get(k)??null,removeItem:(k:string)=>store.delete(k)},window:{matchMedia:()=>({matches:false})}});
 const game=new GameEngine();game.setAvatar({name:'Ayu',skin:0,outfit:0,hair:0,style:0});const w=game.world;w.scene='lombok';w.lombokShopOpened=true;w.player.rupiah=4_000_000;
 game.update(.01);game.update(14);assert.ok(w.rinjaniRescueAge==null);game.update(1);assert.equal(game.getSnapshot().rinjaniRescueActive,true);
 game.update(7);assert.equal(game.getSnapshot().dialogue?.speaker,'UWAIS');assert.match(game.getSnapshot().dialogue!.text,/Ayu/);
 game.update(20);assert.equal(w.rinjaniRescueAge,7);assert.equal(new GameEngine().getSnapshot().dialogue?.speaker,'UWAIS');game.advanceDialogue();assert.equal(new GameEngine().getSnapshot().dialogue?.speaker,'Ayu');game.advanceDialogue();assert.equal(new GameEngine().getSnapshot().dialogue?.speaker,'UWAIS');game.advanceDialogue();game.advanceDialogue();assert.equal(new GameEngine().getSnapshot().dialogue,null);game.update(30);assert.ok(game.getSnapshot().rinjaniMission);
 const restored=new GameEngine();assert.ok(restored.getSnapshot().rinjaniMission);assert.equal(restored.getSnapshot().rinjaniRescueActive,false);restored.update(2);assert.ok(restored.getSnapshot().rinjaniMission);
});

test('admin commands stay local, preserve story and equip resources', () => {
  const store=new Map<string,string>();
  Object.assign(globalThis,{localStorage:{setItem:(k:string,v:string)=>store.set(k,v),getItem:(k:string)=>store.get(k)??null,removeItem:(k:string)=>store.delete(k)},window:{matchMedia:()=>({matches:false}),location:{search:'?admin'}}});
  const game=new GameEngine();game.world.cutscene=-1;
  assert.equal(game.adminCommand('equipment'),true);assert.equal(game.world.player.bucketType,'big');assert.equal(game.world.player.waterUnits,2);
  game.world.player.waterUnits=0;assert.equal(game.adminCommand('water'),true);assert.equal(game.world.player.waterUnits,2);
  assert.equal(game.adminCommand('strawberries'),true);assert.equal(game.world.strawberryInventory,50);
  assert.equal(game.adminCommand('lombok'),true);assert.equal(game.world.scene,'lombok');
  game.world.rinjaniRescueAge=2;assert.equal(game.adminCommand('bali'),false);assert.equal(game.world.scene,'lombok');
  window.location.search='';assert.equal(game.adminCommand('clear_money'),false);
});

test('custom avatar emotes stop walking and remote payloads are validated', async () => {
  const {parseRemoteEmote,emoteVisual}=await import('../src/canvas/emotes');
  const store=new Map<string,string>();
  Object.assign(globalThis,{localStorage:{setItem:(k:string,v:string)=>store.set(k,v),getItem:(k:string)=>store.get(k)??null,removeItem:(k:string)=>store.delete(k)},window:{matchMedia:()=>({matches:false}),location:{search:'?admin'}}});
  const game=new GameEngine();game.world.cutscene=-1;game.world.panel=null;game.world.dialogue=null;
  game.world.player.isMoving=true;game.world.path=[{x:100,y:100}];game.triggerEmote('wave');
  assert.equal(game.world.emote?.id,'wave');assert.equal(game.world.player.isMoving,false);assert.equal(game.world.path.length,0);
  assert.equal(emoteVisual(game.world.emote!).pose,'wave');
  assert.equal(parseRemoteEmote({id:'six_seven',age:1},4,5)?.originX,4);
  assert.equal(parseRemoteEmote({id:'toString',age:1},0,0),null);
  assert.equal(parseRemoteEmote({id:'wave',age:Infinity},0,0),null);
});


test('Rinjani helicopter refills, sprays, completes and persists independently', async () => {
 const {RINJANI_LAKE,RINJANI_FIRES}=await import('../src/game/rinjaniMission');
 const store=new Map<string,string>();Object.assign(globalThis,{localStorage:{setItem:(k:string,v:string)=>store.set(k,v),getItem:(k:string)=>store.get(k)??null,removeItem:(k:string)=>store.delete(k)},window:{matchMedia:()=>({matches:false})}});
 const game=new GameEngine(),w=game.world;w.scene='lombok';w.lombokShopOpened=true;w.rinjaniEvacuation=true;w.rinjaniRescueAge=37;w.player.rupiah=4_000_000;game.update(.01);
 const m=w.rinjaniMission!;assert.ok(m);const money=w.player.rupiah;
 game.rinjaniWaterAction();assert.equal(m.action,null);const x=m.x;game.setKey('d',true);game.update(.5);game.setKey('d',false);assert.ok(m.x>x);
 for(let i=0;i<3;i++)for(let trip=0;trip<2;trip++){
  m.x=RINJANI_LAKE.x;m.y=RINJANI_LAKE.y-55;game.rinjaniWaterAction();assert.equal(m.action,'refill');for(let j=0;j<3;j++)game.update(1);assert.equal(Math.round(m.water),100);
  m.x=RINJANI_FIRES[i].x;m.y=RINJANI_FIRES[i].y-52;game.rinjaniWaterAction();assert.equal(m.action,'spray');for(let j=0;j<3;j++)game.update(1);
 }
 assert.equal(m.complete,true);assert.equal(w.rinjaniEvacuation,false);assert.equal(w.player.rupiah,money);assert.equal(w.rinjaniMission,null);assert.equal(w.rinjaniDreamAge,0);assert.equal(new GameEngine().world.rinjaniDreamAge,0);
 game.update(1);assert.equal(w.rinjaniEvacuation,false);assert.equal(new GameEngine().world.rinjaniMissionComplete,true);
});

test('Rinjani mission restores partial progress safely and legacy rescues can start it', () => {
 const store=new Map<string,string>();Object.assign(globalThis,{localStorage:{setItem:(k:string,v:string)=>store.set(k,v),getItem:(k:string)=>store.get(k)??null,removeItem:(k:string)=>store.delete(k)},window:{matchMedia:()=>({matches:false})}});
 const game=new GameEngine(),w=game.world;w.scene='lombok';w.lombokShopOpened=true;w.rinjaniEvacuation=true;w.rinjaniRescueDone=true;
 game.resumeRinjaniMission();assert.ok(w.rinjaniMission);w.rinjaniMission!.x=190;w.rinjaniMission!.y=300;game.rinjaniWaterAction();game.update(1);game.update(1);
 // Active actions checkpoint their partial progress and reload safely paused.
 const restored=new GameEngine().world.rinjaniMission!;assert.ok(restored);assert.equal(restored.action,null);assert.ok(restored.water>30&&restored.water<100);
});


test('helicopter faces its direction of travel and refills only above the lake', async () => {
 const {newRinjaniMission,stepRinjaniMission,missionAction}=await import('../src/game/rinjaniMission');const m=newRinjaniMission();
 stepRinjaniMission(m,.2,-1,0);assert.equal(m.facing,-1);stepRinjaniMission(m,.2,1,0);assert.equal(m.facing,1);
 m.x=190;m.y=400;assert.equal(missionAction(m),false);m.y=300;assert.equal(missionAction(m),true);assert.equal(m.action,'refill');
});


test('Rinjani return crash, four seconds of black, wake-up and persistence', async () => {
 const {DREAM_BLACK_START,DREAM_BLACK_END,DREAM_DURATION}=await import('../src/canvas/rinjaniRescue');
 const store=new Map<string,string>();Object.assign(globalThis,{localStorage:{setItem:(k:string,v:string)=>store.set(k,v),getItem:(k:string)=>store.get(k)??null,removeItem:(k:string)=>store.delete(k)},window:{matchMedia:()=>({matches:false})}});
 const game=new GameEngine(),w=game.world;w.scene='lombok';w.lombokShopOpened=true;w.rinjaniEvacuation=true;w.rinjaniRescueDone=true;w.player.rupiah=4_500_000;w.rinjaniMission={x:650,y:260,water:0,fires:[0,0,0],action:null,actionAge:0,target:-1,complete:true};
 const before=w.fires.map(f=>f.intensity);game.update(.1);assert.equal(w.rinjaniDreamAge,0);assert.equal(game.blocked,true);game.setPanel('map');assert.equal(w.panel,null);
 game.update(3);assert.equal(w.rinjaniDreamAge,3);game.update(DREAM_BLACK_START-3);assert.equal(w.rinjaniDreamAge,DREAM_BLACK_START);
 game.update(2);assert.equal(new GameEngine().world.rinjaniDreamAge,DREAM_BLACK_START);assert.equal(DREAM_BLACK_END-DREAM_BLACK_START,4);
 game.update(DREAM_BLACK_END-13);assert.equal(w.rinjaniDreamAge,DREAM_BLACK_END);assert.equal(w.scene,'lombok');game.update(DREAM_DURATION-DREAM_BLACK_END);
 assert.equal(w.rinjaniDreamAge,null);assert.equal(w.scene,'house');assert.equal(w.player.x,285);assert.equal(w.player.y,365);assert.match(w.dialogue!.text,/mimpi/);assert.equal(w.player.rupiah,4_500_000);assert.deepEqual(w.fires.map(f=>f.intensity),before);
 const restored=new GameEngine();assert.equal(restored.world.scene,'house');assert.ok(restored.world.rinjaniDreamAge==null);assert.equal(restored.world.rinjaniMissionComplete,true);restored.world.scene='lombok';restored.world.dialogue=null;restored.update(1);assert.equal(restored.world.rinjaniEvacuation,false);
});


test('crash rig stays above the ground, contacts the skid and settles continuously', async () => {
 const {crashPose,crashPoint,CRASH_GROUND_Y,CRASH_IMPACT_TIME}=await import('../src/game/rinjaniCrash');
 for(const reduced of [false,true]) {
  for(let i=0;i<=1100;i++){const t=i/100,p=crashPose(t,reduced);for(const x of [-44,52])for(const y of [8,14])assert.ok(crashPoint(p.x,p.y,p.bank,x,y).y<=CRASH_GROUND_Y+.0001,`skid clips at ${t}`);}
  const impact=crashPose(CRASH_IMPACT_TIME,reduced),contact=crashPoint(impact.x,impact.y,impact.bank,52,14);assert.ok(Math.abs(contact.y-CRASH_GROUND_Y)<.001);
  const before=crashPose(CRASH_IMPACT_TIME-.001,reduced),after=crashPose(CRASH_IMPACT_TIME+.001,reduced);assert.ok(Math.hypot(before.x-after.x,before.y-after.y)<1);
  assert.equal(crashPose(10,reduced).x,crashPose(11,reduced).x);
 }
});

test('water can only target fires below the helicopter', async () => {
 const {newRinjaniMission,missionTarget,RINJANI_FIRES}=await import('../src/game/rinjaniMission');const m=newRinjaniMission();
 m.x=RINJANI_FIRES[0].x;m.y=RINJANI_FIRES[0].y+3;m.fires=[100,0,0];assert.equal(missionTarget(m),-1);m.y=RINJANI_FIRES[0].y-52;assert.equal(missionTarget(m),0);
});
