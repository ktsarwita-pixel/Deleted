import type { RinjaniMission } from './rinjaniMission';
import type { Avatar } from './avatar';
import type { CollectibleItem, DialogueMessage, FireHotspot, PlayerState, SceneType, ShopItem } from '../types/gameTypes';
import type { BaliDonationState } from './baliDonation';
import type { ActiveEmote, EmoteId } from '../canvas/emotes';

export type IslandId = 'kalimantan' | 'bali' | 'lombok';
export function islandForScene(scene: SceneType): IslandId { return scene === 'bali' ? 'bali' : scene === 'lombok' ? 'lombok' : 'kalimantan'; }
export interface Point { x: number; y: number }
export type Panel = 'shop' | 'map' | 'help' | 'pause' | 'victory' | 'bali_donation' | 'strawberry_shop' | 'island_tutorial' | 'character' | 'bad_ending' | null;
export type Destination = 'exit' | 'savings' | 'wallet' | 'radio' | 'window' | 'home' | 'shop' | 'lake' | 'canal' | 'stream' | 'fire' | 'chief' | 'boat' | 'bali_shop' | 'bali_road' | 'bali_boat' | 'lombok_boat' | 'bali_ferry' | 'lombok_shop' | 'lombok_farm';

/**
 * One scoop of water, from first splash to full bucket back in Wira's hands.
 * Shared by the engine (action lifetime) and the renderer (choreography beats)
 * so the animation can never drift out of sync with the state machine.
 */
export const FILL_DURATION = 0.82;
export interface Interaction extends Point {
  id: string;
  label: string;
  stand: Point;
  radius: number;
  kind: Destination | 'collect';
}
export interface Effect extends Point {
  vx: number;
  vy: number;
  age: number;
  duration: number;
  color: string;
  size: number;
  gravity: number;
}
export interface PlayerAction { type: 'pour' | 'fill' | 'pick_strawberry'; age: number; target: Point }
export const STRAWBERRY_PRICE = 10000;
export const SHOP_VISITOR_ENTER = 2.4;
export const SHOP_VISITOR_INSIDE = 3.0;
export const SHOP_VISITOR_PURCHASE = 3.75;
export const SHOP_VISITOR_EXIT = 4.2;
export const SHOP_VISITOR_WALK_AWAY = 4.8;
export const SHOP_VISITOR_END = 7.2;
export interface StrawberryCustomer { age: number; quantity: number; sold: boolean; checked: boolean; variant: number; side: -1 | 1 }
export interface RemotePlayer { emote?:ActiveEmote|null; avatar?:Avatar; id:string; name:string; scene:SceneType; x:number; y:number; dir:import('../types/gameTypes').Direction; moving:boolean; frame:number; action:'pour'|'fill'|'pick_strawberry'|null }
export interface GameWorld {
  avatar?:Avatar;
  rinjaniEvacuation?:boolean;
  cinematicHidePlayer?:boolean;
  rinjaniMission?:RinjaniMission|null;
  rinjaniMissionComplete?:boolean;
  rinjaniDreamAge?:number|null;
  rinjaniRescueAge?:number|null;
  rinjaniRescueDone?:boolean;
  rinjaniRescueDialogueShown?:boolean;
  rinjaniRescueDialogueStep?:number;
  rinjaniRescueStart?:Point;
  rinjaniEvacuationAge?:number;
  rinjaniAnnouncementOpen?:boolean;
  remotePlayers?: RemotePlayer[];
  scene: SceneType;
  tutorialSeen?: IslandId[];
  player: PlayerState;
  fires: FireHotspot[];
  collectibles: CollectibleItem[];
  discovered: boolean;
  cutscene: number;
  dialogue: DialogueMessage | null;
  panel: Panel;
  prompt: Interaction | null;
  path: Point[];
  destination: Point | null;
  action: PlayerAction | null;
  effects: Effect[];
  time: number;
  transition: number;
  muted: boolean;
  reducedMotion: boolean;
  notice: { id: number; text: string; tone: 'success' | 'info' | 'error' } | null;
  emote?: ActiveEmote | null;
  aboardBoat?: boolean;
  voyageAge?: number | null;
  voyageReturning?: boolean;
  baliCutsceneAge?: number | null;
  baliSignReplaced?: boolean;
  baliCrewHired?: boolean;
  baliRoadRepaired?: boolean;
  baliDonations?: BaliDonationState;
  baliCrewSeenSeconds?: number;
  baliRepairTransitionAge?: number | null;
  uwaisScene?: number | null;
  uwaisMet?: boolean;
  uwaisPosition?: Point;
  modernVoyageAge?: number | null;
  modernVoyageReturning?: boolean;
  lombokCutsceneAge?: number | null;
  lombokShopOpened?: boolean;
  strawberryInventory?: number; // Wira carries these until delivered to the shop.
  strawberryShopStock?: number;
  strawberryPicked?: string[];
  strawberryCustomers?: StrawberryCustomer[];
  strawberryCustomerClock?: number;
  strawberrySold?: number;
  strawberryRevenue?: number;
  strawberryLastSale?: number;
  uwaisSceneAge?: number;
  uwaisApproachFrom?: number;
}
export interface GameSnapshot {
  rinjaniMission:RinjaniMission|null;
  rinjaniMissionAvailable:boolean;
  rinjaniDreamActive:boolean;
  rinjaniRescueActive:boolean;
  rinjaniRescueArrived:boolean;
  rinjaniEvacuation:boolean;
  rinjaniAnnouncementOpen:boolean;
  avatar:Avatar;
  scene: SceneType;
  tutorialSeen?: IslandId[];
  player: PlayerState;
  progress: number;
  discovered: boolean;
  cutscene: number;
  dialogue: DialogueMessage | null;
  panel: Panel;
  prompt: { id: string; label: string } | null;
  walking: boolean;
  muted: boolean;
  reducedMotion: boolean;
  notice: GameWorld['notice'];
  saved: boolean;
  activeEmote?: EmoteId | null;
  aboardBoat?: boolean;
  voyageActive?: boolean;
  modernVoyageActive?: boolean;
  modernVoyageReturning?: boolean;
  lombokCutsceneActive?: boolean;
  lombokShopOpened?: boolean;
  strawberryInventory?: number; // Wira carries these until delivered to the shop.
  strawberryShopStock?: number;
  strawberrySold?: number;
  strawberryRevenue?: number;
  strawberryLastSale?: number;
  uwaisMet?: boolean;
  voyageReturning?: boolean;
  baliCutsceneActive?: boolean;
  uwaisScene?: number | null;
  baliSignReplaced?: boolean;
  baliCrewHired?: boolean;
  baliRoadRepaired?: boolean;
}
export interface Viewport { x: number; y: number; scale: number; width: number; height: number }

export const SHOP_ITEMS: ShopItem[] = [
  { id: 'normal_bucket', name: 'Ember air', englishSub: 'Perlengkapan dasar', price: 12000, badge: '1 takar air', description: 'Ambil air dari danau untuk memadamkan satu titik api.', effectText: '+10% pemadaman setiap isi ulang' },
  { id: 'big_bucket', name: 'Ember besar', englishSub: 'Kapasitas dua kali lipat', price: 24000, badge: '2 takar air', description: 'Dua kali kapasitas ember biasa. Lebih sedikit perjalanan ke danau.', effectText: '2 kali siram sebelum mengisi ulang' },
  { id: 'new_boots', name: 'Sepatu baru', englishSub: 'Langkah lebih ringan', price: 22000, badge: '+20% kecepatan', description: 'Sepatu baru yang ringan dan empuk. Bergerak 20% lebih cepat di setiap perjalanan.', effectText: 'Langsung dipakai setelah dibeli' },
];