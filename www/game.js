(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const key = 'pocha-guest-cue-v1:';
  const {ranking,lobby}=window;
  const profileKey=k=>key+(['run','best'].includes(k)?ranking.playerId()+':':'')+k;
  let inLobby=true;
  const castSize = 12;
  const read = k => { try { return localStorage.getItem(profileKey(k)); } catch { return null; } };
  function write(k,value) {
    try { value === null ? localStorage.removeItem(profileKey(k)) : localStorage.setItem(profileKey(k),value); }
    catch { /* Private browsing may disable storage. The shift can still run. */ }
  }
  const langs=['ko-KR','en-US','ja-JP'];
  let lang = langs.indexOf(read('lang'));
  if (lang<0) lang = navigator.language.startsWith('ja')?2:navigator.language.startsWith('en')?1:0;
  const say=(...names)=>names[lang];
  const {items, dishes} = window.pochaMenu;
  const levels = [
    {name:['쉬움','Easy','初級'], width:32, sweep:1.23},
    {name:['보통','Medium','中級'], width:25, sweep:1.08},
    {name:['어려움','Hard','上級'], width:19, sweep:0.95}
  ];
  const duration=180;
  // A served plate leaves the pan after this long. Without it a fast tap could
  // take the next order in the same breath and a 3-minute shift ran to 120+
  // plates with no pressure; the cooldown holds a good shift near 45–60 plates.
  const SERVE_COOLDOWN=1.2;
  // Guests only walk in on the clock now (no top-up after every serve) and a
  // counter with three or more waiting loses a satisfaction point every 3s.
  const WAIT_DRAIN_SEC=3;
  let guestLimit=Math.min(6,Math.max(2,Number(read('guestLimit'))||4));

  // Progressive speed curve: each served plate, each minute and a crowded
  // stall (5–6 guests at once) shorten one needle round trip. The floor keeps
  // the green window hittable, and the value is fixed per order so the needle
  // and the burn timer never disagree mid-cook.
  function speedFactorOf(state){
    const served=Math.max(0,Number(state?.stats?.served)||0);
    const progress=Math.max(0,Math.min(1,(Number(state?.t)||0)/duration));
    const crowd=Math.max(0,(guestLimit-4))*0.022;
    const servedCut=Math.min(.20,served*.011);
    const timeCut=Math.min(.08,progress*.08);
    return Math.max(.68,Math.min(1,Math.round((1-servedCut-timeCut-crowd)*1000)/1000));
  }
  const speedFactor=()=>speedFactorOf(s);
  function speedTierOf(factor){return factor<=.8?3:factor<=.92?2:1;}
  function orderSweep(g){return Number((levels[dish(g).level].sweep*speedFactor()).toFixed(3));}
  function speedup(){const f=speedFactor();return Number((1/f).toFixed(2));}
  function sweepNow(){return Number(s.sweep)||levels[dish(active())?.level||0].sweep;}
  function cutCombo(){
    const had=s.streak;
    s.streak=0;
    if(had>=2){
      window.pochaCombo?.break({count:had,text:say(
        '💥 콤보 끊김 ('+had+')','💥 Combo broken ('+had+')','💥 コンボ途切れ（'+had+'）')});
      playComboBreak();
    }
  }
  let muted=read('muted')==='1';
  const sfxNames=['pocha-01-ingredient-soft-select','pocha-02-three-tile-chain','pocha-03-serve-warm-plate'];
  const sounds=sfxNames.map(name=>new Audio('assets/audio/'+name+'.ogg'));
  const sfxBuffers=[null,null,null];
  let fxAudioCtx=null, sfxLoaded=false;
  const bgmLobby=new Audio('assets/audio/bgm_lobby.ogg');
  const bgmIngame=new Audio('assets/audio/bgm_ingame.ogg');
  bgmLobby.loop=true; bgmLobby.volume=0.34;
  bgmIngame.loop=true; bgmIngame.volume=0.38;
  // Keep the tempo shift from chipmunking the track where the browser can.
  for(const track of [bgmLobby,bgmIngame]){
    try{track.preservesPitch=true;track.mozPreservesPitch=true;track.webkitPreservesPitch=true;}catch{}
  }
  // The in-game track speeds up with the shift: harder dishes, a tightening
  // needle, the busy-hour windows and a guest about to walk all push the rate
  // from 1.00x up to 1.25x.
  function bgmTargetRate(){
    if(inLobby||s.phase==='end')return 1;
    let rate=1;
    const g=active();
    if(g)rate+=dish(g).level*0.03;
    rate+=(1-speedFactor())*0.6;
    if(rush())rate+=0.06;
    const u=urgent();
    if(u){
      const patience=Math.max(1,u.maxPatience||dish(u).patience);
      const left=(u.end-s.t)/patience;
      if(left<=0.25)rate+=0.08; else if(left<=0.5)rate+=0.04;
    }
    if(s.stats.served>=15)rate+=0.02;
    return Math.max(1,Math.min(1.25,Math.round(rate*100)/100));
  }
  function applyBgmRate(force=false){
    const target=muted?1:bgmTargetRate();
    bgmRate=force?target:bgmRate+(target-bgmRate)*0.14;
    try{
      const rate=Math.max(1,Math.min(1.25,bgmRate));
      if(Math.abs(bgmIngame.playbackRate-rate)>0.004)bgmIngame.playbackRate=Number(rate.toFixed(3));
    }catch{}
  }
  function syncBgm(){
    if(muted||document.hidden){
      try{bgmLobby.pause();bgmIngame.pause();}catch{}
      return;
    }
    const target=inLobby?bgmLobby:bgmIngame;
    const other=inLobby?bgmIngame:bgmLobby;
    try{
      if(!other.paused){other.pause();other.currentTime=0;}
      if(target.paused)target.play().catch(()=>{});
    }catch{}
  }
  function ensureAudio(){
    try{
      if(!fxAudioCtx)fxAudioCtx=new (window.AudioContext||window.webkitAudioContext)();
      if(fxAudioCtx.state==='suspended')fxAudioCtx.resume().catch(()=>{});
      if(!sfxLoaded&&fxAudioCtx){
        sfxLoaded=true;
        sfxNames.forEach((name,idx)=>{
          fetch('assets/audio/'+name+'.ogg')
            .then(r=>r.arrayBuffer())
            .then(buf=>fxAudioCtx.decodeAudioData(buf))
            .then(dec=>{sfxBuffers[idx]=dec;})
            .catch(()=>{});
        });
      }
    }catch{}
    return fxAudioCtx;
  }
  document.addEventListener('pointerdown',()=>{ensureAudio();syncBgm();},{passive:true});
  function vibrate(pattern,kind='tap'){
    if(document.hidden)return;
    const ms=Array.isArray(pattern)?(pattern[0]||26):(Number(pattern)||20);
    try{window.Capacitor?.Plugins?.DeviceAuth?.haptic?.({ms,kind})?.catch?.(()=>{});}catch{}
    try{navigator.vibrate?.(pattern);}catch{}
  }
  function playShortTap(){
    if(muted||document.hidden)return;
    try{
      const ctx=ensureAudio();
      if(!ctx)return;
      const t0=ctx.currentTime;
      const osc=ctx.createOscillator(), g=ctx.createGain();
      osc.type='triangle';
      osc.frequency.setValueAtTime(960,t0);
      osc.frequency.exponentialRampToValueAtTime(480,t0+0.028);
      g.gain.setValueAtTime(0.0001,t0);
      g.gain.linearRampToValueAtTime(0.13,t0+0.004);
      g.gain.exponentialRampToValueAtTime(0.001,t0+0.032);
      osc.connect(g);g.connect(ctx.destination);
      osc.start(t0);osc.stop(t0+0.035);
    }catch{}
  }
  function playIngredientHit(stepIdx=0){
    if(muted||document.hidden)return;
    // One fresh voice per tap: a rapid run stacks instead of rewinding one
    // element, so no tap cuts the previous hit short.
    sfxTotal++;
    const semis=[0,2,4,5,7,9,12][Math.min(Math.max(0,stepIdx),6)];
    const rate=Math.pow(2,semis/12);
    const ctx=ensureAudio();
    if(ctx&&sfxBuffers[0]){
      try{
        const src=ctx.createBufferSource(), g=ctx.createGain();
        src.buffer=sfxBuffers[0];
        src.playbackRate.value=rate;
        // Let rapid taps layer: every tap gets its own voice, each one quieter
        // as the stack grows, so repeated hits never cut the previous sound.
        g.gain.value=0.52/(1+sfxVoices*0.35);
        src.onended=()=>{sfxVoices=Math.max(0,sfxVoices-1);};
        sfxVoices++;
        sfxPeak=Math.max(sfxPeak,sfxVoices);
        src.connect(g);g.connect(ctx.destination);
        src.start();
      }catch{}
    }else{
      try{
        const a=new Audio(sounds[0].src);
        a.volume=0.48/(1+sfxVoices*0.35);
        sfxVoices++;
        sfxPeak=Math.max(sfxPeak,sfxVoices);
        const done=()=>{sfxVoices=Math.max(0,sfxVoices-1);};
        a.addEventListener('ended',done,{once:true});
        a.play().catch(done);
      }catch{play(0);}
    }
    if(ctx){
      try{
        const t0=ctx.currentTime;
        const osc1=ctx.createOscillator(), osc2=ctx.createOscillator(), g=ctx.createGain();
        osc1.type='triangle';
        osc1.frequency.setValueAtTime(520*rate,t0);
        osc1.frequency.exponentialRampToValueAtTime(780*rate,t0+0.045);
        osc2.type='sine';
        osc2.frequency.setValueAtTime(1040*rate,t0);
        g.gain.setValueAtTime(0.0001,t0);
        g.gain.linearRampToValueAtTime(0.22,t0+0.006);
        g.gain.exponentialRampToValueAtTime(0.001,t0+0.072);
        osc1.connect(g);osc2.connect(g);g.connect(ctx.destination);
        osc1.start(t0);osc2.start(t0);
        osc1.stop(t0+0.078);osc2.stop(t0+0.078);
      }catch{}
    }
  }
  function playWrongTap(){
    if(muted||document.hidden)return;
    const ctx=ensureAudio();
    if(!ctx)return;
    try{
      const t0=ctx.currentTime;
      const osc=ctx.createOscillator(), g=ctx.createGain();
      osc.type='sawtooth';
      osc.frequency.setValueAtTime(210,t0);
      osc.frequency.exponentialRampToValueAtTime(118,t0+0.095);
      g.gain.setValueAtTime(0.0001,t0);
      g.gain.linearRampToValueAtTime(0.19,t0+0.008);
      g.gain.exponentialRampToValueAtTime(0.001,t0+0.105);
      osc.connect(g);g.connect(ctx.destination);
      osc.start(t0);osc.stop(t0+0.11);
    }catch{}
  }
  function playPerfectChime(){
    if(muted||document.hidden)return;
    const ctx=ensureAudio();
    if(!ctx)return;
    try{
      const freqs=[1046.5,1318.5,1567.98];
      freqs.forEach((f,i)=>{
        const t0=ctx.currentTime+i*0.032;
        const osc=ctx.createOscillator(), g=ctx.createGain();
        osc.type='sine';
        osc.frequency.setValueAtTime(f,t0);
        g.gain.setValueAtTime(0.0001,t0);
        g.gain.linearRampToValueAtTime(0.12,t0+0.008);
        g.gain.exponentialRampToValueAtTime(0.001,t0+0.16);
        osc.connect(g);g.connect(ctx.destination);
        osc.start(t0);osc.stop(t0+0.17);
      });
    }catch{}
  }
  // Combo ladder: a short arpeggio that climbs with the streak, and a brighter
  // four-note fanfare on a fever hit.
  function playComboChime(count=2,fever=false){
    if(muted||document.hidden)return;
    const ctx=ensureAudio();
    if(!ctx)return;
    try{
      const steps=[0,2,4,7,9,12,14,16,19,21,24];
      const base=steps[Math.min(steps.length-1,Math.max(0,count-2))];
      const notes=fever?[base,base+4,base+7,base+12]:[base,base+4,base+7];
      notes.forEach((semi,i)=>{
        const t0=ctx.currentTime+i*0.05;
        const osc=ctx.createOscillator(), g=ctx.createGain();
        osc.type=fever?'square':'triangle';
        osc.frequency.setValueAtTime(523.25*Math.pow(2,semi/12),t0);
        g.gain.setValueAtTime(0.0001,t0);
        g.gain.linearRampToValueAtTime(fever?0.11:0.085,t0+0.01);
        g.gain.exponentialRampToValueAtTime(0.001,t0+(fever?0.3:0.2));
        osc.connect(g);g.connect(ctx.destination);
        osc.start(t0);osc.stop(t0+(fever?0.32:0.22));
      });
    }catch{}
  }
  function playComboBreak(){
    if(muted||document.hidden)return;
    const ctx=ensureAudio();
    if(!ctx)return;
    try{
      const t0=ctx.currentTime;
      const osc=ctx.createOscillator(), g=ctx.createGain();
      osc.type='sawtooth';
      osc.frequency.setValueAtTime(330,t0);
      osc.frequency.exponentialRampToValueAtTime(110,t0+0.24);
      g.gain.setValueAtTime(0.0001,t0);
      g.gain.linearRampToValueAtTime(0.1,t0+0.01);
      g.gain.exponentialRampToValueAtTime(0.001,t0+0.26);
      osc.connect(g);g.connect(ctx.destination);
      osc.start(t0);osc.stop(t0+0.27);
    }catch{}
  }
  // Squash-stretch plus a burst of sparks, re-triggered on every tap.
  function tapJuice(node){
    if(!node)return;
    node.classList.remove('pop');
    void node.offsetWidth;
    node.classList.add('pop');
    if(document.hidden)return;
    for(let i=0;i<6;i++){
      const spark=document.createElement('i');
      spark.className='tap-spark';
      spark.setAttribute('aria-hidden','true');
      spark.style.setProperty('--dx',(Math.random()*2-1).toFixed(2));
      spark.style.setProperty('--dy',(-0.3-Math.random()).toFixed(2));
      spark.style.left=(28+Math.random()*44).toFixed(0)+'%';
      spark.style.top=(24+Math.random()*40).toFixed(0)+'%';
      node.append(spark);
      setTimeout(()=>spark.remove(),560);
    }
  }
  function spawnServeEffect(text, kind='perfect'){
    const app=$('app');
    if(!app)return;
    const el=document.createElement('div');
    el.className='serve-fx-pop '+kind;
    el.textContent=text;
    app.append(el);
    setTimeout(()=>el.remove(),900);
  }
  function play(n) {
    if (muted || document.hidden) return;
    const ctx=ensureAudio();
    if(ctx&&sfxBuffers[n]){
      try{
        const src=ctx.createBufferSource(), g=ctx.createGain();
        src.buffer=sfxBuffers[n];
        g.gain.value=0.48;
        src.connect(g);g.connect(ctx.destination);
        src.start();
        return;
      }catch{}
    }
    const a=sounds[n]; a.currentTime=0; a.volume=.46;
    a.play().catch(()=>{});
  }
  const shuffle = values => {
    const a=[...values];
    for(let i=a.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [a[i],a[j]]=[a[j],a[i]];
    }
    return a;
  };
  const blank=()=>({id:Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-'),speedVersion:5,
    startTier:ranking.board().me.tier,t:0,phase:'welcome',queue:[],next:1,arrival:7,active:null,
    readyAt:0,waitDrain:0,
    lastSeen:Array(castSize).fill(0),lastTaste:{},streak:0,
    sweep:0,speedTier:1,speedup:1,
    fire:'normal',
    stats:{served:0,combo:0,satisfaction:100,complaint:0,income:0,coins:0,extra:0,comboBonus:0,fever:0,wrong:0,mistake:0,miss:0,burn:0,leave:0}});
  let s=blank(), previous=performance.now(), savedSecond=-1, tutHeatElapsed=0;
  let noteUntil=0, displayedPosition=0, lastComboBonus=0, sfxVoices=0, sfxTotal=0, sfxPeak=0, bgmRate=1;
  const guest=id=>s.queue.find(c=>c.n===id);
  const active=()=>guest(s.active);
  const dish=g=>dishes[g.d];
  const recipe=g=>dish(g).variants[g.variant];
  const canSear=g=>recipe(g).steps.some(id=>id==='grill'||id==='stir');
  // Variant 1 finishes on the grill or in the wok. Variant 0 prefers a fresh topping.
  const charTip=g=>canSear(g)&&g.variant===1?Math.round(dish(g).price*.5):0;
  const left=g=>Math.ceil(Math.max(0,g.end-s.t));
  const urgent=()=>s.queue.reduce((a,b)=>!a || a.end>b.end?b:a,null);
  const rush=()=>(s.t>=75 && s.t<100)||(s.t>=135 && s.t<160);
  const tag=n=>'#'+n;
  const put=(node,value)=>{if(node.textContent!==String(value))node.textContent=value;};
  const visible=(id,on)=>{$(id).hidden=!on;};
  function notice(kind,value,seconds=2,reaction='') {
    const label=$('notice');
    label.dataset.kind=kind;
    label.textContent=value;
    if(reaction){
      const bubble=document.createElement('span');
      bubble.className='reaction';
      bubble.textContent=reaction;
      label.prepend(bubble);
    }
    noteUntil=s.t+seconds;
  }
  function react(g,emoji){
    g.reaction=emoji;
    g.reactUntil=s.t+1.4;
  }
  function arrive() {
    const actors=shuffle(Array.from({length:castSize},(_,i)=>i)).filter(i=>!s.queue.some(g=>g.sprite===i));
    const tier = ranking.board().me.tier || 0;
    // Match order difficulty to player's rank tier & served count (gentler ramp)
    let level = 0;
    let minSteps = 2;
    let maxSteps = 3;
    if (tier === 0) {
      if (s.stats.served < 6) {
        level = 0; minSteps = 2; maxSteps = 2;
      } else if (s.stats.served < 12 || s.t < 85) {
        level = 0; minSteps = 2; maxSteps = 3;
      } else if (s.stats.served < 18 || s.t < 140) {
        level = 1;
      } else {
        level = 2;
      }
    } else if (tier === 1) {
      if (s.stats.served < 3) {
        level = 0; minSteps = 2; maxSteps = 2;
      } else if (s.stats.served < 9 || s.t < 70) {
        level = 0; minSteps = 2; maxSteps = 3;
      } else if (s.stats.served < 15 || s.t < 125) {
        level = 1;
      } else {
        level = 2;
      }
    } else if (tier === 2) {
      if (s.stats.served < 6 || s.t < 55) {
        level = 0; minSteps = 2; maxSteps = 3;
      } else if (s.stats.served < 13 || s.t < 115) {
        level = 1;
      } else {
        level = 2;
      }
    } else {
      if (s.stats.served < 4 || s.t < 40) {
        level = 0; minSteps = 3; maxSteps = 3;
      } else if (s.stats.served < 10 || s.t < 95) {
        level = 1;
      } else {
        level = 2;
      }
    }
    let pool=shuffle(dishes.map((_,i)=>i)).filter(i=>{
      if(dishes[i].level!==level||s.queue.some(g=>g.d===i))return false;
      if(level===0){
        const st=dishes[i].variants[0].steps.length;
        return st>=minSteps&&st<=maxSteps;
      }
      return true;
    });
    const safePool=pool.length?pool:dishes.map((_,i)=>i).filter(i=>dishes[i].level===level);
    const leastSeen=Math.min(...actors.map(a=>s.lastSeen[a]));
    const candidates=actors.filter(a=>s.lastSeen[a]===leastSeen);
    const newTaste=(a,id)=>a%dishes[id].variants.length!==s.lastTaste[id];
    const d=(tier===0&&(s.next===1||s.next===3))?0:(tier===0&&s.next===2)?1:
      (safePool.find(id=>candidates.some(a=>newTaste(a,id)))??safePool[0]);
    const count=dishes[d].variants.length;
    const sprite=candidates.find(i=>newTaste(i,d))??actors.find(i=>newTaste(i,d))??candidates[0];
    s.lastSeen[sprite]=s.next;
    const variant=sprite%count;
    s.lastTaste[d]=variant;
    const isBeginner = tier === 0 && s.stats.served < 7;
    // Patience starts at 55s and tightens by served plates to 35s: a busy
    // counter now actually runs out of time while the player catches up.
    const pressure = Math.min(1, Math.max(0, s.stats.served) / 30);
    const dynamicPatience = isBeginner ? 55 : Math.round(55 - 20 * pressure);
    const g={n:s.next++,d,sprite,variant,end:s.t+dynamicPatience,held:false,maxPatience:dynamicPatience};
    s.queue.push(g);
    if(s.phase!=='welcome' && noteUntil<=s.t)
      notice('info',tag(g.n)+say(' 입장', ' joined', ' 来店'),1.2);
    return g;
  }
  function save(){
    write('run',['welcome','end'].includes(s.phase)?null:JSON.stringify(s));
    savedSecond=Math.floor(s.t);
  }
  function enter(mode){
    s.phase=mode;
    paint();
    save();
  }
  function fresh(){
    s=blank(); noteUntil=0;
    $('queue').replaceChildren();
    $('settings').close(); $('result').close();
    arrive(); arrive();
    enter('welcome');
  }
  function pick(){
    s.active=null;
    s.fire='normal';
    // No refill here: guests arrive on the clock (arrivalGap), so serving
    // quickly no longer spawns an endless queue of customers.
    enter('pick');
  }
  const cooling=()=>s.t<(Number(s.readyAt)||0);
  const coolLeft=()=>Math.max(0,(Number(s.readyAt)||0)-s.t);
  // A guest only walks in on the timer. An empty counter is refilled quickly so
  // the player is never left standing in front of nothing; a crowd thins out.
  function arrivalGap(){
    const crowded=s.queue.length>=Math.max(3,guestLimit-1);
    if(s.queue.length===0) return rush()?2.4:3.0;
    if(rush()) return crowded?3.4:2.4;
    return crowded?4.4:(s.t<40?3.8:3.3);
  }
  function startDish(g){
    if(cooling())return;
    s.active=g.n;
    const rec=recipe(g).steps;
    const decoys=shuffle(Object.keys(items).filter(id=>!rec.includes(id)));
    s.options=shuffle([...rec,...decoys.slice(0,12-rec.length)]);
    s.step=0;
    peek(s.phase==='welcome');
  }
  function peek(firstOrder=false){
    const rec=recipe(active()).steps;
    const previewSec=(firstOrder||s.stats.served<3)?4.5:(2.2+rec.length*.62);
    s.peekUntil=s.t+previewSec+(canSear(active())?1.1:0);
    enter('peek');
  }
  function addItem(id) {
    const g=active(), d=recipe(g);
    if(id!==d.steps[s.step]){
      g.end-=2; s.stats.mistake++;
      vibrate([26,22,32],'error');
      playWrongTap();
      react(g,'😖');
      const reason=d.steps.includes(id)?say('순서 실수','Wrong step','順番違い'):say('재료 실수','Wrong item','材料違い');
      notice('bad',reason+say(' · 대기 −2초',' · wait −2s',' · 待ち −2秒'));
      if(g.end<=s.t) expireGuests();
      paint();save();
      return;
    }
    const hitIdx=s.step;
    s.step++;
    playIngredientHit(hitIdx);
    if(s.step<d.steps.length) {paint();save();return;}
    beginTiming(g);
  }
  function beginTiming(g) {
    const level=levels[dish(g).level];
    const factor=speedFactor();
    s.active=g.n;
    s.heatAt=s.t;
    s.unlock=s.t;
    tutHeatElapsed=0;
    s.target=30+Math.floor(Math.random()*41)-level.width/2;
    s.sweep=orderSweep(g);
    s.speedTier=speedTierOf(factor);
    s.speedup=Number((1/factor).toFixed(2));
    const grace=(s.stats.served<3?12:10)*(1+(1-factor)*.5);
    s.burnAt=s.t+(s.fire==='high'?2.15*s.sweep:grace);
    noteUntil=0;
    play(1);
    enter('heat');
  }
  function hitTarget(position){
    return position>=s.target && position<=s.target+levels[dish(active()).level].width;
  }
  function serve(g, position){
    const tutOn=!!window.pochaTutorial?.isActive?.();
    if(s.phase!=='heat'||(!tutOn&&s.t>=s.burnAt)||s.t<s.unlock||guest(g.n)!==g)return;
    if(g!==active()){
      s.stats.wrong++;
      react(g,'❓');
      notice('bad',tag(g.n)+say(' 주문 아님!',' Wrong guest!',' 注文違い！'),1);
      save();
      return;
    }
    if(!hitTarget(position)){
      s.stats.miss++;
      cutCombo();
      vibrate([26,22,32],'error');
      playWrongTap();
      spawnServeEffect('💨 MISS!','miss');
      react(g,'😣');
      const penalty=Math.min(8,s.stats.satisfaction);
      s.stats.satisfaction-=penalty;
      const feedback=penalty
        ?say('만족도 −'+penalty,'Satisfaction −'+penalty,'満足度 −'+penalty)
        :say('만족도 0','Satisfaction 0','満足度 0');
      notice('bad',say('실패! 다시 · ','Miss · retry · ','ミス · もう一度 · ')+feedback,1.3);
      hud();
      save();
      return;
    }
    const zoneW=levels[dish(g).level].width;
    const center=s.target+zoneW/2;
    const isPerfect=Math.abs(position-center)<=zoneW*0.26;
    const d=dish(g), multiplier=(1+Math.min(.5,s.streak*.1))*(isPerfect?1.15:1);
    const quick=g.end-s.t>=(g.maxPatience||d.patience)/2;
    const tip=quick?Math.round(d.price*.25):0;
    const earned=Math.round((d.price+tip)*multiplier);
    const extra=s.fire==='high'?charTip(g):0;
    const complaintMult = Math.max(0.5, 1 - (s.stats.complaint || 0) * 0.1);
    const amount=Math.round(d.price*5*multiplier*complaintMult);
    if(!ranking.credit(s.id+':'+g.n,amount)){
      s.queue=s.queue.filter(x=>x!==g);
      notice('info',say('이미 정산된 주문','Already paid','精算済み'));
      pick();
      return;
    }
    s.stats.income+=amount;
    s.stats.extra+=extra;
    s.stats.served++;
    s.streak++;
    s.stats.combo=Math.max(s.streak,s.stats.combo);
    // Combo tip: 2 plates +10%, 3 +20%, 5 and up (fever) +30% on the gold.
    const comboRate=s.streak>=5?.3:s.streak>=3?.2:s.streak>=2?.1:0;
    const comboBonus=Math.round((earned+extra)*comboRate);
    lastComboBonus=comboBonus;
    s.stats.coins+=earned+extra+comboBonus;
    s.stats.comboBonus=(s.stats.comboBonus||0)+comboBonus;
    const fever=s.streak>=5&&s.streak%5===0;
    if(fever)s.stats.fever=(s.stats.fever||0)+1;
    if(s.streak>=2){
      window.pochaCombo?.show({
        count:s.streak,fever,
        text:fever?say(s.streak+' COMBO FEVER!',s.streak+' COMBO FEVER!',s.streak+' コンボ FEVER!')
          :say(s.streak+' COMBO',s.streak+' COMBO',s.streak+' コンボ')
      });
      playComboChime(s.streak,fever);
    }
    s.queue=s.queue.filter(x=>x!==g);
    vibrate(isPerfect?34:24,'success');
    spawnServeEffect(isPerfect?'✨ PERFECT! ✨':'🔥 GREAT!', isPerfect?'perfect':'great');
    play(2);
    if(isPerfect)playPerfectChime();
    const reward=quick?say(' 팁 포함',' incl. tip',' チップ込'):'';
    const comboText=comboBonus?say(' · 콤보 +'+comboBonus+'G',' · combo +'+comboBonus+'G',' · コンボ +'+comboBonus+'G'):'';
    const paid=(extra?'+'+earned+'G · '+say('불맛','Sear','香ばしさ')+' +'+extra+'G':
      '+₩'+amount.toLocaleString(langs[lang])+' · +'+earned+'G'+reward)+comboText;
    notice('good',tag(g.n)+' '+paid,2,extra||quick||comboBonus?'😍':'😊');
    s.readyAt=s.t+SERVE_COOLDOWN;
    pick();
  }
  function choose(g, position) {
    if(!g) return;
    if(s.phase==='welcome'||s.phase==='pick'){
      if(s.active!==null) return;
      if(cooling()){
        notice('info',say('🍳 접시 준비 중…','🍳 Plating…','🍳 盛り付け中…'),1);
        return;
      }
      if(g.held)beginTiming(g);else startDish(g);
    }else if(s.phase==='heat' && g===active()) {
      serve(g,position);
    }else if(['peek','mix','heat'].includes(s.phase) && g!==active()){
      const prev=active();
      if(prev){
        prev.held=false;
        prev.end-=3;
        react(prev,'😠');
      }
      s.stats.complaint=(s.stats.complaint||0)+1;
      s.stats.satisfaction=Math.max(0,s.stats.satisfaction-10);
      cutCombo();
      const pct=Math.min(50,(s.stats.complaint||0)*10);
      notice('bad',say(`요리 포기! 불만도 ${s.stats.complaint} (랭킹 매출 -${pct}%)`,`Abandoned! Complaint ${s.stats.complaint} (-${pct}% rank)`,`調理放棄！不満 ${s.stats.complaint}`),2,'😠');
      if(prev&&prev.end<=s.t)expireGuests();
      if(guest(g.n)===g){
        if(g.held)beginTiming(g);else startDish(g);
      }
    }
  }
  function panTap(){
    if(['pick','welcome'].includes(s.phase)) {
      notice('info',say('위쪽 손님을 눌러 주문을 받으세요!','Tap a guest above to take an order!','上のお客さんをタップして注文を受けてください！'),1.5);
    }
    else if(s.phase==='mix')peek();
    else if(s.phase==='peek')enter('mix');
    else if(s.phase==='heat'&&active()){
      serve(active(), displayedPosition);
    }
  }
  function expireGuests(){
    const lost=s.queue.filter(g=>g.end<=s.t);
    if(!lost.length)return;
    const hadActive=lost.some(g=>g.n===s.active);
    s.queue=s.queue.filter(g=>g.end>s.t);
    cutCombo();
    s.stats.leave+=lost.length;
    notice('bad',lost.map(g=>tag(g.n)).join('·')+say(' 대기 초과 · 이탈',' left · timed out',' 時間切れ · 退店'),2,'😤');
    if(hadActive)pick();else {paint();save();}
  }
  // Only a named chef joins the shared board; an empty profile stays local.
  function serverPayload(){
    const board=ranking.board();
    const auth=window.pochaAuth?.readSavedAuth?.();
    const nickname=auth?.nickname||board.me.name;
    if(!nickname)return null;
    return {playerId:ranking.playerId(),nickname,provider:auth?.provider||'guest',
      score:Math.max(0,Math.round(s.stats.income)),
      bestStage:(board.me.tier||0)+1,tierId:board.me.tier||0};
  }
  let lastSyncScore=-1;
  function syncServerRank(){
    const payload=serverPayload();
    if(!payload||payload.score<=0)return;
    // end() and the lobby both sync; send one request per score.
    if(payload.score===lastSyncScore)return;
    lastSyncScore=payload.score;
    window.pochaRankApi?.submitScore?.(payload);
  }
  function end(){
    s.phase='end';
    const best=Math.max(s.stats.income,Number(read('best'))||0);
    s.stats.best=best;
    write('best',String(best));
    paint();save();
    renderReceipt(best);
    const {me,tiers}=ranking.board();
    const title=say(...tiers[me.tier].name);
    put($('result-tier'), (me.tier>s.startTier?say('승급! ','Promoted! ','昇格！'):'')+
      title+' · '+say('누적 ','Total ','累計 ')+'₩'+me.total.toLocaleString(langs[lang]));
    $('result').showModal();
    syncServerRank();
  }
  // Grouped receipt: takings first, then only the mistakes that happened.
  // The old list printed "매출" and "최고 매출" with the same number side by side
  // and a row of zeros (불맛 팁 0, 태움 0 …), which read as clutter.
  function renderReceipt(best){
    const totals=$('totals');
    totals.replaceChildren();
    const row=(stat,value,money=false)=>{
      const dt=document.createElement('dt'), dd=document.createElement('dd');
      dt.textContent=translate(stat);
      dd.dataset.stat=stat;
      dd.textContent=money?'₩'+value.toLocaleString(langs[lang]):value.toLocaleString(langs[lang]);
      totals.append(dt,dd);
    };
    const group=label=>{
      const dt=document.createElement('dt');
      dt.className='group';
      dt.textContent=label;
      totals.append(dt);
    };
    group(say('영업 성과','This shift','今夜の成績'));
    row('served',s.stats.served);
    row('combo',s.stats.combo);
    row('income',s.stats.income,true);
    if(best>s.stats.income)row('best',best,true);
    if(s.stats.comboBonus>0)row('comboBonus',s.stats.comboBonus);
    if(s.stats.fever>0)row('fever',s.stats.fever);
    if(s.stats.extra>0)row('extra',s.stats.extra);
    row('satisfaction',s.stats.satisfaction);
    if(s.stats.coins>0)row('coins',s.stats.coins);
    group(say('실수와 손해','Slips','ミスと損失'));
    const slips=[['miss',s.stats.miss],['wrong',s.stats.wrong],['mistake',s.stats.mistake],
      ['burn',s.stats.burn],['leave',s.stats.leave],['complaint',s.stats.complaint||0]]
      .filter(([,value])=>value>0);
    if(slips.length)for(const [stat,value] of slips)row(stat,value);
    else{
      const dt=document.createElement('dt'), dd=document.createElement('dd');
      dt.className='clean';
      dt.textContent='✓ '+say('실수 없이 마감!','Closed without a slip!','ミスなしで閉店！');
      totals.append(dt,dd);
    }
  }
  function tick(){
    const now=performance.now(), dt=(now-previous)/1000;
    previous=now;
    if(inLobby||document.hidden||$('settings').open||['welcome','end'].includes(s.phase)){applyBgmRate();return;}
    if(window.pochaTutorial?.isActive?.()){
      if(s.phase==='heat'){
        tutHeatElapsed+=dt;
        drawNeedle(s.heatAt+tutHeatElapsed);
      }
      return;
    }
    s.t=Math.min(duration,s.t+dt);
    if(s.t>=duration-1e-7){s.t=duration; end();return;}
    expireGuests();
    // Three or more people waiting means the room starts to sour.
    if(s.queue.length>=3){
      s.waitDrain=(Number(s.waitDrain)||0)+dt;
      while(s.waitDrain>=WAIT_DRAIN_SEC&&s.stats.satisfaction>0){
        s.waitDrain-=WAIT_DRAIN_SEC;
        s.stats.satisfaction--;
        if(s.stats.satisfaction%10===0&&noteUntil<=s.t)
          notice('bad',say('대기 길어짐 · 만족도 '+s.stats.satisfaction,'Long wait · satisfaction '+s.stats.satisfaction,'待ち行列 · 満足度 '+s.stats.satisfaction),1.4,'😥');
      }
      if(s.stats.satisfaction<=0)s.waitDrain=0;
    }else s.waitDrain=0;
    if(s.t>=s.arrival){
      s.arrival=s.t+arrivalGap();
      if(s.queue.length<guestLimit){
        arrive();
        if(s.phase==='pick')paint();else drawLine();
        save();
      }
    }
    if(s.phase==='peek' && s.t>=s.peekUntil)enter('mix');
    if(s.phase==='heat' && s.t>=s.burnAt){
      active().held=false;
      react(active(),'😤');
      cutCombo();
      s.stats.burn++;
      const cause=s.fire==='high'?say(' 강불에 태웠어요',' burned on high',' 強火で焦げた'):
        say(' 태웠어요',' burned',' 焦げた');
      notice('bad',tag(s.active)+cause+say(' · 다시 조리',' · retry',' · 作り直し'),2,'😤');
      pick();
    }
    hud();
    applyBgmRate();
    if(savedSecond!==Math.floor(s.t))save();
  }
  function click(fn){
    if (inLobby||$('settings').open||$('result').open||document.hidden)return;
    const phase=s.phase, owner=s.active;
    tick();
    if(s.phase===phase&&s.active===owner)fn();
  }
  // After a tap/serve on pointerdown, suppress the synthetic click from the same gesture.
  let timedPointer=null;
  document.addEventListener('pointerdown',e=>{
    if(e.isPrimary)timedPointer=null;
  },true);
  document.addEventListener('click',e=>{
    if(timedPointer!==null){
      timedPointer=null;
      e.stopImmediatePropagation();
      e.preventDefault();
    }
  },true);
  function drawLine(){
    const row=$('queue'), showOrders=['welcome','pick'].includes(s.phase);
    for (const node of [...row.children])if(!guest(Number(node.dataset.num)))node.remove();
    for (const g of s.queue){
      let node=row.querySelector('[data-num="'+g.n+'"]');
      if(!node){
        node=document.createElement('button');
        node.type='button';
        node.className='guest';
        node.dataset.num=g.n;
        node.dataset.actor=g.sprite;
        node.innerHTML='<span class="number"></span><span class="portrait" aria-hidden="true"><span class="cutout"><img alt=""></span></span><span class="order-name"></span><span class="seconds"></span><span class="meter"><i></i></span>';
        node.dataset.sheet=Math.floor(g.sprite/4);
        const cue=document.createElement('span');
        cue.className='guest-cue';
        cue.dataset.state='none';
        cue.setAttribute('aria-hidden','true');
        node.append(cue);
        const feeling=document.createElement('span');
        feeling.className='feeling';
        feeling.setAttribute('aria-hidden','true');
        node.querySelector('.portrait').after(feeling);
        node.querySelector('img').src='assets/customers/'+node.dataset.sheet+'.png';
        // Judge the needle visible at touch-down before tick advances time.
        // The click on release must not open a new order or pay twice.
        function tapGuest(){
          const position=displayedPosition;
          click(()=>{if(guest(g.n)===g)choose(g,position)});
        }
        node.onpointerdown=e=>{
          if(!e.isPrimary||e.button!==0)return;
          if(!['welcome','pick','peek','mix','heat'].includes(s.phase))return;
          if(['peek','mix'].includes(s.phase)&&g===active())return;
          timedPointer=e.pointerId;
          tapGuest();
        };
        node.onclick=tapGuest;
        row.append(node);
      }
      node.dataset.plate=g.held?'ready':'waiting';
      node.dataset.active=String(g.n===s.active&&['peek','mix'].includes(s.phase));
      put(node.querySelector('.number'),tag(g.n));
      const label=node.querySelector('.order-name');
      label.hidden=!showOrders;
      label.dataset.level='★'.repeat(dish(g).level+1);
      label.dataset.char=String(!g.held&&charTip(g)>0);
      put(label,showOrders?(g.held?say('꺼내기','Ready','取出す'):say(...dish(g).name)):'');
      node.setAttribute('aria-disabled',String(['peek','mix'].includes(s.phase)&&g===active()));
    }
    hud();
  }
  const pickPrompt=()=>!s.queue.length
    ?say('손님을 기다리는 중…','Waiting for guests…','お客さんを待っています…')
    :rush()&&s.queue.length>=3
    ?say('주문 밀림! 어느 손님부터?','Rush! Who’s next?','混雑中！次はどのお客さん？')
    :say('어느 손님부터 할까요?','Who’s next?','次はどのお客さん？');
  // The plating cooldown shows as a thin bar on the pan while the next order
  // cannot be taken yet, so the wait reads as part of the cooking.
  function hudCooldown(){
    const left=coolLeft(), on=left>0;
    const bar=$('plate-ready');
    if(bar){
      if(bar.hidden===on)bar.hidden=!on;
      const fill=bar.firstElementChild;
      if(fill)fill.style.width=(on?(1-left/SERVE_COOLDOWN)*100:0).toFixed(1)+'%';
    }
    const app=$('app');
    const state=String(on);
    if(app.dataset.cooling!==state)app.dataset.cooling=state;
    if(s.phase==='pick')put($('prompt'),on
      ?say('🍳 접시 준비 중…','🍳 Plating…','🍳 盛り付け中…')
      :pickPrompt());
  }
  function hud(){
    hudCooldown();
    const seconds=Math.ceil(duration-s.t);
    put($('time'),Math.floor(seconds/60).toString().padStart(2,'0')+':'+(seconds%60).toString().padStart(2,'0'));
    put($('income'),s.stats.income.toLocaleString(langs[lang]));
    put($('combo'),s.streak);
    put($('satisfaction-score'),s.stats.satisfaction);
    $('satisfaction').dataset.low=String(s.stats.satisfaction<40);
    $('satisfaction').setAttribute('aria-label',
      say('고객 만족도 ','Customer satisfaction ','お客さま満足度 ')+s.stats.satisfaction);
    const priority=urgent();
    for(const node of $('queue').children){
      const g=guest(Number(node.dataset.num));
      const remaining=Math.max(0,(g.end-s.t)/(g.maxPatience||dish(g).patience));
      const burned=g.reaction==='😤'&&g.reactUntil>s.t;
      const disappointed=g.reaction==='😣'&&g.reactUntil>s.t;
      node.toggleAttribute('data-burned',burned);
      node.dataset.mood=burned||remaining<=.25?'angry':disappointed||remaining<=.5?'tense':'calm';
      put(node.querySelector('.feeling'),g.reactUntil>s.t?g.reaction:
        remaining<=.25?'💢':remaining<=.5?'😥':'😋');
      node.dataset.next=String(g===priority&&['welcome','pick'].includes(s.phase));
      put(node.querySelector('.seconds'),left(g)+say('초','s','秒'));
      node.querySelector('.meter i').style.width=(remaining*100).toFixed(1)+'%';
    }
    if(s.t>=noteUntil){
      $('notice').dataset.kind='info';
      put($('notice'),rush()?say('손님 몰리는 시간','Busy hour','混雑中'):'');
    }
    if(s.phase==='heat')drawNeedle(window.pochaTutorial?.isActive?.()?(s.heatAt+tutHeatElapsed):s.t);
  }
  function drawNeedle(time){
    const level=levels[dish(active()).level];
    const sweep=sweepNow();
    const tutOn=!!window.pochaTutorial?.isActive?.();
    const leg=((time-s.heatAt)/sweep)%2;
    displayedPosition=100*(leg<=1?leg:2-leg);
    const track=$('heat-track');
    track.style.setProperty('--position',displayedPosition+'%');
    const onTarget=hitTarget(displayedPosition)&&time>=s.unlock&&(tutOn||(time<s.burnAt&&time<active().end));
    $('app').dataset.heat=onTarget?'good':'raw';
    const distance=leg<=1?s.target-displayedPosition:displayedPosition-(s.target+level.width);
    const secondsToTarget=distance*sweep/100;
    const approaching=distance>0&&secondsToTarget<=.25&&time>=s.unlock&&
      (tutOn||(time+secondsToTarget<s.burnAt&&time+secondsToTarget<active().end));
    for(const node of $('queue').children){
      const cue=node.querySelector('.guest-cue');
      const selected=Number(node.dataset.num)===s.active;
      const state=selected&&onTarget?'now':selected&&approaching?'soon':'none';
      if(cue.dataset.state!==state)cue.dataset.state=state;
      put(cue,state==='now'?say('지금!','Now!','今！'):
        state==='soon'?say('곧!','Soon!','もうすぐ！'):'');
    }
    if(tutOn){
      put($('pan-title'),say('초록 구간에 들어왔을 때 터치!','Tap when inside the green zone!','緑ゾーンに入ったらタップ！'));
    }else{
      const seconds=Math.max(0,s.burnAt-time).toFixed(1);
      put($('pan-title'),(s.fire==='high'?'🔥 ':'')+say('태우기까지','Burns in','焦げるまで')
        +' · '+seconds+say('초','s','秒'));
    }
  }
  function animateNeedle(){
    if(s.phase==='heat'&&!inLobby&&!document.hidden&&!$('settings').open){
      const base=window.pochaTutorial?.isActive?.()?(s.heatAt+tutHeatElapsed):s.t;
      drawNeedle(base+(performance.now()-previous)/1000);
    }
    requestAnimationFrame(animateNeedle);
  }
  // Artwork bounds in the two 3×3 sheets, including pan handles and skewers.
  const plates=[
    [8,41,402,373],[422,41,402,366],[833,42,405,360],
    [14,425,397,378],[419,451,399,354],[822,453,417,351],
    [3,837,409,386],[413,818,403,402],[818,838,431,389],
    [15,69,388,337],[416,79,410,312],[840,63,396,338],
    [0,463,412,346],[416,462,402,341],[821,461,424,354],
    [8,862,399,356],[411,859,407,363],[820,847,427,392]
  ];
  const plateSheets=[0,1].map(i=>{
    const image=new Image();
    image.src='assets/dishes/plates-'+i+'.png';
    return image;
  });
  function showPlate(id){
    if(id>=plates.length){showFood(dishes[id].img);return;}
    const image=plateSheets[Math.floor(id/9)];
    const [x,y,w,h]=plates[id];
    const canvas=document.createElement('canvas');
    canvas.width=w;
    canvas.height=h;
    $('food').replaceChildren(canvas);
    image.decode().then(()=>{
      if(canvas.isConnected)canvas.getContext('2d').drawImage(image,x,y,w,h,0,0,w,h);
    }).catch(()=>{if(canvas.isConnected)showFood(dishes[id].img)});
  }
  function showFood(src){
    const holder=$('food');
    holder.replaceChildren();
    if(src.startsWith('assets/')){
      const img=new Image();
      img.alt='';
      img.src=src;
      holder.append(img);
    }else holder.textContent=src;
  }
  function fillItem(node,id){
    node.dataset.item=id;
    const [image,...name]=items[id];
    let graphic;
    if(image.startsWith('assets/')){
      graphic=document.createElement('img');
      graphic.src=image; graphic.alt='';
    }else{
      graphic=document.createElement('span');
      graphic.className='symbol';graphic.textContent=image;
      graphic.setAttribute('aria-hidden','true');
    }
    const label=document.createElement('span');
    label.className='label';label.textContent=say(...name);
    node.append(graphic,label);
  }
  function paint(){
    const phase=s.phase, g=active(), d=g&&dish(g), order=g&&recipe(g);
    $('app').dataset.phase=phase;
    const adjustable=g&&canSear(g);
    $('app').dataset.fire=adjustable?s.fire:'none';
    if(phase!=='heat')delete $('app').dataset.heat;
    visible('recipe',phase==='peek');
    visible('taste',phase==='peek');
    const chooseFire=phase==='peek'&&adjustable;
    visible('fire-controls',chooseFire);
    visible('pan-button',!chooseFire&&!['welcome','pick','end'].includes(phase));
    visible('tray',phase==='mix');
    visible('heat-track',phase==='heat');
    visible('food',phase==='heat'||phase==='pick'||phase==='welcome');
    $('recipe').replaceChildren();
    let title='', prompt='', action='';
    if(phase==='welcome'||phase==='pick'){
      const next=urgent();
      // The pan only holds the dish being cooked. Drawing the next guest's dish
      // here made it look as if that order had already been taken before the
      // guest was tapped, so keep an empty plate until an order is picked up.
      showFood('🍽️');
      title=phase==='welcome'
        ?say('취향대로 조리 → 초록에 손님 터치','Cook to taste → tap on green','好みに合わせて調理 → 緑でタップ')
        :next?say('절반 이상 남으면 팁','Half the wait left earns a tip','残り半分以上でチップ')
          :say('손님 오는 중…','Guests on the way…','お客さんが来ます…');
      prompt=phase==='welcome'?say('손님을 눌러 주문을 보세요','Tap a guest to see the order.','お客さんをタップして注文を見る')
        :pickPrompt();
      action=next?tag(next.n)+' '+(next.held?say('접시 꺼내기','Pick up','取出す'):say('주문 받기','Take order','注文を見る')):'';
    }else if(phase==='peek'){
      title=tag(g.n)+' '+say(...d.name)+' · '+say(...levels[d.level].name);
      const tip=charTip(g);
      const preference=say(...order.taste);
      const bonus=say(preference.includes('불맛')?'강불':'불맛','Sear','強火');
      put($('taste'),preference+(tip?' · '+bonus+' +'+tip+'G':''));
      prompt=chooseFire?say('순서를 외우고 불을 고르세요','Remember the steps. Pick heat.','順番を覚えて火力を選ぶ'):
        say('손님 번호와 순서를 기억하세요','Remember the guest and steps.','番号と順番を覚えよう');
      $('high-fire').setAttribute('aria-pressed',String(s.fire==='high'));
      $('normal-fire').setAttribute('aria-pressed',String(s.fire==='normal'));
      action=say('외웠어요','Got it','覚えた');
      for (const id of order.steps){
        const li=document.createElement('li');
        fillItem(li,id);
        $('recipe').append(li);
      }
    }else if(phase==='mix'){
      prompt=say('기억한 순서로 누르세요','Tap the steps in order.','覚えた順にタップ');
      title=(s.step+1)+' / '+order.steps.length;
      action=adjustable?translate(s.fire==='high'?'highFire':'normalFire')+' ↻':say('다시 보기','Review','見直す');
      const last=items[order.steps[s.step-1]];
      if(last){
        if(last[0].startsWith('assets/')){
          showFood(last[0]);visible('food',true);
        }else title=last[0]+'  '+title;
      }
      const tray=$('tray');
      if(tray.dataset.key!==g.n+':'+lang+':'+s.options.join()){
        tray.replaceChildren();
        tray.dataset.key=g.n+':'+lang+':'+s.options.join();
        for (const id of s.options){
          const button=document.createElement('button');
          button.className='ingredient';button.type='button';
          fillItem(button,id);
          button.onpointerdown=()=>{
            vibrate(20,'tap');
            playShortTap();
            tapJuice(button);
          };
          button.onclick=()=>click(()=>{if(s.phase==='mix'&&s.options.includes(id))addItem(id)});
          tray.append(button);
        }
      }
      for(const node of tray.children)node.dataset.used=String(order.steps.slice(0,s.step).includes(node.dataset.item));
    }else if(phase==='heat'){
      showPlate(g.d);
      $('heat-track').style.setProperty('--start',s.target+'%');
      $('heat-track').style.setProperty('--zone',levels[d.level].width+'%');
      prompt=say('‘지금!’ 뜨면 손님·녹색구간·내어주기 터치!','On “Now!”, tap guest, green zone, or Serve!','「今！」でタップして提供！');
      action=say('🍽️ 내어주기!','🍽️ Serve!','🍽️ 提供！');
    }
    const chip=$('speed-chip');
    if(chip){
      const factor=s.sweep?Math.max(.01,s.sweep/levels[d?.level||0].sweep):1;
      const up=factor<1?1/factor:1;
      const on=phase==='heat'&&up>=1.04;
      chip.hidden=!on;
      chip.dataset.tier=String(up>=1.25?3:up>=1.13?2:1);
      put(chip,on?'⚡ '+up.toFixed(2)+'×':'');
      chip.setAttribute('aria-label',on?say('슬라이더 속도 '+(up.toFixed(2))+'배','Slider speed ×'+up.toFixed(2),'スライダー速度 '+up.toFixed(2)+'倍'):'');
    }
    put($('pan-title'),title);put($('prompt'),prompt);put($('pan-button'),action);
    drawLine();
    window.pochaTutorial?.sync?.({
      phase:s.phase,
      step:s.step,
      expectedItem:g&&order?order.steps[s.step]:null,
      served:s.stats.served,
      lang
    });
  }
  const words={
    satisfaction:['고객 만족도','Customer satisfaction','お客さま満足度'],
    satisfactionShort:['만족','Happy','満足'],
    complaint:['불만도(랭킹 페널티)','Complaints (Rank Penalty)','不満度（順位ペナルティ）'],
    normalFire:['보통불','Normal','中火'],highFire:['강불','High','強火'],
    guestLimit:['받을 손님 수','Guests at once','受け入れ人数'],
    oneLap:['강불 · 1왕복','High · 1 lap','強火 · 1往復'],
    extra:['포함된 불맛 팁','Sear tips included','強火チップ内訳'],
    lobby:['로비 · 순위','Lobby · Rank','ロビー · 順位'],now:['지금!','Now!','今！'],
    help:['볼탱이 포차 · 게임 방법','Boltaeng stall · How to play','ボルテン屋台 · 遊び方'],
    helpSummary:['게임 방법 자세히 보기','Show the full rules','遊び方を詳しく見る'],
    language:['언어','Language','言語'],resume:['계속하기','Resume','再開'],
    restart:['처음부터','Start over','初めから'],retry:['한 번 더','Play again','もう一度'],
    pause:['일시정지 및 설정','Pause and settings','一時停止と設定'],
    served:['서빙한 접시','Dishes served','提供した料理'],combo:['최고 연속','Best streak','最高連続'],
    comboBonus:['콤보 보너스(코인 포함)','Combo bonus (in coins)','コンボボーナス（コイン含む）'],
    fever:['피버 달성','Fever hits','フィーバー回数'],
    income:['매출','Sales','売上'],coins:['획득 코인','Coins earned','獲得コイン'],
    wrong:['다른 손님 선택','Wrong guest','注文違い'],mistake:['조리 실수','Wrong steps','調理ミス'],
    burn:['태운 접시','Burned','焦がした料理'],leave:['손님 이탈','Guests lost','退店'],
    miss:['타이밍 실수','Timing misses','タイミングミス'],
    best:['최고 매출','Best sales','最高売上']
  };
  function translate(key){return say(...words[key])}
  function textUI(){
    document.documentElement.lang=langs[lang];
    write('lang',langs[lang]);
    document.title=say('볼탱이 밤 포차 · 철판','Boltaeng Night Stall','ボルテンの夜屋台');
    for(const node of document.querySelectorAll('[data-i18n]'))put(node,translate(node.dataset.i18n));
    $('language').value=langs[lang];
    if($('guest-limit')){
      const guestOpts=[['2명 (여유)','2 guests (easy)','2人（ゆとり）'],
        ['3명 (보통)','3 guests','3人'],['4명 (기본)','4 guests (default)','4人（基本）'],
        ['5명 (바쁨)','5 guests (busy)','5人（混雑）'],['6명 (폭주)','6 guests (rush)','6人（満員）']];
      [...$('guest-limit').options].forEach((option,i)=>{
        if(guestOpts[i])option.textContent=guestOpts[i][lang];
      });
      $('guest-limit').value=String(guestLimit);
    }
    if($('replay-tutorial'))put($('replay-tutorial'),say('📖 튜토리얼 다시 보기','📖 Replay tutorial','📖 チュートリアル'));
    put($('sound'),muted?say('소리 꺼짐','Sound off','サウンド オフ'):say('소리 켜짐','Sound on','サウンド オン'));
    put($('result-title'),say('오늘 밤 영수증','Tonight’s receipt','今夜のレシート'));
    window.pochaAuth?.applyNoAdsUI?.();
    put($('help-text'),say(
      '3분 동안 손님 번호와 조리 순서를 기억하세요. 구이와 볶음은 보통불로 시작해요. 🔥 주문에서 강불을 고르면 불맛 팁을 더 받아요. 조리 중 ↻로 다시 보고 불을 바꿀 수 있어요.\n\n‘지금!’이 뜨면 주문한 손님을 누르세요. 타이밍을 놓칠 때마다 이번 영업의 고객 만족도 8점이 깎여요. 손님 인내심은 영업이 진행될수록 55초에서 35초로 줄고, 3명 이상 기다리게 두면 만족도가 3초마다 1씩 떨어져요. 접시를 내면 1.2초 동안은 다음 주문을 받을 수 없어요. 강불은 보류할 수 없고 한 왕복을 놓치면 타요. 태우거나 손님이 떠나면 콤보가 끊겨요. 재료 실수는 대기 −2초. 절반 이상 남기면 빠른 서빙 팁도 붙어요. 2·3연속은 +10%·+20%, 5연속부터는 피버 +30% 콤보 팁! 서빙할수록 슬라이더와 배경음악이 빨라지고, 로비에서 전국 랭킹도 확인할 수 있어요.',
      'Remember the guest and steps for 3 minutes. Grills and stir-fries default to normal heat. For 🔥 orders, high heat earns a sear tip. Use ↻ to review or change heat.\n\nTap the right guest on “Now!” Each missed timing costs 8 satisfaction points for this shift. Patience shrinks from 55s to 35s as the shift goes on, and leaving three or more guests waiting drains satisfaction by 1 every 3s. A served plate needs 1.2s on the pan before the next order. High heat burns after one round trip and cannot be held. Burns and departures break your streak. Wrong steps cost 2s. Half the wait left earns a quick tip. Combos pay +10% at 2, +20% at 3 and a 30% fever tip from 5. The slider — and the music — speed up as you serve, and the lobby shows the national ranking.',
      '3分間の営業。番号と手順を覚えましょう。焼き物・炒め物は中火から。🔥の注文は強火で追加チップ。↻で手順の確認と火力の変更ができます。\n\n「今！」で注文したお客さんをタップ。タイミングを外すたび今回の満足度が8点下がります。お客さんの待ち時間は営業が進むほど55秒から35秒に縮み、3人以上待たせると3秒ごとに満足度が1下がります。提供後は1.2秒間、次の注文を受けられません。強火では取り置きできず、針が1往復すると焦げます。焦げや退店で連続記録が途切れます。ミスで待ち時間が2秒減り、残り半分以上で早さのチップが付きます。2連続+10%・3連続+20%・5連続からフィーバー+30%のコンボチップ！提供するほどスライダーと音楽が速くなり、ロビーで全国ランキングも見られます。'));
  }
  function setFire(fire){
    if(s.phase!=='peek'||!canSear(active()))return;
    s.fire=fire;
    enter('mix');
  }
  $('normal-fire').onclick=()=>click(()=>setFire('normal'));
  $('high-fire').onclick=()=>click(()=>setFire('high'));
  $('pan-button').onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0||s.phase!=='heat'||!active())return;
    timedPointer=e.pointerId;
    const pos=displayedPosition;
    click(()=>{if(s.phase==='heat'&&active())serve(active(),pos)});
  };
  $('pan-button').onclick=()=>click(panTap);
  $('heat-track').onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0||s.phase!=='heat'||!active())return;
    timedPointer=e.pointerId;
    const pos=displayedPosition;
    click(()=>{if(s.phase==='heat'&&active())serve(active(),pos)});
  };
  $('heat-track').onclick=()=>{
    const pos=displayedPosition;
    click(()=>{if(s.phase==='heat'&&active())serve(active(),pos)});
  };
  $('retry').onclick=fresh;
  // The help text scrolls inside the dialog; fade its bottom edge so a clipped
  // line reads as "more below" instead of a broken sentence.
  function syncSettingsFade(){
    const box=$('settings-scroll');
    if(!box)return;
    const more=box.scrollHeight-box.clientHeight-box.scrollTop>4;
    if(box.dataset.fade!==String(more))box.dataset.fade=String(more);
  }
  // The full guide is long enough to overflow any phone dialog, so the pause
  // screen starts with it folded: title, settings and the three actions fit
  // whole at every size, and the rules are one tap away.
  function foldHelp(){
    const details=$('help-details');
    if(details)details.open=false;
  }
  if($('settings-scroll')){
    $('settings-scroll').addEventListener('scroll',syncSettingsFade,{passive:true});
    window.addEventListener('resize',syncSettingsFade);
  }
  $('pause').onclick=()=>{
    tick();
    foldHelp();
    if(s.phase!=='end')$('settings').showModal();
    requestAnimationFrame(syncSettingsFade);
  };
  $('resume').onclick=()=>{$('settings').close();previous=performance.now()};
  $('restart').onclick=fresh;
  $('result').oncancel=e=>e.preventDefault();
  $('language').onchange=()=>{
    lang=langs.indexOf($('language').value);
    write('lang',langs[lang]);noteUntil=0;textUI();paint();syncSettingsFade();
  };
  if($('guest-limit')){
    $('guest-limit').onchange=()=>{
      guestLimit=Math.min(6,Math.max(2,Number($('guest-limit').value)||4));
      write('guestLimit',String(guestLimit));
      paint();
    };
  }
  $('sound').onclick=()=>{muted=!muted;write('muted',muted?'1':'0');textUI();syncBgm();};
  if($('replay-tutorial')){
    $('replay-tutorial').onclick=()=>{
      $('settings').close();
      fresh();
      previous=performance.now();
      inLobby=false;
      syncBgm();
      window.pochaTutorial?.start(lang,true,s.stats.served);
    };
  }
  document.addEventListener('visibilitychange',()=>{
    previous=performance.now();
    syncBgm();
    if(document.hidden && fxAudioCtx && fxAudioCtx.state==='running'){
      fxAudioCtx.suspend().catch(()=>{});
    }
    if(!inLobby && document.hidden && !['welcome','end'].includes(s.phase)){
      save();
      foldHelp();
      if(!$('settings').open)$('settings').showModal();
      requestAnimationFrame(syncSettingsFade);
    }
  });
  window.addEventListener('pagehide',()=>{if(!inLobby)save()});
  textUI();
  function restore(){
    try{
      const saved=JSON.parse(read('run'));
      if(!saved?.id||!['pick','peek','mix','heat'].includes(saved.phase)||!(saved.t>=0&&saved.t<duration)
        ||saved.queue.length>6
        ||saved.lastSeen?.length!==castSize||!saved.lastTaste
        ||!saved.queue.every(c=>Number.isInteger(c.n)&&Number.isInteger(c.sprite)&&c.sprite>=0&&c.sprite<castSize&&dishes[c.d]?.variants[c.variant])
        ||new Set(saved.queue.map(g=>g.sprite)).size!==saved.queue.length)return false;
      if(saved.speedVersion!==5 && saved.phase==='heat' && saved.heatAt!=null){
        const dishLv=dishes[saved.queue.find(g=>g.n===saved.active)?.d]?.level??0;
        const prevTable=saved.speedVersion===3?[1.48,1.30,1.14]:saved.speedVersion===2?[1.32,1.16,1.00]:[1.65,1.45,1.25];
        const oldSweep=saved.speedVersion===4?levels[dishLv].sweep:prevTable[dishLv];
        // Re-anchor the needle so a run saved before the speed curve keeps its
        // progress instead of jumping when the tighter sweep is restored.
        const newSweep=Number((levels[dishLv].sweep*0.92).toFixed(3));
        saved.heatAt=saved.t-(saved.t-saved.heatAt)*newSweep/oldSweep;
        if(saved.fire==='high')saved.burnAt=saved.t+(saved.burnAt-saved.t)*newSweep/oldSweep;
        saved.unlock=Math.min(saved.unlock,saved.t);
      }
      saved.speedVersion=5;
      if(!Number.isFinite(saved.stats.satisfaction))saved.stats.satisfaction=100;
      if(!Number.isFinite(saved.stats.comboBonus))saved.stats.comboBonus=0;
      if(!Number.isFinite(saved.stats.fever))saved.stats.fever=0;
      if(!Number.isFinite(saved.readyAt))saved.readyAt=0;
      if(!Number.isFinite(saved.waitDrain))saved.waitDrain=0;
      s=saved;
      if(s.phase!=='pick'&&!active())return false;
      if(!Number.isFinite(s.sweep)||s.sweep<=0){
        const lv=dishes[s.queue.find(g=>g.n===s.active)?.d]?.level??0;
        s.sweep=Number((levels[lv].sweep*speedFactor()).toFixed(3));
      }
      if(!Number.isFinite(s.speedTier)){
        const lv=dishes[s.queue.find(g=>g.n===s.active)?.d]?.level||0;
        s.speedTier=speedTierOf(s.sweep/levels[lv].sweep||1);
      }
      if(s.phase!=='pick'&&!active())return false;
      noteUntil=0;
      $('queue').replaceChildren();
      paint();
      return true;
    }catch{return false;}
  }
  function openLobby(){
    if(!inLobby)save();
    syncServerRank();
    inLobby=true;
    window.pochaTutorial?.cancel?.();
    applyBgmRate(true);
    syncBgm();
    $('settings').close();
    $('result').close();
    const hasRun=!['welcome','end'].includes(s.phase);
    lobby.open(ranking.board(),lang,hasRun,()=>{
      lobby.close();
      if(s.phase==='end')fresh();
      previous=performance.now();
      inLobby=false;
      syncBgm();
      if(!window.pochaTutorial?.isDone?.()){
        if(s.phase!=='welcome')fresh();
        previous=performance.now();
        window.pochaTutorial?.start(lang,true,s.stats.served);
      }
    },choice=>{
      if(!ranking.switchPlayer(choice))return false;
      if(!restore())fresh();
      openLobby();
      return true;
    },index=>{
      lang=index;
      write('lang',langs[lang]);
      noteUntil=0;
      textUI();
      paint();
      openLobby();
    },()=>{
      lobby.close();
      fresh();
      previous=performance.now();
      inLobby=false;
      syncBgm();
      window.pochaTutorial?.start(lang,true,s.stats.served);
    });
  }
  $('to-lobby').onclick=openLobby;
  $('end-lobby').onclick=openLobby;
  window.addEventListener('storage',event=>{
    if(inLobby&&event.key?.startsWith(key+'rank:'))openLobby();
  });
  const restoredAuth=window.pochaAuth?.restoreSession?.();
  if(!restore())fresh();
  if(!restoredAuth && window.pochaAuth){
    window.pochaAuth.openLogin(()=>{
      if(!restore())fresh();
      openLobby();
    });
  }else{
    openLobby();
  }
  requestAnimationFrame(animateNeedle);
  setInterval(tick,40);
  // Read-only snapshot used by tests/ui to check the game-feel wiring without
  // poking at private state.
  window.pochaDebug = {
    snapshot: () => ({
      phase: s.phase,
      time: Number(s.t.toFixed(2)),
      served: s.stats.served,
      satisfaction: s.stats.satisfaction,
      queue: s.queue.map(g=>({n:g.n,left:left(g),patience:g.maxPatience||dish(g).patience})),
      readyIn: Number(coolLeft().toFixed(2)),
      cooling: cooling(),
      nextArrivalIn: Number(Math.max(0, s.arrival - s.t).toFixed(2)),
      streak: s.streak,
      bestStreak: s.stats.combo,
      fever: s.stats.fever || 0,
      coins: s.stats.coins,
      income: s.stats.income,
      comboBonus: s.stats.comboBonus || 0,
      lastComboBonus,
      speedFactor: speedFactor(),
      speedup: speedup(),
      sweep: Number(s.sweep) || 0,
      speedTier: s.speedTier || 1,
      bgmTarget: bgmTargetRate(),
      bgmRate: Number(bgmIngame.playbackRate.toFixed(3)),
      sfxVoices,
      sfxTotal,
      sfxPeak,
      tabHidden: document.hidden,
    }),
    rankStatus: () => window.pochaRankApi?.status?.() || null,
    rotateGuard: () => ({
      open: !!window.pochaRotateGuard?.isOpen?.(),
      sidewaysPhone: !!window.pochaRotateGuard?.isSidewaysPhone?.(),
    }),
  };
})();
