import { newRinjaniMission, restoreRinjaniMission, missionAction, stepRinjaniMission } from './rinjaniMission';
import { RESCUE_DIALOGUE_TIME, RESCUE_DURATION, DREAM_DURATION, DREAM_BLACK_START, DREAM_BLACK_END } from '../canvas/rinjaniRescue';
import { playerText } from './avatar';
import { RINJANI_MONEY_THRESHOLD } from './rinjani';
import { DEFAULT_AVATAR, normalizeAvatar, type Avatar } from './avatar';
import { STRAWBERRY_PRICE, SHOP_VISITOR_PURCHASE, SHOP_VISITOR_END, islandForScene } from './model';
import { soundEngine } from '../audio/soundEngine';
import { createActiveEmote, stepActiveEmote, type EmoteId } from '../canvas/emotes';
import { BALI_INTERACTIONS, BALI_SIZE, LOMBOK_INTERACTIONS, LOMBOK_SIZE, canStand, CUTSCENE, HOUSE_INTERACTIONS, HOUSE_SIZE, INITIAL_COLLECTIBLES, INITIAL_FIRE_HOTSPOTS, VILLAGE_INTERACTIONS, VILLAGE_SIZE } from '../canvas/worldData';
import { renderGameWorld, warmupWorldAssets } from '../canvas/pixelRenderer';
import { MODERN_VOYAGE_DURATION } from '../canvas/lombokHarbor';
import { VOYAGE_DURATION, voyageDepartureOffset } from '../canvas/nusantaraVoyage';
import { BALI_CUTSCENE_DURATION } from '../canvas/baliKota';
import { warmupSprites } from '../canvas/sprites';
import { warmupTrees } from '../canvas/trees';
import { warmupDecorations } from '../canvas/decorations';
import { getBackground } from '../canvas/backgrounds';
import type { DialogueMessage, Direction, PlayerState, ShopItem } from '../types/gameTypes';
import { formatRupiah } from '../utils/formatRupiah';
import { findPath } from './pathfinding';
import { BALI_REPAIR_COST, BALI_DONATION_AMOUNT, newBaliDonationState, stepBaliDonations } from './baliDonation';
import { FILL_DURATION, SHOP_ITEMS, type Destination, type GameSnapshot, type GameWorld, type Interaction, type Panel, type Point, type Viewport } from './model';

export const UWAIS_DIALOGUE: DialogueMessage[] = [
  { speaker:'UWAIS', role:'Pengunjung dari Lombok', portrait:'uwais', text:'Halo! Aku Uwais, dari Pulau Lombok. Jalan ini sudah bagus lagi berkat bantuanmu dan warga.' },
  { speaker:'Wira', role:'Warga Desa Rantau', portrait:'wira', text:'Senang akhirnya jalan ini bisa dilalui lagi. Terima kasih sudah datang, Uwais!' },
  { speaker:'UWAIS', role:'Pengunjung dari Lombok', portrait:'uwais', text:'Aku akan bertemu denganmu di Pulau Lombok nanti, Wira. Sampai jumpa di sana!' },
  { speaker:'Wira', role:'Warga Desa Rantau', portrait:'wira', text:'Sampai jumpa di Lombok, Uwais! Aku menantikan perjalanan kita berikutnya.' },
];
export const RESCUE_DIALOGUE: DialogueMessage[] = [
  {speaker:'UWAIS',role:'Teman dari Lombok',portrait:'uwais',text:'Wira! Rinjani terbakar. Tim di sana butuh bantuan kita. Helikopter sudah siap.'},
  {speaker:'Wira',role:'Warga Desa Rantau',portrait:'wira',text:'Bagaimana dengan warga di sini?'},
  {speaker:'UWAIS',role:'Teman dari Lombok',portrait:'uwais',text:'Warga sedang mengungsi ke pelabuhan. Kita akan membantu tim di lereng. Ayo, naik!'},
  {speaker:'Wira',role:'Warga Desa Rantau',portrait:'wira',text:'Baik. Semoga semua sampai di tempat aman.'},
];
const SAVE_KEY = 'karhutla-wira-v3';
export const WALK_SPEED = 225;
const initialPlayer = (): PlayerState => ({ x: 435, y: 365, dir: 'down', isMoving: false, animFrame: 0, rupiah: 12000, bucketType: 'none', ownsNormalBucket: false, ownsBigBucket: false, hasNewShoes: false, waterUnits: 0, maxWaterUnits: 0, totalWaterPoured: 0 });
const freshWorld = (): GameWorld => ({
  scene: 'house', player: initialPlayer(), fires: INITIAL_FIRE_HOTSPOTS.map(f => ({ ...f })),
  collectibles: INITIAL_COLLECTIBLES.map(c => ({ ...c })), discovered: false, cutscene: -1,
  dialogue: null, panel: null, prompt: null, path: [], destination: null, effects: [], action: null,
  time: 0, transition: 0, muted: false, reducedMotion: false, notice: null, emote: null, aboardBoat: false, voyageAge: null, baliCutsceneAge: null, baliSignReplaced: false, baliCrewHired: false, baliRoadRepaired: false, baliCrewSeenSeconds: 0, baliRepairTransitionAge: null, uwaisScene: null, uwaisMet: false, baliDonations: newBaliDonationState(),
});

export class GameEngine {
  world = freshWorld();
  view: Viewport = { x: 440, y: 310, scale: 1, width: 880, height: 620 };
  private listeners = new Set<() => void>();
  private snapshot: GameSnapshot;
  private keys = new Set<string>();
  private analog = { x: 0, y: 0 };
  private queued: string | null = null;
  private raf = 0;
  private lastFrame = 0;
  private saveClock = 0;
  private noticeTimer: ReturnType<typeof setTimeout> | null = null;
  private saved = false;
  private canvas: HTMLCanvasElement | null = null;
  private reducedQuery: MediaQueryList | null = null;

  constructor() {
    if (typeof window !== 'undefined') {
      this.reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
      this.world.reducedMotion = this.reducedQuery.matches;
      try { this.world.avatar=normalizeAvatar(JSON.parse(localStorage.getItem('wira-avatar-v1') ?? 'null')); } catch { this.world.avatar={...DEFAULT_AVATAR}; }
      this.restore();
    }
    this.snapshot = this.makeSnapshot();
  }

  subscribe = (listener: () => void) => { this.listeners.add(listener); return () => { this.listeners.delete(listener); }; };
  getSnapshot = () => this.snapshot;
  get progress() { let n = 0; const fs = this.world.fires; for (let i = 0; i < fs.length; i++) if (fs[i].intensity === 0) n++; return n * 10; }
  get blocked() { return this.world.rinjaniDreamAge != null || this.world.rinjaniRescueAge != null || !!this.world.rinjaniMission || !!this.world.panel || !!this.world.dialogue || !!this.world.action || this.world.voyageAge != null || this.world.baliCutsceneAge != null || this.world.baliRepairTransitionAge != null || this.world.uwaisScene != null || this.world.modernVoyageAge != null || this.world.lombokCutsceneAge != null; }

  private makeSnapshot(): GameSnapshot {
    const w = this.world;
    const name=normalizeAvatar(w.avatar).name, named=(text:string)=>playerText(text,name);
    return { rinjaniDreamActive:w.rinjaniDreamAge!=null, rinjaniMissionAvailable:w.scene==='lombok'&&!!w.rinjaniEvacuation&&!!w.rinjaniRescueDone&&!w.rinjaniMissionComplete&&!w.rinjaniMission&&w.rinjaniRescueAge==null, rinjaniMission:w.rinjaniMission?{...w.rinjaniMission,fires:[...w.rinjaniMission.fires]}:null, rinjaniRescueActive:w.rinjaniRescueAge != null, rinjaniRescueArrived:(w.rinjaniRescueAge??-1)>=RESCUE_DURATION, rinjaniEvacuation:!!w.rinjaniEvacuation, rinjaniAnnouncementOpen:!!w.rinjaniAnnouncementOpen, avatar:normalizeAvatar(w.avatar), scene: w.scene, tutorialSeen: [...(w.tutorialSeen ?? [])], player: { ...w.player }, progress: this.progress, discovered: w.discovered, cutscene: w.cutscene,
      dialogue: w.dialogue ? {...w.dialogue,speaker:named(w.dialogue.speaker),role:named(w.dialogue.role),text:named(w.dialogue.text)} : null, panel: w.panel, prompt: w.prompt ? { id: w.prompt.id, label: named(w.prompt.label) } : null,
      walking: w.path.length > 0, muted: w.muted, reducedMotion: w.reducedMotion, notice: w.notice ? {...w.notice,text:named(w.notice.text)} : null, saved: this.saved,
      activeEmote: w.emote?.id ?? null, aboardBoat: !!w.aboardBoat, voyageActive: w.voyageAge != null, voyageReturning: !!w.voyageReturning, baliCutsceneActive: w.baliCutsceneAge != null, baliSignReplaced: !!w.baliSignReplaced, baliCrewHired: !!w.baliCrewHired, baliRoadRepaired: !!w.baliRoadRepaired, uwaisMet: !!w.uwaisMet, modernVoyageActive: w.modernVoyageAge != null, modernVoyageReturning: !!w.modernVoyageReturning, lombokCutsceneActive: w.lombokCutsceneAge != null, lombokShopOpened: !!w.lombokShopOpened, strawberryInventory: w.strawberryInventory ?? 0, strawberryShopStock: w.strawberryShopStock ?? 0, strawberrySold: w.strawberrySold ?? 0, strawberryRevenue: w.strawberryRevenue ?? 0, strawberryLastSale: w.strawberryLastSale ?? 0, uwaisScene: w.uwaisScene ?? null };
  }
  private publish(save = false) {
    if (save) this.save();
    this.snapshot = this.makeSnapshot();
    this.listeners.forEach(fn => fn());
  }

  dismissRinjaniAnnouncement = () => { this.world.rinjaniAnnouncementOpen=false; this.publish(); };

  setAvatar = (avatar:Avatar) => {
    this.world.avatar=normalizeAvatar(avatar);
    try { localStorage.setItem('wira-avatar-v1',JSON.stringify(this.world.avatar)); } catch { /* local storage unavailable */ }
    this.publish();
  };

  mergeRemoteFires(ids:string[]) {
    let changed=false;
    for(const f of this.world.fires) if(f.intensity>0 && ids.includes(f.id)) { f.intensity=0; f.extinguishedAt=this.world.time; changed=true; }
    if(changed){this.refreshPrompt();this.publish(true);}
  }

  private save() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify({
        version: 3, rinjaniDreamAge:this.world.rinjaniDreamAge??null, rinjaniMission:this.world.rinjaniMission??null, rinjaniMissionComplete:!!this.world.rinjaniMissionComplete, scene: this.world.scene, badEnding:this.world.panel==='bad_ending', rinjaniRescueDone:!!this.world.rinjaniRescueDone, rinjaniRescueActive:this.world.rinjaniRescueAge!=null, rinjaniRescueAge:this.world.rinjaniRescueAge, rinjaniRescueDialogueShown:!!this.world.rinjaniRescueDialogueShown, rinjaniRescueDialogueStep:this.world.rinjaniRescueDialogueStep??0, rinjaniRescueAwaitingDialogue:!!this.world.dialogue, rinjaniRescueStart:this.world.rinjaniRescueStart, rinjaniEvacuationAge:this.world.rinjaniEvacuationAge??0, rinjaniEvacuation:!!this.world.rinjaniEvacuation, tutorialSeen: this.world.tutorialSeen ?? [], player: this.world.player, discovered: this.world.discovered,
        cutscene: this.world.cutscene, extinguished: this.world.fires.filter(f => f.intensity === 0).map(f => f.id),
        collected: this.world.collectibles.filter(c => c.collected).map(c => c.id), muted: this.world.muted,
        reducedMotion: this.world.reducedMotion, baliSignReplaced: !!this.world.baliSignReplaced, baliCrewHired: !!this.world.baliCrewHired, baliRoadRepaired: !!this.world.baliRoadRepaired, uwaisMet: !!this.world.uwaisMet, uwaisPosition: this.world.uwaisPosition, lombokShopOpened: !!this.world.lombokShopOpened, strawberryInventory: this.world.strawberryInventory ?? 0, strawberryShopStock: this.world.strawberryShopStock ?? 0, strawberryPicked: this.world.strawberryPicked ?? [], strawberrySold: this.world.strawberrySold ?? 0, strawberryRevenue: this.world.strawberryRevenue ?? 0, strawberryLastSale: this.world.strawberryLastSale ?? 0,
      }));
      this.saved = true;
    } catch { this.saved = false; }
  }
  private restore() {
    try {
      const data = JSON.parse(localStorage.getItem(SAVE_KEY) ?? 'null');
      // Migrate saves from the briefly released Jakarta route.
      if (data?.scene === 'jakarta') data.scene = 'lombok';
      if (data?.version !== 3 || !data.player || !['house', 'village', 'bali', 'lombok'].includes(data.scene) || !Number.isFinite(data.player.rupiah)) return;
      const p = { ...initialPlayer(), ...data.player, isMoving: false } as PlayerState;
      if (!['none', 'normal', 'big'].includes(p.bucketType)) return;
      p.maxWaterUnits = p.bucketType === 'big' ? 2 : p.bucketType === 'normal' ? 1 : 0;
      p.waterUnits = Math.max(0, Math.min(p.maxWaterUnits, Number(p.waterUnits) || 0));
      p.rupiah = Math.max(0, Math.floor(p.rupiah));
      if (!Number.isFinite(p.x) || !Number.isFinite(p.y) || !canStand(data.scene, p.x, p.y)) {
        p.x = data.scene === 'house' ? 435 : data.scene === 'bali' ? 880 : data.scene === 'lombok' ? 270 : 210; p.y = data.scene === 'house' ? 365 : data.scene === 'bali' ? 418 : data.scene === 'lombok' ? 245 : 310;
      }
      this.world.scene = data.scene; this.world.player = p;
      this.world.tutorialSeen = Array.isArray(data.tutorialSeen) ? data.tutorialSeen.filter((id: unknown): id is 'kalimantan'|'bali'|'lombok' => id === 'kalimantan' || id === 'bali' || id === 'lombok') : [];
      this.world.rinjaniEvacuation = data.rinjaniEvacuation === true;
      if(data.badEnding === true) this.world.panel='bad_ending';
      this.world.rinjaniEvacuationAge = this.world.rinjaniEvacuation ? (Number.isFinite(data.rinjaniEvacuationAge)?Math.max(0,Math.min(60,data.rinjaniEvacuationAge)):15) : 0;
      this.world.rinjaniRescueDone = data.rinjaniRescueDone === true;
      this.world.rinjaniMission=restoreRinjaniMission(data.rinjaniMission);this.world.rinjaniMissionComplete=data.rinjaniMissionComplete===true;
      if(Number.isFinite(data.rinjaniDreamAge)&&data.rinjaniDreamAge>=0){const age=Math.min(DREAM_DURATION,Math.max(0,data.rinjaniDreamAge));this.world.rinjaniDreamAge=age>=DREAM_BLACK_START&&age<DREAM_BLACK_END?DREAM_BLACK_START:age;this.world.rinjaniMission=null;this.world.rinjaniMissionComplete=true;this.world.rinjaniEvacuation=false;}
      if(data.rinjaniRescueActive === true) {
        this.world.rinjaniRescueAge=Number.isFinite(data.rinjaniRescueAge)?Math.max(0,Math.min(RESCUE_DURATION,data.rinjaniRescueAge)):RESCUE_DURATION;
        this.world.rinjaniRescueDialogueShown=!!data.rinjaniRescueDialogueShown;
        if(Number.isFinite(data.rinjaniRescueStart?.x)&&Number.isFinite(data.rinjaniRescueStart?.y))this.world.rinjaniRescueStart=data.rinjaniRescueStart;
        if(this.world.rinjaniRescueAge===RESCUE_DIALOGUE_TIME && this.world.rinjaniRescueDialogueShown && data.rinjaniRescueAwaitingDialogue!==false) {this.world.rinjaniRescueDialogueStep=Number.isInteger(data.rinjaniRescueDialogueStep)?Math.max(0,Math.min(RESCUE_DIALOGUE.length-1,data.rinjaniRescueDialogueStep)):0;this.world.dialogue=RESCUE_DIALOGUE[this.world.rinjaniRescueDialogueStep];}
      }
      this.world.discovered = !!data.discovered;
      this.world.baliSignReplaced = !!data.baliSignReplaced;
      this.world.baliCrewHired = !!data.baliCrewHired;
      this.world.baliRoadRepaired = !!data.baliRoadRepaired;
      this.world.uwaisMet = !!data.uwaisMet;
      this.world.lombokShopOpened = !!data.lombokShopOpened;
      // Old saves treated inventory as shop stock; preserve its availability.
      const legacyStock = !Object.prototype.hasOwnProperty.call(data, 'strawberryShopStock');
      this.world.strawberryInventory = legacyStock ? 0 : Math.max(0,Math.floor(Number(data.strawberryInventory)||0));
      this.world.strawberryShopStock = Math.max(0,Math.floor(Number(legacyStock ? data.strawberryInventory : data.strawberryShopStock)||0));
      this.world.strawberrySold = Math.max(0, Math.floor(Number(data.strawberrySold)||0));
      this.world.strawberryRevenue = Math.max(0, Math.floor(Number(data.strawberryRevenue)||0));
      this.world.strawberryLastSale = Math.max(0, Math.floor(Number(data.strawberryLastSale)||0));
      this.world.strawberryPicked = Array.isArray(data.strawberryPicked) ? data.strawberryPicked.filter((v:unknown) => typeof v === 'string' && /^strawberry_[0-4]$/.test(v)) : [];
      if (data.scene === 'lombok' && !this.world.lombokShopOpened) this.world.lombokCutsceneAge = 0;
      if (Number.isFinite(data.uwaisPosition?.x) && Number.isFinite(data.uwaisPosition?.y)) this.world.uwaisPosition = data.uwaisPosition;
      this.world.cutscene = Number.isInteger(data.cutscene) && data.cutscene >= 0 && data.cutscene < CUTSCENE.length ? data.cutscene : -1;
      if(this.world.rinjaniRescueAge==null) this.world.dialogue = this.world.cutscene >= 0 ? CUTSCENE[this.world.cutscene].dialogue : null;
      this.world.fires.forEach(f => { if (Array.isArray(data.extinguished) && data.extinguished.includes(f.id)) f.intensity = 0; });
      this.world.collectibles.forEach(c => { c.collected = Array.isArray(data.collected) && data.collected.includes(c.id); });
      this.world.muted = !!data.muted; soundEngine.muted = this.world.muted;
      this.world.reducedMotion = this.world.reducedMotion || !!data.reducedMotion;
      this.saved = true;
    } catch { /* A damaged or unavailable save must never prevent the game from starting. */ }
  }

  mount(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d', { alpha: false, desynchronized: true }) ?? canvas.getContext('2d', { alpha: false })!;
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.round(rect.width)); canvas.height = Math.max(1, Math.round(rect.height));
      this.view.width = canvas.width; this.view.height = canvas.height;
      this.updateCamera(1, true);
    };
    const observer = new ResizeObserver(resize); observer.observe(canvas); resize();
    const blur = () => { this.clearKeys(); this.world.player.isMoving = false; };
    const visibility = () => { blur(); this.lastFrame = 0; };
    const saveOnExit = () => this.save();
    const onMotionPref = (e: MediaQueryListEvent) => { this.world.reducedMotion = e.matches; this.publish(true); };
    window.addEventListener('blur', blur); window.addEventListener('pagehide', saveOnExit);
    document.addEventListener('visibilitychange', visibility);
    this.reducedQuery?.addEventListener?.('change', onMotionPref);
    const tick = (now: number) => {
      const dt = this.lastFrame ? Math.min((now - this.lastFrame) / 1000, .04) : 0;
      this.lastFrame = now;
      if (!document.hidden) {
        this.update(dt); this.updateCamera(dt);
        // a panel freezes the world and covers the canvas, so skip the repaint
        if (!this.world.panel) renderGameWorld(ctx, this.world, this.view);
      }
      this.raf = requestAnimationFrame(tick);
    };
    setTimeout(() => { warmupSprites(); warmupTrees(); warmupDecorations(); warmupWorldAssets(); getBackground('house'); findPath('house', { x: 435, y: 365 }, { x: 355, y: 500 }); setTimeout(() => { getBackground('village'); findPath('village', { x: 210, y: 310 }, { x: 420, y: 320 }); }, 40); }, 16);
    this.lastFrame = 0; this.raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(this.raf); observer.disconnect(); this.clearKeys(); this.canvas = null;
      window.removeEventListener('blur', blur); window.removeEventListener('pagehide', saveOnExit);
      document.removeEventListener('visibilitychange', visibility);
      this.reducedQuery?.removeEventListener?.('change', onMotionPref);
      if (this.noticeTimer) clearTimeout(this.noticeTimer);
    };
  }

  private updateCamera(dt: number, snap = false) {
    const { width, height } = this.view;
    const isHouse = this.world.scene === 'house';
    const isBali = this.world.scene === 'bali';
    const size = isHouse ? HOUSE_SIZE : isBali ? BALI_SIZE : this.world.scene === 'lombok' ? LOMBOK_SIZE : VILLAGE_SIZE;
    const fit = Math.min(width / 840, height / 570);
    const inVoyage = !isHouse && !isBali && this.world.voyageAge != null;
    const voyageZoom = inVoyage ? Math.max(0.35, 1 - Math.min(1, (this.world.voyageAge ?? 0) / 1.7) * 0.65) : 1;
    const inBaliCut = isBali && this.world.baliCutsceneAge != null;
    const bAge = this.world.baliCutsceneAge ?? 0;
    const baliZoom = !inBaliCut ? 1 : bAge < 2.6 ? 1.04 : bAge < 6.0 ? 0.96 : 1.18;
    const inCut = !isHouse && !isBali && this.world.cutscene >= 0;
    const baseScale = isHouse ? Math.max(width >= 600 ? .65 : .72, fit) : width < 600 ? .9 : 1.08;
    const targetScale = inVoyage ? baseScale * voyageZoom : inBaliCut ? baseScale * baliZoom : inCut ? baseScale * (CUTSCENE[this.world.cutscene].zoom ?? 1) : baseScale;
    const scaleLerp = snap ? 1 : (this.world.reducedMotion && !inVoyage) ? 1 : 1 - Math.exp(-dt * (inVoyage ? 3.4 : 4.2));
    this.view.scale = snap ? targetScale : this.view.scale + (targetScale - this.view.scale) * scaleLerp;
    const halfW = width / this.view.scale / 2, halfH = height / this.view.scale / 2;
    const beat = inCut ? CUTSCENE[this.world.cutscene] : null;
    const driftX = beat && !this.world.reducedMotion ? Math.sin(this.world.time * 0.65) * 14 : 0;
    const driftY = beat && !this.world.reducedMotion ? Math.cos(this.world.time * 0.5) * 6 : 0;
    const vDep = inVoyage ? voyageDepartureOffset(this.world.voyageAge) : { dx: 0, dy: 0 };
    const baliLookX = inBaliCut && bAge >= 2.2 && bAge < 4.6 ? 60 : 0;
    const baliLookY = inBaliCut && bAge >= 6.0 ? -48 : 0;
    const rawX = (beat ? beat.camera.x : this.world.player.x + vDep.dx + baliLookX) + driftX;
    const rawY = (beat ? beat.camera.y : this.world.player.y + vDep.dy + baliLookY) - (isHouse ? 25 : 0) + driftY;
    const clamp = (v: number, half: number, total: number) => total <= half * 2 ? total / 2 : Math.max(half, Math.min(total - half, v));
    const tx = clamp(rawX, halfW, size.width), ty = clamp(rawY, halfH, size.height);
    const lerp = snap || this.world.reducedMotion ? 1 : 1 - Math.exp(-dt * (inCut ? 4.4 : 13.5));
    this.view.x += (tx - this.view.x) * lerp; this.view.y += (ty - this.view.y) * lerp;
  }

  /** Transfer only from the physical shop interface; sales never consume carried fruit. */
  stockStrawberryShop = () => {
    const w = this.world;
    if (w.scene !== 'lombok' || !w.lombokShopOpened || w.rinjaniEvacuation || w.panel !== 'strawberry_shop' || Math.hypot(w.player.x-770,w.player.y-393)>70) return false;
    const amount = w.strawberryInventory ?? 0;
    if (amount <= 0) return false;
    w.strawberryShopStock = (w.strawberryShopStock ?? 0) + amount;
    w.strawberryInventory = 0;
    soundEngine.playBuySuccess();
    this.publish(true);
    return true;
  };

  // A new attempt every three seconds; purchases occur when each visitor reaches the counter.
  private stepStrawberryShop(dt: number) {
    const w = this.world;
    const customers = w.strawberryCustomers ?? (w.strawberryCustomers = []);
    for (const customer of customers) {
      customer.age += dt;
      if (!customer.checked && customer.age >= SHOP_VISITOR_PURCHASE) {
        customer.checked = true;
        if ((w.strawberryShopStock ?? 0) >= customer.quantity) {
          const revenue = customer.quantity * STRAWBERRY_PRICE;
          w.strawberryShopStock = (w.strawberryShopStock ?? 0) - customer.quantity;
          w.player.rupiah += revenue;
          w.strawberrySold = (w.strawberrySold ?? 0) + customer.quantity;
          w.strawberryRevenue = (w.strawberryRevenue ?? 0) + revenue;
          w.strawberryLastSale = customer.quantity;
          w.strawberryPicked = []; customer.sold = true;
          soundEngine.playCoinCollect();
          this.notify(`Terjual ${customer.quantity} stroberi: +${formatRupiah(revenue)}!`, 'success');
          this.publish(true);
        }
      }
    }
    w.strawberryCustomers = customers.filter(customer => customer.age < SHOP_VISITOR_END);
    w.strawberryCustomerClock = (w.strawberryCustomerClock ?? 0) + dt;
    while (w.strawberryCustomerClock >= 3) {
      w.strawberryCustomerClock -= 3;
      if (Math.random() < .8) w.strawberryCustomers.push({ age: 0, quantity: 5 + Math.floor(Math.random() * 6), sold: false, checked: false, variant: Math.floor(Math.random() * 4), side: Math.random() < .5 ? -1 : 1 });
    }
  }

  private maybeStartRinjaniEvacuation() {
    const w=this.world,p=w.player;
    if(w.scene!=='lombok' || w.rinjaniMissionComplete || w.rinjaniEvacuation || p.rupiah<RINJANI_MONEY_THRESHOLD || w.modernVoyageAge!=null || w.lombokCutsceneAge!=null || w.dialogue || (w.panel && w.panel!=='strawberry_shop'))return;
    w.rinjaniEvacuation=true; w.rinjaniEvacuationAge=0; w.rinjaniAnnouncementOpen=true;
    if(w.panel==='strawberry_shop')w.panel=null;
    this.clearKeys();p.isMoving=false;w.path=[];w.destination=null;this.queued=null;
    soundEngine.playEvacuationSiren();this.publish(true);
  }

  // Mutable world data stays out of React; only meaningful UI changes publish snapshots.
  update(dt: number) {
    const w = this.world, p = w.player;
    if(w.rinjaniDreamAge!=null){w.time+=dt;w.rinjaniDreamAge=Math.min(DREAM_DURATION,w.rinjaniDreamAge+Math.max(0,dt));this.saveClock+=dt;if(w.rinjaniDreamAge>=DREAM_DURATION){this.finishRinjaniDream();return;}if(this.saveClock>=1){this.saveClock=0;this.publish(true);}return;}
    this.maybeStartRinjaniEvacuation();
    if (w.scene === 'lombok' && !w.rinjaniEvacuation && w.lombokShopOpened && w.lombokCutsceneAge == null && !w.dialogue && (!w.panel || w.panel === 'strawberry_shop')) this.stepStrawberryShop(dt);
    this.maybeStartRinjaniEvacuation();
    if(w.scene==='lombok' && w.rinjaniEvacuation && !w.rinjaniRescueDone && w.rinjaniRescueAge==null && w.modernVoyageAge==null) {
      w.rinjaniEvacuationAge=Math.min(60,(w.rinjaniEvacuationAge??0)+dt);
      if(w.rinjaniEvacuationAge>=15 && !w.dialogue && !w.action && w.lombokCutsceneAge==null && (!w.panel || w.panel!=='bad_ending')) {
        w.panel=null;w.rinjaniAnnouncementOpen=false;w.rinjaniRescueAge=0;w.rinjaniRescueStart={x:p.x,y:p.y};w.path=[];w.destination=null;w.prompt=null;p.isMoving=false;this.clearKeys();this.publish(true);
      }
    }
    if(w.rinjaniMission){
      if(w.rinjaniMission.complete){this.finishRinjaniMission();return;}
      const m=w.rinjaniMission;w.time+=dt;
      const dx=(this.keys.has('d')||this.keys.has('arrowright')?1:0)-(this.keys.has('a')||this.keys.has('arrowleft')?1:0)+this.analog.x;
      const dy=(this.keys.has('s')||this.keys.has('arrowdown')?1:0)-(this.keys.has('w')||this.keys.has('arrowup')?1:0)+this.analog.y;
      const wasComplete=m.complete;stepRinjaniMission(m,dt,dx,dy);if(m.complete&&!wasComplete){this.finishRinjaniMission();return;}
      this.saveClock+=dt;if(this.saveClock>=(m.action?1:5)||m.complete&&!wasComplete){this.saveClock=0;this.publish(true);}else this.publish();return;
    }
    if(w.rinjaniRescueAge!=null) {
      if(w.rinjaniRescueAge>=RESCUE_DURATION){this.startRinjaniMission();return;}
      w.time+=dt;this.saveClock+=dt;if(this.saveClock>=5){this.saveClock=0;this.save();}
      if(!w.dialogue && w.rinjaniRescueAge<RESCUE_DURATION) {
        w.rinjaniRescueAge=Math.min(RESCUE_DURATION,w.rinjaniRescueAge+dt);
        if(!w.rinjaniRescueDialogueShown && w.rinjaniRescueAge>=RESCUE_DIALOGUE_TIME) {
          w.rinjaniRescueAge=RESCUE_DIALOGUE_TIME;w.rinjaniRescueDialogueShown=true;
          w.rinjaniRescueDialogueStep=0;w.dialogue=RESCUE_DIALOGUE[0];this.publish(true);
        } else if(w.rinjaniRescueAge>=RESCUE_DURATION){this.startRinjaniMission();}
      }
      return;
    }
    if (w.panel) { if (w.panel === 'strawberry_shop') w.time += dt; p.isMoving = false; return; }
    w.time += dt;

    w.transition = Math.max(0, w.transition - dt);
    if (w.modernVoyageAge != null) {
      w.modernVoyageAge += dt;
      if (w.modernVoyageAge >= MODERN_VOYAGE_DURATION) this.finishModernVoyage();
      return;
    }
    if (w.lombokCutsceneAge != null) { this.stepLombokCutscene(dt); return; }
    if (w.voyageAge != null) {
      w.voyageAge += dt;
      if (w.voyageAge >= VOYAGE_DURATION) {
        this.finishVoyage();
      }
      return;
    }
    if (w.baliCutsceneAge != null) {
      this.stepBaliCutscene(dt);
      return;
    }
    if (w.baliRepairTransitionAge != null) {
      w.baliRepairTransitionAge += dt;
      if (w.baliRepairTransitionAge >= 2.5 && !w.baliRoadRepaired) { w.baliRoadRepaired = true; this.publish(true); }
      if (w.baliRepairTransitionAge >= 4.2) { w.baliRepairTransitionAge = null; this.publish(true); }
      p.isMoving = false;
      return;
    }
    // -1: arrival walk, 0..3: conversation, 4: goodbye wave, 5: exit.
    if (w.uwaisScene != null && (w.uwaisScene < 0 || w.uwaisScene >= UWAIS_DIALOGUE.length)) {
      w.uwaisSceneAge = (w.uwaisSceneAge ?? 0) + dt;
      const duration = w.reducedMotion ? .25 : w.uwaisScene < 0 ? 2.4 : w.uwaisScene === UWAIS_DIALOGUE.length ? 1 : 2.4;
      if (w.uwaisSceneAge >= duration) {
        w.uwaisSceneAge = 0;
        if (w.uwaisScene < 0) { w.uwaisScene = 0; w.dialogue = UWAIS_DIALOGUE[0]; }
        else if (w.uwaisScene === UWAIS_DIALOGUE.length) w.uwaisScene++;
        else { w.uwaisScene = null; w.uwaisMet = true; w.dialogue = null; }
        this.publish(true);
      }
      p.isMoving = false; return;
    }
    // Existing saves with repaired roads also receive the encounter once.
    if (w.scene === 'bali' && w.baliRoadRepaired && !w.uwaisMet && w.uwaisScene == null && !w.dialogue && !w.action) {
      const nx = p.x > 1290 ? p.x - 76 : p.x + 76;
      w.uwaisPosition = { x: nx, y: p.y };
      p.dir = nx > p.x ? 'right' : 'left'; p.isMoving = false;
      this.clearKeys(); w.path = []; w.destination = null; this.queued = null; w.prompt = null;
      w.uwaisScene = -1; w.uwaisSceneAge = 0;
      w.uwaisApproachFrom = Math.max(38, Math.min(BALI_SIZE.width - 38, nx + (nx > p.x ? 180 : -180)));
      w.dialogue = null;
      soundEngine.playCutsceneAlert(); this.publish(); return;
    }
    if (w.scene === 'bali' && w.baliCrewHired && !w.baliRoadRepaired && !w.dialogue) {
      // Use the actual camera viewport: time only accrues while a worker or the roller is on screen.
      const halfW = this.view.width / this.view.scale / 2, halfH = this.view.height / this.view.scale / 2;
      const visible = [[350,457],[750,487],[1030,507],[590,470]].some(([x,y]) => x >= this.view.x-halfW && x <= this.view.x+halfW && y >= this.view.y-halfH && y-55 <= this.view.y+halfH);
      w.baliCrewSeenSeconds = visible ? (w.baliCrewSeenSeconds ?? 0) + dt : 0;
      if (w.baliCrewSeenSeconds >= 5) { w.baliRepairTransitionAge = 0; w.path = []; w.destination = null; p.isMoving = false; this.publish(); return; }
    }
    // Encounters run only in active Bali gameplay and never depend on animation settings.
    if (!w.dialogue) {
      const near = w.scene === 'bali' && Math.hypot(p.x - 880, p.y - 418) <= 105;
      if (stepBaliDonations(w.baliDonations!, dt, w.scene === 'bali' && !!w.baliSignReplaced && !w.baliCrewHired, near)) {
        p.rupiah += BALI_DONATION_AMOUNT;
        soundEngine.playCoinCollect();
        this.notify('Warga berdonasi +Rp 50.000,00 untuk jalan!', 'success');
        this.publish(true);
      }
    }
    if (w.emote) {
      const nextEmote = stepActiveEmote(w.emote, dt);
      if (!nextEmote) { w.emote = null; this.publish(); }
    }
    if (w.action) {
      w.action.age += dt;
      const dur = w.action.type === 'fill' ? FILL_DURATION : w.action.type === 'pick_strawberry' ? 1.6 : .60;
      if (w.action.age >= dur) {
        const doneType = w.action.type;
        w.action = null;
        if (doneType === 'pour' && this.progress === 100) { w.panel = 'victory'; soundEngine.playVictoryFanfare(); }
        this.publish(true);
      }
    }
    if (w.effects.length) {
      let ew = 0;
      for (let i = 0; i < w.effects.length; i++) {
        const e = w.effects[i];
        e.age += dt; e.x += e.vx * dt; e.y += e.vy * dt; e.vy += e.gravity * dt;
        if (e.age < e.duration) w.effects[ew++] = e;
      }
      w.effects.length = ew;
    }
    if (this.blocked) { p.isMoving = false; return; }
    let dx = Number(this.keys.has('d') || this.keys.has('arrowright')) - Number(this.keys.has('a') || this.keys.has('arrowleft'));
    let dy = Number(this.keys.has('s') || this.keys.has('arrowdown')) - Number(this.keys.has('w') || this.keys.has('arrowup'));
    if (!dx && !dy) { dx = this.analog.x; dy = this.analog.y; }
    let travel = WALK_SPEED * (p.hasNewShoes ? 1.2 : 1) * dt;
    if (dx || dy) { if (w.path.length) this.cancelWalk(); }
    else if (w.path.length) {
      const goal = w.path[0], dist = Math.hypot(goal.x - p.x, goal.y - p.y);
      if (dist < .7) {
        w.path.shift();
        if (!w.path.length) {
          w.destination = null; p.isMoving = false;
          const action = this.queued; this.queued = null;
          this.refreshPrompt(); this.publish();
          if (action) this.interact(action);
        }
        return;
      }
      dx = goal.x - p.x; dy = goal.y - p.y; travel = Math.min(travel, dist);
    }
    if (w.aboardBoat) {
      if (dx < -0.15 || w.path.length) {
        w.aboardBoat = false;
        p.x = 434; p.y = 1204; p.dir = 'left'; p.isMoving = false;
        this.refreshPrompt(); this.publish(true);
        if (!w.path.length) return;
      } else {
        if (dx > 0.15 || Math.abs(dy) > 0.15) {
          p.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
        }
        p.x = 516; p.y = 1204; p.isMoving = false;
        this.refreshPrompt();
        return;
      }
    }
    const len = Math.hypot(dx, dy);
    if (len) {
      const strength = !this.keys.size && (this.analog.x || this.analog.y) ? Math.min(1, len) : 1;
      dx = dx / len * travel * strength; dy = dy / len * travel * strength;
      const prevX = p.x, prevY = p.y;
      if (canStand(w.scene, p.x + dx, p.y)) p.x += dx;
      if (canStand(w.scene, p.x, p.y + dy)) p.y += dy;
      const moved = Math.hypot(p.x - prevX, p.y - prevY);
      p.isMoving = moved > .01; p.animFrame += moved;
      p.dir = Math.abs(dx) > Math.abs(dy) ? dx > 0 ? 'right' : 'left' : dy > 0 ? 'down' : 'up';
      if (p.isMoving) soundEngine.playStep(p.hasNewShoes);
      if (!p.isMoving && w.path.length) this.cancelWalk();
      if (w.scene === 'house' && p.y > 512 && Math.abs(p.x - 440) < 30) { this.exitHouse(); return; }
    } else p.isMoving = false;
    this.refreshPrompt();
    this.saveClock += dt;
    if (this.saveClock > 5) { this.saveClock = 0; const wasSaved = this.saved; this.save(); if (wasSaved !== this.saved) this.publish(); }
  }

  setKey(key: string, down: boolean) {
    const k = key.toLowerCase();
    if (down && (!this.blocked || !!this.world.rinjaniMission && !this.world.rinjaniMission.complete && !this.world.panel)) this.keys.add(k); else this.keys.delete(k);
  }
  setAnalog(x: number, y: number) {
    if (this.blocked && !this.world.rinjaniMission) { this.analog = { x: 0, y: 0 }; return; }
    const length = Math.hypot(x, y);
    this.analog = length < 0.12 ? { x: 0, y: 0 } : length > 1 ? { x: x / length, y: y / length } : { x, y };
  }
  clearKeys() { this.keys.clear(); this.analog = { x: 0, y: 0 }; }
  private cancelWalk() { this.world.path = []; this.world.destination = null; this.queued = null; this.publish(); }

  interactions(): Interaction[] {
    const w = this.world;
    const base = w.scene === 'house' ? HOUSE_INTERACTIONS : w.scene === 'bali' ? [...BALI_INTERACTIONS, ...(w.uwaisMet ? [{ id:'bali_ferry', kind:'bali_ferry', x:1100, y:195, stand:{x:1100,y:200}, radius:75, label:'Naik kapal ke Lombok' } as Interaction] : [])] : w.scene === 'lombok' ? LOMBOK_INTERACTIONS : VILLAGE_INTERACTIONS;
    const list = base.filter(i => i.kind !== 'collect' || !w.collectibles.find(c => c.id === i.id)?.collected);
    if (w.scene === 'village') {
      const boatIdx = list.findIndex(i => i.id === 'boat');
      if (boatIdx >= 0) {
        list[boatIdx] = w.aboardBoat
          ? { id: 'boat', kind: 'boat', x: 516, y: 1204, stand: { x: 516, y: 1204 }, radius: 110, label: 'Turun ke dermaga' }
          : {
              ...list[boatIdx],
              label: 'Naik perahu & berlayar ke Bali',
            };
      }
      w.collectibles.filter(c => c.scene === 'village' && !c.collected).forEach(c => list.push({ ...c, kind: 'collect', label: c.id === 'rattan' ? 'Ambil upah rotan' : 'Ambil bantuan', stand: { x: c.x, y: c.y }, radius: 52 }));
      w.fires.filter(f => f.intensity > 0).forEach(f => list.push({ ...f, kind: 'fire', label: 'Siram titik api', stand: { x: f.x - 60, y: f.y + 15 }, radius: 120 }));
    }
    if (w.scene === 'lombok') for (const item of list) {
      if (item.kind === 'lombok_farm' && (w.strawberryPicked ?? []).includes(item.id)) item.label = 'Kebun sudah dipetik';
      if (item.kind === 'lombok_shop' && w.rinjaniEvacuation) item.label = 'Toko tutup · evakuasi';
      else if (item.kind === 'lombok_shop' && !w.lombokShopOpened) item.label = 'Ruko kosong';
    }
    return list;
  }
  private refreshPrompt() {
    const p = this.world.player;
    const near = this.interactions().filter(i => Math.hypot(i.x - p.x, i.y - p.y) < i.radius)
      .sort((a,b) => Math.hypot(a.x - p.x,a.y-p.y) - Math.hypot(b.x-p.x,b.y-p.y))[0] ?? null;
    if (near?.id !== this.world.prompt?.id || near?.label !== this.world.prompt?.label) { this.world.prompt = near; this.publish(); }
  }
  walkTo(point: Point, interactId: string | null = null) {
    if (this.blocked) return;
    this.clearKeys();
    const path = findPath(this.world.scene, this.world.player, point);
    if (!path.length) {
      if (interactId) this.interact(interactId);
      return;
    }
    this.world.path = path; this.world.destination = path[path.length - 1]; this.queued = interactId;
    this.publish();
  }
  clickCanvas(clientX: number, clientY: number, touch = false) {
    if (!this.canvas || this.blocked) return;
    const rect = this.canvas.getBoundingClientRect();
    const point = { x: (clientX - rect.left - this.view.width / 2) / this.view.scale + this.view.x,
      y: (clientY - rect.top - this.view.height / 2) / this.view.scale + this.view.y };
    const clicked = this.interactions().filter(i => Math.hypot(i.x-point.x,i.y-point.y)<(i.id === 'boat' ? 88 : touch ? 72 : 43))
      .sort((a,b)=>Math.hypot(a.x-point.x,a.y-point.y)-Math.hypot(b.x-point.x,b.y-point.y))[0];
    // Signs live on walls or beside paths, away from the interaction's feet position.
    const signAnchors = this.world.scene === 'house'
      ? [{ id: 'exit', x: 351, y: 511 }, { id: 'radio', x: 640, y: 250 }]
      : this.world.scene === 'bali'
        ? [{ id: 'bali_shop', x: 880, y: 318 }, { id: 'bali_road', x: 440, y: 486 }, { id: 'bali_boat', x: 340, y: 156 }]
        : [{ id: 'home', x: 210, y: 144 }, { id: 'shop', x: 565, y: 111 },
        { id: 'shop', x: 491, y: 174 }, { id: 'chief', x: 825, y: 171 },
        { id: 'lake', x: 522, y: 454 }, { id: 'boat', x: 492, y: 1062 }, { id: 'canal', x: 1252, y: 452 }, { id: 'stream', x: 2234, y: 268 }, { id: 'menara', x: 2088, y: 486 },
        { id: 'fire', x: 884, y: 362 }];
    const signRadius = touch ? 58 : 42;
    const sign = !clicked ? signAnchors.find(s => Math.hypot(s.x - point.x, s.y - point.y) < signRadius) : null;
    if (sign?.id === 'fire' && this.progress === 100) {
      this.notify('Semua titik api sudah padam. Hutan kembali aman!', 'success');
      return;
    }
    const target = sign ? sign.id === 'fire'
      ? this.interactions().filter(i => i.kind === 'fire').sort((a, b) => Math.hypot(a.x - point.x, a.y - point.y) - Math.hypot(b.x - point.x, b.y - point.y))[0]
      : this.interactions().find(i => i.id === sign.id) : clicked;
    if (target) this.walkTo(target.stand, target.id); else this.walkTo(point);
  }
  go(destination: Destination) {
    if (this.world.uwaisScene != null || this.world.modernVoyageAge != null || this.world.lombokCutsceneAge != null) return;
    this.world.panel = null;
    if (this.world.cutscene >= 0) { this.notify('Selesaikan cerita atau pilih Lewati cerita terlebih dahulu.'); return; }
    this.world.dialogue = null;
    let target = this.interactions().find(i => i.id === destination);
    if (destination === 'lombok_farm') target = this.interactions().find(i => i.kind === 'lombok_farm' && !(this.world.strawberryPicked ?? []).includes(i.id));
    if (destination === 'fire') {
      const p = this.world.player;
      target = this.interactions().filter(i => i.kind === 'fire').sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y))[0];
    }
    if (!target) { this.notify('Tujuan ini belum tersedia. Jelajahi lingkungan sekitarmu dahulu.', 'info'); return; }
    this.walkTo(target.stand, target.id);
  }

  private exitHouse() {
    const w = this.world;
    this.clearKeys(); w.path = []; w.destination = null; this.queued = null; w.emote = null;
    w.scene = 'village'; w.player.x = 210; w.player.y = 315; w.player.isMoving = false; w.player.dir = 'down';
    w.transition = w.reducedMotion ? 0 : .38; w.prompt = null;
    soundEngine.playDoorOpen();
    if (!w.discovered) { w.discovered = true; w.cutscene = 0; w.dialogue = CUTSCENE[0].dialogue; soundEngine.playCutsceneAlert(); }
    this.updateCamera(1, true); this.publish(true);
  }
  advanceDialogue = () => {
    if (this.world.rinjaniRescueAge === RESCUE_DIALOGUE_TIME && this.world.dialogue) {
      const next=(this.world.rinjaniRescueDialogueStep??0)+1;
      this.world.rinjaniRescueDialogueStep=next;
      this.world.dialogue=next<RESCUE_DIALOGUE.length?RESCUE_DIALOGUE[next]:null;
    } else if (this.world.uwaisScene != null) {
      const next = this.world.uwaisScene + 1;
      if (next >= UWAIS_DIALOGUE.length) { this.world.uwaisScene = UWAIS_DIALOGUE.length; this.world.uwaisSceneAge = 0; this.world.dialogue = null; }
      else { this.world.uwaisScene = next; this.world.dialogue = UWAIS_DIALOGUE[next]; }
    } else if (this.world.cutscene >= 0) {
      this.world.cutscene++;
      if (this.world.cutscene >= CUTSCENE.length) { this.world.cutscene = -1; this.world.dialogue = null; }
      else this.world.dialogue = CUTSCENE[this.world.cutscene].dialogue;
    } else this.world.dialogue = null;
    this.clearKeys(); soundEngine.playBlip(420); this.publish(true);
  };
  startRinjaniMission = () => {
    const w=this.world;if(w.rinjaniRescueAge==null || w.rinjaniRescueAge<RESCUE_DURATION)return;
    w.rinjaniRescueAge=null;w.rinjaniRescueDone=true;w.dialogue=null;w.rinjaniMission=w.rinjaniMission??newRinjaniMission();this.clearKeys();this.publish(true);
  };
  returnFromRinjaniFlight = () => { if(this.world.rinjaniRescueAge!=null)this.startRinjaniMission(); };
  resumeRinjaniMission = () => {const w=this.world;if(w.scene!=='lombok'||!w.rinjaniEvacuation||!w.rinjaniRescueDone||w.rinjaniMissionComplete||w.rinjaniMission||w.rinjaniRescueAge!=null||w.panel||w.dialogue||w.modernVoyageAge!=null||w.lombokCutsceneAge!=null)return;w.rinjaniMission=newRinjaniMission();this.clearKeys();this.publish(true);};
  rinjaniWaterAction = () => {const m=this.world.rinjaniMission;if(m&&missionAction(m)){this.clearKeys();this.publish(true);}};
  finishRinjaniMission = () => {const w=this.world;if(!w.rinjaniMission?.complete)return;w.rinjaniMission=null;w.rinjaniMissionComplete=true;w.rinjaniEvacuation=false;w.rinjaniAnnouncementOpen=false;w.rinjaniDreamAge=0;w.dialogue=null;w.prompt=null;w.path=[];w.destination=null;this.clearKeys();this.saveClock=0;this.publish(true);};
  private finishRinjaniDream() {
    const w=this.world,p=w.player;w.rinjaniDreamAge=null;w.scene='house';w.rinjaniMission=null;w.rinjaniMissionComplete=true;w.rinjaniEvacuation=false;w.rinjaniEvacuationAge=0;w.rinjaniRescueAge=null;w.rinjaniRescueDone=true;w.rinjaniAnnouncementOpen=false;
    w.panel=null;w.action=null;w.aboardBoat=false;w.path=[];w.destination=null;w.emote=null;p.x=285;p.y=365;p.dir='down';p.isMoving=false;
    w.dialogue={speaker:'Wira',role:'Rumah · Kalimantan',portrait:'wira',text:'Aku di rumah... Jadi kebakaran Rinjani dan kecelakaan itu hanya mimpi. Syukurlah, hutannya tidak terbakar.'};
    this.clearKeys();this.updateCamera(1,true);this.refreshPrompt();this.publish(true);
  }
  skipCutscene = () => {
    if(this.world.rinjaniRescueAge!=null){this.world.rinjaniRescueAge=RESCUE_DURATION;this.world.dialogue=null;this.startRinjaniMission();return;}
    if (this.world.modernVoyageAge != null) { this.finishModernVoyage(); return; }
    if (this.world.lombokCutsceneAge != null) { this.finishLombokCutscene(); return; }
    if (this.world.uwaisScene != null) { this.world.uwaisScene = null; this.world.uwaisMet = true; this.world.dialogue = null; this.clearKeys(); this.publish(true); return; }
    if (this.world.voyageAge != null) { this.finishVoyage(); return; }
    if (this.world.baliCutsceneAge != null) { this.finishBaliCutscene(); return; }
    this.world.cutscene = -1; this.world.dialogue = null; this.clearKeys(); this.publish(true);
  };
  replayVoyage = () => {
    const w = this.world, p = w.player;
    this.clearKeys(); w.path = []; w.destination = null; this.queued = null; w.action = null; w.emote = null;
    w.panel = null; w.dialogue = null;
    if (w.scene === 'bali') {
      w.baliSignReplaced = false;
      p.x = 250; p.y = 192; p.dir = 'down'; p.isMoving = false; p.animFrame = 0;
      w.baliCutsceneAge = 0;
      this.updateCamera(1, true);
      this.publish(true);
      return;
    }
    if (w.scene !== 'village') return;
    w.aboardBoat = true;
    p.x = 516; p.y = 1204; p.dir = 'right'; p.isMoving = false; p.animFrame = 0;
    w.voyageAge = 0;
    soundEngine.playBoatVoyage();
    this.publish(true);
  };
  private finishModernVoyage() {
    const w = this.world, p = w.player, back = !!w.modernVoyageReturning;
    w.modernVoyageAge = null; w.modernVoyageReturning = false;
    w.scene = back ? 'bali' : 'lombok'; w.aboardBoat = false;
    p.x = back ? 1100 : 270; p.y = 220; p.dir = 'down'; p.isMoving = false;
    if (!back && !w.lombokShopOpened) w.lombokCutsceneAge = 0;
    w.transition = w.reducedMotion ? 0 : .36;
    this.clearKeys(); this.updateCamera(1, true); this.refreshPrompt();
    if(back && w.rinjaniEvacuation) { w.panel='bad_ending'; w.notice=null; }
    else this.notify(back ? 'Tiba kembali di Bali.' : 'Selamat datang di Lombok!', 'success');
    this.publish(true);
  }
  private stepLombokCutscene(dt:number) {
    const w=this.world, p=w.player, previous=w.lombokCutsceneAge ?? 0, age=previous+dt;
    w.lombokCutsceneAge=age;
    const lerp=(a:number,b:number,u:number)=>a+(b-a)*Math.max(0,Math.min(1,u));
    if(age<2){p.x=270;p.y=lerp(220,270,age/2);p.dir='down';p.isMoving=true;}
    else if(age<3.4){p.x=270;p.y=270;p.dir='right';p.isMoving=false;if(previous<2 && age>=2)this.notify('Wira: Indah sekali Pulau Lombok!', 'info');}
    else if(age<7.3){p.x=lerp(270,770,(age-3.4)/3.9);p.y=lerp(270,393,(age-3.4)/3.9);p.dir='right';p.isMoving=true;}
    else if(age<8.5){p.x=770;p.y=393;p.dir='up';p.isMoving=false;if(previous<7.3 && age>=7.3)this.notify('Wira menemukan ruko kosong di dekat kebun lama.', 'info');}
    else if(age<10.5){p.x=lerp(770,800,(age-8.5)/2);p.y=lerp(393,545,(age-8.5)/2);p.dir='down';p.isMoving=true;}
    else if(age<12){p.x=800;p.y=545;p.dir='down';p.isMoving=false;if(previous<10.5 && age>=10.5)this.notify('Kebun stroberi lama ini belum ada pemiliknya!', 'info');}
    else if(age<14){p.x=lerp(800,770,(age-12)/2);p.y=lerp(545,393,(age-12)/2);p.dir='up';p.isMoving=true;}
    else if(age<15.4){p.x=770;p.y=393;p.dir='up';p.isMoving=false;if(!w.lombokShopOpened){w.lombokShopOpened=true;this.burst(770,320,20,'#f8b1ae');this.notify('Toko Strawberry Wira resmi dibuka!', 'success');this.publish(true);}}
    else {this.finishLombokCutscene();return;}
    if(p.isMoving)p.animFrame+=dt*125;
  }
  private finishLombokCutscene() {
    const w=this.world,p=w.player;w.lombokCutsceneAge=null;w.lombokShopOpened=true;
    p.x=770;p.y=393;p.dir='down';p.isMoving=false;w.path=[];w.destination=null;
    w.dialogue={speaker:'Wira',role:'Strawberry Wira · Lombok',portrait:'wira',text:'Kebun stroberi lama di sini belum dimiliki. Aku bisa memetik stroberi di kebun, lalu menjualnya di toko Strawberry Wira!'};
    this.clearKeys();this.updateCamera(1,true);this.refreshPrompt();this.publish(true);
  }
  private finishVoyage() {
    const w = this.world, p = w.player;
    if (w.voyageReturning) {
      w.voyageReturning = false; w.voyageAge = null; w.scene = 'village'; w.aboardBoat = false;
      w.transition = w.reducedMotion ? 0 : 0.36;
      p.x = 434; p.y = 1204; p.dir = 'up'; p.isMoving = false;
      this.updateCamera(1, true); this.refreshPrompt();
      this.notify('Tiba kembali di Dermaga Desa Rantau, Kalimantan.', 'info');
      this.publish(true); return;
    }
    w.voyageAge = null;
    w.aboardBoat = false;
    w.scene = 'bali';
    w.transition = w.reducedMotion ? 0 : 0.36;
    w.baliSignReplaced = false;
    w.baliCutsceneAge = 0;
    w.dialogue = null;
    p.x = 250; p.y = 192; p.dir = 'down'; p.isMoving = true; p.animFrame = 0;
    getBackground('bali');
    this.updateCamera(1, true);
    this.refreshPrompt();
    this.publish(true);
  }
  private stepBaliCutscene(dt: number) {
    const w = this.world, p = w.player;
    const prev = w.baliCutsceneAge ?? 0;
    const age = prev + dt;
    w.baliCutsceneAge = age;

    if (w.effects.length) {
      let ew = 0;
      for (let i = 0; i < w.effects.length; i++) {
        const e = w.effects[i];
        e.age += dt; e.x += e.vx * dt; e.y += e.vy * dt; e.vy += e.gravity * dt;
        if (e.age < e.duration) w.effects[ew++] = e;
      }
      w.effects.length = ew;
    }

    const lerp = (a: number, b: number, u: number) => a + (b - a) * Math.max(0, Math.min(1, u));
    if (age < 2.5) {
      const u = age / 2.5;
      p.x = 250; p.y = lerp(192, 456, u);
      p.dir = 'down'; p.isMoving = true; p.animFrame += dt * 9;
      if (prev < 0.25 && age >= 0.25) {
        this.notify('Tiba di Kota Singaraja, Bali!', 'info');
      }
    } else if (age < 3.5) {
      p.x = 250; p.y = 456; p.dir = 'right'; p.isMoving = false;
      if (prev < 2.55 && age >= 2.55) {
        soundEngine.playBlip(340);
        this.notify('Wira: "Astaga, jalanan kota ini rusak parah dan penuh lubang!"', 'info');
      }
    } else if (age < 6.1) {
      const u = (age - 3.5) / 2.6;
      if (u < 0.82) {
        const k = u / 0.82;
        p.x = lerp(250, 880, k);
        p.y = 456 + Math.sin(k * Math.PI * 2) * 10;
        p.dir = 'right';
      } else {
        const k = (u - 0.82) / 0.18;
        p.x = 880; p.y = lerp(456, 408, k);
        p.dir = 'up';
      }
      p.isMoving = true; p.animFrame += dt * 9.5;
      if (prev < 4.2 && age >= 4.2) {
        this.notify('Wira menuju ruko kosong di tepi jalan rusak...', 'info');
      }
    } else if (age < BALI_CUTSCENE_DURATION) {
      p.x = 880; p.y = 408; p.dir = 'up'; p.isMoving = false;
      if (!w.baliSignReplaced && age >= 6.85) {
        w.baliSignReplaced = true;
        this.burst(880, 322, 26, '#ffe07d');
        this.burst(880, 328, 16, '#62db95');
        soundEngine.playMilestone();
        this.notify('Papan toko diganti: Posko Donasi Perbaikan Jalan resmi dibuka!', 'success');
        this.publish(true);
      }
    } else {
      this.finishBaliCutscene();
    }
  }
  private finishBaliCutscene() {
    const w = this.world, p = w.player;
    w.baliCutsceneAge = null;
    w.baliSignReplaced = true;
    p.x = 880; p.y = 418; p.dir = 'down'; p.isMoving = false;
    w.dialogue = {
      speaker: 'Wira',
      role: 'Posko Donasi · Kota Singaraja, Bali',
      portrait: 'wira',
      text: 'Jalanan di kota Bali ini banyak yang retak dan berlubang! Ruko kosong ini sudah kuganti papannya menjadi Posko Donasi Perbaikan Jalan supaya warga & pendatang bisa bergotong royong memperbaiki jalan.',
    };
    this.refreshPrompt();
    this.publish(true);
  }

  /**
   * Where the bucket actually meets water, and which way Wira faces.
   * Shared by every scoop site: lake shore/jetty, sekat bakar canal, and the eastern stream.
   */
  private fillRig(target: Interaction): { dir: Direction; target: Point; label: string } {
    const p = this.world.player;
    const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
    if (target.id === 'stream') {
      const y = clamp(p.y - 2, 168, 856);
      if (p.y >= 280 && p.y <= 316 && p.x <= 2286) {
        return { dir: 'right', target: { x: 2304, y: clamp(p.y, 288, 308) }, label: 'sungai gambut' };
      }
      if (p.x < 2270) return { dir: 'right', target: { x: 2296, y }, label: 'sungai gambut' };
      if (p.x > 2330) return { dir: 'left', target: { x: 2304, y }, label: 'sungai gambut' };
      // standing on the patrol deck: scoop just clear of the planks, never a long rope throw
      const off = p.y <= 353 ? 318 : 388;
      return { dir: p.y <= 353 ? 'up' : 'down', target: { x: 2300, y: off }, label: 'sungai gambut' };
    }
    if (target.id === 'canal' || p.x > 1100) {
      const up = p.y <= 500;
      return { dir: up ? 'up' : 'down', target: { x: 1382, y: up ? 452 : 548 }, label: 'kanal sekat bakar' };
    }
    if (p.y >= 546 && p.x >= 405 && p.x <= 479) {
      if (p.y >= 604) return { dir: 'down', target: { x: p.x, y: 652 }, label: 'danau' };
      return { dir: p.x <= 442 ? 'left' : 'right', target: { x: p.x <= 442 ? 386 : 498, y: p.y + 10 }, label: 'danau' };
    }
    return { dir: 'down', target: { x: clamp(p.x, 230, 620), y: Math.max(564, p.y + 34) }, label: 'danau' };
  }

  interact = (id?: string) => {
    if(this.world.rinjaniMission){this.rinjaniWaterAction();return;}
    if (this.world.dialogue) { this.advanceDialogue(); return; }
    if (this.blocked) return;
    const target = id ? this.interactions().find(i => i.id === id) : this.world.prompt;
    const w = this.world, p = w.player;
    if (!target || Math.hypot(target.x-p.x,target.y-p.y)>target.radius+5) return;
    this.clearKeys(); w.path=[]; w.destination=null; this.queued=null; p.isMoving=false;
    if (target.kind === 'collect') {
      const item = w.collectibles.find(c => c.id === target.id);
      if (item && !item.collected) {
        item.collected=true; p.rupiah+=item.rupiahValue; this.burst(item.x,item.y,14,'#eac477');
        soundEngine.playCoinCollect(); this.notify(`${item.name}: +${formatRupiah(item.rupiahValue)}`, 'success');
      }
    } else if (target.kind === 'exit') { this.exitHouse(); return; }
    else if (target.kind === 'home') {
      w.scene='house'; w.emote=null; w.aboardBoat=false; p.x=440; p.y=480; p.dir='up'; w.prompt=null; w.transition=w.reducedMotion?0:.38;
      soundEngine.playDoorOpen(); this.updateCamera(1,true);
    } else if (target.kind === 'shop') w.panel='shop';
    else if (target.kind === 'radio') {
      w.dialogue={speaker:'Radio desa',role:'Siaran Kalimantan',portrait:'radio',text:'Musim kemarau tiba. Waspadai asap dan kebakaran lahan. Jika melihat kebakaran, jauhi asap dan segera hubungi petugas setempat.'};
    } else if (target.kind === 'window') {
      w.dialogue={speaker:'Wira',role:'Warga Desa Rantau',portrait:'wira',text:w.discovered?'Dari sini aku bisa melihat desa. Aku harus tetap menjaga hutan kita.':'Langitnya tidak seperti biasanya. Ada kabut asap di luar. Aku harus keluar dan memeriksanya.'};
    } else if (target.kind === 'chief') {
      w.dialogue={speaker:'Pak RT Daman',role:'Ketua RT',portrait:'pak_rt',text:`Sudah ${this.progress}% titik api padam. Semangat, Wira! Setiap titik api yang kamu padamkan mendapat bantuan Rp 6.000,00 untuk perlengkapan.`};
    } else if (target.kind === 'bali_shop') {
      if (!w.baliSignReplaced) { this.notify('Tunggu posko donasi dibuka.', 'info'); return; }
      w.panel = 'bali_donation';
    } else if (target.kind === 'bali_road') {
      w.dialogue = {
        speaker: 'Wira',
        role: 'Jalan Raya Kota Singaraja',
        portrait: 'wira',
        text: w.baliRoadRepaired ? 'Jalan sudah diperbaiki. Terima kasih kepada semua warga!' : w.baliCrewHired ? 'Tim perbaikan sedang menambal jalan. Terima kasih kepada semua warga!' : 'Jalan berlubang ini membutuhkan Rp 1.500.000,00. Kunjungi posko donasi dan kumpulkan bantuan warga untuk mempekerjakan tim.',
      };
    } else if (target.kind === 'lombok_farm') {
      if (!w.lombokShopOpened) { this.notify('Buka toko Strawberry Wira dahulu.', 'info'); return; }
      const picked=w.strawberryPicked ?? (w.strawberryPicked=[]);
      if (picked.includes(target.id)) { this.notify('Kebun ini sudah dipetik. Jual stroberi untuk panen lagi.', 'info'); return; }
      picked.push(target.id);w.strawberryInventory=(w.strawberryInventory ?? 0)+5;
      p.dir='down'; p.isMoving=false; if (!w.reducedMotion) w.action={type:'pick_strawberry',age:0,target:{x:target.x,y:target.y}};
      this.burst(target.x,target.y-18,12,'#e75c58');soundEngine.playCoinCollect();
      this.notify(`Memetik 5 stroberi! Dibawa: ${w.strawberryInventory}.`, 'success');
    } else if (target.kind === 'lombok_shop') {
      if (w.rinjaniEvacuation) {this.notify('Toko tutup karena evakuasi.', 'info');return;}
      if (!w.lombokShopOpened) {this.notify('Toko belum dibuka.', 'info');return;}
      w.panel='strawberry_shop';
    } else if (target.kind === 'bali_ferry' || target.kind === 'lombok_boat') {
      w.modernVoyageReturning = target.kind === 'lombok_boat'; w.modernVoyageAge = 0;
      w.path = []; w.destination = null; w.prompt = null; p.isMoving = false;
      soundEngine.playBoatVoyage();
    } else if (target.kind === 'bali_boat') {
      w.voyageReturning = true; w.voyageAge = 0; w.aboardBoat = false;
      w.path = []; w.destination = null; w.prompt = null; p.isMoving = false;
      soundEngine.playBoatVoyage();
    } else if (target.kind === 'boat') {
      if (w.aboardBoat) {
        w.aboardBoat = false;
        p.x = 434; p.y = 1204; p.dir = 'left';
        soundEngine.playStep(p.hasNewShoes);
        this.notify('Turun kembali ke Dermaga Pelabuhan Rantau.', 'info');
      } else {
        w.emote = null; w.action = null;
        w.aboardBoat = true;
        p.x = 516; p.y = 1204; p.dir = 'right'; p.isMoving = false; p.animFrame = 0;
        w.voyageReturning = false; w.voyageAge = 0;
        soundEngine.playBoatVoyage();
      }
    } else if (target.kind === 'lake') {
      if (p.bucketType==='none') { this.notify('Beli ember di Warung Budi terlebih dahulu.', 'error'); return; }
      if (p.waterUnits===p.maxWaterUnits) { this.notify('Ember sudah penuh. Saatnya menuju titik api.', 'info'); return; }
      const rig = this.fillRig(target);
      p.dir = rig.dir;
      // The scoop is credited at once (mission flow stays snappy); the choreography is cosmetic.
      p.waterUnits = p.maxWaterUnits;
      w.action={type:'fill',age:0,target:rig.target};
      soundEngine.playWaterFill();
      this.notify(`Menimba air ${rig.label}: ${p.maxWaterUnits} takar penuh!`, 'success');
    } else if (target.kind === 'fire') {
      if (p.bucketType==='none') { this.notify('Kamu memerlukan ember dari Warung Budi.', 'error'); return; }
      if (p.waterUnits===0) { this.notify('Air habis. Isi kembali ember di danau.', 'error'); return; }
      const f=w.fires.find(f=>f.id===target.id);
      if (f?.intensity) {
        f.intensity=0; f.extinguishedAt=w.time; p.waterUnits--; p.totalWaterPoured++; p.rupiah+=6000;
        p.dir = target.x>p.x?'right':'left'; w.action={type:'pour',age:0,target:{x:f.x,y:f.y}};
        this.burst(f.x,f.y-15,22,'#d1dfca'); soundEngine.playWaterPour();
        if (this.progress === 30 || this.progress === 60 || this.progress === 90) setTimeout(() => soundEngine.playMilestone(), 260);
        this.notify(`Titik api padam! +10% pemadaman dan +${formatRupiah(6000)}.`, 'success');
      }
    }
    this.refreshPrompt(); this.publish(true);
  };

  private burst(x:number,y:number,count:number,color:string) {
    if(this.world.reducedMotion) return;
    for(let i=0;i<count;i++) this.world.effects.push({x,y,vx:(Math.random()-.5)*85,vy:-30-Math.random()*45,age:0,duration:.5+Math.random()*.5,size:2+Math.floor(Math.random()*3),color,gravity:65});
    this.world.effects=this.world.effects.slice(-100);
  }
  notify(text: string, tone: 'info' | 'success' | 'error' = 'info') {
    if(this.noticeTimer) clearTimeout(this.noticeTimer);
    this.world.notice={id:Date.now(),text,tone};
    if(tone==='error') soundEngine.playError();
    this.publish();
    this.noticeTimer=setTimeout(()=>{this.world.notice=null;this.publish();},3500);
  }
  nearShop() { const p=this.world.player; return this.world.scene==='village' && Math.hypot(p.x-565,p.y-230)<98; }
  buy = (id: ShopItem['id']): { ok: boolean; message: string } => {
    const p=this.world.player, item=SHOP_ITEMS.find(i=>i.id===id)!;
    const owned=id==='normal_bucket'?(p.ownsNormalBucket||p.ownsBigBucket):id==='big_bucket'?p.ownsBigBucket:p.hasNewShoes;
    if(owned) return {ok:false,message:'Perlengkapan ini sudah kamu miliki.'};
    if(!this.nearShop()) return {ok:false,message:'Kunjungi Warung Budi di desa untuk membeli perlengkapan.'};
    if(p.rupiah<item.price) return {ok:false,message:'Uang Wira belum cukup. Kumpulkan tabungan atau bantuan pemadaman.'};
    p.rupiah-=item.price;
    if(id==='normal_bucket') {p.ownsNormalBucket=true;if(!p.ownsBigBucket){p.bucketType='normal';p.maxWaterUnits=1;}}
    if(id==='big_bucket') {p.ownsBigBucket=true;p.bucketType='big';p.maxWaterUnits=2;}
    if(id==='new_boots') p.hasNewShoes=true;
    soundEngine.playBuySuccess();this.publish(true);
    return {ok:true,message:`${item.name} berhasil dibeli dan langsung dipakai, Wira!`};
  };
  hireBaliRoadCrew = (): { ok: boolean; message: string } => {
    const w = this.world;
    if (w.scene !== 'bali' || !w.baliSignReplaced || Math.hypot(w.player.x - 880, w.player.y - 418) > 105)
      return { ok: false, message: 'Kunjungi posko donasi yang sudah dibuka.' };
    if (w.baliCrewHired) return { ok: false, message: 'Tim perbaikan sudah dipekerjakan.' };
    if (w.player.rupiah < BALI_REPAIR_COST) return { ok: false, message: 'Dana belum cukup untuk mempekerjakan tim.' };
    w.player.rupiah -= BALI_REPAIR_COST; w.baliCrewHired = true;
    w.baliDonations = newBaliDonationState(); w.panel = null;
    this.publish(true); this.notify('Tim perbaikan jalan berhasil dipekerjakan!', 'success');
    return { ok: true, message: 'Tim perbaikan dipekerjakan.' };
  };
  // This is a local cheat, not authentication or a server administration API.
  adminAddMoney = (amount: number): boolean => {
    if (typeof window === 'undefined' || !/(?:^|[?&/])admin(?:[=&/]|$)/i.test(window.location.search) || !Number.isSafeInteger(amount) || amount <= 0 || amount > 100_000_000) return false;
    this.world.player.rupiah = Math.min(Number.MAX_SAFE_INTEGER, this.world.player.rupiah + amount);
    this.publish(true); return true;
  };
  adminCommand = (command:'house'|'village'|'bali'|'lombok'|'equipment'|'water'|'strawberries'|'clear_money'): boolean => {
    if(typeof window==='undefined'||!/(?:^|[?&/])admin(?:[=&/]|$)/i.test(window.location.search))return false;
    const w=this.world,p=w.player;
    if(command==='equipment'){p.ownsNormalBucket=true;p.ownsBigBucket=true;p.hasNewShoes=true;p.bucketType='big';p.maxWaterUnits=2;p.waterUnits=2;}
    else if(command==='water'){if(!p.maxWaterUnits)return false;p.waterUnits=p.maxWaterUnits;}
    else if(command==='strawberries')w.strawberryInventory=Math.min(9999,(w.strawberryInventory??0)+50);
    else if(command==='clear_money')p.rupiah=0;
    else {
      // Never silently skip or corrupt a story sequence or the persistent bad ending.
      if(w.panel==='bad_ending'||w.rinjaniDreamAge!=null||w.rinjaniRescueAge!=null||w.uwaisScene!=null||w.voyageAge!=null||w.modernVoyageAge!=null||w.baliCutsceneAge!=null||w.lombokCutsceneAge!=null||w.baliRepairTransitionAge!=null||w.cutscene>=0)return false;
      const positions={house:[440,480],village:[516,1100],bali:[880,418],lombok:[270,245]} as const;
      const pos=positions[command]; if(!pos)return false;
      this.clearKeys();this.queued=null;w.scene=command;w.aboardBoat=false;w.path=[];w.destination=null;w.action=null;w.emote=null;w.panel=null;w.dialogue=null;
      p.x=pos[0];p.y=pos[1];p.dir='down';p.isMoving=false;this.updateCamera(1,true);this.refreshPrompt();
    }
    this.publish(true);return true;
  };
  adminVisitBali = () => {
    if (typeof window === 'undefined' || !/(?:^|[?&/])admin(?:[=&/]|$)/i.test(window.location.search)) return;
    const w = this.world; this.clearKeys(); this.queued = null;
    w.scene = 'bali'; w.aboardBoat = false; w.voyageAge = null; w.baliCutsceneAge = null; w.cutscene = -1;
    w.baliSignReplaced = true; w.panel = null; w.dialogue = null; w.path = []; w.destination = null; w.action = null;
    w.player.x = 880; w.player.y = 418; w.player.isMoving = false; w.player.dir = 'up';
    this.updateCamera(1, true); this.refreshPrompt(); this.publish(true);
  };
  returnFromBadEnding = () => {
    const w=this.world;if(w.panel!=='bad_ending')return;
    w.panel=null;w.scene='lombok';w.player.x=270;w.player.y=245;w.player.dir='down';w.player.isMoving=false;
    w.path=[];w.destination=null;w.dialogue=null;this.clearKeys();this.updateCamera(1,true);this.refreshPrompt();this.publish(true);
  };
  setPanel = (panel: Panel) => {
    if(this.world.panel==='bad_ending')return;
    if (panel && (this.world.rinjaniDreamAge != null || this.world.rinjaniMission || this.world.rinjaniRescueAge != null || this.world.baliRepairTransitionAge != null || this.world.uwaisScene != null || this.world.modernVoyageAge != null || this.world.lombokCutsceneAge != null)) return;
    const dismissTutorial = this.world.panel === 'island_tutorial' && panel !== 'island_tutorial';
    if (dismissTutorial) {
      const id = islandForScene(this.world.scene);
      const seen = this.world.tutorialSeen ?? (this.world.tutorialSeen = []);
      if (!seen.includes(id)) seen.push(id);
    }
    this.clearKeys(); this.world.player.isMoving=false; this.world.panel=panel; this.publish(dismissTutorial);
  };
  toggleMute = () => {this.world.muted=!this.world.muted;soundEngine.muted=this.world.muted;this.publish(true);};
  toggleMotion = () => {this.world.reducedMotion=!this.world.reducedMotion;this.publish(true);};
  reset = () => {
    const {muted,reducedMotion,avatar}=this.world;
    this.world=freshWorld();this.world.muted=muted;this.world.reducedMotion=reducedMotion;this.world.avatar=avatar;
    this.world.notice=null;this.clearKeys();this.queued=null;if(this.noticeTimer){clearTimeout(this.noticeTimer);this.noticeTimer=null;}
    try { localStorage.removeItem(SAVE_KEY); } catch { /* ignore */ }
    this.saved=false;
    this.updateCamera(1,true);this.publish(true);
    this.notify('Permainan berhasil direset ke awal.', 'info');
  };
  face(direction: Direction) { this.world.player.dir=direction; }
  triggerEmote = (id: EmoteId) => {
    const w = this.world, p = w.player;
    if (this.blocked) return;
    this.clearKeys();w.path=[];w.destination=null;this.queued=null;p.isMoving=false;p.dir='down';
    w.emote = createActiveEmote(id, p.x, p.y);
    this.publish();
  };
  cancelEmote = () => {
    if (!this.world.emote) return;
    this.world.emote = null;
    this.publish();
  };
}