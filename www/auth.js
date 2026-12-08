(() => {
  'use strict';
  const AUTH_KEY = 'pocha-guest-cue-v1:auth:profile';
  const NO_ADS_KEY = 'pocha-guest-cue-v1:noAds';
  const ADMOB_BANNER_ID = 'ca-app-pub-2602397306322261/8354859394';

  const RANDOM_NICKS = [
    '철판불꽃', '떡볶이장인', '볼탱이셰프', '어묵왕자',
    '치즈볼탱', '군만두달인', '야시장대장', '순대마스터',
  ];

  const PROVIDER_BADGE = {
    google: '🔵 Google 계정 연결됨',
    kakao: '💬 카카오 계정 연결됨',
    apple: '🍎 Apple 계정 연결됨',
    guest: '🎮 게스트 모드',
  };

  let noAds = false;
  try { noAds = localStorage.getItem(NO_ADS_KEY) === '1'; } catch {}

  const elSlot = document.getElementById('ad-banner-slot');

  function applyNoAdsUI() {
    document.body.classList.toggle('no-ads', noAds);
    if (elSlot) elSlot.hidden = noAds;
    document.querySelectorAll('.remove-ads-btn').forEach((btn) => {
      btn.classList.toggle('owned', noAds);
      btn.textContent = noAds ? '🚫 배너 광고 제거됨 ✓' : '🚫 배너 광고 제거 (₩2,900)';
      btn.disabled = noAds;
    });
  }

  async function initAdMobBanner() {
    applyNoAdsUI();
    if (noAds) return;
    const AdMob = window.Capacitor?.Plugins?.AdMob;
    if (!AdMob) return;
    try {
      await AdMob.initialize({ initializeForTesting: false });
      AdMob.addListener?.('bannerAdSizeChanged', (info) => {
        if (info && typeof info.height === 'number' && info.height > 0 && !noAds) {
          document.documentElement.style.setProperty('--ad-banner-height', `${info.height}px`);
        }
      });
      AdMob.addListener?.('bannerAdLoaded', () => {
        if (!noAds) {
          const cur = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ad-banner-height')) || 0;
          if (cur <= 0) document.documentElement.style.setProperty('--ad-banner-height', '54px');
          elSlot?.classList.add('native-active');
        }
      });
      AdMob.addListener?.('bannerAdFailedToLoad', () => {
        document.documentElement.style.setProperty('--ad-banner-height', '0px');
      });
      await AdMob.showBanner({
        adId: ADMOB_BANNER_ID,
        adSize: 'BANNER',
        position: 'BOTTOM_CENTER',
        margin: 0,
        isTesting: false,
      });
      elSlot?.classList.add('native-active');
    } catch (_) {}
  }

  async function purchaseRemoveAds() {
    if (noAds) return true;
    const ok = window.confirm('하단 배너 광고를 영구 제거할까요?\n상품명: 배너 광고 제거 (₩2,900)');
    if (!ok) return false;
    noAds = true;
    try { localStorage.setItem(NO_ADS_KEY, '1'); } catch {}
    document.documentElement.style.setProperty('--ad-banner-height', '0px');
    applyNoAdsUI();
    const AdMob = window.Capacitor?.Plugins?.AdMob;
    if (AdMob) {
      try { await AdMob.removeBanner(); } catch (_) {}
    }
    return true;
  }

  // 로그인 + 닉네임 다이얼로그 생성
  const dialog = document.createElement('dialog');
  dialog.id = 'auth-dialog';
  dialog.setAttribute('closedby', 'none');
  dialog.oncancel = (e) => e.preventDefault();
  dialog.innerHTML = `
    <div class="auth-box" id="auth-step-login">
      <div class="auth-badge">🍢 볼탱이 철판 포차</div>
      <h1 class="auth-title">볼탱이 철판 포차</h1>
      <p class="auth-sub">핸드폰에 사용 중인 계정으로<br>아이디·비번 입력 없이 1초 로그인하세요!</p>
      <div id="auth-device-hint" class="auth-hint">📱 사용 중인 계정 확인 중...</div>
      <div class="auth-btns">
        <button type="button" class="auth-btn google" data-provider="google">🔵 Google로 1초 로그인</button>
        <button type="button" class="auth-btn kakao" data-provider="kakao">💬 카카오로 1초 로그인</button>
        <button type="button" class="auth-btn apple" data-provider="apple">🍎 Apple로 1초 로그인</button>
        <button type="button" class="auth-btn guest" data-provider="guest">🎮 게스트로 바로 시작</button>
      </div>
    </div>
    <div class="auth-box" id="auth-step-nick" hidden>
      <div class="auth-badge">🏷️ 랭킹 닉네임 만들기</div>
      <h1 class="auth-title">닉네임 설정</h1>
      <div id="auth-account-pill" class="auth-hint">🔵 Google 계정 연결됨</div>
      <p class="auth-sub">랭킹에 기록될 나만의 닉네임을 정해주세요.<br>(1~12자, 글자·숫자 포함)</p>
      <div class="auth-nick-row">
        <input id="auth-nick-input" type="text" maxlength="12" autocomplete="off" placeholder="닉네임 입력" />
        <button id="auth-nick-dice" class="auth-dice-btn" type="button" title="랜덤 닉네임">🎲</button>
      </div>
      <p id="auth-nick-error" class="auth-err" hidden>1~12자의 유효한 닉네임을 입력해 주세요.</p>
      <button id="auth-nick-submit" class="auth-confirm-btn" type="button">✅ 이 닉네임으로 시작하기</button>
      <button id="auth-nick-back" class="auth-back-btn" type="button">← 다른 계정으로 로그인</button>
    </div>
  `;
  document.body.append(dialog);

  const stepLogin = dialog.querySelector('#auth-step-login');
  const stepNick = dialog.querySelector('#auth-step-nick');
  const elHint = dialog.querySelector('#auth-device-hint');
  const elPill = dialog.querySelector('#auth-account-pill');
  const elInput = dialog.querySelector('#auth-nick-input');
  const elErr = dialog.querySelector('#auth-nick-error');

  let pendingAuth = null;
  let onAuthDone = null;

  async function refreshDeviceHint() {
    try {
      const DeviceAuth = window.Capacitor?.Plugins?.DeviceAuth;
      if (!DeviceAuth) {
        elHint.textContent = '✨ 아이디·비번 없이 1초 간편 로그인';
        return;
      }
      const info = await DeviceAuth.getAvailableAccounts();
      const found = [];
      if (info?.google) found.push('Google');
      if (info?.kakao) found.push('카카오');
      if (info?.apple) found.push('Apple');
      elHint.textContent = found.length > 0
        ? `📱 사용 중인 ${found.join('·')} 계정 감지됨 — 누르면 바로 로그인!`
        : '✨ 아이디·비번 없이 원터치 로그인';
    } catch (_) {
      elHint.textContent = '✨ 아이디·비번 없이 원터치 로그인';
    }
  }

  async function signInDevice(provider) {
    const DeviceAuth = window.Capacitor?.Plugins?.DeviceAuth;
    if (DeviceAuth) {
      const res = await DeviceAuth.signIn({ provider });
      if (res?.cancelled) return null;
      return {
        provider: res.provider || provider,
        playerId: res.playerId,
        maskedAccount: res.maskedAccount || '',
      };
    }
    const webKey = `pocha-guest-cue-v1:web-uid:${provider}`;
    let pid = null;
    try { pid = localStorage.getItem(webKey); } catch {}
    if (!pid) {
      const prefix = provider === 'google' ? 'g_' : provider === 'kakao' ? 'k_' : provider === 'apple' ? 'a_' : 'p_';
      pid = prefix + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
      try { localStorage.setItem(webKey, pid); } catch {}
    }
    return {
      provider,
      playerId: pid,
      maskedAccount: provider === 'guest' ? '게스트' : '간편 연결 계정',
    };
  }

  function showNickStep(auth) {
    pendingAuth = auth;
    const base = PROVIDER_BADGE[auth.provider] || PROVIDER_BADGE.guest;
    elPill.textContent = auth.maskedAccount && auth.provider !== 'guest'
      ? `${base} (${auth.maskedAccount})`
      : base;
    const saved = readSavedAuth();
    elInput.value = saved && saved.playerId === auth.playerId ? saved.nickname : '';
    elErr.hidden = true;
    stepLogin.hidden = true;
    stepNick.hidden = false;
  }

  dialog.querySelectorAll('.auth-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const provider = btn.dataset.provider || 'guest';
      const auth = await signInDevice(provider);
      if (!auth) return;
      showNickStep(auth);
    });
  });

  elInput.addEventListener('focus', () => {
    setTimeout(() => elInput.scrollIntoView({ behavior: 'smooth', block: 'center' }), 220);
  });
  elInput.addEventListener('input', () => { elErr.hidden = true; });

  dialog.querySelector('#auth-nick-dice').addEventListener('click', () => {
    const pick = RANDOM_NICKS[Math.floor(Math.random() * RANDOM_NICKS.length)];
    elInput.value = `${pick}${Math.floor(10 + Math.random() * 89)}`;
    elErr.hidden = true;
  });

  dialog.querySelector('#auth-nick-back').addEventListener('click', () => {
    stepNick.hidden = true;
    stepLogin.hidden = false;
  });

  dialog.querySelector('#auth-nick-submit').addEventListener('click', () => {
    const clean = window.ranking.validName(elInput.value);
    if (!clean || !pendingAuth) {
      elErr.hidden = false;
      elInput.focus();
      return;
    }
    const profile = {
      playerId: pendingAuth.playerId,
      provider: pendingAuth.provider,
      maskedAccount: pendingAuth.maskedAccount,
      nickname: clean,
    };
    try { localStorage.setItem(AUTH_KEY, JSON.stringify(profile)); } catch {}
    window.ranking.registerSocialUser(profile.playerId, profile.nickname, profile.provider);
    dialog.close();
    if (typeof onAuthDone === 'function') onAuthDone(profile);
  });

  function readSavedAuth() {
    try {
      const raw = localStorage.getItem(AUTH_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed?.playerId && window.ranking.validName(parsed.nickname)) return parsed;
    } catch {}
    return null;
  }

  function restoreSession() {
    const saved = readSavedAuth();
    if (!saved) return null;
    window.ranking.registerSocialUser(saved.playerId, saved.nickname, saved.provider);
    return saved;
  }

  function openLogin(callback) {
    onAuthDone = callback;
    stepNick.hidden = true;
    stepLogin.hidden = false;
    refreshDeviceHint();
    if (!dialog.open) dialog.showModal();
  }

  const settingsRemoveBtn = document.getElementById('settings-remove-ads');
  settingsRemoveBtn?.addEventListener('click', () => purchaseRemoveAds());

  initAdMobBanner();

  window.pochaAuth = {
    openLogin,
    restoreSession,
    readSavedAuth,
    purchaseRemoveAds,
    applyNoAdsUI,
    isNoAds: () => noAds,
  };
})();
