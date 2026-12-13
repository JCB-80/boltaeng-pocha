// Landscape guard: a phone held sideways squeezes the stall into unusable
// slivers, so ask for portrait with a friendly overlay. Desktop/tablet windows
// keep their fine pointer and never see it, and "이대로 계속" dismisses it.
(() => {
  'use strict';
  const TEXT = [
    {
      title: '세로 화면으로 플레이해 주세요!',
      body: '폰을 세로로 돌리면 포차가 화면에 꼭 맞아요. 손님과 슬라이더가 한눈에 들어옵니다.',
      keep: '이대로 계속하기',
      rotate: '세로로 돌리기',
    },
    {
      title: 'Please play in portrait',
      body: 'Turn your phone upright so the stall fits the screen — guests and the timing slider stay in view.',
      keep: 'Keep playing',
      rotate: 'Rotate upright',
    },
    {
      title: '縦画面でプレイしてください！',
      body: 'スマホを縦にすると屋台が画面にぴったり収まります。お客さんとスライダーが見やすくなります。',
      keep: 'このまま続ける',
      rotate: '縦にする',
    },
  ];
  function langIndex() {
    try {
      const saved = localStorage.getItem('pocha-guest-cue-v1:lang');
      return saved === 'en-US' ? 1 : saved === 'ja-JP' ? 2 : 0;
    } catch { return 0; }
  }

  // A modal <dialog> so the guard always sits in the top layer — above a login,
  // settings or lobby dialog that was opened after the phone was rotated.
  const el = document.createElement('dialog');
  el.id = 'rotate-guard';
  el.setAttribute('closedby', 'none');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-labelledby', 'rotate-guard-title');
  el.oncancel = event => event.preventDefault();
  el.innerHTML = `
    <span class="rotate-icon" aria-hidden="true">📱</span>
    <h2 id="rotate-guard-title"></h2>
    <p></p>
    <button type="button" class="rotate-keep"></button>`;
  const title = el.querySelector('h2');
  const body = el.querySelector('p');
  const keep = el.querySelector('.rotate-keep');
  document.body.append(el);

  let dismissed = false;
  let shown = false;

  function coarsePointer() {
    try {
      return (navigator.maxTouchPoints || 0) > 0 ||
        (window.matchMedia && matchMedia('(pointer: coarse)').matches);
    } catch { return false; }
  }
  function sidewaysPhone() {
    return coarsePointer() && window.innerWidth > window.innerHeight &&
      window.innerHeight <= 560 && window.innerWidth <= 1200;
  }

  function paintText() {
    const t = TEXT[langIndex()];
    title.textContent = t.title;
    body.textContent = t.body;
    keep.textContent = t.keep;
    el.setAttribute('aria-label', t.title);
    keep.setAttribute('aria-label', t.rotate + ' / ' + t.keep);
  }

  function raise() {
    if (!el.open) {
      el.showModal();
      return;
    }
    // Re-open on top of a dialog that appeared later.
    try {
      el.close();
      el.showModal();
    } catch {}
  }

  function show() {
    if (shown) return;
    paintText();
    shown = true;
    try { raise(); } catch { el.setAttribute('open', ''); }
    document.getElementById('app')?.classList.add('sideways');
    try { keep.focus({preventScroll: true}); } catch {}
    document.dispatchEvent(new CustomEvent('pocha:rotate-guard', {detail: {open: true}}));
  }

  function hide() {
    if (!shown) return;
    shown = false;
    try { if (el.open) el.close(); } catch {}
    document.getElementById('app')?.classList.remove('sideways');
    document.dispatchEvent(new CustomEvent('pocha:rotate-guard', {detail: {open: false}}));
  }

  function sync() {
    if (sidewaysPhone() && !dismissed) show();
    else hide();
    if (!sidewaysPhone()) dismissed = false;
  }

  // Stay above whichever dialog opens next (login on boot, settings mid-shift).
  const observer = new MutationObserver(records => {
    if (!shown) return;
    for (const record of records) {
      const target = record.target;
      if (target !== el && target.nodeType === 1 && target.matches?.('dialog[open]')) {
        raise();
        return;
      }
    }
  });

  keep.addEventListener('click', () => {
    dismissed = true;
    hide();
  });
  window.addEventListener('resize', sync, {passive: true});
  window.addEventListener('orientationchange', () => setTimeout(sync, 120));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(); });
  function boot() {
    observer.observe(document.body, {attributes: true, attributeFilter: ['open'], subtree: true, childList: true});
    sync();
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, {once: true});
  } else {
    boot();
  }

  window.pochaRotateGuard = {
    sync,
    isSidewaysPhone: sidewaysPhone,
    isOpen: () => shown,
    reset: () => { dismissed = false; sync(); },
  };
})();
