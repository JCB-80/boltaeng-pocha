(() => {
  'use strict';
  const STORAGE_KEY = 'pocha-guest-cue-v1:tutorialDone';

  const copy = [
    // 0: Korean
    {
      skip: '건너뛰기',
      next: '다음 →',
      finish: '🔥 영업 시작!',
      waitHint: '👆 표시된 부분을 직접 터치해 보세요!',
      steps: [
        {
          badge: 'STEP 1 / 6',
          title: '상단 상태바 & 설정 버튼',
          body: '⏱ 남은 시간(3분) · ₩ 매출 · 🔥 콤보 · 😊 만족도를 한눈에 볼 수 있어요.\n오른쪽 ⏸ 버튼에서 받을 손님 수(2~6명)·소리·튜토리얼을 언제든 바꿀 수 있어요.',
          action: 'button',
        },
        {
          badge: 'STEP 2 / 6',
          title: '손님을 터치해 주문 받기',
          body: '손님 머리 위 주문 메뉴와 발 아래 #번호 · 남은 대기시간 바를 확인하세요.\n반짝이는 손님을 직접 터치하면 주문을 받아요! (조리 중 다른 손님을 누르면 불만도가 올라요)',
          action: 'interact',
        },
        {
          badge: 'STEP 3 / 6',
          title: '레시피 순서 기억 & 불 조절',
          body: '철판에 나온 재료 순서(①→②…)를 외우세요! 🔥 불맛 취향 손님에게 「강불」을 고르면 보너스 팁을 받아요.\n외웠다면 「외웠어요」 또는 「보통불/강불」 버튼을 눌러주세요.',
          action: 'interact',
        },
        {
          badge: 'STEP 4 / 6',
          title: '재료를 순서대로 터치하기',
          body: '외운 순서대로 아래 재료 버튼을 누르세요! 손맛 진동과 경쾌한 음이 울려요.\n순서가 헷갈리면 위쪽 「다시 보기 ↻」 버튼으로 언제든 다시 볼 수 있어요.',
          action: 'interact',
        },
        {
          badge: 'STEP 5 / 6',
          title: '슬라이더 녹색 구간 맞춰 서빙!',
          body: '바늘이 초록색 구간에 들어가 「지금!」이 뜰 때,\n초록 슬라이더 · 「🍽️ 내어주기!」 · 주문한 손님 중 편한 곳을 터치하세요! (정중앙은 ✨ PERFECT!)',
          action: 'interact',
        },
        {
          badge: 'STEP 6 / 6',
          title: '준비 완료! 첫 요리 서빙 성공 🎉',
          body: '손님 대기시간을 절반 이상 남기면 빠른 서빙 팁도 붙어요.\n이제 3분 동안 신나게 철판 포차를 운영해 보세요!',
          action: 'finish',
        },
      ],
    },
    // 1: English
    {
      skip: 'Skip',
      next: 'Next →',
      finish: '🔥 Start shift!',
      waitHint: '👆 Tap the highlighted area!',
      steps: [
        {
          badge: 'STEP 1 / 6',
          title: 'Top HUD & Settings',
          body: 'Check ⏱ time left (3 min), ₩ sales, 🔥 combo, and 😊 satisfaction here.\nTap ⏸ on the right anytime to adjust guest count (2–6), sound, or replay this guide.',
          action: 'button',
        },
        {
          badge: 'STEP 2 / 6',
          title: 'Tap a guest to take an order',
          body: 'Check the dish name above and the guest number / wait bar below each guest.\nTap the glowing guest to start! (Switching guests mid-cook raises complaints)',
          action: 'interact',
        },
        {
          badge: 'STEP 3 / 6',
          title: 'Memorize steps & pick heat',
          body: 'Remember the ingredient order (①→②…). Pick High heat on 🔥 sear orders for extra tips.\nTap “Got it” or a heat button to start cooking.',
          action: 'interact',
        },
        {
          badge: 'STEP 4 / 6',
          title: 'Tap ingredients in order',
          body: 'Tap the highlighted ingredients in the exact order!\nForgot a step? Tap “Review ↻” above anytime to peek again.',
          action: 'interact',
        },
        {
          badge: 'STEP 5 / 6',
          title: 'Tap on the green timing zone!',
          body: 'When the needle enters the green zone and says “Now!”,\ntap the green bar, “🍽️ Serve!”, or the guest! (Dead-center gives ✨ PERFECT!)',
          action: 'interact',
        },
        {
          badge: 'STEP 6 / 6',
          title: 'All set! First dish served 🎉',
          body: 'Serving with half the wait left earns a speed tip.\nHave fun running your night stall!',
          action: 'finish',
        },
      ],
    },
    // 2: Japanese
    {
      skip: 'スキップ',
      next: '次へ →',
      finish: '🔥 営業開始！',
      waitHint: '👆 光っている場所をタップ！',
      steps: [
        {
          badge: 'STEP 1 / 6',
          title: '上部ステータスと設定',
          body: '⏱ 残り時間(3分)・₩ 売上・🔥 連続・😊 満足度を確認できます。\n右の ⏸ から客数(2〜6人)・音・チュートリアルをいつでも変更できます。',
          action: 'button',
        },
        {
          badge: 'STEP 2 / 6',
          title: 'お客さんをタップして注文を受ける',
          body: '頭上の料理名と足元の #番号・残り時間バーを確認しましょう。\n光っているお客さんをタップ！（調理中に別のお客さんを押すと不満が上がります）',
          action: 'interact',
        },
        {
          badge: 'STEP 3 / 6',
          title: '手順を覚えて火力を選ぶ',
          body: '材料の順番(①→②…)を覚えましょう！🔥の注文は「強火」で追加チップ。\n覚えたら「覚えた」または火力ボタンを押してください。',
          action: 'interact',
        },
        {
          badge: 'STEP 4 / 6',
          title: '順番通りに材料をタップ',
          body: '覚えた順番で下の材料ボタンを押しましょう。\n忘れたら上の「見直す ↻」でいつでも確認できます。',
          action: 'interact',
        },
        {
          badge: 'STEP 5 / 6',
          title: '緑ゾーンでタイミングよく提供！',
          body: '針が緑のゾーンに入って「今！」が出たら、\n緑のバー・「🍽️ 提供！」・お客さんのどれかをタップ！（中央なら ✨ PERFECT!）',
          action: 'interact',
        },
        {
          badge: 'STEP 6 / 6',
          title: '準備完了！最初の提供に成功 🎉',
          body: '待ち時間を半分以上残すと早さチップも付きます。\nさあ、屋台の営業を始めましょう！',
          action: 'finish',
        },
      ],
    },
  ];

  let active = false;
  let stepIdx = 0;
  let langIdx = 0;
  let expectedItemId = null;
  let baseServed = 0;
  let rafId = 0;
  let overlay = null;
  let spotlight = null;
  let card = null;

  function isDone() {
    try {
      return localStorage.getItem(STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  }

  function markDone() {
    try {
      localStorage.setItem(STORAGE_KEY, '1');
    } catch {
      /* ignore */
    }
  }

  function ensureDom() {
    if (overlay) return;
    overlay = document.createElement('div');
    overlay.id = 'tutorial-overlay';
    overlay.hidden = true;
    overlay.innerHTML = `
      <div id="tutorial-spotlight" aria-hidden="true"></div>
      <div id="tutorial-card" role="dialog" aria-live="polite">
        <div class="tut-head">
          <span class="tut-badge"></span>
          <button type="button" id="tutorial-skip"></button>
        </div>
        <h2 id="tutorial-title"></h2>
        <p id="tutorial-body"></p>
        <div class="tut-actions">
          <span class="tut-hint" hidden></span>
          <button type="button" id="tutorial-next" hidden></button>
        </div>
      </div>
    `;
    document.body.append(overlay);
    spotlight = overlay.querySelector('#tutorial-spotlight');
    card = overlay.querySelector('#tutorial-card');
    overlay.querySelector('#tutorial-skip').onclick = () => finish();
    overlay.querySelector('#tutorial-next').onclick = () => {
      if (stepIdx === 0) {
        stepIdx = 1;
        renderStep();
      } else {
        finish();
      }
    };
  }

  function findTarget() {
    if (stepIdx === 0) return document.querySelector('#app > header');
    if (stepIdx === 1) {
      return (
        document.querySelector('#queue .guest[data-next="true"]') ||
        document.querySelector('#queue .guest')
      );
    }
    if (stepIdx === 2) {
      return document.querySelector('#pan');
    }
    if (stepIdx === 3) {
      if (expectedItemId) {
        const match = document.querySelector(`#tray .ingredient[data-item="${expectedItemId}"]`);
        if (match) return match;
      }
      return document.querySelector('#tray');
    }
    if (stepIdx === 4) {
      return document.querySelector('#heat-track');
    }
    return null;
  }

  function positionSpotlight() {
    if (!active || !overlay) return;
    const modalOpen = Boolean(
      document.getElementById('settings')?.open ||
      document.getElementById('result')?.open ||
      document.getElementById('lobby')?.open ||
      document.getElementById('auth-dialog')?.open
    );
    overlay.style.visibility = modalOpen ? 'hidden' : 'visible';
    if (modalOpen) return;
    const target = findTarget();
    if (!target || stepIdx === 5) {
      spotlight.hidden = true;
      overlay.classList.add('tut-blocking');
      card.dataset.pos = 'center';
      return;
    }

    const r = target.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) {
      spotlight.hidden = true;
      card.dataset.pos = 'center';
      return;
    }

    const pad = stepIdx === 0 ? 4 : 6;
    const top = Math.max(2, r.top - pad);
    const left = Math.max(2, r.left - pad);
    const width = Math.min(window.innerWidth - 4, r.width + pad * 2);
    const height = Math.min(window.innerHeight - 4, r.height + pad * 2);

    spotlight.hidden = false;
    spotlight.style.top = `${top}px`;
    spotlight.style.left = `${left}px`;
    spotlight.style.width = `${width}px`;
    spotlight.style.height = `${height}px`;

    overlay.classList.toggle('tut-blocking', stepIdx === 0 || stepIdx === 5);

    const centerY = r.top + r.height / 2;
    if (stepIdx === 4) {
      // Keep heat-track and pan-button clear by placing card cleanly in upper counter/queue area.
      card.dataset.pos = 'top';
    } else {
      card.dataset.pos = centerY < window.innerHeight * 0.46 ? 'bottom' : 'top';
    }
  }

  function trackLoop() {
    if (!active) return;
    positionSpotlight();
    rafId = requestAnimationFrame(trackLoop);
  }

  function renderStep() {
    ensureDom();
    const pack = copy[langIdx] || copy[0];
    const s = pack.steps[stepIdx] || pack.steps[0];
    overlay.querySelector('.tut-badge').textContent = s.badge;
    overlay.querySelector('#tutorial-skip').textContent = pack.skip;
    overlay.querySelector('#tutorial-title').textContent = s.title;
    overlay.querySelector('#tutorial-body').textContent = s.body;

    const hint = overlay.querySelector('.tut-hint');
    const nextBtn = overlay.querySelector('#tutorial-next');
    if (s.action === 'interact') {
      hint.hidden = false;
      hint.textContent = pack.waitHint;
      nextBtn.hidden = true;
    } else {
      hint.hidden = true;
      nextBtn.hidden = false;
      nextBtn.textContent = s.action === 'finish' ? pack.finish : pack.next;
    }
    positionSpotlight();
  }

  function start(lang = 0, force = false, currentServed = 0) {
    if (!force && isDone()) return;
    langIdx = Number(lang) || 0;
    if (langIdx < 0 || langIdx >= copy.length) langIdx = 0;
    active = true;
    stepIdx = 0;
    expectedItemId = null;
    baseServed = Number(currentServed) || 0;
    ensureDom();
    overlay.hidden = false;
    renderStep();
    cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(trackLoop);
  }

  function finish() {
    active = false;
    cancelAnimationFrame(rafId);
    markDone();
    if (overlay) overlay.hidden = true;
  }

  function cancel() {
    active = false;
    cancelAnimationFrame(rafId);
    if (overlay) overlay.hidden = true;
  }

  function sync(state) {
    if (!state) return;
    if (typeof state.lang === 'number' && state.lang >= 0 && state.lang < copy.length) {
      langIdx = state.lang;
    }
    if (!active) return;
    expectedItemId = state.expectedItem || null;

    if (stepIdx >= 2 && stepIdx <= 4 && (state.phase === 'welcome' || state.phase === 'pick') && state.served <= baseServed) {
      stepIdx = 1;
      renderStep();
    } else if (stepIdx === 1 && state.phase === 'peek') {
      stepIdx = 2;
      renderStep();
    } else if (stepIdx === 2 && state.phase === 'mix') {
      stepIdx = 3;
      renderStep();
    } else if (stepIdx === 3 && state.phase === 'heat') {
      stepIdx = 4;
      renderStep();
    } else if (stepIdx === 4 && state.served > baseServed && (state.phase === 'pick' || state.phase === 'welcome')) {
      stepIdx = 5;
      renderStep();
    } else {
      renderStep();
    }
  }

  window.pochaTutorial = {
    isActive: () => active,
    isDone,
    start,
    finish,
    cancel,
    sync,
  };
})();
