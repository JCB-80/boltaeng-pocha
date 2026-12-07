(() => {
  'use strict';

  // 16종 고품질 2D 일러스트 식재료 (25칸 가림판에 배치)
  const ING_BASE = [
    { img: 'assets/ingredients/ing_0.png',  name: '대파' },
    { img: 'assets/ingredients/ing_1.png',  name: '떡' },
    { img: 'assets/ingredients/ing_2.png',  name: '어묵' },
    { img: 'assets/ingredients/ing_3.png',  name: '계란' },
    { img: 'assets/ingredients/ing_4.png',  name: '치즈' },
    { img: 'assets/ingredients/ing_5.png',  name: '만두' },
    { img: 'assets/ingredients/ing_6.png',  name: '라면' },
    { img: 'assets/ingredients/ing_7.png',  name: '고추장' },
    { img: 'assets/ingredients/ing_8.png',  name: '배추' },
    { img: 'assets/ingredients/ing_9.png',  name: '소시지' },
    { img: 'assets/ingredients/ing_10.png', name: '새우' },
    { img: 'assets/ingredients/ing_11.png', name: '버섯' },
    { img: 'assets/ingredients/ing_12.png', name: '김말이' },
    { img: 'assets/ingredients/ing_13.png', name: '어묵볼' },
    { img: 'assets/ingredients/ing_14.png', name: '순대' },
    { img: 'assets/ingredients/ing_15.png', name: '육수' },
  ];
  const INGREDIENTS_25 = Array.from({ length: 25 }, (_, i) => ING_BASE[i % ING_BASE.length]);

  // 실제 조리 과정(물 끓이기, 4분 대기, 튀기기 등) + 식재료로 구성된 12종 포차 레시피
  const STEP = {
    boilWater: { actionIcon: '💧', name: '물 끓이기' },
    grillFire: { actionIcon: '🔥', name: '노릇 굽기' },
    deepFry:   { actionIcon: '🍳', name: '바삭 튀김' },
    stirFry:   { actionIcon: '🔥', name: '센불 볶기' },
    rollUp:    { actionIcon: '🔪', name: '돌돌 말기' },
    wait3m:    { actionIcon: '⏱️', name: '3분 대기' },
    wait4m:    { actionIcon: '⏱️', name: '4분 대기' },
    simmer5m:  { actionIcon: '⏱️', name: '5분 졸이기' },
    boil5m:    { actionIcon: '⏱️', name: '5분 팔팔' },
    stew7m:    { actionIcon: '⏱️', name: '7분 푹끓임' },
  };

  // 12종 고품질 2D 일러스트 포차 요리 메뉴 (난이도가 높을수록 대박 골드!)
  const DISHES = [
    {
      id: 'skewer', img: 'assets/dishes/dish_2.png', icon: '🍡', name: '떡꼬치', tier: 1, goldReward: 70, patience: 35, stars: '★☆☆', speedMs: 520,
      recipe: [ING_BASE[1], STEP.grillFire, ING_BASE[7]],
    },
    {
      id: 'oden', img: 'assets/dishes/dish_1.png', icon: '🍢', name: '어묵탕', tier: 1, goldReward: 75, patience: 35, stars: '★☆☆', speedMs: 500,
      recipe: [ING_BASE[15], ING_BASE[2], ING_BASE[0]],
    },
    {
      id: 'mandu', img: 'assets/dishes/dish_2.png', icon: '🥟', name: '바삭 군만두', tier: 1, goldReward: 80, patience: 34, stars: '★☆☆', speedMs: 490,
      recipe: [ING_BASE[5], STEP.deepFry, STEP.wait3m],
    },
    {
      id: 'tteokbokki', img: 'assets/dishes/dish_0.png', icon: '🌶️', name: '매콤 떡볶이', tier: 2, goldReward: 135, patience: 37, stars: '★★☆', speedMs: 460,
      recipe: [STEP.boilWater, ING_BASE[7], ING_BASE[1], STEP.simmer5m],
    },
    {
      id: 'cheesegimbap', img: 'assets/dishes/dish_3.png', icon: '🍙', name: '치즈 김밥', tier: 2, goldReward: 140, patience: 37, stars: '★★☆', speedMs: 450,
      recipe: [ING_BASE[12], ING_BASE[4], ING_BASE[3], STEP.rollUp],
    },
    {
      id: 'friedmix', img: 'assets/dishes/dish_2.png', icon: '🍤', name: '모둠 튀김', tier: 2, goldReward: 155, patience: 36, stars: '★★☆', speedMs: 440,
      recipe: [ING_BASE[10], ING_BASE[12], ING_BASE[5], STEP.deepFry],
    },
    {
      id: 'seafoodramen', img: 'assets/dishes/dish_4.png', icon: '🍜', name: '해물 라면', tier: 3, goldReward: 240, patience: 40, stars: '★★★', speedMs: 410,
      recipe: [STEP.boilWater, ING_BASE[6], ING_BASE[10], STEP.wait4m, ING_BASE[3]],
    },
    {
      id: 'cheesetteok', img: 'assets/dishes/dish_0.png', icon: '🧀', name: '치즈 떡볶이', tier: 3, goldReward: 260, patience: 40, stars: '★★★', speedMs: 400,
      recipe: [STEP.boilWater, ING_BASE[7], ING_BASE[1], ING_BASE[4], STEP.simmer5m],
    },
    {
      id: 'sundaebokkeum', img: 'assets/dishes/dish_5.png', icon: '🔥', name: '매운 순대볶음', tier: 3, goldReward: 280, patience: 41, stars: '★★★', speedMs: 390,
      recipe: [ING_BASE[14], ING_BASE[8], ING_BASE[7], ING_BASE[0], STEP.stirFry],
    },
    {
      id: 'budae', img: 'assets/dishes/dish_5.png', icon: '🥘', name: '부대 전골', tier: 4, goldReward: 440, patience: 44, stars: '★★★★', speedMs: 360,
      recipe: [ING_BASE[15], ING_BASE[8], ING_BASE[9], ING_BASE[6], ING_BASE[4], STEP.boil5m],
    },
    {
      id: 'royalpot', img: 'assets/dishes/dish_5.png', icon: '👑', name: '왕실 모둠전골', tier: 5, goldReward: 750, patience: 48, stars: '★★★★★', speedMs: 330,
      recipe: [ING_BASE[15], ING_BASE[5], ING_BASE[14], ING_BASE[11], ING_BASE[13], ING_BASE[0], STEP.stew7m],
    },
    {
      id: 'legendcourse', img: 'assets/dishes/dish_5.png', icon: '💎', name: '전설의 포차코스', tier: 5, goldReward: 1100, patience: 50, stars: '★★★★★', speedMs: 300,
      recipe: [STEP.boilWater, ING_BASE[7], ING_BASE[1], ING_BASE[10], ING_BASE[14], ING_BASE[6], ING_BASE[4], STEP.stew7m],
    },
  ];

  const CUSTOMER_SPECIES = [
    { id: 'bear',    body: '#e6b89c', ear: '#c99374', cheek: '#ff8787' },
    { id: 'otter',   body: '#f3d5b5', ear: '#d4a373', cheek: '#ff8787' },
    { id: 'rabbit',  body: '#fff5eb', ear: '#ffd6e0', cheek: '#ff8787' },
    { id: 'duck',    body: '#a5f3fc', ear: '#67e8f9', cheek: '#ff8787', hat: true },
    { id: 'hamster', body: '#f6bd60', ear: '#e09f3e', cheek: '#ff758f' },
  ];

  const CHEFS = [
    { id: 'bear',   name: '곰돌이 볼탱이 셰프', tag: '여유 시간형', desc: '스테이지 시작 시간 +10초 & 무료 다시보기 1회 추가!' },
    { id: 'rabbit', name: '토끼 볼탱이 셰프',   tag: '스피드·팁',   desc: '손님 인내심 +6초 연장 & 서빙 코인 +25🪙 추가!' },
    { id: 'duck',   name: '오리 볼탱이 셰프',   tag: '암기 천재',   desc: '시작 시 힌트 아이템 +1개 & 재료 보여주는 속도 여유!' },
  ];

  // 포차 꾸미기 인테리어 8종 (장기 성장 목표)
  const DECOR_ITEMS = [
    { id: 'lantern',   icon: '🏮', name: '황금 알전구',     cost: 400,  desc: '서빙 시 손님 팁 골드 +20% 증가' },
    { id: 'plant',     icon: '🪴', name: '행운의 다육이',   cost: 700,  desc: '모든 손님 인내심 +5초 연장' },
    { id: 'sign',      icon: '🪧', name: '네온 포차 간판',  cost: 1200, desc: '요리 매출(랭킹 점수) +20% 상승' },
    { id: 'cauldron',  icon: '🔥', name: '특제 가마솥',     cost: 1800, desc: '회전 전 재료 공개 시간 +0.4초' },
    { id: 'stainless', icon: '🔪', name: '스텐 주방 풀셋',  cost: 2800, desc: '오답 연기 먹통 시간 0.5초 단축' },
    { id: 'tent',      icon: '⛺', name: 'VIP 방풍 천막',   cost: 4200, desc: '손님 이탈 페널티 30% 감소' },
    { id: 'goldpot',   icon: '🍲', name: '황금 어묵솥',     cost: 6500, desc: '서빙 골드 +35% 추가' },
    { id: 'michelin',  icon: '⭐', name: '미슐랭 인증패',   cost: 9500, desc: '매출 +35% & 유튜버 손님 확률 증가' },
  ];

  // 실수 요리(괴식) 도감 12종
  const WEIRD_DISHES = [
    { id: 'w0', icon: '🖤', name: '탄 떡볶이' },
    { id: 'w1', icon: '🍜', name: '생라면 과자' },
    { id: 'w2', icon: '🥛', name: '대파 맛 우유' },
    { id: 'w3', icon: '🍦', name: '고추장 아이스크림' },
    { id: 'w4', icon: '🥤', name: '순대 쉐이크' },
    { id: 'w5', icon: '🧊', name: '얼음 어묵탕' },
    { id: 'w6', icon: '🍩', name: '어묵 도넛' },
    { id: 'w7', icon: '🍮', name: '간장 푸딩' },
    { id: 'w8', icon: '🍰', name: '김말이 케이크' },
    { id: 'w9', icon: '🍕', name: '떡꼬치 피자' },
    { id: 'w10', icon: '🍵', name: '육수 버블티' },
    { id: 'w11', icon: '🧁', name: '소시지 머핀' },
  ];

  // 6단계 포차 요리왕 계급(티어) 시스템
  const RANK_TIERS = [
    { id: 'intern',   icon: '🥉', name: '견습 알바',      minScore: 0 },
    { id: 'assistant',icon: '🥈', name: '불판 주방보조',  minScore: 3000 },
    { id: 'lead',     icon: '🥇', name: '야시장 팀장',    minScore: 8000 },
    { id: 'boss',     icon: '💎', name: '동네 포차 사장', minScore: 15000 },
    { id: 'michelin', icon: '🔥', name: '미슐랭 셰프',    minScore: 25000 },
    { id: 'legend',   icon: '👑', name: '전설의 요리왕',  minScore: 40000 },
  ];

  function getRankTier(score) {
    let cur = RANK_TIERS[0];
    for (const t of RANK_TIERS) {
      if (score >= t.minScore) cur = t;
    }
    return cur;
  }

  function getNextRankTier(score) {
    return RANK_TIERS.find((t) => t.minScore > score) || null;
  }

  // AWS 실시간 반/학교 랭킹 API 엔드포인트 (aws-rank-server/deploy_aws.ps1 배포 후 자동 주입)
  const RANK_API_URL = '';

  function getOrCreatePlayerId() {
    let pid = localStorage.getItem('boltaeng_pid');
    if (!pid) {
      pid = 'p_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
      localStorage.setItem('boltaeng_pid', pid);
    }
    return pid;
  }

  const state = {
    playerId: getOrCreatePlayerId(),
    authProvider: localStorage.getItem('boltaeng_auth_provider') || '',
    authMasked: localStorage.getItem('boltaeng_auth_masked') || '',
    hasCustomNick: localStorage.getItem('boltaeng_has_nick') === '1',
    nickname: localStorage.getItem('boltaeng_nick') || '볼탱이셰프',
    school: localStorage.getItem('boltaeng_school') || '볼탱이고등학교',
    className: localStorage.getItem('boltaeng_class') || '1학년 1반',
    rankScope: 'class',
    chefId: localStorage.getItem('boltaeng_chef') || 'bear',
    stage: 1,
    score: 0, // 랭킹 기준: 한 판 매출(Score) - 골드/현질과 완전 분리!
    servedCount: 0,
    villainsBeaten: 0,
    hearts: 3,
    stageTimeLeft: 55,
    coins: Number(localStorage.getItem('boltaeng_coins') ?? 200),
    noAds: localStorage.getItem('boltaeng_noads') === '1',
    starterBought: localStorage.getItem('boltaeng_starter') === '1',
    ownedDecors: JSON.parse(localStorage.getItem('boltaeng_decors') || '[]'),
    unlockedWeirds: JSON.parse(localStorage.getItem('boltaeng_weirds') || '[]'),
    hintCount: 2,
    bestStage: Number(localStorage.getItem('boltaeng_best_stage') || 1),
    highScore: Number(localStorage.getItem('boltaeng_high_score') || 0),
    elapsedSec: 0,
    rushCountdown: 14,
    feverCharge: 0,       // 0~5 콤보
    feverSecLeft: 0,      // 10초 야식 폭주 러시
    hotplaceSecLeft: 0,   // 유튜버 성공 시 30초 맛집 등극(팁 2배)
    lastSequence: null,   // 단골 손님용 직전 위치 배열
    soundOn: localStorage.getItem('boltaeng_sound') !== '0',
    vibOn: localStorage.getItem('boltaeng_vib') !== '0',
    comboStreak: 0,
    timerPaused: true,
    phase: 'pick',
    stageRemainingToSpawn: 0,
    customers: [],
    activeCustomerIdx: -1,
    sequence: [],
    userStep: 0,
    locked: true,
    currentRotDeg: 0,
    replayUsedThisOrder: false,
    orderRunId: 0,
  };

  let stunTimer = null;

  // DOM
  const screenLogin = document.getElementById('screen-login');
  const screenNickname = document.getElementById('screen-nickname');
  const screenSelect = document.getElementById('screen-charselect');
  const screenGame = document.getElementById('screen-game');

  const elStageNum = document.getElementById('stage-num');
  const elStageTimer = document.getElementById('stage-timer');
  const elTimerPill = document.getElementById('timer-pill');
  const elCoinCount = document.getElementById('coin-count');
  const elShopCoinCount = document.getElementById('shop-coin-count');
  const elScore = document.getElementById('current-score');
  const elComboStreak = document.getElementById('combo-streak-pill');
  const elDishLabel = document.getElementById('current-dish-label');
  const elCustomersRow = document.getElementById('customers-row');
  const elCookStatus = document.getElementById('cook-status-text');
  const elCookGrid25 = document.getElementById('cook-grid-25');
  const elHintCount = document.getElementById('hint-count');
  const elReplayCost = document.getElementById('replay-cost');
  const elFeverGaugePill = document.getElementById('fever-gauge-pill');
  const elFeverGaugeFill = document.getElementById('fever-gauge-fill');
  const elFeverGaugeText = document.getElementById('fever-gauge-text');
  const elTrayFrame = document.querySelector('.wooden-tray-frame');
  const elToast = document.getElementById('toast-msg');

  const modalStageClear = document.getElementById('modal-stage-clear');
  const modalGameover = document.getElementById('modal-gameover');
  const modalShop = document.getElementById('modal-shop');
  const modalRanking = document.getElementById('modal-ranking');
  const modalWeirdbook = document.getElementById('modal-weirdbook');
  const modalSettings = document.getElementById('modal-settings');
  const modalGuide = document.getElementById('modal-guide');
  const modalAd = document.getElementById('modal-ad');

  // 효과음 & 백그라운드 BGM (실제 MP3 오디오 + Web Audio API 폴백)
  let audioCtx = null;
  function ensureAudioCtx() {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    return audioCtx;
  }

  const SFX_POOL = {};
  function playSfxFile(src, vol = 0.45) {
    if (!state.soundOn) return false;
    try {
      let pool = SFX_POOL[src];
      if (!pool) {
        pool = Array.from({ length: 3 }, () => {
          const a = new Audio(src);
          a.preload = 'auto';
          return a;
        });
        SFX_POOL[src] = pool;
      }
      const player = pool.find((a) => a.paused || a.ended) || pool[0];
      player.volume = vol;
      player.currentTime = 0;
      const p = player.play();
      if (p && typeof p.catch === 'function') p.catch(() => {});
      return true;
    } catch (_) {
      return false;
    }
  }

  function playTone(freq, duration = 0.08, type = 'sine', vol = 0.12, delaySec = 0) {
    if (!state.soundOn) return;
    try {
      const ctx = ensureAudioCtx();
      const t0 = ctx.currentTime + delaySec;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(vol, t0 + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + duration + 0.02);
    } catch (_) {}
  }

  // 타일 회전(뒤집기/숨기기) 효과음
  function playFlipSound(isHide = false) {
    if (!state.soundOn) return;
    if (playSfxFile('assets/audio/sfx_flip.mp3', isHide ? 0.36 : 0.42)) return;
    try {
      const ctx = ensureAudioCtx();
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      if (isHide) {
        osc.frequency.setValueAtTime(420, now);
        osc.frequency.exponentialRampToValueAtTime(190, now + 0.13);
      } else {
        osc.frequency.setValueAtTime(240, now);
        osc.frequency.exponentialRampToValueAtTime(520, now + 0.08);
      }
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + (isHide ? 0.14 : 0.09));
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.16);
    } catch (_) {}
  }

  // 요리 판(타일) 터치 시 약한 효과음
  function playCookTapSound() {
    if (!state.soundOn) return;
    if (playSfxFile('assets/audio/sfx_tap.mp3', 0.34)) return;
    try {
      const ctx = ensureAudioCtx();
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(640, now);
      osc.frequency.exponentialRampToValueAtTime(380, now + 0.04);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.045, now + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.055);
    } catch (_) {}
  }

  // 단계별 재료 맞추기 성공 효과음
  const STEP_SCALE = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66];
  function playStepSuccessSound(stepIdx) {
    if (!state.soundOn) return;
    if (playSfxFile('assets/audio/sfx_success.mp3', 0.45)) return;
    const f = STEP_SCALE[stepIdx % STEP_SCALE.length];
    playTone(f, 0.13, 'triangle', 0.095, 0);
    playTone(f * 1.5, 0.1, 'sine', 0.048, 0.025);
  }

  // 요리 완성 & 서빙 성공 팡파레 + 코인 짤랑 효과음
  function playClearSound() {
    if (!state.soundOn) return;
    if (playSfxFile('assets/audio/sfx_clear.mp3', 0.52)) return;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      playTone(f, 0.17, 'triangle', 0.15, i * 0.065);
    });
    playTone(1567.98, 0.16, 'sine', 0.12, 0.25);
    playTone(2093.0, 0.28, 'sine', 0.13, 0.31);
  }

  // 경쾌한 포차 야시장 백그라운드 BGM 루프 (MP3 오디오 우선 재생)
  const bgmAudio = new Audio('assets/audio/bgm_pocha.mp3');
  bgmAudio.loop = true;
  bgmAudio.volume = 0.26;
  let bgmTimer = null;

  function startBgm() {
    if (!state.soundOn || document.hidden) return;
    try {
      if (bgmAudio.paused) {
        const p = bgmAudio.play();
        if (p && typeof p.catch === 'function') p.catch(() => {});
      }
    } catch (_) {}
  }

  function stopBgm() {
    try {
      bgmAudio.pause();
    } catch (_) {}
    if (bgmTimer) {
      clearInterval(bgmTimer);
      bgmTimer = null;
    }
  }

  // 최초 사용자 터치 시 오디오 잠금 해제 & BGM 자동 시작
  const unlockAudioAndBgm = () => {
    if (!state.soundOn) return;
    try {
      ensureAudioCtx();
      startBgm();
    } catch (_) {}
  };
  document.addEventListener('pointerdown', unlockAudioAndBgm, { passive: true });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopBgm();
    else if (state.soundOn) startBgm();
  });

  function sleep(ms) {
    return new Promise((res) => setTimeout(res, ms));
  }

  function vibrate(ms = 15) {
    if (!state.vibOn) return;
    try {
      navigator.vibrate?.(ms);
    } catch (_) {}
  }

  function spawnFloatCoin(text, isPenalty = false) {
    const parent = document.querySelector('.pocha-counter-scene');
    if (!parent) return;
    const el = document.createElement('div');
    el.className = 'float-coin-fx' + (isPenalty ? ' penalty' : '');
    el.textContent = text;
    parent.appendChild(el);
    setTimeout(() => el.remove(), 920);
  }

  // 모든 일반 버튼 클릭 시 짧은 햅틱 진동 (타일 판은 pointerdown에서 약한 8ms 진동 처리)
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (btn && !btn.classList.contains('cook-pad-dock')) {
      vibrate(12);
    }
  }, true);

  function showToast(msg) {
    elToast.textContent = msg;
    elToast.classList.remove('hidden');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => elToast.classList.add('hidden'), 1800);
  }

  const CUSTOMER_SPRITES = Array.from({ length: 14 }, (_, i) => `assets/customers/char_${i}.png`);

  function createBoltaengCharImg(spriteSrc, mood = 'calm') {
    let overlay = '';
    if (mood === 'nervous') {
      overlay = `
        <svg class="mood-brows" viewBox="0 0 100 100" aria-hidden="true">
          <path d="M32 39 Q38 35 43 38" fill="none" stroke="#4a2511" stroke-width="3.2" stroke-linecap="round"/>
          <path d="M68 39 Q62 35 57 38" fill="none" stroke="#4a2511" stroke-width="3.2" stroke-linecap="round"/>
        </svg>
        <span class="mood-sweat">💧</span>`;
    } else if (mood === 'angry') {
      overlay = `
        <svg class="mood-brows" viewBox="0 0 100 100" aria-hidden="true">
          <path d="M31 35 L44 41" fill="none" stroke="#5c0b0b" stroke-width="3.8" stroke-linecap="round"/>
          <path d="M69 35 L56 41" fill="none" stroke="#5c0b0b" stroke-width="3.8" stroke-linecap="round"/>
        </svg>
        <span class="urgent-badge">💢</span>`;
    }
    return `<img class="customer-char-img mood-${mood}" src="${spriteSrc}" alt="볼탱이 손님" />${overlay}`;
  }

  function addCoins(delta) {
    state.coins = Math.max(0, state.coins + delta);
    localStorage.setItem('boltaeng_coins', String(state.coins));
    renderHUD();
  }

  function hasDecor(id) {
    return state.ownedDecors.includes(id);
  }

  function unlockRandomWeirdDish() {
    const locked = WEIRD_DISHES.filter((w) => !state.unlockedWeirds.includes(w.id));
    if (!locked.length) return;
    const pick = locked[Math.floor(Math.random() * locked.length)];
    state.unlockedWeirds.push(pick.id);
    localStorage.setItem('boltaeng_weirds', JSON.stringify(state.unlockedWeirds));
    showToast(`📖 새 괴식 발견! [${pick.icon} ${pick.name}] 도감 등록!`);
  }

  function rollDishForStage(stage, preferredTier = null) {
    // 스테이지에 따라 천천히 메뉴 해금 (1~2: 3~4단계, 3~7: 4~5단계, 8~11: 5~6단계, 12+: 7~8단계)
    const maxIdx = Math.min(DISHES.length - 1, 2 + Math.floor(stage * 0.75));
    let pool = DISHES.slice(0, maxIdx + 1);
    if (preferredTier !== null) {
      const tiered = pool.filter((d) => d.tier === preferredTier);
      if (tiered.length > 0) pool = tiered;
    }
    const picked = pool[Math.floor(Math.random() * pool.length)];
    // 공개 속도: 스테이지마다 완만하게 가속 (하한선 350ms로 8단계 이상에서도 암기 가능)
    const stageSpeedCut = Math.min(130, Math.max(0, stage - 1) * 9);
    const chefSlow = state.chefId === 'duck' ? 75 : 0;
    const speedMs = Math.max(350, picked.speedMs - stageSpeedCut + chefSlow);
    const chefPatience = state.chefId === 'rabbit' ? 6 : 0;
    const decorPatience = hasDecor('plant') ? 5 : 0;
    const stagePatienceCut = Math.min(10, Math.floor(Math.max(0, stage - 1) * 0.7));
    return {
      ...picked,
      steps: picked.recipe.length,
      speedMs,
      patience: Math.max(26, picked.patience - stagePatienceCut) + chefPatience + decorPatience,
    };
  }

  function rollCustomerRole() {
    const r = Math.random();
    const ytBonus = hasDecor('michelin') ? 0.08 : 0;
    if (r < 0.14) return 'villain';
    if (r < 0.24 + ytBonus) return 'youtuber';
    if (r < 0.34 && state.lastSequence) return 'regular';
    return 'normal';
  }

  function spawnCustomer(stageNum, preferredTier = null) {
    const sprite = CUSTOMER_SPRITES[Math.floor(Math.random() * CUSTOMER_SPRITES.length)];
    const dish = rollDishForStage(stageNum, preferredTier);
    const role = rollCustomerRole();
    return {
      uid: Date.now() + Math.random(),
      sprite,
      dish,
      role,
      patience: dish.patience,
      maxPatience: dish.patience,
    };
  }

  function enterPickPhase() {
    clearTimeout(stunTimer);
    stunTimer = null;
    elTrayFrame?.classList.remove('smoke-stun');
    state.orderRunId += 1;
    state.phase = 'pick';
    state.activeCustomerIdx = -1;
    state.locked = true;
    elDishLabel.textContent = '손님 주문을 눌러 시작하세요';
    elCookStatus.textContent = '위쪽 손님의 주문 말풍선을 눌러 요리를 시작하세요';
    elCookGrid25.style.transition = 'none';
    elCookGrid25.style.transform = 'rotate(0deg)';
    build25Pads();
    renderCustomers();
  }

  // 스테이지 시작: 난이도가 스테이지마다 완만하게 상승하도록 배정
  function startStage(stageNum) {
    state.stage = stageNum;
    const counterCount = stageNum <= 2 ? 3 : 4;
    const totalCustomers = Math.min(14, 3 + Math.floor(stageNum * 1.1));
    state.stageRemainingToSpawn = Math.max(0, totalCustomers - counterCount);
    state.rushCountdown = Math.max(14, 26 - Math.floor(stageNum * 0.9));

    const shuffledSprites = [...CUSTOMER_SPRITES].sort(() => Math.random() - 0.5);
    const maxTier = Math.min(5, 1 + Math.floor((stageNum + 1) / 3));
    const tierPlan = [1, Math.min(2, maxTier), Math.min(3, maxTier), maxTier].sort(() => Math.random() - 0.5);
    state.customers = Array.from({ length: counterCount }, (_, i) => {
      const dish = rollDishForStage(stageNum, tierPlan[i]);
      const role = i === 0 ? 'normal' : rollCustomerRole();
      return {
        uid: Date.now() + i,
        sprite: shuffledSprites[i % shuffledSprites.length],
        dish,
        role,
        patience: dish.patience,
        maxPatience: dish.patience,
      };
    });
    state.stageTimeLeft = 65 + stageNum * 9 + (state.chefId === 'bear' ? 10 : 0);
    state.timerPaused = false;

    renderHUD();
    enterPickPhase();
    startTimers();
    saveActiveRun();
  }

  function renderCustomers() {
    elCustomersRow.innerHTML = '';
    state.customers.forEach((cust, idx) => {
      const pct = Math.max(0, Math.round((cust.patience / cust.maxPatience) * 100));
      const mood = pct <= 30 ? 'angry' : pct <= 60 ? 'nervous' : 'calm';
      const isActive = idx === state.activeCustomerIdx;
      const isPickReady = state.phase === 'pick';
      const slot = document.createElement('div');
      slot.className = `customer-slot mood-${mood}` +
        (isActive ? ' active-order' : '') +
        (isPickReady ? ' pick-ready' : '');
      const barCls = mood === 'angry' ? 'danger' : mood === 'nervous' ? 'warn' : '';
      const roleBadge =
        cust.role === 'villain'  ? '<span class="special-role-tag villain">😈 진상 2배</span>' :
        cust.role === 'youtuber' ? '<span class="special-role-tag youtuber">📸 유튜버</span>' :
        cust.role === 'regular'  ? '<span class="special-role-tag regular">💛 단골</span>' : '';
      // 기다릴수록 볼따구가 풍선처럼 빵빵하게 부풀어 오르는 연출!
      const cheekSwell = (1 + (1 - pct / 100) * 0.22).toFixed(2);

      slot.innerHTML = `
        <div class="order-bubble-card">
          ${roleBadge}
          <img class="dish-bubble-img" src="${cust.dish.img}" alt="${cust.dish.name}" />
          <div class="order-bubble-steps">${cust.dish.name}</div>
          <div class="patience-mini-track">
            <div class="patience-mini-fill ${barCls}" style="width:${pct}%"></div>
          </div>
        </div>
        <div class="customer-char-svg" style="transform: scaleX(${cheekSwell})">${createBoltaengCharImg(cust.sprite, mood)}</div>`;
      slot.addEventListener('click', () => {
        if (state.phase !== 'pick') {
          if (state.phase === 'input' && idx !== state.activeCustomerIdx) {
            showToast('🍳 먼저 현재 손님 요리를 완성해 내보내세요!');
          }
          return;
        }
        state.activeCustomerIdx = idx;
        renderCustomers();
        startOrderForActiveCustomer();
      });
      elCustomersRow.appendChild(slot);
    });
  }

  // 25칸(5x5) 세로 중심축(Y축) 3D 뒤집기 가림판
  let pads = [];
  let padStepMap = {}; // idx -> { stepNum, item }

  function build25Pads() {
    elCookGrid25.innerHTML = '';
    pads = [];
    for (let i = 0; i < 25; i++) {
      const r = Math.floor(i / 5);
      const c = i % 5;
      const isWood = (r + c) % 2 === 0;
      const pad = document.createElement('button');
      pad.type = 'button';
      pad.className = `cook-pad-dock ${isWood ? 'tile-wood' : 'tile-steel'}`;
      pad.innerHTML = `
        <div class="pad-upright">
          <div class="pad-card">
            <div class="pad-face front"></div>
            <div class="pad-face back"></div>
          </div>
        </div>`;
      pad.addEventListener('pointerdown', () => {
        vibrate(8);
        if (state.phase === 'input' && !state.locked && !pad.classList.contains('ok')) {
          playCookTapSound();
        }
      }, { passive: true });
      pad.addEventListener('click', () => handlePadClick(i));
      elCookGrid25.appendChild(pad);
      pads.push(pad);
    }
  }

  function setPadUpright(pad, rotDeg) {
    const up = pad.querySelector('.pad-upright');
    if (up) up.style.transform = `rotate(${-rotDeg}deg)`;
  }

  function setPadBackContent(pad, item, stepNum = null) {
    const back = pad.querySelector('.pad-face.back');
    if (!back) return;
    if (!item) {
      back.innerHTML = '';
      return;
    }
    const badgeHtml = stepNum !== null ? `<span class="cook-pad-step">${stepNum}</span>` : '';
    if (item.actionIcon) {
      back.innerHTML = `${badgeHtml}<span class="pad-action-icon">${item.actionIcon}</span><span class="pad-action-tag">${item.name}</span>`;
    } else {
      back.innerHTML = `${badgeHtml}<img class="pad-img" src="${item.img}" alt="${item.name}" /><span class="pad-name">${item.name}</span>`;
    }
  }

  function spawnFlyingDish(dishImg) {
    const shell = document.getElementById('screen-game');
    if (!shell) return;
    const el = document.createElement('img');
    el.src = dishImg;
    el.className = 'flying-dish-fx';
    shell.appendChild(el);
    setTimeout(() => el.remove(), 650);
  }

  async function startOrderForActiveCustomer() {
    const cust = state.customers[state.activeCustomerIdx];
    if (!cust) return;
    state.replayUsedThisOrder = false;
    elReplayCost.textContent = '무료';
    elDishLabel.textContent = `${cust.dish.name} (${cust.dish.steps}단계)`;

    // 단골 손님은 직전 판과 동일한 위치 배열 재사용 (보너스 쾌감!)
    if (cust.role === 'regular' && state.lastSequence && state.lastSequence.length >= cust.dish.recipe.length) {
      state.sequence = state.lastSequence.slice(0, cust.dish.recipe.length);
      showToast('💛 단골 손님! 방금 전 위치와 똑같아요!');
    } else {
      const indices = Array.from({ length: 25 }, (_, i) => i).sort(() => Math.random() - 0.5);
      state.sequence = indices.slice(0, cust.dish.recipe.length);
    }

    padStepMap = {};
    state.sequence.forEach((padIdx, stepIdx) => {
      padStepMap[padIdx] = { stepNum: stepIdx + 1, item: cust.dish.recipe[stepIdx] };
    });

    build25Pads();
    await playSequence();
  }

  async function playSequence() {
    const cust = state.customers[state.activeCustomerIdx];
    if (!cust) return;

    const myRunId = ++state.orderRunId;
    state.phase = 'showing';
    state.timerPaused = true;
    state.locked = true;
    state.userStep = 0;
    state.currentRotDeg = 0;

    elCookGrid25.style.transition = 'none';
    elCookGrid25.style.transform = 'rotate(0deg)';
    void elCookGrid25.offsetWidth;
    elCookGrid25.style.transition = '';

    pads.forEach((p, idx) => {
      p.classList.remove('flipped', 'lit', 'ok', 'wrong', 'fever-peek', 'inked');
      setPadUpright(p, 0);
      const info = padStepMap[idx];
      setPadBackContent(p, info ? info.item : INGREDIENTS_25[idx], info ? info.stepNum : null);
    });

    // 🔥 야식 폭주 러시 (피버 타임): 회전 없이 반투명 투시 해방 구간!
    if (state.feverSecLeft > 0) {
      state.sequence.forEach((idx) => pads[idx].classList.add('fever-peek'));
      state.phase = 'input';
      state.locked = false;
      state.timerPaused = false;
      elCookStatus.textContent = `🔥 폭주 러시! 비치는 순서대로 빠르게 터치하세요!`;
      return;
    }

    // 1단계: 실제 레시피 순서대로 세로 중심축(Y축)으로 뒤집어 보여주기
    elCookStatus.textContent = `[${cust.dish.name}] 레시피 순서를 기억하세요!`;
    await sleep(280);
    if (myRunId !== state.orderRunId) return;

    for (let s = 0; s < state.sequence.length; s++) {
      if (myRunId !== state.orderRunId) return;
      const idx = state.sequence[s];
      const stepItem = cust.dish.recipe[s];
      pads[idx].classList.add('flipped', 'lit');
      elCookStatus.textContent = `${s + 1}단계: ${stepItem.name}`;
      vibrate(14);
      playFlipSound(false);
      playTone(440 + s * 70, 0.11, 'triangle', 0.11, 0.02);
      await sleep(cust.dish.speedMs);
    }
    if (myRunId !== state.orderRunId) return;

    const holdMs = 520 + (hasDecor('cauldron') ? 400 : 0);
    await sleep(holdMs);
    if (myRunId !== state.orderRunId) return;

    // 2단계: 각 칸(판 하나)이 세로 중심축(Y축)으로 돌아서 숨기기!
    elCookStatus.textContent = '재료가 뒤집어져 숨었어요!';
    vibrate([24, 30, 28]);
    playFlipSound(true);
    pads.forEach((p) => p.classList.remove('flipped', 'lit'));
    await sleep(460);
    if (myRunId !== state.orderRunId) return;

    // 진상 손님 기믹: 빈 칸 2곳에 먹물 뿌리기!
    if (cust.role === 'villain') {
      const decoys = Array.from({ length: 25 }, (_, i) => i)
        .filter((i) => !state.sequence.includes(i))
        .sort(() => Math.random() - 0.5)
        .slice(0, 2);
      decoys.forEach((dIdx) => pads[dIdx].classList.add('inked'));
      showToast('😈 진상 손님이 먹물을 뿌렸어요! (성공 시 골드 2배)');
    }

    state.phase = 'input';
    state.locked = false;
    state.timerPaused = false;
    elCookStatus.textContent = `레시피 순서대로 ${state.sequence.length}개를 뒤집어 요리하세요!`;
  }

  function handlePadClick(idx) {
    if (state.phase !== 'input' || state.locked) return;
    const pad = pads[idx];
    if (!pad || pad.classList.contains('ok')) return;

    if (idx === state.sequence[state.userStep]) {
      const info = padStepMap[idx];
      setPadBackContent(pad, info.item, info.stepNum);
      pad.classList.remove('fever-peek');
      pad.classList.add('flipped', 'ok');
      playStepSuccessSound(state.userStep);
      const padRect = pad.getBoundingClientRect();
      const shellRect = screenGame.getBoundingClientRect();
      spawnSparkleBurst(padRect.left - shellRect.left + padRect.width / 2, padRect.top - shellRect.top + padRect.height / 2, 12, '#ffd43b');
      state.userStep++;

      if (state.userStep >= state.sequence.length) {
        // 마지막 재료를 맞추는 즉시 자동 서빙! (동선 낭비 제거)
        state.locked = true;
        state.lastSequence = [...state.sequence];
        elCookStatus.textContent = '✨ 요리 완성! 손님에게 즉시 서빙!';
        setTimeout(() => serveActiveCustomer(), 260);
      } else {
        elCookStatus.textContent = `${info.item.name} 완료! 다음 ${state.userStep + 1}단계를 뒤집으세요`;
      }
    } else {
      // 오답 마이크로 페널티: 1초 프라이팬 연기 먹통 + 인내심 -2초 + 괴식 도감 해금!
      state.locked = true;
      pad.classList.add('flipped', 'wrong');
      elTrayFrame?.classList.add('smoke-stun');
      vibrate([30, 20, 30]);
      if (!playSfxFile('assets/audio/sfx_wrong.mp3', 0.44)) playTone(150, 0.16, 'sawtooth', 0.075);
      const cust = state.customers[state.activeCustomerIdx];
      if (cust) cust.patience = Math.max(1, cust.patience - 2);
      renderCustomers();
      unlockRandomWeirdDish();
      elCookStatus.textContent = '💨 앗, 프라이팬 연기! (인내심 -2초)';

      const stunMs = hasDecor('stainless') ? 500 : 950;
      clearTimeout(stunTimer);
      stunTimer = setTimeout(() => {
        pad.classList.remove('wrong');
        elTrayFrame?.classList.remove('smoke-stun');
        if (!pad.classList.contains('ok')) {
          pad.classList.remove('flipped');
        }
        if (state.phase === 'input') {
          state.locked = false;
        }
      }, stunMs);
    }
  }

  function completeStageClear() {
    state.timerPaused = true;
    if (state.stage > state.bestStage) {
      state.bestStage = state.stage;
      localStorage.setItem('boltaeng_best_stage', String(state.bestStage));
    }
    const timeBonus = state.stageTimeLeft * 3;
    addCoins(timeBonus);
    saveActiveRun(true);
    document.getElementById('clear-title').textContent = `STAGE ${state.stage} 영업 대성공!`;
    document.getElementById('clear-sub').textContent = `남은 시간 보너스 +${timeBonus}G 획득!`;
    modalStageClear.classList.remove('hidden');
  }

  // 마지막 재료 완료 시 자동 서빙
  function serveActiveCustomer() {
    const cust = state.customers[state.activeCustomerIdx];
    if (!cust) return;

    state.comboStreak += 1;
    state.servedCount += 1;

    // 5연속 콤보 시 10초 야식 폭주 러시(피버 타임) 발동!
    if (state.feverSecLeft <= 0) {
      state.feverCharge += 1;
      if (state.feverCharge >= 5) {
        state.feverCharge = 0;
        state.feverSecLeft = 10;
        showToast('🔥 야식 폭주 러시! 10초간 회전 없음 & 재료 투시!');
      }
    }

    const streakMult = 1 + Math.min(0.5, (state.comboStreak - 1) * 0.1);
    const speedTip = cust.patience >= cust.maxPatience * 0.5 ? Math.round(cust.dish.goldReward * 0.25) : 0;
    const chefTip = state.chefId === 'rabbit' ? 25 : 0;
    const noAdsBonus = state.noAds ? 2 : 1;
    const lanternMult = hasDecor('lantern') ? 1.2 : 1;
    const goldpotMult = hasDecor('goldpot') ? 1.35 : 1;
    const signMult = hasDecor('sign') ? 1.2 : 1;
    const michelinMult = hasDecor('michelin') ? 1.35 : 1;
    const villainMult = cust.role === 'villain' ? 2 : 1;
    const hotplaceMult = state.hotplaceSecLeft > 0 ? 2 : 1;

    if (cust.role === 'villain') state.villainsBeaten += 1;
    if (cust.role === 'youtuber') {
      state.hotplaceSecLeft = 30;
      showToast('📸 유튜버 극찬! 30초간 [맛집 등극] 팁 2배!');
    }

    const coinEarned = Math.round((cust.dish.goldReward + speedTip + chefTip) * noAdsBonus * lanternMult * goldpotMult * villainMult * hotplaceMult * streakMult);
    const scoreEarned = Math.round((cust.dish.goldReward * 5) * signMult * michelinMult * streakMult);

    state.score += scoreEarned;
    if (state.score > state.highScore) {
      state.highScore = state.score;
      localStorage.setItem('boltaeng_high_score', String(state.highScore));
      submitRankToAws();
    }
    addCoins(coinEarned);
    playClearSound();
    vibrate([28, 25, 50]);
    spawnFlyingDish(cust.dish.img);
    spawnSparkleBurst((vfxCanvas?.width || 390) / 2, (vfxCanvas?.height || 844) * 0.35, 24, '#69db7c');
    spawnFloatCoin(`+${coinEarned}G`);

    // 서빙한 손님 퇴장 & 다음 손님 받기
    state.customers.splice(state.activeCustomerIdx, 1);
    if (state.stageRemainingToSpawn > 0) {
      state.stageRemainingToSpawn--;
      state.customers.push(spawnCustomer(state.stage));
    }

    if (state.customers.length === 0) {
      completeStageClear();
      return;
    }

    enterPickPhase();
    saveActiveRun();
  }

  // 타이머 루프 (스테이지 시간 + 손님 인내심)
  function isAnyModalOpen() {
    return (
      !modalStageClear.classList.contains('hidden') ||
      !modalGameover.classList.contains('hidden') ||
      !modalShop.classList.contains('hidden') ||
      !modalRanking.classList.contains('hidden') ||
      !modalWeirdbook.classList.contains('hidden') ||
      !modalSettings.classList.contains('hidden') ||
      !modalGuide.classList.contains('hidden') ||
      !modalAd.classList.contains('hidden')
    );
  }

  let tickTimer = null;
  function startTimers() {
    clearInterval(tickTimer);
    tickTimer = setInterval(() => {
      if (state.timerPaused || isAnyModalOpen() || state.hearts <= 0) return;

      state.elapsedSec += 1;
      if (state.feverSecLeft > 0) state.feverSecLeft = Math.max(0, state.feverSecLeft - 1);
      if (state.hotplaceSecLeft > 0) state.hotplaceSecLeft = Math.max(0, state.hotplaceSecLeft - 1);

      state.stageTimeLeft = Math.max(0, state.stageTimeLeft - 1);
      if (state.stageTimeLeft <= 0) {
        triggerGameOver('⏱️ 영업 시간이 종료되었어요!');
        return;
      }

      // 남은 손님이 있을 때만 완만한 간격으로 추가 입장 (무한 증식 방지, 최대 5명 동시 대기)
      state.rushCountdown -= 1;
      if (state.rushCountdown <= 0) {
        const nextInterval = Math.max(14, 26 - Math.floor(state.stage * 0.9));
        state.rushCountdown = nextInterval;
        if (state.customers.length < 5 && state.stageRemainingToSpawn > 0) {
          state.stageRemainingToSpawn--;
          state.customers.push(spawnCustomer(state.stage));
          playTone(660, 0.08, 'sine', 0.08);
          showToast('🔔 새 손님이 입장했어요!');
        }
      }

      let activeTimedOut = false;
      for (let i = state.customers.length - 1; i >= 0; i--) {
        state.customers[i].patience = Math.max(0, state.customers[i].patience - 1);
        if (state.customers[i].patience <= 0) {
          const leftCust = state.customers[i];
          state.comboStreak = 0;
          state.feverCharge = 0;
          const basePen = leftCust.role === 'youtuber' ? 250 : 100;
          const pen = hasDecor('tent') ? Math.round(basePen * 0.7) : basePen;
          addCoins(-pen);
          vibrate([40, 30, 40]);
          playTone(130, 0.25, 'sawtooth', 0.14);
          spawnFloatCoin(`-${pen}G`, true);
          showToast(leftCust.role === 'youtuber' ? `📸 유튜버 혹평! -${pen}G 손해!` : `😡 손님이 떠나 -${pen}G 손해!`);
          state.customers.splice(i, 1);
          if (i === state.activeCustomerIdx) activeTimedOut = true;
          else if (i < state.activeCustomerIdx) state.activeCustomerIdx--;
        }
      }

      if (state.coins <= 0) {
        renderHUD();
        triggerGameOver('💸 골드가 0G가 되어 파산했어요!');
        return;
      }

      if (state.customers.length === 0) {
        if (state.stageRemainingToSpawn > 0) {
          state.stageRemainingToSpawn--;
          state.customers.push(spawnCustomer(state.stage));
          showToast('🔔 새 손님이 입장했어요!');
          activeTimedOut = true;
        } else {
          renderHUD();
          completeStageClear();
          return;
        }
      }

      if (activeTimedOut) {
        enterPickPhase();
      }

      renderHUD();
      renderCustomers();
      saveActiveRun();
    }, 1000);
  }

  function triggerGameOver(title) {
    state.timerPaused = true;
    clearActiveRun();
    submitRankToAws();
    const myTier = getRankTier(Math.max(state.score, state.highScore));
    document.getElementById('gameover-title').textContent = title;
    document.getElementById('receipt-school').textContent = `🏫 ${state.school} · ${state.className} (${myTier.icon} ${myTier.name})`;
    document.getElementById('receipt-dishes').textContent = `${state.servedCount}그릇`;
    document.getElementById('receipt-villains').textContent = `${state.villainsBeaten}명`;
    document.getElementById('receipt-weirds').textContent = `${state.unlockedWeirds.length} / ${WEIRD_DISHES.length}`;
    document.getElementById('final-score').textContent = `${state.score.toLocaleString()}원`;
    document.getElementById('best-stage').textContent = state.bestStage;

    const classList = buildLocalRankList('class');
    const schoolList = buildLocalRankList('school');
    const myClassRank = classList.findIndex((r) => r.isMe) + 1;
    const mySchoolRank = schoolList.findIndex((r) => r.isMe) + 1;
    document.getElementById('receipt-rank-line').textContent = `🏆 우리 반 ${myClassRank}위 · 우리 학교 ${mySchoolRank}위!`;
    modalGameover.classList.remove('hidden');
  }

  function renderHUD() {
    elStageNum.textContent = state.stage;
    const m = String(Math.floor(state.stageTimeLeft / 60)).padStart(2, '0');
    const s = String(state.stageTimeLeft % 60).padStart(2, '0');
    elStageTimer.textContent = `${m}:${s}`;
    elTimerPill.classList.toggle('urgent', state.stageTimeLeft <= 10);
    elCoinCount.textContent = state.coins.toLocaleString();
    if (elShopCoinCount) elShopCoinCount.textContent = state.coins.toLocaleString();
    elScore.textContent = state.score.toLocaleString();

    if (elComboStreak) {
      if (state.hotplaceSecLeft > 0) {
        elComboStreak.textContent = `🌟 맛집 2배 (${state.hotplaceSecLeft}s)`;
        elComboStreak.classList.remove('hidden');
      } else if (state.comboStreak >= 2) {
        elComboStreak.textContent = `🔥 ${state.comboStreak}연속!`;
        elComboStreak.classList.remove('hidden');
      } else {
        elComboStreak.classList.add('hidden');
      }
    }

    if (elFeverGaugePill && elFeverGaugeFill && elFeverGaugeText) {
      if (state.feverSecLeft > 0) {
        elFeverGaugePill.classList.add('active-fever');
        elFeverGaugeFill.style.width = `${(state.feverSecLeft / 10) * 100}%`;
        elFeverGaugeText.textContent = `🔥 야식 폭주! (${state.feverSecLeft}초)`;
      } else {
        elFeverGaugePill.classList.remove('active-fever');
        elFeverGaugeFill.style.width = `${(state.feverCharge / 5) * 100}%`;
        elFeverGaugeText.textContent = `🔥 폭주 러시 (${state.feverCharge}/5)`;
      }
    }

    elHintCount.textContent = state.hintCount;
    const elDecorShelf = document.getElementById('decor-shelf');
    if (elDecorShelf) {
      elDecorShelf.textContent = state.ownedDecors
        .map((id) => DECOR_ITEMS.find((d) => d.id === id)?.icon || '')
        .join('');
    }
  }

  function renderDecorShop() {
    const elList = document.getElementById('decor-shop-list');
    if (!elList) return;
    elList.innerHTML = '';
    DECOR_ITEMS.forEach((d) => {
      const owned = hasDecor(d.id);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'shop-item' + (owned ? ' owned' : '');
      btn.innerHTML = `
        <div class="shop-item-left">
          <span class="shop-icon">${d.icon}</span>
          <div>
            <strong>${d.name}</strong>
            <p>${d.desc}</p>
          </div>
        </div>
        <span class="price-tag">${owned ? '설치됨 ✓' : `${d.cost} 🪙`}</span>`;
      btn.addEventListener('click', () => {
        if (owned) return;
        if (state.coins < d.cost) {
          showToast(`골드가 부족해요! (${d.cost}🪙 필요)`);
          return;
        }
        state.ownedDecors.push(d.id);
        localStorage.setItem('boltaeng_decors', JSON.stringify(state.ownedDecors));
        addCoins(-d.cost);
        playClearSound();
        renderDecorShop();
        showToast(`${d.icon} ${d.name} 포차에 설치 완료!`);
      });
      elList.appendChild(btn);
    });
  }

  // 미니 아이템 버튼들
  document.getElementById('btn-replay-seq').addEventListener('click', () => {
    if (state.phase !== 'input' || state.locked || state.activeCustomerIdx < 0) return;
    if (!state.replayUsedThisOrder) {
      state.replayUsedThisOrder = true;
      elReplayCost.textContent = '50🪙';
      playSequence();
    } else {
      if (state.coins < 50) { showToast('코인이 부족해요! (50🪙)'); return; }
      addCoins(-50);
      playSequence();
    }
  });

  document.getElementById('btn-hint-one').addEventListener('click', () => {
    if (state.phase !== 'input' || state.locked || state.activeCustomerIdx < 0) return;
    if (state.userStep >= state.sequence.length) return;
    if (state.hintCount <= 0) { showToast('힌트가 없어요! 상점에서 구매하세요.'); return; }
    state.hintCount--;
    renderHUD();
    handlePadClick(state.sequence[state.userStep]);
  });

  document.getElementById('btn-add-time').addEventListener('click', () => {
    if (state.coins < 100) { showToast('코인이 부족해요! (100🪙)'); return; }
    addCoins(-100);
    state.stageTimeLeft += 15;
    state.customers.forEach((c) => { c.patience = Math.min(c.maxPatience, c.patience + 10); });
    renderHUD();
    renderCustomers();
    playClearSound();
    showToast('⏱️ 영업 시간 +15초 & 손님 인내심 회복!');
  });

  // 스테이지 전환 / 재시작 / 부활
  document.getElementById('btn-next-stage').addEventListener('click', () => {
    modalStageClear.classList.add('hidden');
    startStage(state.stage + 1);
  });

  function startNewGame() {
    state.score = 0;
    state.servedCount = 0;
    state.villainsBeaten = 0;
    state.comboStreak = 0;
    state.feverCharge = 0;
    state.feverSecLeft = 0;
    state.hotplaceSecLeft = 0;
    state.elapsedSec = 0;
    state.hearts = 3;
    state.hintCount = state.chefId === 'duck' ? 3 : 2;
    modalGameover.classList.add('hidden');
    modalStageClear.classList.add('hidden');
    startStage(1);
  }

  document.getElementById('btn-retry-game').addEventListener('click', startNewGame);

  document.getElementById('btn-share-challenge')?.addEventListener('click', () => {
    const shareUrl = `${location.origin}${location.pathname}?school=${encodeURIComponent(state.school)}`;
    const text = `[볼탱이 포차 요리왕!] ${state.school} 매출 ${state.score.toLocaleString()}원 달성! 이 기록 깰 수 있어? 👉 ${shareUrl}`;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    showToast('📩 친구 도전장 링크가 복사되었습니다!');
  });

  function applyRevive() {
    if (state.coins <= 0) addCoins(200);
    state.hearts = Math.max(2, state.hearts);
    state.stageTimeLeft += 25;
    state.customers.forEach((c) => { c.patience = c.maxPatience; });
    state.timerPaused = false;
    renderHUD();
    renderCustomers();
  }

  document.getElementById('btn-coin-revive')?.addEventListener('click', () => {
    if (state.coins < 200) { showToast('코인이 부족해요! (200G)'); return; }
    addCoins(-200);
    modalGameover.classList.add('hidden');
    applyRevive();
    playClearSound();
  });

  function playAdReward(onReward) {
    if (state.noAds) { playClearSound(); onReward(); return; }
    modalAd.classList.remove('hidden');
    const elTimer = document.getElementById('ad-timer');
    let sec = 2;
    elTimer.textContent = sec;
    const iv = setInterval(() => {
      sec--;
      elTimer.textContent = sec;
      if (sec <= 0) {
        clearInterval(iv);
        modalAd.classList.add('hidden');
        playClearSound();
        onReward();
      }
    }, 1000);
  }

  document.getElementById('btn-ad-revive').addEventListener('click', () => {
    modalGameover.classList.add('hidden');
    playAdReward(() => {
      applyRevive();
      showToast('📺 부활 완료! (+25초 & 하트 회복)');
    });
  });

  // 설정 & 가이드 모달
  function syncSettingsUI() {
    document.getElementById('sound-state-text').textContent = state.soundOn ? '켜짐' : '꺼짐';
    document.getElementById('vib-state-text').textContent = state.vibOn ? '켜짐' : '꺼짐';
    document.getElementById('setting-nickname').value = state.nickname;
    document.getElementById('setting-school').value = state.school;
    const elCls = document.getElementById('setting-class');
    if (elCls) elCls.value = state.className;
  }

  document.getElementById('btn-open-settings').addEventListener('click', () => {
    syncSettingsUI();
    modalSettings.classList.remove('hidden');
  });
  document.getElementById('btn-close-settings').addEventListener('click', () => modalSettings.classList.add('hidden'));

  document.getElementById('btn-save-progress')?.addEventListener('click', () => {
    saveActiveRun();
    modalSettings.classList.add('hidden');
    showToast(`💾 Stage ${state.stage} 진행 상황이 저장되었습니다!`);
  });

  document.getElementById('btn-toggle-sound').addEventListener('click', () => {
    state.soundOn = !state.soundOn;
    localStorage.setItem('boltaeng_sound', state.soundOn ? '1' : '0');
    if (state.soundOn) startBgm();
    else stopBgm();
    syncSettingsUI();
  });

  document.getElementById('btn-toggle-vib').addEventListener('click', () => {
    state.vibOn = !state.vibOn;
    localStorage.setItem('boltaeng_vib', state.vibOn ? '1' : '0');
    syncSettingsUI();
  });

  document.getElementById('btn-open-guide').addEventListener('click', () => {
    modalSettings.classList.add('hidden');
    modalGuide.classList.remove('hidden');
  });
  document.getElementById('btn-close-guide').addEventListener('click', () => modalGuide.classList.add('hidden'));

  document.getElementById('btn-save-profile').addEventListener('click', () => {
    state.nickname = document.getElementById('setting-nickname').value.trim() || '볼탱이셰프';
    state.school = document.getElementById('setting-school').value.trim() || '볼탱이고등학교';
    state.className = document.getElementById('setting-class')?.value.trim() || '1학년 1반';
    localStorage.setItem('boltaeng_nick', state.nickname);
    localStorage.setItem('boltaeng_school', state.school);
    localStorage.setItem('boltaeng_class', state.className);
    submitRankToAws();
    modalSettings.classList.add('hidden');
    showToast('✅ 프로필(학교/반)이 저장되었습니다!');
  });

  document.getElementById('btn-reset-data').addEventListener('click', () => {
    localStorage.clear();
    location.reload();
  });

  document.getElementById('btn-open-shop').addEventListener('click', () => {
    renderHUD();
    renderDecorShop();
    if (state.noAds) document.getElementById('price-noads').textContent = '보유중 ✓';
    if (state.starterBought) document.getElementById('price-starter').textContent = '구매완료 ✓';
    modalShop.classList.remove('hidden');
  });
  document.getElementById('btn-close-shop').addEventListener('click', () => modalShop.classList.add('hidden'));

  document.getElementById('iap-noads').addEventListener('click', () => {
    if (state.noAds) return;
    state.noAds = true;
    localStorage.setItem('boltaeng_noads', '1');
    document.getElementById('price-noads').textContent = '보유중 ✓';
    removeAdMobBanner();
    showToast('🚫 광고 제거 패스 적용!');
  });
  document.getElementById('iap-starter').addEventListener('click', () => {
    if (state.starterBought) return;
    state.starterBought = true;
    localStorage.setItem('boltaeng_starter', '1');
    state.hintCount += 5;
    addCoins(1000);
    document.getElementById('price-starter').textContent = '구매완료 ✓';
    showToast('👑 스타터 팩 지급 완료!');
  });
  document.getElementById('iap-coins-big').addEventListener('click', () => {
    addCoins(3000);
    showToast('💰 3,000코인 충전 완료!');
  });
  document.getElementById('buy-ad-coins').addEventListener('click', () => {
    modalShop.classList.add('hidden');
    playAdReward(() => { addCoins(100); showToast('📺 +100코인 지급!'); });
  });
  document.getElementById('buy-hint-pack').addEventListener('click', () => {
    if (state.coins < 150) { showToast('코인이 부족해요!'); return; }
    state.hintCount += 3;
    addCoins(-150);
    showToast('💡 힌트 3개 구매!');
  });

  // AWS 랭킹 API 연동 + 반/학교/전국 3탭 계급 랭킹
  async function submitRankToAws() {
    if (!RANK_API_URL) return;
    const myBestScore = Math.max(state.score, state.highScore);
    const myBestStage = Math.max(state.stage, state.bestStage);
    const tier = getRankTier(myBestScore);
    try {
      await fetch(`${RANK_API_URL}/rank/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          playerId: state.playerId,
          authProvider: state.authProvider || 'guest',
          nickname: state.nickname,
          school: state.school,
          className: state.className,
          score: myBestScore,
          bestStage: myBestStage,
          tierId: tier.id,
        }),
      });
    } catch (_) {}
  }

  function buildLocalRankList(scope = 'class') {
    const myBestScore = Math.max(state.score, state.highScore);
    const myBestStage = Math.max(state.stage, state.bestStage);
    const seed = (state.school + state.className).split('').reduce((a, ch) => a + ch.charCodeAt(0), 0);

    if (scope === 'national') {
      const schools = [
        { name: '서울포차고', day: 12, score: 42500 + (seed % 1500), className: '전국 강호' },
        { name: '부산어묵고', day: 11, score: 34800 + (seed % 1200), className: '전국 강호' },
        { name: '대전떡볶이중', day: 9, score: 26200 + (seed % 900), className: '인기 학교' },
        { name: '인천튀김고', day: 8, score: 19400 + (seed % 800), className: '인기 학교' },
        { name: state.school, day: myBestStage, score: Math.max(myBestScore, 12000 + myBestScore), className: '우리 학교', isMe: true },
      ];
      schools.sort((a, b) => b.score - a.score);
      return schools;
    }

    if (scope === 'class') {
      const classPeers = [
        { name: '떡볶이반장', className: state.className, day: 7, score: 15800 + (seed % 700) },
        { name: '치즈볼따구', className: state.className, day: 5, score: 9400 + (seed % 500) },
        { name: '어묵국물러버', className: state.className, day: 4, score: 5600 + (seed % 400) },
        { name: '야식요정', className: state.className, day: 3, score: 3200 + (seed % 300) },
        { name: '군만두초보', className: state.className, day: 2, score: 1400 + (seed % 200) },
      ];
      const list = [...classPeers, { name: `${state.nickname} (나)`, className: state.className, day: myBestStage, score: myBestScore, isMe: true }];
      list.sort((a, b) => b.score - a.score);
      return list;
    }

    // scope === 'school'
    const schoolPeers = [
      { name: '전교떡볶이왕', className: '3학년 2반', day: 10, score: 28400 + (seed % 900) },
      { name: '떡볶이장인', className: '2학년 5반', day: 8, score: 18400 + (seed % 800) },
      { name: '치즈볼따구', className: '2학년 1반', day: 6, score: 13200 + (seed % 700) },
      { name: '말차라떼러버', className: '1학년 4반', day: 5, score: 9600 + (seed % 500) },
      { name: '포도알맹이', className: '1학년 2반', day: 4, score: 6400 + (seed % 400) },
      { name: '새벽야식왕', className: '3학년 1반', day: 3, score: 3800 + (seed % 300) },
    ];
    const list = [...schoolPeers, { name: `${state.nickname} (나)`, className: state.className, day: myBestStage, score: myBestScore, isMe: true }];
    list.sort((a, b) => b.score - a.score);
    return list;
  }

  async function renderRankingModal(scope = state.rankScope || 'class') {
    state.rankScope = scope;
    document.querySelectorAll('.rank-tab').forEach((tab) => {
      tab.classList.toggle('active', tab.dataset.scope === scope);
    });

    // 내 계급 카드 렌더링
    const myBestScore = Math.max(state.score, state.highScore);
    const curTier = getRankTier(myBestScore);
    const nextTier = getNextRankTier(myBestScore);
    const tierPct = nextTier
      ? Math.min(100, Math.max(4, Math.round(((myBestScore - curTier.minScore) / (nextTier.minScore - curTier.minScore)) * 100)))
      : 100;
    const elTierCard = document.getElementById('rank-my-tier-card');
    if (elTierCard) {
      elTierCard.innerHTML = `
        <div class="rank-tier-top">
          <span class="rank-tier-badge">${curTier.icon} ${curTier.name}</span>
          <span class="rank-tier-next">${nextTier ? `다음 승급(${nextTier.icon} ${nextTier.name})까지 ${(nextTier.minScore - myBestScore).toLocaleString()}원` : '👑 최고 계급 달성!'}</span>
        </div>
        <div class="rank-tier-bar-track"><div class="rank-tier-bar-fill" style="width:${tierPct}%"></div></div>`;
    }

    const titleMap = {
      class: `🧑‍🎓 ${state.school} · ${state.className} 랭킹`,
      school: `🏫 ${state.school} 전체 최고 매출 랭킹`,
      national: `🌍 전국 학교 대항전 랭킹`,
    };
    document.getElementById('rank-school-title').textContent = titleMap[scope];

    let list = buildLocalRankList(scope);
    let syncedFromAws = false;

    if (RANK_API_URL) {
      try {
        const qs = new URLSearchParams({ scope, school: state.school, className: state.className });
        const res = await fetch(`${RANK_API_URL}/rank/leaderboard?${qs.toString()}`);
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data.items) && data.items.length > 0) {
            list = data.items.map((item) => ({
              name: item.playerId === state.playerId ? `${item.nickname} (나)` : (item.nickname || item.school),
              className: item.className || '',
              day: item.bestStage || 1,
              score: Number(item.score || 0),
              isMe: item.playerId === state.playerId || (scope === 'national' && item.school === state.school),
            }));
            syncedFromAws = true;
          }
        }
      } catch (_) {}
    }

    const champLabel = scope === 'class' ? '우리 반 1등' : scope === 'school' ? '우리 학교 1등' : '전국 1등 학교';
    const top = list[0];
    const topTier = getRankTier(top.score);
    document.getElementById('rank-champion-box').innerHTML =
      `<strong>👑 ${champLabel}: ${topTier.icon} ${top.name}</strong><span>Stage ${top.day} · ${top.score.toLocaleString()}원</span>`;

    const elList = document.getElementById('rank-list');
    elList.innerHTML = '';
    list.forEach((r, idx) => {
      const row = document.createElement('div');
      row.className = 'rank-row' + (r.isMe ? ' me' : '');
      const medal = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `${idx + 1}위`;
      const tier = getRankTier(r.score);
      const clsTag = scope === 'school' && r.className ? `<span class="rank-class-chip">[${r.className}]</span>` : '';
      row.innerHTML = `<span><span class="rank-num">${medal}</span><span class="rank-tier-chip">${tier.icon} ${tier.name}</span>${r.name}${clsTag} (Stage ${r.day})</span><span class="rank-score">${r.score.toLocaleString()}원</span>`;
      elList.appendChild(row);
    });

    const elSync = document.getElementById('rank-sync-note');
    if (elSync) {
      elSync.textContent = syncedFromAws
        ? '🟢 AWS 실시간 랭킹 서버 연결됨'
        : (RANK_API_URL ? '🟡 오프라인 모드 (연결 시 AWS 자동 동기화)' : '☁️ AWS 랭킹 서버 연결 대기 (로컬 랭킹 표시 중)');
    }
  }

  function openSchoolRanking() {
    modalRanking.classList.remove('hidden');
    renderRankingModal(state.rankScope || 'class');
  }

  document.querySelectorAll('.rank-tab').forEach((tab) => {
    tab.addEventListener('click', () => renderRankingModal(tab.dataset.scope));
  });

  // 실수 요리(괴식) 도감 모달
  function openWeirdbook() {
    document.getElementById('weirdbook-progress').textContent =
      `수집률: ${state.unlockedWeirds.length} / ${WEIRD_DISHES.length}종 (오답 시 새로운 괴식이 발견됩니다!)`;
    const grid = document.getElementById('weirdbook-grid');
    grid.innerHTML = '';
    WEIRD_DISHES.forEach((w) => {
      const unlocked = state.unlockedWeirds.includes(w.id);
      const card = document.createElement('div');
      card.className = 'weird-card ' + (unlocked ? 'unlocked' : 'locked');
      card.innerHTML = `<span class="w-icon">${unlocked ? w.icon : '❓'}</span><strong>${unlocked ? w.name : '???'}</strong>`;
      grid.appendChild(card);
    });
    modalWeirdbook.classList.remove('hidden');
  }

  document.getElementById('btn-open-weirdbook')?.addEventListener('click', openWeirdbook);
  document.getElementById('btn-close-weirdbook')?.addEventListener('click', () => modalWeirdbook.classList.add('hidden'));

  document.getElementById('btn-open-rank').addEventListener('click', openSchoolRanking);
  document.getElementById('btn-close-rank').addEventListener('click', () => modalRanking.classList.add('hidden'));

  // 로그인 & 닉네임 설정 & 캐릭터 선택
  function showScreen(name) {
    screenLogin.classList.toggle('hidden', name !== 'login');
    screenNickname?.classList.toggle('hidden', name !== 'nickname');
    screenSelect.classList.toggle('hidden', name !== 'select');
    screenGame.classList.toggle('hidden', name !== 'game');
    if (name !== 'game') state.timerPaused = true;
    else requestAnimationFrame(resizeVfxCanvas);
  }

  const PROVIDER_LABEL = {
    google: '🔵 Google 계정 연결됨',
    kakao: '💬 카카오 계정 연결됨',
    apple: '🍎 Apple 계정 연결됨',
    guest: '🎮 게스트 모드',
  };

  const RANDOM_NICKS = [
    '불판요정', '떡볶이장인', '어묵왕자', '치즈볼탱이', '군만두마스터',
    '야시장셰프', '순대볶음왕', '포차대장', '고추장요정', '오뎅국물러버',
  ];

  async function detectDeviceAccounts() {
    const elHint = document.getElementById('auth-device-hint');
    if (!elHint) return;
    try {
      const DeviceAuth = window.Capacitor?.Plugins?.DeviceAuth;
      if (!DeviceAuth) {
        elHint.textContent = '✨ 아이디·비번 없이 1초 간편 로그인 지원';
        return;
      }
      const info = await DeviceAuth.getAvailableAccounts();
      const found = [];
      if (info?.google) found.push('Google');
      if (info?.kakao) found.push('카카오');
      if (info?.apple) found.push('Apple');
      if (found.length > 0) {
        elHint.textContent = `📱 사용 중인 ${found.join('·')} 계정 감지됨 — 누르면 바로 로그인!`;
      } else {
        elHint.textContent = '✨ 아이디·비번 입력 없이 원터치 간편 로그인';
      }
    } catch (_) {
      elHint.textContent = '✨ 아이디·비번 입력 없이 원터치 간편 로그인';
    }
  }

  async function signInWithProvider(provider) {
    const DeviceAuth = window.Capacitor?.Plugins?.DeviceAuth;
    if (DeviceAuth) {
      const res = await DeviceAuth.signIn({ provider });
      if (res?.cancelled) {
        showToast('로그인이 취소되었습니다.');
        return null;
      }
      return {
        provider: res.provider || provider,
        playerId: res.playerId || getOrCreatePlayerId(),
        maskedAccount: res.maskedAccount || '',
      };
    }
    // 웹 브라우저 폴백: 기기 저장 소셜 식별자 사용 (아이디/비번 입력 없음)
    const storageKey = `boltaeng_web_uid_${provider}`;
    let pid = localStorage.getItem(storageKey);
    if (!pid) {
      const prefix = provider === 'google' ? 'g_' : provider === 'kakao' ? 'k_' : provider === 'apple' ? 'a_' : 'p_';
      pid = prefix + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
      localStorage.setItem(storageKey, pid);
    }
    return {
      provider,
      playerId: pid,
      maskedAccount: provider === 'guest' ? '게스트' : '간편 연결 계정',
    };
  }

  function openNicknameScreen() {
    const badge = document.getElementById('nickname-account-badge');
    if (badge) {
      const base = PROVIDER_LABEL[state.authProvider] || PROVIDER_LABEL.guest;
      badge.textContent = state.authMasked && state.authProvider !== 'guest'
        ? `${base} (${state.authMasked})`
        : base;
    }
    const elNick = document.getElementById('input-nickname');
    const elSch = document.getElementById('input-school');
    const elCls = document.getElementById('input-class');
    if (elNick) elNick.value = state.hasCustomNick ? state.nickname : '';
    if (elSch) elSch.value = state.school || '볼탱이고등학교';
    if (elCls) elCls.value = state.className || '1학년 1반';
    showScreen('nickname');
  }

  document.getElementById('login-hero-svgs').innerHTML = [0, 2, 13]
    .map((i) => `<img src="assets/customers/char_${i}.png" alt="볼탱이" />`)
    .join('');

  function renderChefSelect() {
    document.getElementById('greet-nickname').textContent = state.nickname;
    const elChefList = document.getElementById('chef-list');
    elChefList.innerHTML = '';
    const chefSprites = [0, 13, 2];
    CHEFS.forEach((chef, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'chef-card' + (state.chefId === chef.id ? ' selected' : '');
      btn.innerHTML = `
        <div class="chef-avatar"><img src="assets/customers/char_${chefSprites[idx]}.png" alt="${chef.name}" /></div>
        <div class="chef-info">
          <span class="chef-tag">${chef.tag}</span>
          <h3>${chef.name}</h3>
          <p>${chef.desc}</p>
        </div>`;
      btn.addEventListener('click', () => {
        state.chefId = chef.id;
        localStorage.setItem('boltaeng_chef', chef.id);
        renderChefSelect();
      });
      elChefList.appendChild(btn);
    });
  }

  document.querySelectorAll('.login-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const provider = btn.dataset.provider || 'guest';
      const auth = await signInWithProvider(provider);
      if (!auth) return;
      state.playerId = auth.playerId;
      state.authProvider = auth.provider;
      state.authMasked = auth.maskedAccount;
      localStorage.setItem('boltaeng_pid', state.playerId);
      localStorage.setItem('boltaeng_auth_provider', state.authProvider);
      localStorage.setItem('boltaeng_auth_masked', state.authMasked);
      openNicknameScreen();
    });
  });

  document.querySelectorAll('#screen-nickname input, #modal-settings input').forEach((inp) => {
    inp.addEventListener('focus', () => {
      setTimeout(() => {
        inp.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 240);
    });
  });

  document.getElementById('btn-random-nick')?.addEventListener('click', () => {
    const elNick = document.getElementById('input-nickname');
    if (!elNick) return;
    const pick = RANDOM_NICKS[Math.floor(Math.random() * RANDOM_NICKS.length)];
    elNick.value = `${pick}${Math.floor(10 + Math.random() * 89)}`;
  });

  document.getElementById('btn-confirm-nickname')?.addEventListener('click', () => {
    const elNick = document.getElementById('input-nickname');
    const rawNick = (elNick?.value || '').trim();
    if (rawNick.length < 2) {
      showToast('🏷️ 닉네임을 2글자 이상 만들어주세요!');
      elNick?.focus();
      return;
    }
    state.nickname = rawNick.slice(0, 10);
    state.school = document.getElementById('input-school')?.value.trim() || '볼탱이고등학교';
    state.className = document.getElementById('input-class')?.value.trim() || '1학년 1반';
    state.hasCustomNick = true;
    localStorage.setItem('boltaeng_nick', state.nickname);
    localStorage.setItem('boltaeng_school', state.school);
    localStorage.setItem('boltaeng_class', state.className);
    localStorage.setItem('boltaeng_has_nick', '1');
    submitRankToAws();
    renderChefSelect();
    showScreen('select');
  });

  document.getElementById('btn-start-play').addEventListener('click', () => {
    showScreen('game');
    startNewGame();
  });

  // 60fps Canvas VFX 엔진 (김 모락모락 + 알전구 반짝임 + 뒤집기/서빙 골드 파티클)
  const vfxCanvas = document.getElementById('vfx-canvas');
  const vfxCtx = vfxCanvas ? vfxCanvas.getContext('2d') : null;
  const vfxParticles = [];
  let vfxTick = 0;

  function resizeVfxCanvas() {
    if (!vfxCanvas || !screenGame) return;
    const rect = screenGame.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      vfxCanvas.width = Math.round(rect.width);
      vfxCanvas.height = Math.round(rect.height);
    }
  }

  function spawnSparkleBurst(x, y, count = 14, color = '#ffd43b') {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 1.6 + Math.random() * 3.2;
      vfxParticles.push({
        type: 'spark',
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 1.2,
        r: 2.5 + Math.random() * 3.5,
        life: 1,
        decay: 0.025 + Math.random() * 0.02,
        color: i % 3 === 0 ? '#fff9db' : color,
      });
    }
  }

  function startVfxLoop() {
    if (!vfxCtx) return;
    resizeVfxCanvas();
    window.addEventListener('resize', resizeVfxCanvas);

    const loop = () => {
      requestAnimationFrame(loop);
      if (screenGame.classList.contains('hidden')) return;
      if (vfxCanvas.width === 0) resizeVfxCanvas();
      const w = vfxCanvas.width;
      const h = vfxCanvas.height;
      vfxCtx.clearRect(0, 0, w, h);
      vfxTick++;

      // 1. 카운터 냄비에서 올라오는 따뜻한 김 (Steam)
      if (vfxTick % 14 === 0 && w > 0) {
        vfxParticles.push({
          type: 'steam',
          x: w * (0.28 + Math.random() * 0.44),
          y: h * 0.36,
          vx: (Math.random() - 0.5) * 0.35,
          vy: -0.55 - Math.random() * 0.45,
          r: 8 + Math.random() * 10,
          life: 0.38,
          decay: 0.004,
        });
      }

      // 2. 상단 어닝 알전구 반짝임
      const bulbCount = 9;
      for (let i = 0; i < bulbCount; i++) {
        const bx = (w / (bulbCount + 1)) * (i + 1);
        const by = 52 + Math.sin((i / (bulbCount - 1)) * Math.PI) * 14;
        const glow = 0.55 + 0.35 * Math.sin(vfxTick * 0.06 + i * 1.1);
        const grad = vfxCtx.createRadialGradient(bx, by, 1, bx, by, 12);
        grad.addColorStop(0, `rgba(255, 243, 191, ${glow})`);
        grad.addColorStop(0.5, `rgba(255, 196, 25, ${glow * 0.45})`);
        grad.addColorStop(1, 'rgba(255, 196, 25, 0)');
        vfxCtx.fillStyle = grad;
        vfxCtx.beginPath();
        vfxCtx.arc(bx, by, 12, 0, Math.PI * 2);
        vfxCtx.fill();
      }

      // 3. 파티클 업데이트 & 렌더
      for (let i = vfxParticles.length - 1; i >= 0; i--) {
        const pt = vfxParticles[i];
        pt.x += pt.vx;
        pt.y += pt.vy;
        pt.life -= pt.decay;
        if (pt.life <= 0) {
          vfxParticles.splice(i, 1);
          continue;
        }
        if (pt.type === 'steam') {
          pt.r += 0.12;
          const g = vfxCtx.createRadialGradient(pt.x, pt.y, 1, pt.x, pt.y, pt.r);
          g.addColorStop(0, `rgba(255, 248, 235, ${pt.life * 0.45})`);
          g.addColorStop(1, 'rgba(255, 248, 235, 0)');
          vfxCtx.fillStyle = g;
          vfxCtx.beginPath();
          vfxCtx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
          vfxCtx.fill();
        } else {
          pt.vy += 0.1;
          vfxCtx.globalAlpha = Math.max(0, pt.life);
          vfxCtx.fillStyle = pt.color;
          vfxCtx.beginPath();
          vfxCtx.arc(pt.x, pt.y, pt.r * pt.life, 0, Math.PI * 2);
          vfxCtx.fill();
          vfxCtx.globalAlpha = 1;
        }
      }
    };
    requestAnimationFrame(loop);
  }
  startVfxLoop();

  // 진행 중인 스테이지 자동 저장 & 이어하기 (앱 종료/재실행/라이브 업데이트 시에도 그대로 유지!)
  const SAVE_RUN_KEY = 'boltaeng_active_run';

  function saveActiveRun(stageCleared = false) {
    if (screenGame.classList.contains('hidden')) return;
    if (!modalGameover.classList.contains('hidden')) return;
    try {
      const payload = {
        v: 1,
        savedAt: Date.now(),
        stageCleared: Boolean(stageCleared),
        stage: stageCleared ? state.stage + 1 : state.stage,
        stageTimeLeft: state.stageTimeLeft,
        stageRemainingToSpawn: state.stageRemainingToSpawn,
        elapsedSec: state.elapsedSec,
        rushCountdown: state.rushCountdown,
        score: state.score,
        servedCount: state.servedCount,
        villainsBeaten: state.villainsBeaten,
        comboStreak: state.comboStreak,
        feverCharge: state.feverCharge,
        feverSecLeft: state.feverSecLeft,
        hotplaceSecLeft: state.hotplaceSecLeft,
        hintCount: state.hintCount,
        lastSequence: state.lastSequence,
        customers: state.customers.map((c) => ({
          uid: c.uid,
          sprite: c.sprite,
          dishId: c.dish.id,
          dishName: c.dish.name,
          role: c.role,
          patience: c.patience,
          maxPatience: c.maxPatience,
        })),
      };
      localStorage.setItem(SAVE_RUN_KEY, JSON.stringify(payload));
    } catch (_) {}
  }

  function clearActiveRun() {
    try {
      localStorage.removeItem(SAVE_RUN_KEY);
    } catch (_) {}
  }

  function resumeActiveRun() {
    try {
      const raw = localStorage.getItem(SAVE_RUN_KEY);
      if (!raw) return false;
      const saved = JSON.parse(raw);
      if (!saved || typeof saved.stage !== 'number' || saved.stage < 1) return false;

      state.stage = saved.stage;
      state.score = Number(saved.score || 0);
      state.servedCount = Number(saved.servedCount || 0);
      state.villainsBeaten = Number(saved.villainsBeaten || 0);
      state.comboStreak = Number(saved.comboStreak || 0);
      state.feverCharge = Number(saved.feverCharge || 0);
      state.feverSecLeft = Number(saved.feverSecLeft || 0);
      state.hotplaceSecLeft = Number(saved.hotplaceSecLeft || 0);
      state.hintCount = Number(saved.hintCount ?? 2);
      state.elapsedSec = Number(saved.elapsedSec || 0);
      state.rushCountdown = Number(saved.rushCountdown || 14);
      state.lastSequence = Array.isArray(saved.lastSequence) ? saved.lastSequence : null;
      state.hearts = 3;

      showScreen('game');

      if (saved.stageCleared || !Array.isArray(saved.customers) || saved.customers.length === 0) {
        startStage(state.stage);
      } else {
        state.stageTimeLeft = Math.max(5, Number(saved.stageTimeLeft || 55));
        state.stageRemainingToSpawn = Math.max(0, Number(saved.stageRemainingToSpawn || 0));
        const chefSlow = state.chefId === 'duck' ? 75 : 0;
        const stageSpeedCut = Math.min(130, Math.max(0, state.stage - 1) * 9);
        state.customers = saved.customers.map((c) => {
          const baseDish = DISHES.find((d) => d.id === c.dishId || d.name === c.dishName) || DISHES[0];
          const speedMs = Math.max(350, baseDish.speedMs - stageSpeedCut + chefSlow);
          return {
            uid: c.uid || (Date.now() + Math.random()),
            sprite: c.sprite || CUSTOMER_SPRITES[0],
            dish: { ...baseDish, steps: baseDish.recipe.length, speedMs },
            role: c.role || 'normal',
            patience: Math.max(3, Number(c.patience || baseDish.patience)),
            maxPatience: Math.max(5, Number(c.maxPatience || baseDish.patience)),
          };
        });
        state.timerPaused = false;
        renderHUD();
        enterPickPhase();
        startTimers();
      }
      showToast(`💾 Stage ${state.stage} 이어서 시작!`);
      return true;
    } catch (_) {
      return false;
    }
  }

  window.addEventListener('pagehide', () => saveActiveRun());
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) saveActiveRun();
  });

  // Wi-Fi 라이브 테스트 모드: PC에서 코드 수정 시 현재 단계를 자동 저장하고 즉시 반영!
  if (location.hostname.startsWith('192.168.')) {
    let lastModSig = null;
    const pollLiveUpdate = async () => {
      try {
        const res = await fetch(`game.js?_t=${Date.now()}`, { method: 'HEAD', cache: 'no-store' });
        const sig = `${res.headers.get('Last-Modified') || ''}|${res.headers.get('Content-Length') || ''}`;
        if (lastModSig === null) {
          lastModSig = sig;
        } else if (sig && sig !== lastModSig) {
          saveActiveRun();
          location.reload();
        }
      } catch (_) {}
    };
    pollLiveUpdate();
    setInterval(pollLiveUpdate, 2500);
  }

  // Google AdMob 하단 배너 연동 (볼탱이 포차 요리왕 정식 광고 단위 ID)
  const ADMOB_CONFIG = {
    isTesting: false,
    bannerAdId: 'ca-app-pub-2602397306322261/8354859394',
    interstitialAdId: 'ca-app-pub-2602397306322261/5090401809',
    rewardedAdId: 'ca-app-pub-2602397306322261/7249661285',
  };
  const elAdBannerSlot = document.getElementById('ad-banner-slot');

  async function initAdMobBanner() {
    if (state.noAds) {
      elAdBannerSlot?.classList.add('hidden');
      return;
    }
    const AdMob = window.Capacitor?.Plugins?.AdMob;
    if (!AdMob) return;
    try {
      await AdMob.initialize({
        initializeForTesting: ADMOB_CONFIG.isTesting,
      });
      AdMob.addListener?.('bannerAdSizeChanged', (info) => {
        console.log('[AdMob] bannerAdSizeChanged:', JSON.stringify(info));
        if (elAdBannerSlot && info && typeof info.height === 'number' && info.height > 0) {
          elAdBannerSlot.style.height = `calc(${info.height}px + env(safe-area-inset-bottom, 0px))`;
        }
      });
      AdMob.addListener?.('bannerAdLoaded', () => {
        console.log('[AdMob] bannerAdLoaded');
        elAdBannerSlot?.classList.add('native-active');
      });
      AdMob.addListener?.('bannerAdFailedToLoad', (err) => {
        console.warn('[AdMob] bannerAdFailedToLoad:', JSON.stringify(err));
      });
      await AdMob.showBanner({
        adId: ADMOB_CONFIG.bannerAdId,
        adSize: 'BANNER',
        position: 'BOTTOM_CENTER',
        margin: 0,
        isTesting: ADMOB_CONFIG.isTesting,
      });
      elAdBannerSlot?.classList.add('native-active');
    } catch (_) {}
  }

  async function removeAdMobBanner() {
    elAdBannerSlot?.classList.add('hidden');
    const AdMob = window.Capacitor?.Plugins?.AdMob;
    if (!AdMob) return;
    try {
      await AdMob.removeBanner();
    } catch (_) {}
  }

  // 초기화
  initAdMobBanner();
  detectDeviceAccounts();
  renderChefSelect();
  const params = new URLSearchParams(location.search);
  const sharedSchool = params.get('school');
  if (sharedSchool) {
    state.school = sharedSchool.slice(0, 14);
    const elSch = document.getElementById('input-school');
    if (elSch) elSch.value = state.school;
  }
  const reqScreen = params.get('screen');
  if (reqScreen === 'game') {
    showScreen('game');
    startNewGame();
  } else if (reqScreen === 'select') {
    showScreen('select');
  } else if (!resumeActiveRun()) {
    showScreen('login');
  }
})();
