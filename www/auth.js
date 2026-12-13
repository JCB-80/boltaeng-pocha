(() => {
  'use strict';
  const AUTH_KEY = 'pocha-guest-cue-v1:auth:profile';
  const NO_ADS_KEY = 'pocha-guest-cue-v1:noAds';
  const ADMOB_BANNER_ID = 'ca-app-pub-2602397306322261/8354859394';

  const RANDOM_NICKS = [
    '철판불꽃', '떡볶이장인', '볼탱이셰프', '어묵왕자',
    '치즈볼탱', '군만두달인', '야시장대장', '순대마스터',
  ];

  let noAds = false;
  try { noAds = localStorage.getItem(NO_ADS_KEY) === '1'; } catch {}

  // The add-on is sold from the lobby and the pause menu, so its label follows
  // the language the game saved (`pocha-guest-cue-v1:lang`).
  const REMOVE_ADS_TEXT = [
    ['🚫 배너 광고 제거 (₩2,900)', '🚫 배너 광고 제거됨 ✓'],
    ['🚫 Remove banner ads (₩2,900)', '🚫 Banner ads removed ✓'],
    ['🚫 バナー広告を削除（₩2,900）', '🚫 バナー広告を削除済み ✓'],
  ];
  function langIndex() {
    try {
      const saved = localStorage.getItem('pocha-guest-cue-v1:lang');
      return saved === 'en-US' ? 1 : saved === 'ja-JP' ? 2 : 0;
    } catch { return 0; }
  }

  const elSlot = document.getElementById('ad-banner-slot');

  function applyNoAdsUI() {
    document.body.classList.toggle('no-ads', noAds);
    if (elSlot) elSlot.hidden = noAds;
    document.querySelectorAll('.remove-ads-btn').forEach((btn) => {
      btn.classList.toggle('owned', noAds);
      btn.textContent = REMOVE_ADS_TEXT[langIndex()][noAds ? 1 : 0];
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
    const ok = window.confirm(txt().confirmAds);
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
      <div class="auth-badge"></div>
      <h1 class="auth-title"></h1>
      <p class="auth-sub"></p>
      <div id="auth-device-hint" class="auth-hint"></div>
      <div class="auth-btns">
        <button type="button" class="auth-btn google" data-provider="google"></button>
        <button type="button" class="auth-btn kakao" data-provider="kakao"></button>
        <button type="button" class="auth-btn apple" data-provider="apple"></button>
        <button type="button" class="auth-btn guest-mode" data-provider="guest"></button>
      </div>
    </div>
    <div class="auth-box" id="auth-step-nick" hidden>
      <div class="auth-badge"></div>
      <h1 class="auth-title"></h1>
      <div id="auth-account-pill" class="auth-hint"></div>
      <p class="auth-sub"></p>
      <div class="auth-nick-row">
        <input id="auth-nick-input" type="text" maxlength="12" autocomplete="off" />
        <button id="auth-nick-dice" class="auth-dice-btn" type="button">🎲</button>
      </div>
      <p id="auth-nick-error" class="auth-err" hidden></p>
      <button id="auth-nick-submit" class="auth-confirm-btn" type="button"></button>
      <button id="auth-nick-back" class="auth-back-btn" type="button"></button>
    </div>
  `;
  document.body.append(dialog);

  const stepLogin = dialog.querySelector('#auth-step-login');
  const stepNick = dialog.querySelector('#auth-step-nick');
  const elHint = dialog.querySelector('#auth-device-hint');
  const elPill = dialog.querySelector('#auth-account-pill');
  const elInput = dialog.querySelector('#auth-nick-input');
  const elErr = dialog.querySelector('#auth-nick-error');

  // The dialog is the very first screen, so it follows the same language as the
  // game instead of staying Korean-only for English and Japanese players.
  const AUTH_TEXT = [
    {
      badge: '🍢 볼탱이 철판 포차', title: '볼탱이 철판 포차',
      sub: '핸드폰에 사용 중인 계정으로<br>아이디·비번 입력 없이 1초 로그인하세요!',
      hintChecking: '📱 사용 중인 계정 확인 중...',
      hintWeb: '✨ 아이디·비번 없이 1초 간편 로그인',
      hintFound: x => `📱 사용 중인 ${x} 계정 감지됨 — 누르면 바로 로그인!`,
      hintSoft: '✨ 아이디·비번 없이 원터치 로그인',
      providers: { google: '🔵 Google로 1초 로그인', kakao: '💬 카카오로 1초 로그인',
                   apple: '🍎 Apple로 1초 로그인', guest: '🎮 게스트로 바로 시작' },
      nickBadge: '🏷️ 랭킹 닉네임 만들기', nickTitle: '닉네임 설정',
      nickSub: '랭킹에 기록될 나만의 닉네임을 정해주세요.<br>(1~12자, 글자·숫자 포함)',
      placeholder: '닉네임 입력', dice: '랜덤 닉네임',
      error: '1~12자의 유효한 닉네임을 입력해 주세요.',
      confirm: '✅ 이 닉네임으로 시작하기', back: '← 다른 계정으로 로그인',
      badgeOf: { google: '🔵 Google 계정 연결됨', kakao: '💬 카카오 계정 연결됨',
                 apple: '🍎 Apple 계정 연결됨', guest: '🎮 게스트 모드' },
      confirmAds: '하단 배너 광고를 영구 제거할까요?\n상품명: 배너 광고 제거 (₩2,900)',
    },
    {
      badge: '🍢 Boltaeng Grill Stall', title: 'Boltaeng Grill Stall',
      sub: 'Sign in with the account already on your phone.<br>No ID or password needed.',
      hintChecking: '📱 Checking the account on this phone...',
      hintWeb: '✨ One-tap sign-in, no ID or password',
      hintFound: x => `📱 ${x} account found on this phone — tap to sign in!`,
      hintSoft: '✨ One-touch sign-in, no ID or password',
      providers: { google: '🔵 Continue with Google', kakao: '💬 Continue with Kakao',
                   apple: '🍎 Continue with Apple', guest: '🎮 Play as guest' },
      nickBadge: '🏷️ Create a ranking nickname', nickTitle: 'Set your nickname',
      nickSub: 'Choose the nickname shown on the ranking.<br>(1–12 letters or numbers)',
      placeholder: 'Nickname', dice: 'Random nickname',
      error: 'Enter 1–12 characters including a letter or number.',
      confirm: '✅ Start with this nickname', back: '← Sign in with another account',
      badgeOf: { google: '🔵 Google account linked', kakao: '💬 Kakao account linked',
                 apple: '🍎 Apple account linked', guest: '🎮 Guest mode' },
      confirmAds: 'Remove the bottom banner ad for good?\nItem: Remove banner ads (₩2,900)',
    },
    {
      badge: '🍢 ボルテン鉄板屋台', title: 'ボルテン鉄板屋台',
      sub: 'スマホで使用中のアカウントで<br>ID・パスワードなしで1秒ログイン！',
      hintChecking: '📱 使用中のアカウントを確認中...',
      hintWeb: '✨ ID・パスワードなしの1タップログイン',
      hintFound: x => `📱 使用中の${x}アカウントを検出 — タップでログイン！`,
      hintSoft: '✨ ID・パスワードなしのワンタッチログイン',
      providers: { google: '🔵 Googleで1秒ログイン', kakao: '💬 カカオで1秒ログイン',
                   apple: '🍎 Appleで1秒ログイン', guest: '🎮 ゲストで始める' },
      nickBadge: '🏷️ ランキング名を作成', nickTitle: 'ニックネーム設定',
      nickSub: 'ランキングに載る名前を決めてください。<br>（1〜12文字、英数字を含む）',
      placeholder: 'ニックネーム', dice: 'ランダムな名前',
      error: '1〜12文字の有効な名前を入力してください。',
      confirm: '✅ この名前で始める', back: '← 別のアカウントでログイン',
      badgeOf: { google: '🔵 Googleアカウント連携済み', kakao: '💬 カカオアカウント連携済み',
                 apple: '🍎 Appleアカウント連携済み', guest: '🎮 ゲストモード' },
      confirmAds: '下部のバナー広告を永続的に削除しますか？\n商品名：バナー広告を削除（₩2,900）',
    },
  ];
  const txt = () => AUTH_TEXT[langIndex()];

  function applyAuthText() {
    const t = txt();
    const loginBox = stepLogin;
    loginBox.querySelector('.auth-badge').textContent = t.badge;
    loginBox.querySelector('.auth-title').textContent = t.title;
    loginBox.querySelector('.auth-sub').innerHTML = t.sub;
    dialog.querySelectorAll('#auth-step-login .auth-btn').forEach(btn => {
      btn.textContent = t.providers[btn.dataset.provider] || btn.textContent;
    });
    const nickBox = stepNick;
    nickBox.querySelector('.auth-badge').textContent = t.nickBadge;
    nickBox.querySelector('.auth-title').textContent = t.nickTitle;
    nickBox.querySelector('.auth-sub').innerHTML = t.nickSub;
    elInput.placeholder = t.placeholder;
    dialog.querySelector('#auth-nick-dice').title = t.dice;
    elErr.textContent = t.error;
    dialog.querySelector('#auth-nick-submit').textContent = t.confirm;
    dialog.querySelector('#auth-nick-back').textContent = t.back;
    elHint.textContent = t.hintChecking;
    elInput.setAttribute('aria-label', t.placeholder);
    elHint.setAttribute('lang', document.documentElement.lang || 'ko-KR');
  }

  let pendingAuth = null;
  let onAuthDone = null;

  async function refreshDeviceHint() {
    const t = txt();
    try {
      const DeviceAuth = window.Capacitor?.Plugins?.DeviceAuth;
      if (!DeviceAuth) {
        elHint.textContent = t.hintWeb;
        return;
      }
      const info = await DeviceAuth.getAvailableAccounts();
      const found = [];
      if (info?.google) found.push('Google');
      if (info?.kakao) found.push(txt() === AUTH_TEXT[0] ? '카카오' : 'Kakao');
      if (info?.apple) found.push('Apple');
      elHint.textContent = found.length > 0 ? t.hintFound(found.join('·')) : t.hintSoft;
    } catch (_) {
      elHint.textContent = t.hintSoft;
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
    applyAuthText();
    const badges = txt().badgeOf;
    const base = badges[auth.provider] || badges.guest;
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
    applyAuthText();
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
