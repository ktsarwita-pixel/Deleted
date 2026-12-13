import { missionTarget, RINJANI_LAKE } from './game/rinjaniMission';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { GameEngine } from './game/engine';
import { MultiplayerRoom, newRoomCode, validRoomCode, type RoomStatus } from './game/multiplayer';
import { STRAWBERRY_PRICE, islandForScene, type Destination, type GameSnapshot } from './game/model';
import { BALI_REPAIR_COST } from './game/baliDonation';
import { BALI_SIZE, CUTSCENE, LOMBOK_SIZE, VILLAGE_SIZE } from './canvas/worldData';
import { renderGameWorld, warmupWorldAssets } from './canvas/pixelRenderer';
import { getFrame, warmupSprites } from './canvas/sprites';
import { HAIRS, OUTFITS, SKINS, normalizeAvatar, playerText, type Avatar } from './game/avatar';
import { warmupTrees } from './canvas/trees';
import { Icon, type IconName } from './components/Icon';
import { BigBucketPixelIcon, FireFlameIcon, NewShoesPixelIcon, NormalBucketPixelIcon, PortraitPixelArt, RupiahCoinIcon } from './components/PixelIcons';
import { Modal } from './components/Modal';
import { BadEndingArt } from './components/BadEndingArt';
import { WarungBudiModal } from './components/WarungBudiModal';
import { EMOTE_OPTIONS, EmoteWheel } from './components/EmoteWheel';
import { formatRupiah } from './utils/formatRupiah';

function GameCanvas({ engine }: { engine: GameEngine }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => engine.mount(ref.current!), [engine]);
  return <canvas ref={ref} className="game-canvas" tabIndex={0} aria-label={`Area permainan ${engine.world.avatar?.name ?? 'Wira'}. Gunakan WASD atau tombol panah untuk bergerak, E untuk berinteraksi. Klik tanah untuk berjalan.`}
    onPointerDown={e => { e.currentTarget.focus({ preventScroll: true }); engine.clickCanvas(e.clientX, e.clientY, e.pointerType === 'touch'); }} />;
}

function MobileJoystick({ engine }: { engine: GameEngine }) {
  const pointer = useRef<number | null>(null);
  const [held, setHeld] = useState(false);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  useEffect(() => () => engine.setAnalog(0, 0), [engine]);
  const move = (el: HTMLElement, x: number, y: number) => {
    const rect = el.getBoundingClientRect();
    const dx = x - rect.left - rect.width / 2;
    const dy = y - rect.top - rect.height / 2;
    const radius = rect.width * 0.36;
    const length = Math.hypot(dx, dy);
    const factor = length > radius ? radius / length : 1;
    const nx = dx * factor, ny = dy * factor;
    setOffset({ x: nx, y: ny });
    engine.setAnalog(nx / radius, ny / radius);
  };
  const release = () => { pointer.current = null; setHeld(false); setOffset({ x: 0, y: 0 }); engine.setAnalog(0, 0); };
  return <div className="mobile-joystick-wrap">
    <button type="button" className={`mobile-joystick ${held ? 'is-held' : ''}`} aria-label="Joystick gerak" title="Geser untuk bergerak ke segala arah"
      onPointerDown={e => { e.preventDefault(); pointer.current = e.pointerId; setHeld(true); e.currentTarget.setPointerCapture(e.pointerId); move(e.currentTarget, e.clientX, e.clientY); }}
      onPointerMove={e => { if (pointer.current === e.pointerId) move(e.currentTarget, e.clientX, e.clientY); }}
      onPointerUp={e => { if (pointer.current === e.pointerId) release(); }}
      onPointerCancel={release} onLostPointerCapture={release}>
      <span className="joystick-ring" />
      <span className="joystick-thumb" style={{ transform: `translate(${offset.x}px, ${offset.y}px)` }}><Icon name="pin" size={20} /></span>
    </button>
    <span className="joystick-caption">GESER UNTUK GERAK</span>
  </div>;
}

function currentMission(s: GameSnapshot): { number: string; title: string; description: string; button: string; destination: Destination; icon: IconName } {
  if (s.scene === 'lombok') return s.strawberryInventory ? {number:'LOMBOK',title:'Antar hasil panen!',description:`Bawa ${s.strawberryInventory} stroberi ke toko dan masukkan ke stok.`,button:'Menuju toko',destination:'lombok_shop',icon:'pin'} : {number:'LOMBOK',title:'Panen stroberi!',description:`Petik stroberi untuk mengisi toko. Stok toko: ${s.strawberryShopStock ?? 0} buah.`,button:'Menuju kebun',destination:'lombok_farm',icon:'leaf'};
  if (s.scene === 'bali') {
    return {
      number: 'BALI',
      title: s.uwaisMet ? 'Berlayar ke Lombok.' : 'Donasi Perbaikan Jalan.',
      description: s.uwaisMet ? 'Dermaga baru terbuka. Naik kapal modern menuju Lombok!' : s.baliRoadRepaired ? 'Jalan sudah bersih dan lalu lintas kembali ramai!' : s.baliCrewHired ? 'Tim sedang memperbaiki jalan. Lihat mereka bekerja!'  : `Kumpulkan ${formatRupiah(BALI_REPAIR_COST)} untuk mempekerjakan tim. Dekati posko agar warga dapat berdonasi.`,
      button: s.uwaisMet ? 'Menuju kapal Lombok' : 'Cek Posko Donasi',
      destination: s.uwaisMet ? 'bali_ferry' : 'bali_shop',
      icon: 'pin',
    };
  }
  if(s.progress===100) {
    if (s.scene === 'house') return { number:'SELESAI',title:'Hutan kembali bernapas.',description:'Semua titik api sudah padam! Keluar rumah dan kunjungi dermaga laut selatan menuju Pulau Bali.',button:'Jelajahi desa',destination:'exit',icon:'leaf' };
    if (s.aboardBoat) return { number:'PELABUHAN',title:'Di atas Perahu Bali!',description:'Perahu siap menyeberang ke Pulau Bali di petualangan berikutnya. Tekan E atau jalan ke kiri untuk turun ke dermaga.',button:'Turun ke dermaga',destination:'boat',icon:'pin' };
    return { number:'SELESAI',title:'Hutan kembali bernapas.',description:'Semua titik api sudah padam! Naik perahu di dermaga laut selatan danau untuk menuju Pulau Bali.',button:'Menuju perahu Bali',destination:'boat',icon:'pin' };
  }
  if(!s.discovered) return { number:'01',title:'Ada sesuatu di luar...',description:`${s.avatar.name} mencium bau asap. Jelajahi rumah, lalu periksa keadaan di luar.`,button:'Keluar rumah',destination:'exit',icon:'home' };
  if(s.scene==='house') return { number:'02',title:'Desa membutuhkanmu.',description:'Kembali ke luar dan lanjutkan perjalanan untuk menyelamatkan hutan.',button:'Keluar rumah',destination:'exit',icon:'home' };
  if(s.player.bucketType==='none') return { number:'02',title:'Siapkan perlengkapan.',description:'Kunjungi Warung Budi dan beli ember untuk mengambil air dari danau.',button:'Menuju Warung Budi',destination:'shop',icon:'bag' };
  if(!s.player.waterUnits) {
    const x = s.scene==='village' ? s.player.x : 0;
    const source: { destination: Destination; button: string; where: string } = x > 2000
      ? { destination: 'stream', button: 'Menuju sungai gambut', where: 'sungai gambut di suaka timur' }
      : x > 920
        ? { destination: 'canal', button: 'Menuju kanal gambut', where: 'kanal sekat bakar hutan' }
        : { destination: 'lake', button: 'Menuju danau', where: 'dermaga danau desa' };
    return { number:'03',title:'Setiap tetes berarti.',description:`Embermu kosong. Isi ulang cepat di ${source.where}.`,button:source.button,destination:source.destination,icon:'drop' };
  }
  return { number:'04',title:'Bawa harapan ke hutan.',description:'Air sudah siap. Dekati titik api dan siram hingga seluruh api padam.',button:'Menuju titik api',destination:'fire',icon:'shield' };
}

function Sidebar({ state:s, engine }: { state:GameSnapshot; engine:GameEngine }) {
  const mission=currentMission(s);
  return <aside className="sidebar" aria-label={`Informasi dan misi ${s.avatar.name}`}>
    <div className="player-profile"><div className="profile-portrait"><PortraitPixelArt size={52} avatar={s.avatar} /></div><div><h2>{s.avatar.name}</h2><span>Warga Desa Rantau</span></div><span className="online-dot" title="Siap berpetualang" /></div>
    <section className="wallet"><div className="section-label"><RupiahCoinIcon size={21} /><span>Uang {s.avatar.name}</span></div><strong key={s.player.rupiah} className="wallet-value">{formatRupiah(s.player.rupiah)}</strong></section>
    <section className="mission-section"><div className="section-heading"><span className="section-label"><Icon name="shield" size={16} />MISI SAAT INI</span><span className="chapter-number">{mission.number}</span></div><h3>{mission.title}</h3><p>{mission.description}</p>
      <button className="mission-button" disabled={!!s.dialogue} onClick={()=>engine.go(mission.destination)}>{s.walking?'Sedang berjalan...':mission.button}<Icon name="arrow" size={17} /></button>
    </section>
    <section className="progress-section"><div className="section-heading"><span className="section-label">PEMADAMAN HUTAN</span><strong className={s.progress===100?'completed-text':''}>{s.progress}<small>%</small></strong></div>
      <div className="fire-progress" role="progressbar" aria-label="Kemajuan pemadaman hutan" aria-valuemin={0} aria-valuemax={100} aria-valuenow={s.progress}>{Array.from({length:10},(_,i)=><span key={i} className={i<s.progress/10?'is-complete':''}/>)}</div>
      <p>{s.progress/10} dari 10 titik api padam <Icon name="leaf" size={14} /></p>
    </section>
    <section className="equipment-section"><div className="section-label">PERLENGKAPAN</div>
      <button className="equipment-row" onClick={()=>engine.setPanel('shop')} aria-label="Lihat perlengkapan ember di Warung Budi">
        <span className={`equipment-art ${s.player.bucketType==='none'?'not-owned':''}`}>{s.player.bucketType==='big'?<BigBucketPixelIcon filled={s.player.waterUnits>0} size={36}/>:<NormalBucketPixelIcon filled={s.player.waterUnits>0} size={36}/>}</span>
        <span><strong>{s.player.bucketType==='big'?'Ember besar':'Ember air'}</strong><small>{s.player.bucketType==='none'?'Belum dimiliki':`${s.player.waterUnits} / ${s.player.maxWaterUnits} takar air`}</small></span>
        {s.player.bucketType!=='none'?<span className="water-units">{Array.from({length:s.player.maxWaterUnits},(_,i)=><Icon key={i} name="drop" size={14} className={i<s.player.waterUnits?'filled':''}/>)}</span>:<Icon name="chevron" size={15}/>}
      </button>
      <button className="equipment-row" onClick={()=>engine.setPanel('shop')} aria-label="Lihat sepatu baru di Warung Budi"><span className={`equipment-art ${!s.player.hasNewShoes?'not-owned':''}`}><NewShoesPixelIcon size={36}/></span><span><strong>Sepatu baru</strong><small>{s.player.hasNewShoes?'Kecepatan +20%':'Kecepatan normal'}</small></span><Icon name={s.player.hasNewShoes?'check':'chevron'} size={15}/></button>
    </section>
  </aside>;
}

function VillageMap({ engine,state }: {engine:GameEngine;state:GameSnapshot}) {
  const ref=useRef<HTMLCanvasElement>(null);
  const inBali = state.scene === 'bali';
  const inLombok = state.scene === 'lombok';
  const mapSize = inBali ? BALI_SIZE : inLombok ? LOMBOK_SIZE : VILLAGE_SIZE;
  const mapH=Math.round(745*mapSize.height/mapSize.width);
  useEffect(()=>{
    const ctx=ref.current!.getContext('2d')!;
    const world={...engine.world,scene:(inBali?'bali':inLombok?'lombok':'village') as 'bali'|'lombok'|'village',prompt:null,path:[],destination:null,effects:[],action:null,transition:0,reducedMotion:true,player:{...engine.world.player,x:state.scene==='house'?210:engine.world.player.x,y:state.scene==='house'?300:engine.world.player.y}};
    renderGameWorld(ctx,world,{x:mapSize.width/2,y:mapSize.height/2,width:745,height:mapH,scale:745/mapSize.width},{preview:true});
  },[engine,state.scene,state.progress,state.baliSignReplaced,state.player.x,state.player.y,inBali,inLombok,mapSize.width,mapSize.height,mapH]);
  return <><p className="modal-description">{playerText(state.scene==='house'?'Kamu masih di dalam rumah. Keluar dahulu untuk menjelajahi desa.':inBali?'Peta Kota Singaraja: pilih pelabuhan, jalan rusak, atau posko donasi. Wira akan mencari jalan.':'Pilih tujuan di Desa Rantau, Pelabuhan Selatan, atau Hutan Gambut. Wira akan otomatis mencari jalan.',state.avatar.name)}</p>
    <div className="village-map"><canvas ref={ref} width={745} height={mapH} aria-label={inBali?'Peta Kota Singaraja: pelabuhan, jalan rusak, dan posko donasi':'Peta Desa Rantau dengan rumah, warung, danau dan hutan'}/>
      {((inLombok ? [{id:'lombok_boat',label:'Kapal ke Bali',x:19,y:27,icon:'pin'}] : inBali ? [
        ...(state.uwaisMet ? [{id:'bali_ferry',label:'Kapal Lombok',x:76,y:27,icon:'pin'}] : []),
        {id:'bali_boat',label:'Pelabuhan',x:18,y:27,icon:'pin'},
        {id:'bali_road',label:'Jalan Rusak',x:39,y:65,icon:'shield'},
        {id:'bali_shop',label:'Posko Donasi',x:62,y:49,icon:'bag'},
      ] : [
        {id:'home',label:`Rumah ${state.avatar.name}`,x:8,y:22,icon:'home'},
        {id:'shop',label:'Warung Budi',x:21,y:17,icon:'bag'},
        {id:'chief',label:'Posko RT',x:31,y:20,icon:'shield'},
        {id:'lake',label:'Danau',x:16,y:47,icon:'drop'},
        {id:'boat',label:'Dermaga Bali',x:17,y:88,icon:'pin'},
        {id:'canal',label:'Kanal Gambut',x:52,y:37,icon:'drop'},
        {id:'stream',label:'Sungai Gambut',x:86,y:23,icon:'drop'},
        {id:'fire',label:state.progress===100?'Hutan aman':'Titik api',x:63,y:35,icon:'leaf'},
      ]) as {id:Destination;label:string;x:number;y:number;icon:IconName}[]).map(p=><button key={p.id} className="map-marker" style={{left:`${p.x}%`,top:`${p.y}%`}} disabled={state.scene==='house'||!!state.dialogue||(p.id==='fire'&&state.progress===100)} onClick={()=>engine.go(p.id)}><Icon name={p.icon} size={14}/>{p.label}</button>)}
      {state.scene!=='house' && <span className="map-player" style={{left:`${state.player.x/mapSize.width*100}%`,top:`${state.player.y/mapSize.height*100}%`}} aria-label={`Posisi ${state.avatar.name}`} title={`Posisi ${state.avatar.name}`}><span>{state.avatar.name}</span></span>}
    </div>
    {state.scene==='house'&&<button className="button button-primary map-exit" onClick={()=>engine.go('exit')}>Keluar rumah<Icon name="arrow" size={17}/></button>}
  </>;
}

function Help({name}:{name:string}) {
  return <><p className="modal-description">Kamu adalah {name}, warga Kalimantan. Mulai dari rumah, temukan sumber asap, dan bantu selamatkan hutan. Di ponsel, geser joystick untuk berjalan ke segala arah atau sentuh tujuan di peta.</p>
    <div className="help-steps">{[
      ['01','Jelajahi rumah','Klik atau sentuh tanah untuk berjalan. Sentuh objek untuk otomatis mendekat dan berinteraksi, atau tekan E saat di dekatnya. Ambil tabungan sebelum keluar.'],
      ['02','Beli perlengkapan','Ember air Rp 12.000,00. Ember besar Rp 24.000,00 menampung dua kali air. Sepatu baru Rp 22.000,00 menambah kecepatan 20%.'],
      ['03','Isi air, lalu padamkan','Isi ember di dermaga danau. Siram titik api untuk menambah progres 10% dan menerima bantuan Rp 6.000,00. Ulangi hingga 100%.'],
    ].map(([n,h,p])=><div key={n}><span>{n}</span><div><h3>{h}</h3><p>{p}</p></div></div>)}</div>
    <div className="help-shortcuts"><span><kbd>W A S D</kbd> atau panah untuk bergerak</span><span><kbd>E</kbd> berinteraksi</span><span><kbd>G</kbd> roda emote</span><span><kbd>B</kbd> warung</span><span><kbd>M</kbd> peta</span><span><kbd>Esc</kbd> jeda</span></div>
    <p className="safety-note"><Icon name="shield" size={19}/><span>Ini permainan fiksi. Di dunia nyata, jangan mendekati karhutla. Jauhi asap, evakuasi ke tempat aman, dan hubungi petugas.</span></p>
  </>;
}

function IslandTutorial({state,onClose}:{state:GameSnapshot;onClose:()=>void}) {
  const island=islandForScene(state.scene);
  const guide=island==='bali' ? {
    tag:'PULAU BALI', title:'Bantu perbaiki jalan', intro:'Posko Donasi dibuka setelah Wira menemukan jalan rusak dan ruko kosong.',
    steps:[['Datangi posko','Dekati Posko Donasi. Saat Wira berada di dekatnya, warga berkesempatan menyumbang Rp 50.000,00.'],['Pekerjakan tim','Kumpulkan Rp 1.500.000,00 di uang Wira, buka posko, lalu pilih Pekerjakan tim.'],['Saksikan perbaikan','Lihat tim bekerja hingga jalan selesai, lalu temui Uwais. Setelah itu, kapal modern ke Lombok terbuka.']]
  } : island==='lombok' ? {
    tag:'PULAU LOMBOK',title:'Bangun toko stroberi',intro:'Bantu Wira mengisi Strawberry Wira dan melayani warga.',
    steps:[['Petik di kebun','Dekati petak stroberi dan tekan E atau tombol interaksi. Setiap petak memberi 5 buah untuk dibawa Wira.'],['Antar ke toko','Kunjungi Strawberry Wira, buka toko dan pilih Masukkan ke stok toko. Stroberi yang masih dibawa belum bisa dibeli.'],['Layani pelanggan','Setiap 3 detik ada peluang 80% warga datang. Mereka membeli 5–10 buah jika stok mencukupi, seharga Rp 10.000,00 per buah.']]
  } : {
    tag:'PULAU KALIMANTAN',title:'Selamatkan hutan',intro:'Jelajahi rumah Wira, periksa asap di luar, lalu bantu padamkan kebakaran.',
    steps:[['Siapkan perlengkapan','Ambil tabungan jika perlu, lalu kunjungi Warung Budi dan beli ember air.'],['Ambil air','Dekati dermaga danau, lalu gunakan tombol interaksi untuk mengisi ember.'],['Padamkan api','Dekati titik api dan siram. Isi ulang saat air habis; padamkan 10 titik api untuk menyelesaikan misi.'],['Lanjutkan perjalanan','Setelah semua api padam, kunjungi perahu di dermaga selatan danau untuk berlayar ke Bali.']]
  };
  return <div className="island-guide"><div className="island-guide-hero"><span>{guide.tag} · MISI PULAU</span><h3>{guide.title}</h3><p>{playerText(guide.intro,state.avatar.name)}</p></div>
    <ol>{guide.steps.map(([title,description],i)=><li key={title}><span className="island-guide-number">{String(i+1).padStart(2,'0')}</span><div><h4>{title}</h4><p>{playerText(description,state.avatar.name)}</p></div></li>)}</ol>
    <div className="island-guide-tip"><strong>Cara bermain</strong><p>Gunakan WASD / tombol panah atau joystick untuk bergerak. Dekati objek dan tekan E atau tombol interaksi. Tombol misi membantu menuju tujuan.</p></div>
    <button className="button button-primary island-guide-done" onClick={onClose}>Mengerti, mulai petualangan <Icon name="arrow" size={16}/></button>
    <small>Ingin melihat lagi? Buka Panduan dan pilih panduan pulau.</small>
  </div>;
}

function PauseSettings({engine,state}:{engine:GameEngine;state:GameSnapshot}) {
  const [confirm,setConfirm]=useState(false);
  return <>
    <p className="modal-description">Tarik napas sejenak. Petualanganmu menunggu.</p>
    <button className="settings-row" onClick={engine.toggleMute}><span><Icon name={state.muted?'muted':'sound'}/>Efek suara</span><span className={`switch ${!state.muted?'on':''}`} role="switch" aria-checked={!state.muted} aria-label="Efek suara"><i/></span></button>
    <button className="settings-row" onClick={engine.toggleMotion}><span><Icon name="leaf"/>Kurangi gerakan dekoratif</span><span className={`switch ${state.reducedMotion?'on':''}`} role="switch" aria-checked={state.reducedMotion} aria-label="Kurangi gerakan dekoratif"><i/></span></button>
    <button className="button button-primary resume-button" onClick={()=>engine.setPanel(null)}><Icon name="play" size={17}/>Lanjutkan petualangan</button>
    {!confirm?<button className="text-button reset-button" onClick={()=>setConfirm(true)}><Icon name="reset" size={16}/>Ulang dari awal</button>:<div className="reset-confirm"><p>Hapus progres dan mulai lagi dari rumah {state.avatar.name}?</p><div><button className="button button-secondary" onClick={()=>setConfirm(false)}>Batal</button><button className="button button-danger" onClick={engine.reset}>Ya, mulai ulang</button></div></div>}
  </>;
}

function CharacterCreator({avatar,onSave,onCancel}:{avatar:Avatar;onSave:(avatar:Avatar)=>void;onCancel:()=>void}) {
  const [draft,setDraft]=useState<Avatar>({...avatar});
  const canvas=useRef<HTMLCanvasElement>(null);
  useEffect(()=>{const c=canvas.current?.getContext('2d');if(!c)return;c.clearRect(0,0,144,192);c.imageSmoothingEnabled=false;const frame=getFrame({who:'wira',avatar:normalizeAvatar(draft),dir:'down',pose:'stand',frame:0,blink:false,holding:false,newShoes:false,flutter:0,breath:0,mouth:false,glance:0,sway:0});c.drawImage(frame,0,0,144,192);},[draft]);
  const swatches=(label:string,field:'skin'|'outfit'|'hair',colors:readonly (readonly string[])[]) => <fieldset className="creator-field"><legend>{label}</legend><div className="creator-swatches">{colors.map((colors,i)=><button type="button" key={i} aria-label={`${label} ${i+1}`} aria-pressed={draft[field]===i} className={`creator-swatch ${draft[field]===i?'selected':''}`} style={{background:colors[0]}} onClick={()=>setDraft({...draft,[field]:i})}><span>{draft[field]===i?'✓':''}</span></button>)}</div></fieldset>;
  return <div className="creator"><div className="creator-stage"><div className="creator-sky"><span className="creator-cloud creator-cloud-one"/><span className="creator-cloud creator-cloud-two"/><span className="creator-sun"/><canvas ref={canvas} width={144} height={192} aria-label="Pratinjau karakter"/><span className="creator-shadow"/></div><div className="creator-id"><span>PLAYER 01</span><strong>{draft.name.trim()||'Wira'}</strong><small>SIAP MENJELAJAH NUSANTARA</small></div></div>
    <div className="creator-controls"><div className="creator-heading"><span>✦ BUAT PAHLAWANMU</span><h3>Karakter kamu</h3><p>Pilih penampilan untuk petualanganmu.</p></div><label className="room-label">NAMA PEMAIN<input maxLength={16} value={draft.name} onChange={e=>setDraft({...draft,name:e.target.value})} placeholder="Nama pemain"/></label>{swatches('WARNA KULIT','skin',SKINS)}{swatches('PAKAIAN','outfit',OUTFITS)}{swatches('WARNA RAMBUT','hair',HAIRS)}<fieldset className="creator-field"><legend>GAYA RAMBUT</legend><div className="creator-styles">{['Ikat kepala','Pendek','Sanggul'].map((label,i)=><button type="button" key={label} className={draft.style===i?'selected':''} aria-pressed={draft.style===i} onClick={()=>setDraft({...draft,style:i})}>{label}</button>)}</div></fieldset><div className="creator-actions"><button type="button" className="start-secondary" onClick={onCancel}>Batal</button><button type="button" className="start-primary" onClick={()=>onSave(normalizeAvatar(draft))}><b>Simpan karakter</b><Icon name="check" size={16}/></button></div></div></div>;
}

function MainMenu({engine,state,onPlay,onJoin,testMode}:{engine:GameEngine;state:GameSnapshot;onPlay:()=>void;onJoin:(code:string,name:string)=>void;testMode:boolean}) {
  const [screen,setScreen]=useState<'main'|'settings'|'online'|'character'>(testMode?'online':'main');
  const [name,setName]=useState(state.avatar.name);
  const [roomCode,setRoomCode]=useState('');
  const [roomError,setRoomError]=useState('');
  const [confirmNew,setConfirmNew]=useState(false);
  return <main className="start-menu"><div className="start-landscape" aria-hidden="true"><div className="start-sun"/><div className="start-hills start-hills-back"/><div className="start-hills start-hills-front"/><div className="start-water"/><div className="start-trees"/></div>
    <div className="start-content"><header className="start-brand"><FireFlameIcon size={34}/><span>KARHUTLA <small>KISAH DARI NUSANTARA</small></span></header>
      <section className="start-card"><div className="start-kicker">PETUALANGAN PIXEL NUSANTARA</div><h1>Petualangan<br/><em>{state.avatar.name}.</em></h1><p className="start-description">Dari hutan Kalimantan hingga pesisir Lombok. Satu perjalanan, banyak cerita.</p>
      {screen==='main' && <div className="start-actions">
        <button className="start-primary" onClick={onPlay}><span><b>{state.saved?'Lanjutkan petualangan':'Mulai petualangan'}</b><small>{state.saved?'Lanjutkan progres tersimpan':'Bermain sendiri'}</small></span><Icon name="arrow" size={19}/></button>
        {state.saved && (!confirmNew?<button className="start-secondary" onClick={()=>setConfirmNew(true)}>Petualangan baru <Icon name="reset" size={16}/></button>:<div className="start-confirm"><p>Mulai baru akan menghapus progres tersimpan. Yakin?</p><div><button onClick={()=>setConfirmNew(false)}>Batal</button><button onClick={()=>{engine.reset();onPlay();}}>Ya, mulai baru</button></div></div>)}
        <button className="start-secondary" onClick={()=>setScreen('character')}>Buat karakter <Icon name="leaf" size={17}/></button>
        <button className="start-secondary" onClick={()=>setScreen('online')}>Multiplayer online <Icon name="arrow" size={17}/></button>
        <button className="start-secondary" onClick={()=>setScreen('settings')}>Pengaturan <Icon name="chevron" size={17}/></button>
      </div>}
      {screen==='character' && <CharacterCreator avatar={state.avatar} onCancel={()=>setScreen('main')} onSave={a=>{engine.setAvatar(a);setName(a.name);setScreen('main');}}/>}
      {screen==='settings' && <div className="start-submenu"><h2>Pengaturan</h2><button className="settings-row" onClick={engine.toggleMute}><span><Icon name={state.muted?'muted':'sound'}/>Efek suara</span><span className={`switch ${!state.muted?'on':''}`} role="switch" aria-checked={!state.muted}><i/></span></button><button className="settings-row" onClick={engine.toggleMotion}><span><Icon name="leaf"/>Kurangi gerakan</span><span className={`switch ${state.reducedMotion?'on':''}`} role="switch" aria-checked={state.reducedMotion}><i/></span></button><button className="start-back" onClick={()=>setScreen('main')}>← Kembali</button></div>}
      {screen==='online' && <div className="start-submenu"><h2>Multiplayer online</h2><p>Buat ruang dan bagikan kodenya, atau bergabung dengan kode teman. Api hutan dibagi; uang, barang, dan cerita tetap milik masing-masing.</p><button className="creator-online-link" onClick={()=>setScreen('character')}>✦ Ubah penampilan karakter</button><label className="room-label">NAMA PEMAIN<input value={name} maxLength={16} onChange={e=>setName(e.target.value)} placeholder="Nama pemain"/></label><button className="start-primary room-button" onClick={()=>{try{onJoin(newRoomCode(),name);}catch{setRoomError('Tidak dapat membuat ruang di perangkat ini.');}}}><b>Buat ruang baru</b><Icon name="arrow" size={17}/></button><div className="room-divider">ATAU BERGABUNG</div><label className="room-label">KODE RUANG<input value={roomCode} maxLength={20} onChange={e=>setRoomCode(e.target.value.toUpperCase().replace(/[^A-F0-9]/g,''))} placeholder="20 karakter kode ruang" autoComplete="off"/></label>{roomError&&<p role="alert">{roomError}</p>}<button className="start-secondary room-button" onClick={()=>{if(!validRoomCode(roomCode)){setRoomError('Masukkan kode ruang 20 karakter yang benar.');return;}setRoomError('');onJoin(roomCode,name);}}>Gabung ruang <Icon name="arrow" size={17}/></button><button className="start-back" onClick={()=>setScreen('main')}>← Kembali</button></div>}
      </section><footer className="start-footer"><span>HUTAN KITA · MASA DEPAN KITA</span><span>BAHASA INDONESIA</span></footer></div></main>;
}

export default function App() {
  const [engine]=useState(()=>new GameEngine());
  const [inGame,setInGame]=useState(false);
  const roomRef=useRef<MultiplayerRoom|null>(null);
  const [room,setRoom]=useState<{code:string;status:RoomStatus;count:number}|null>(null);
  const [copied,setCopied]=useState(false);
  const query = typeof window === 'undefined' ? '' : window.location.search;
  const testMode = /(?:^|[?&/])test(?:[=&/]|$)/i.test(query);
  const leaveRoom=()=>{roomRef.current?.leave();roomRef.current=null;setRoom(null);};
  const joinRoom=(code:string,name:string)=>{
    leaveRoom();engine.setAvatar({...normalizeAvatar(engine.world.avatar), name:name.trim()||'Wira'});setRoom({code,status:'connecting',count:0});setInGame(true);
    roomRef.current=new MultiplayerRoom(engine,code,name,(status,count)=>setRoom({code,status,count}));
  };
  useEffect(()=>()=>roomRef.current?.leave(),[]);
  const state=useSyncExternalStore(engine.subscribe,engine.getSnapshot,engine.getSnapshot);
  const consoleRef=useRef<HTMLElement>(null);
  const [isFullscreen,setFullscreen]=useState(false);
  const [emoteWheelOpen,setEmoteWheelOpen]=useState(false);
  const [resetConfirmOpen,setResetConfirmOpen]=useState(false);
  const adminEnabled = /(?:^|[?&/])admin(?:[=&/]|$)/i.test(query);
  const [adminOpen,setAdminOpen]=useState(false);
  const [adminAmount,setAdminAmount]=useState('50000');
  const [adminMessage,setAdminMessage]=useState('');

  useEffect(()=>{
    const idle = (window as unknown as { requestIdleCallback?: (cb: () => void) => number }).requestIdleCallback;
    const run = () => { warmupSprites(); warmupTrees(); warmupWorldAssets(); };
    if (idle) { const id = idle(run); return () => (window as unknown as { cancelIdleCallback?: (n: number) => void }).cancelIdleCallback?.(id); }
    const t = window.setTimeout(run, 120);
    return () => window.clearTimeout(t);
  },[]);

  // Show each island's guide once, after its arrival story/dialogue finishes.
  useEffect(()=>{
    const island=islandForScene(state.scene);
    if (inGame && !(state.tutorialSeen ?? []).includes(island) && !resetConfirmOpen && !adminOpen && !state.panel && !state.dialogue && state.cutscene < 0 && !engine.blocked) engine.setPanel('island_tutorial');
  },[state,engine,resetConfirmOpen,adminOpen,inGame]);

  useEffect(()=>{
    if(state.panel||state.dialogue||state.cutscene>=0||state.uwaisScene!=null) setEmoteWheelOpen(false);
  },[state.panel,state.dialogue,state.cutscene,state.uwaisScene]);

  useEffect(()=>{
    const down=(e:KeyboardEvent)=>{
      if(!inGame)return;
      if(e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey) return;
      const target=e.target as HTMLElement;
      if(target.closest('[role="dialog"]')||['INPUT','TEXTAREA','SELECT'].includes(target.tagName)) return;
      const key=e.key.toLowerCase();
      if(['w','a','s','d','arrowup','arrowleft','arrowdown','arrowright'].includes(key)) { e.preventDefault();engine.setKey(key,true);return; }
      if(e.repeat) return;
      if(key==='escape') {
        e.preventDefault();
        if(resetConfirmOpen)setResetConfirmOpen(false);
        else if(emoteWheelOpen)setEmoteWheelOpen(false);
        else if(engine.world.panel)engine.setPanel(null);else if(engine.world.dialogue)engine.skipCutscene();else engine.setPanel('pause');
      } else if(key==='g') {
        if(!engine.world.panel&&!engine.world.dialogue&&engine.world.cutscene<0&&engine.world.uwaisScene==null) {
          e.preventDefault();
          setEmoteWheelOpen(v=>!v);
        }
      } else if(['1','2','3','4'].includes(key)&&!engine.world.panel&&!engine.world.dialogue&&engine.world.cutscene<0&&engine.world.uwaisScene==null) {
        const picked=EMOTE_OPTIONS.find(o=>o.hotkey===key);
        if(picked) { e.preventDefault(); engine.triggerEmote(picked.id); setEmoteWheelOpen(false); }
      } else if(key==='e'||((key===' '||key==='enter')&&target.tagName!=='BUTTON')) {e.preventDefault();engine.interact();}
      else if(key==='m') {e.preventDefault();engine.setPanel(engine.world.panel==='map'?null:'map');}
      else if(key==='b') {e.preventDefault();engine.setPanel(engine.world.panel==='shop'?null:'shop');}
    };
    const up=(e:KeyboardEvent)=>engine.setKey(e.key,false);
    const onFullscreen=()=>setFullscreen(!!document.fullscreenElement);
    window.addEventListener('keydown',down);window.addEventListener('keyup',up);document.addEventListener('fullscreenchange',onFullscreen);
    return()=>{window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);document.removeEventListener('fullscreenchange',onFullscreen);};
  },[engine,emoteWheelOpen,resetConfirmOpen,inGame]);

  const toggleFullscreen=async()=>{
    try { if(document.fullscreenElement)await document.exitFullscreen();else if(consoleRef.current?.requestFullscreen)await consoleRef.current.requestFullscreen();else engine.notify('Layar penuh tidak tersedia di peramban ini.'); }
    catch { engine.notify('Peramban tidak mengizinkan layar penuh.'); }
  };
  const closePanel=()=>engine.setPanel(null);
  const panelTitle=state.panel==='bad_ending'?'Akhir yang buruk':state.panel==='character'?'Buat karakter':state.panel==='island_tutorial'?'Panduan Pulau':state.panel==='strawberry_shop'?`Strawberry ${state.avatar.name}`:state.panel==='bali_donation'?'Posko Donasi Jalan':state.panel==='shop'?'Warung Budi':state.panel==='map'?(state.scene==='bali'?'Peta Kota Singaraja · Bali':state.scene==='lombok'?'Peta Pelabuhan Lombok':'Peta Desa Rantau'):state.panel==='help'?'Bekal petualanganmu':state.panel==='victory'?'Hutan kembali bernapas.':'Permainan dijeda';
  const mission=state.rinjaniMission;
  const nearLake=!!mission&&Math.hypot(mission.x-RINJANI_LAKE.x,mission.y-RINJANI_LAKE.y)<100;
  const nearFire=!!mission&&missionTarget(mission)>=0;
  const missionReady=!!mission&&!mission.action&&!mission.complete&&((nearLake&&mission.water<100)||(nearFire&&mission.water>0));
  const missionLabel=mission?.action==='refill'?'Mengisi air…':mission?.action==='spray'?'Menyiram api…':nearLake&&(mission?.water??100)<100?'Isi air danau':nearFire&&(mission?.water??0)>0?'Buka katup · Siram':'Terbang ke '+((mission?.water??0)>0?'api':'danau');
  const canAct=!!state.prompt&&!state.dialogue&&!state.panel&&!mission;

  if(!inGame) return <MainMenu engine={engine} state={state} onPlay={()=>setInGame(true)} onJoin={joinRoom} testMode={testMode}/>;

  return <div className={`app-shell ${state.reducedMotion?'reduce-motion':''}`}>
    <header className="site-header">
      <a className="brand" href="#permainan" aria-label="Karhutla, ke permainan"><FireFlameIcon size={38}/><div><span className="brand-name">KARHUTLA</span><span className="brand-caption">KISAH DARI KALIMANTAN</span></div></a>
      <nav className="main-nav" aria-label="Navigasi utama">
        <button className="nav-link" onClick={()=>{leaveRoom();engine.setPanel(null);setInGame(false);}}><Icon name="home" size={16}/><span>Menu</span></button>
        <button className="nav-link" onClick={()=>engine.setPanel('character')}><Icon name="leaf" size={16}/><span>Karakter</span></button>
        <button className={!state.panel?'nav-link active':'nav-link'} onClick={closePanel} aria-label="Permainan"><Icon name="play" size={16}/><span>Permainan</span></button>
        <button className={state.panel==='map'?'nav-link active':'nav-link'} onClick={()=>engine.setPanel('map')} aria-label="Peta desa"><Icon name="map" size={17}/><span>Peta desa</span></button>
        <button className={state.panel==='help'?'nav-link active':'nav-link'} onClick={()=>engine.setPanel('help')} aria-label="Panduan"><Icon name="help" size={17}/><span>Panduan</span></button>
      </nav>
      <div className="header-actions"><span className="sound-label">{state.muted?'Suara mati':'Suara aktif'}</span><button className="icon-button" onClick={engine.toggleMute} aria-label={state.muted?'Aktifkan suara':'Matikan suara'} aria-pressed={!state.muted}><Icon name={state.muted?'muted':'sound'} size={19}/></button><span className="header-separator"/><button className="header-reset-button" onClick={()=>{setEmoteWheelOpen(false);setResetConfirmOpen(true);}} aria-label="Reset permainan" title="Ulang permainan dari awal"><Icon name="reset" size={15}/><span>Reset</span></button><button className="icon-button" onClick={()=>engine.setPanel('pause')} aria-label="Jeda permainan"><Icon name="pause" size={18}/></button></div>
    </header>

    <main id="permainan" className="main-content">
      <div className="page-intro"><div><div className="eyebrow intro-eyebrow"><span/>SEBUAH PETUALANGAN PIXEL</div><h1>Petualangan {state.avatar.name}<span>.</span></h1><p>Rumah adalah awal. Hutan adalah tujuan.</p></div><div className="season"><Icon name="sun" size={29}/><div><span>Musim kemarau</span><small>Hari 01 di Kalimantan</small></div></div></div>
      <div className="workspace">
        <section className="game-console" ref={consoleRef} aria-label="Permainan Karhutla">
          <div className="console-header"><div className="location"><Icon name={state.scene==='house'?'home':'pin'} size={17}/><strong>{state.scene==='house'?`Rumah ${state.avatar.name}`:state.scene==='bali'?'Kota Singaraja':state.scene==='lombok'?'Desa Rinjani':'Desa Rantau'}</strong><span className="location-divider"/><span className="location-caption">{state.scene==='house'?'Awal sebuah perjalanan':state.scene==='bali'?'Pulau Bali, Indonesia':state.scene==='lombok'?'Pulau Lombok, Indonesia':'Kalimantan, Indonesia'}</span></div><div className="console-tools"><span className="chapter">BAB {state.scene==='bali'?'03':state.discovered?'02':'01'}</span><button className="console-reset-button" onClick={()=>{setEmoteWheelOpen(false);setResetConfirmOpen(true);}} aria-label="Reset permainan" title="Ulang permainan dari awal"><Icon name="reset" size={13}/><span>Reset</span></button><button className="icon-button" onClick={toggleFullscreen} aria-label={isFullscreen?'Keluar layar penuh':'Layar penuh'}><Icon name="expand" size={17}/></button></div></div>
          <div className="mobile-wallet"><span><RupiahCoinIcon size={19}/>Uang {state.avatar.name}</span><strong>{formatRupiah(state.player.rupiah)}</strong>{state.player.bucketType!=='none'&&<span className="mobile-water"><Icon name="drop" size={15}/>{state.player.waterUnits}/{state.player.maxWaterUnits}</span>}</div>
          <div className={`canvas-stage ${(state.rinjaniRescueActive||state.cutscene>=0||state.voyageActive||state.baliCutsceneActive||state.lombokCutsceneActive||state.uwaisScene!=null||state.modernVoyageActive)?'is-cinematic':''}`}>
            <GameCanvas engine={engine}/>
            {engine.world.baliRepairTransitionAge != null && <div className="repair-timeskip" role="status"><span>3 jam kemudian.....</span></div>}
            {state.scene==='bali'&&!state.baliCutsceneActive&&<div className="bali-fund-status" role="status"><strong>{state.baliRoadRepaired?'JALAN SELESAI DIPERBAIKI':state.baliCrewHired?'TIM SEDANG BEKERJA':'DANA PERBAIKAN JALAN'}</strong><span>{state.baliRoadRepaired?'Terima kasih, warga Bali!':state.baliCrewHired?'Lihat tim bekerja':`${formatRupiah(Math.min(state.player.rupiah,BALI_REPAIR_COST))} / ${formatRupiah(BALI_REPAIR_COST)}`}</span></div>}
            <div className="stage-location"><span className="tiny-square"/>{mission?'MISI UDARA · RINJANI':state.rinjaniRescueActive?'MENUJU GUNUNG RINJANI':state.modernVoyageActive?(state.modernVoyageReturning?'NUSANTARA · LOMBOK KE BALI':'NUSANTARA · BALI KE LOMBOK'):state.voyageActive?(state.voyageReturning?'NUSANTARA · BALI KE KALIMANTAN':'NUSANTARA · KALIMANTAN KE BALI'):state.baliCutsceneActive?'KOTA SINGARAJA · JALAN RUSAK & POSKO DONASI':state.scene==='bali'?'KOTA SINGARAJA · PULAU BALI':state.scene==='lombok'?'DESA RINJANI · LOMBOK':state.cutscene>=0?'KABUT DI UJUNG DESA':state.scene==='house'?`RUMAH PANGGUNG ${state.avatar.name.toUpperCase()}`:'DESA RANTAU'}</div>
             {!state.discovered&&<div className="canvas-hint"><span className="hint-dot"/>Sentuh atau klik objek untuk berinteraksi</div>}
            {(state.rinjaniRescueActive||state.cutscene>=0||state.voyageActive||state.baliCutsceneActive||state.lombokCutsceneActive||state.uwaisScene!=null||state.modernVoyageActive)&&!state.rinjaniRescueArrived&&<button className="skip-scene" onClick={engine.skipCutscene}>{state.voyageActive||state.modernVoyageActive?'Lewati pelayaran':'Lewati cerita'}<Icon name="chevron" size={13}/></button>}
            {((state.aboardBoat&&!state.voyageActive)||state.scene==='bali')&&!state.baliCutsceneActive&&!state.modernVoyageActive&&state.uwaisScene==null&&!state.dialogue&&<button className="skip-scene" onClick={engine.replayVoyage}>{state.scene==='bali'?'Ulangi adegan Kota Bali':'Berlayar ke Bali lagi'}<Icon name="arrow" size={13}/></button>}
            {mission&&<div className="rinjani-mission-hud" role="status"><strong>UWAIS · MISI HELIKOPTER</strong><span>Air {Math.round(mission.water)}% · Api {mission.fires.filter(f=>f>0).length}/3</span><small>{mission.action==='refill'?'Mengisi tangki di danau…':mission.action==='spray'?'Katup terbuka · air disemprotkan':mission.water>0?'Terbang sedikit di atas api lalu tekan Siram.':'Terbang ke danau lalu tekan Isi air.'}</small></div>}
            {mission?.complete&&<div className="rescue-arrival" role="status"><strong>API RINJANI PADAM</strong><span>Uwais dan {state.avatar.name} berhasil memadamkan semua titik api!</span><button onClick={engine.finishRinjaniMission}>Kembali ke desa</button></div>}
            {state.dialogue&&<div className="dialogue" key={state.dialogue.text} role="region" aria-label="Dialog cerita"><PortraitPixelArt portrait={state.dialogue.portrait} avatar={state.avatar} size={48} animated/><div className="dialogue-text"><div><strong>{state.dialogue.speaker}</strong><span>{state.cutscene>=0?`${state.cutscene+1} / ${CUTSCENE.length}`:state.dialogue.role}</span></div><p>{state.dialogue.text}</p></div><button className="dialogue-next" onClick={engine.advanceDialogue} aria-label={state.cutscene>=0||state.uwaisScene!=null||state.rinjaniRescueActive?'Lanjutkan cerita':'Tutup dialog'}><span>{state.cutscene===CUTSCENE.length-1?'Mulai misi':state.cutscene>=0||state.uwaisScene!=null||state.rinjaniRescueActive?'Lanjut':'Tutup'}</span><Icon name="arrow" size={18}/></button></div>}
            {state.scene==='lombok'&&state.rinjaniAnnouncementOpen&&<div className="rinjani-warning" role="alert" aria-live="assertive"><div className="rinjani-warning-icon" aria-hidden="true"><svg viewBox="0 0 40 40" shapeRendering="crispEdges"><path fill="#452925" d="M3 15h8l14-9v28l-14-9H3zM8 26h6v9H8z"/><path fill="#f3db9e" d="M5 17h8l10-6v18l-10-6H5z"/><path fill="#de8c63" d="M13 17h2v7h-2z"/><path fill="#ffe7a7" d="M28 14h3v12h-3zm5-5h3v22h-3z"/></svg></div><div className="rinjani-warning-copy"><span>⚠ PENGUMUMAN PENGERAS SUARA</span><strong>Gunung Rinjani telah terbakar!</strong><p>Tolong semua warga segera dievakuasi ke arah kanan!</p><small>MENJAUHI GUNUNG · MENUJU TIMUR →</small></div><button onClick={engine.dismissRinjaniAnnouncement} aria-label="Tutup pengumuman">×</button></div>}
            {state.rinjaniMissionAvailable&&!state.dialogue&&!state.panel&&<button className="rinjani-resume" onClick={engine.resumeRinjaniMission}>🚁 Misi pemadaman Rinjani</button>}
            {state.scene==='lombok'&&state.rinjaniEvacuation&&!state.rinjaniAnnouncementOpen&&!state.rinjaniRescueActive&&!mission&&<div className="rinjani-status">⚠ EVAKUASI · MENUJU KANAN →</div>}
            {state.notice&&!state.panel&&<div className={`game-notice notice-${state.notice.tone}`} key={state.notice.id} role="status"><Icon name={state.notice.tone==='success'?'check':state.notice.tone==='error'?'help':'leaf'} size={17}/><span>{state.notice.text}</span></div>}
            <EmoteWheel
              open={emoteWheelOpen}
              disabled={!!state.rinjaniRescueActive || !!mission || !!state.panel || !!state.dialogue || state.cutscene >= 0 || !!state.voyageActive || !!state.baliCutsceneActive || !!state.lombokCutsceneActive || state.uwaisScene!=null || !!state.modernVoyageActive}
              activeEmote={state.activeEmote ?? null}
              onToggle={() => setEmoteWheelOpen(v => !v)}
              onClose={() => setEmoteWheelOpen(false)}
              onSelect={engine.triggerEmote}
            />
          </div>
          <div className="console-controls">
            <div className="keyboard-controls"><span className="key-group"><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd></span><span>Bergerak</span><i/><span className="mouse-control"><svg width="13" height="18" viewBox="0 0 14 18" fill="none" aria-hidden="true"><rect x="1" y="1" width="12" height="16" rx="5" stroke="currentColor"/><path d="M7 1v6M1 7h12" stroke="currentColor"/></svg>Klik untuk berjalan</span></div>
            <MobileJoystick engine={engine} />
            <button className={`interact-button desktop-action ${(canAct||missionReady)?'available':''}`} onClick={()=>engine.interact()} disabled={mission?!missionReady:!canAct}><kbd>E</kbd><span>{mission?missionLabel:state.prompt?.label??'Dekati objek'}</span><Icon name="chevron" size={15}/></button>
            <button className={`interact-button mobile-action ${canAct || state.dialogue || missionReady ? 'available' : ''}`} disabled={!!state.panel || (!!mission&&!missionReady)}
              onClick={() => { if(mission)engine.rinjaniWaterAction(); else if (state.dialogue) engine.advanceDialogue(); else if (canAct) engine.interact(); else engine.go(currentMission(state).destination); }}>
              <Icon name={state.dialogue ? 'arrow' : canAct ? 'check' : 'pin'} size={22} />
              <span>{mission?missionLabel:state.dialogue ? 'Lanjut cerita' : canAct ? state.prompt!.label : currentMission(state).button}</span>
            </button>
          </div>
          <div className="console-status"><span className="game-status-dot"/>{state.cutscene>=0?'Cerita sedang berlangsung':state.walking?`${state.avatar.name} sedang menuju tujuan`:state.scene==='house'?'Jelajahi rumah dengan santai.':'Satu langkah lagi untuk hutan kita.'}<span className="save-status"><Icon name="save" size={12}/>{state.saved?'Progres tersimpan':'Simpan otomatis aktif'}</span></div>
        </section>
        <Sidebar state={state} engine={engine}/>
      </div>
      <footer className="site-footer"><span><Icon name="leaf" size={15}/>Hutan yang kita jaga, masa depan yang kita punya.</span><span className="language"><i/>Bahasa Indonesia</span></footer>
    </main>

    {state.panel&&createPortal(<Modal title={panelTitle} pixel={state.panel==='bad_ending'} eyebrow={state.panel==='shop'?'PERLENGKAPAN WARGA':state.panel==='victory'?'MISI SELESAI 100%':'KARHUTLA / PETUALANGAN'} onClose={state.panel==='bad_ending'?engine.returnFromBadEnding:closePanel} wide={state.panel==='shop'||state.panel==='map'||state.panel==='strawberry_shop'||state.panel==='character'}>
      {state.panel==='bad_ending'&&<div className="bad-ending"><div className="bad-ending-frame"><BadEndingArt/><span className="bad-ending-art-tag">LOMBOK · RINJANI</span></div><div className="bad-ending-content"><span className="bad-ending-label">◆ &nbsp; AKHIR YANG BURUK &nbsp; ◆</span><h3>RINJANI MASIH<br/>TERBAKAR.</h3><div className="bad-ending-rule"/><p>{state.avatar.name} meninggalkan Lombok saat kebakaran masih berlangsung. Desa dan gunung masih membutuhkan pertolongan.</p><button className="bad-ending-return" onClick={engine.returnFromBadEnding}>◀ &nbsp; KEMBALI KE LOMBOK</button><small>PROGRESMU TETAP TERSIMPAN</small></div></div>}
      {state.panel==='character'&&<CharacterCreator avatar={state.avatar} onCancel={closePanel} onSave={a=>{engine.setAvatar(a);closePanel();}}/>}
      {state.panel==='island_tutorial'&&<IslandTutorial state={state} onClose={closePanel}/>}
      {state.panel==='strawberry_shop'&&<div className="strawberry-shop-panel">
        <div className="berry-shop-hero">
          <div className="berry-shop-hero-copy"><span className="berry-kicker"><i/> TOKO {state.avatar.name.toUpperCase()} · LOMBOK</span><h3>Stroberi segar,<br/><em>langsung dari kebun.</em></h3><p>Isi rak toko dengan hasil panenmu dan sambut warga yang datang berbelanja.</p><span className="berry-price">{formatRupiah(STRAWBERRY_PRICE)} <small>/ buah</small></span></div>
          <svg className="berry-art" viewBox="0 0 60 64" role="img" aria-label="Stroberi pixel" shapeRendering="crispEdges"><path fill="#345d39" d="M27 0h6v9h-6zM11 8h13v4h-8v4H8v-5h3zm37 0H35v4h8v4h8v-5h-3z"/><path fill="#6fa45b" d="M21 7h18v4h7v5H14v-5h7z"/><path fill="#94383a" d="M9 16h42v17h-4v10h-5v7h-5v6h-6v4h-5v-4h-6v-6h-5v-7h-5V33H9z"/><path fill="#db5649" d="M13 16h34v16h-4v10h-5v7h-6v5h-5v-5h-6v-7h-4V32h-4z"/><path fill="#f17e68" d="M16 19h17v4H16zM15 23h4v10h-4z"/><path fill="#ffe3a1" d="M23 25h3v4h-3zm12 0h3v4h-3zm-16 9h3v4h-3zm10-1h3v4h-3zm10 1h3v4h-3zm-15 9h3v4h-3zm10 0h3v4h-3z"/></svg>
        </div>
        <div className="berry-section-title"><div><span>PERSEDIAAN</span><h4>Dari kebun ke toko</h4></div><span className="berry-live"><i/> TOKO BUKA</span></div>
        <div className="berry-stock-flow"><div className="berry-stock-card"><span>HASIL PANEN DIBAWA</span><strong>{state.strawberryInventory ?? 0}<small> buah</small></strong><p>Di tangan {state.avatar.name}</p></div><div className="berry-flow-arrow" aria-hidden="true">→</div><div className="berry-stock-card berry-shelf"><span>STOK DI TOKO</span><strong>{state.strawberryShopStock ?? 0}<small> buah</small></strong><p>Siap dibeli warga</p></div></div>
        <button className="berry-stock-button" disabled={!state.strawberryInventory} onClick={engine.stockStrawberryShop}><span>Masukkan ke stok toko</span><strong>{state.strawberryInventory ? `+ ${state.strawberryInventory} buah  →` : 'Tidak ada panen'}</strong></button>
        <div className="berry-shop-status"><span className="game-status-dot"/><div><strong>{(state.strawberryShopStock ?? 0) < 5 ? 'Stok toko belum cukup' : 'Siap melayani pembeli'}</strong><p>Setiap 3 detik, warga memiliki peluang 80% untuk datang dan membeli 5–10 buah, jika stok mencukupi.</p></div></div>
        <div className="berry-section-title berry-sales-title"><div><span>RINGKASAN TOKO</span><h4>Hasil penjualan</h4></div></div>
        <div className="berry-shop-stats"><div><small>TERJUAL</small><strong>{state.strawberrySold ?? 0} <em>buah</em></strong></div><div><small>TOTAL PENDAPATAN</small><strong>{formatRupiah(state.strawberryRevenue ?? 0)}</strong></div></div>
        <div className="berry-shop-last">{state.strawberryLastSale ? `Penjualan terakhir: ${state.strawberryLastSale} buah · ${formatRupiah(state.strawberryLastSale*STRAWBERRY_PRICE)}` : 'Belum ada penjualan. Isi stok untuk mulai berjualan.'}</div>
        <button className="berry-close-button" onClick={closePanel}>Kembali ke permainan</button>
      </div>}
      {state.panel==='bali_donation'&&<div className="bali-fund-panel">
        <p className="modal-description">{state.baliRoadRepaired?'Jalan telah diperbaiki dan kendaraan kembali melintas.':state.baliCrewHired?'Tim sedang bekerja memperbaiki jalan.':'Tunggu di dekat posko. Setiap kesempatan memiliki 50% kemungkinan warga datang dan memberikan Rp 50.000,00 ke uang pemain. Gunakan uangmu untuk menyewa tim.'}</p>
        <div className="bali-fund-numbers"><span>Uang tersedia<strong>{formatRupiah(state.player.rupiah)}</strong></span><span>Biaya tim<strong>{formatRupiah(BALI_REPAIR_COST)}</strong></span></div>
        <progress aria-label="Dana tersedia untuk perbaikan jalan" max={BALI_REPAIR_COST} value={Math.min(state.player.rupiah,BALI_REPAIR_COST)}/>
        <p>{state.baliCrewHired?'Tim sudah dipekerjakan.':state.player.rupiah>=BALI_REPAIR_COST?'Dana cukup untuk mempekerjakan tim.':`Masih membutuhkan ${formatRupiah(BALI_REPAIR_COST-state.player.rupiah)}.`}</p>
        {!state.baliCrewHired&&<button className="button button-primary" disabled={state.player.rupiah<BALI_REPAIR_COST} onClick={()=>{const result=engine.hireBaliRoadCrew();if(!result.ok)engine.notify(result.message,'error');}}>Pekerjakan tim · {formatRupiah(BALI_REPAIR_COST)}</button>}
      </div>}
      {state.panel==='shop'&&<WarungBudiModal name={state.avatar.name} player={state.player} nearby={engine.nearShop()} inHouse={state.scene==='house'} onBuyItem={engine.buy} onTravel={()=>engine.go(state.scene==='house'?'exit':'shop')}/>}
      {state.panel==='map'&&<VillageMap engine={engine} state={state}/>}
      {state.panel==='help'&&<><button className="button button-primary island-guide-reopen" onClick={()=>engine.setPanel('island_tutorial')}>Lihat panduan pulau ini <Icon name="arrow" size={16}/></button><Help name={state.avatar.name}/></>}
      {state.panel==='pause'&&<PauseSettings engine={engine} state={state}/>}
      {state.panel==='victory'&&<div className="victory-content"><div className="victory-art"><Icon name="leaf" size={46}/></div><p>Sepuluh titik api padam. Kabut mulai menghilang.<br/>Terima kasih sudah menjaga Kalimantan, {state.avatar.name}.</p><div className="victory-summary"><span>Pemadaman<strong>100%</strong></span><span>Uang {state.avatar.name}<strong>{formatRupiah(state.player.rupiah)}</strong></span></div><button className="button button-primary" onClick={closePanel}>Jelajahi desa kembali<Icon name="arrow" size={17}/></button><button className="text-button" onClick={engine.reset}>Mulai petualangan baru</button></div>}
    </Modal>,consoleRef.current??document.body)}
    {room&&<div className="room-status" role="status"><div><strong>● {room.status==='connected'?'ONLINE':room.status==='connecting'?'MENGHUBUNGKAN':'KONEKSI TERPUTUS'}</strong><span>{room.status==='connected'?`${room.count} pemain · ${room.count===1?'Menunggu teman':'Terhubung'}`:'Periksa koneksi atau kembali ke menu.'}</span><code>{room.code}</code></div><button onClick={()=>{void navigator.clipboard?.writeText(room.code).then(()=>{setCopied(true);setTimeout(()=>setCopied(false),2000);}).catch(()=>setCopied(false));}}>{copied?'Disalin':'Salin kode'}</button><button onClick={()=>{leaveRoom();engine.setPanel(null);setInGame(false);}}>Keluar</button></div>}
    {adminEnabled&&<div className="local-admin"><button type="button" className="button button-secondary" onClick={()=>setAdminOpen(!adminOpen)} aria-expanded={adminOpen}>Admin lokal</button>{adminOpen&&<div className="local-admin-panel"><strong>Admin / Cheat lokal</strong><p>Hanya mengubah simpanan game di perangkat ini. URL ini tidak dilindungi sandi.</p><label>Tambah rupiah<input type="number" min="1" max="100000000" step="1" value={adminAmount} onChange={e=>setAdminAmount(e.target.value)}/></label><button className="button button-primary" onClick={()=>setAdminMessage(engine.adminAddMoney(Number(adminAmount))?'Uang ditambahkan.':'Masukkan angka bulat 1–100.000.000.')}>Tambah uang</button><strong>Peralatan & sumber daya</strong><div className="admin-grid">{([['equipment','Semua peralatan'],['water','Isi air'],['strawberries','+50 stroberi'],['clear_money','Kosongkan uang']] as const).map(([cmd,label])=><button key={cmd} className="button button-secondary" onClick={()=>setAdminMessage(engine.adminCommand(cmd)?`${label} berhasil.`:'Perintah tidak tersedia.')}>{label}</button>)}</div><strong>Teleportasi</strong><div className="admin-grid">{([['house','Rumah'],['village','Kalimantan'],['bali','Bali'],['lombok','Lombok']] as const).map(([cmd,label])=><button key={cmd} className="button button-secondary" onClick={()=>{if(engine.adminCommand(cmd)){setAdminOpen(false);setAdminMessage('');}else setAdminMessage('Selesaikan adegan cerita terlebih dahulu.');}}>{label}</button>)}</div>{adminMessage&&<p role="status">{adminMessage}</p>}</div>}</div>}
    {resetConfirmOpen&&!state.panel&&createPortal(<Modal title="Mulai ulang permainan?" eyebrow="KONFIRMASI RESET" onClose={()=>setResetConfirmOpen(false)}>
      <div className="reset-modal-body">
        <p className="modal-description">Semua progres saat ini akan dihapus, api hutan kembali menyala, dan {state.avatar.name} akan mulai kembali dari dalam rumah.</p>
        <div className="reset-modal-actions">
          <button className="button button-secondary" onClick={()=>setResetConfirmOpen(false)}>Batal</button>
          <button className="button button-danger" onClick={()=>{setResetConfirmOpen(false);setEmoteWheelOpen(false);engine.reset();}}><Icon name="reset" size={15}/>Ya, reset permainan</button>
        </div>
      </div>
    </Modal>,consoleRef.current??document.body)}
  </div>;
}