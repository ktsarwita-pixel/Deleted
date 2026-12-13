import { parseRemoteEmote } from '../canvas/emotes';
import { normalizeAvatar } from './avatar';
import { createClient, type RealtimeChannel } from '@supabase/supabase-js';
import type { GameEngine } from './engine';
import type { Direction, SceneType } from '../types/gameTypes';
import type { RemotePlayer } from './model';

// Publishable key: this grants only Supabase's anonymous/public access, never service-role access.
const supabase=createClient('https://aroenmfcdcmcfbrbpvoo.supabase.co','sb_publishable_XuXrlEA9wzaWmPtyNaeY3g_50UQyS83');
const ROOM_PATTERN=/^[A-F0-9]{20}$/;
export function newRoomCode() { return Array.from(crypto.getRandomValues(new Uint8Array(10)), n=>n.toString(16).padStart(2,'0')).join('').toUpperCase(); }
export function validRoomCode(code:string) { return ROOM_PATTERN.test(code); }
export type RoomStatus = 'connecting'|'connected'|'disconnected'|'error';
export class MultiplayerRoom {
  private channel:RealtimeChannel;
  private timer:ReturnType<typeof setInterval>|null=null;
  private peers=new Map<string,RemotePlayer & {seen:number}>();
  private id=crypto.randomUUID();
  private stopped=false;
  constructor(private engine:GameEngine, public readonly code:string, private name:string, private onStatus:(status:RoomStatus,count:number)=>void) {
    if(!validRoomCode(code)) throw new Error('Kode ruang tidak valid.');
    this.name=name.trim().slice(0,16)||'Pemain';
    this.channel=supabase.channel(`wira-room-${code}`,{config:{broadcast:{self:false},presence:{key:this.id}}});
    this.channel.on('broadcast',{event:'player'},({payload})=>this.receive(payload));
    this.channel.on('presence',{event:'sync'},()=>this.syncPresence());
    this.channel.subscribe(async status=>{
      if(this.stopped)return;
      if(status==='SUBSCRIBED') {
        await this.channel.track({name:this.name});
        if(this.stopped)return;
        this.onStatus('connected',Object.keys(this.channel.presenceState()).length);
        this.send();
        if(!this.timer)this.timer=setInterval(()=>{this.send();this.expire();},200);
      } else if(status==='CHANNEL_ERROR'||status==='TIMED_OUT'||status==='CLOSED') {
        if(this.timer){clearInterval(this.timer);this.timer=null;}
        this.onStatus(status==='CLOSED'?'disconnected':'error',0);
        this.peers.clear();this.engine.world.remotePlayers=[];
      }
    });
  }
  private syncPresence(){
    if(this.stopped)return;
    const members=this.channel.presenceState();
    for(const id of this.peers.keys()) if(!(id in members))this.peers.delete(id);
    this.engine.world.remotePlayers=Array.from(this.peers.values());
    this.onStatus('connected',Object.keys(members).length);
  }
  private send(){
    if(this.stopped)return;
    const w=this.engine.world,p=w.player;
    void this.channel.send({type:'broadcast',event:'player',payload:{id:this.id,name:this.name,avatar:normalizeAvatar(w.avatar),scene:w.scene,x:p.x,y:p.y,dir:p.dir,moving:p.isMoving,frame:p.animFrame,action:w.action?.type??null, emote:w.emote?{id:w.emote.id,age:w.emote.age}:null, fires:w.fires.filter(f=>f.intensity===0).map(f=>f.id)}});
  }
  private receive(raw:unknown){
    if(!raw||typeof raw!=='object')return;
    const v=raw as Record<string,unknown>;
    if(typeof v.id!=='string'||v.id===this.id||v.id.length>64||!(v.id in this.channel.presenceState()))return;
    if(!['house','village','bali','lombok'].includes(String(v.scene))||!['up','down','left','right'].includes(String(v.dir)))return;
    if(typeof v.x!=='number'||typeof v.y!=='number'||!Number.isFinite(v.x)||!Number.isFinite(v.y)||v.x < 0||v.x>4000||v.y<0||v.y>2000)return;
    const peer:RemotePlayer & {seen:number}={id:v.id,emote:parseRemoteEmote(v.emote,v.x,v.y),avatar:normalizeAvatar(v.avatar),name:typeof v.name==='string'?v.name.slice(0,16):'Pemain',scene:v.scene as SceneType,x:v.x,y:v.y,dir:v.dir as Direction,moving:v.moving===true,frame:typeof v.frame==='number'&&Number.isFinite(v.frame)?v.frame:0,action:v.action==='pick_strawberry'||v.action==='fill'||v.action==='pour'?v.action:null,seen:Date.now()};
    this.peers.set(peer.id,peer);this.engine.world.remotePlayers=Array.from(this.peers.values());
    if(Array.isArray(v.fires))this.engine.mergeRemoteFires(v.fires.filter((id:unknown):id is string=>typeof id==='string').slice(0,10));
  }
  private expire(){
    const now=Date.now();let changed=false;
    for(const [id,p] of this.peers)if(now-p.seen>5000){this.peers.delete(id);changed=true;}
    if(changed)this.engine.world.remotePlayers=Array.from(this.peers.values());
  }
  leave(){this.stopped=true;if(this.timer)clearInterval(this.timer);this.peers.clear();this.engine.world.remotePlayers=[];void supabase.removeChannel(this.channel);}
}
