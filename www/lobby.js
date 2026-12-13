(() => {
  'use strict';
  const dialog = document.createElement('dialog');
  dialog.id = 'lobby';
  dialog.setAttribute('closedby', 'none');
  dialog.setAttribute('aria-labelledby', 'lobby-title');
  dialog.oncancel = event => event.preventDefault();
  dialog.onkeydown = event => { if (event.key === 'Escape') event.preventDefault(); };
  dialog.innerHTML = `
    <div class="lobby-scroll">
      <div class="lobby-hero">
        <h1 id="lobby-title" tabindex="-1" autofocus></h1>
        <div class="lobby-cast" aria-hidden="true"><i></i><i></i><i></i></div>
      </div>
      <section class="lobby-ticket">
        <details class="lobby-profile">
          <summary><b class="lobby-name"></b><span class="lobby-switch"></span></summary>
          <select class="lobby-select"></select>
          <form class="lobby-form">
            <input type="text" autocomplete="off" maxlength="24" aria-describedby="lobby-error">
            <button type="submit"></button>
          </form>
          <p id="lobby-error" role="alert" hidden></p>
        </details>
        <div class="lobby-stats">
          <div><span class="lobby-total-label"></span><strong class="lobby-total"></strong></div>
          <div><span class="lobby-rank-label"></span><strong class="lobby-rank"></strong></div>
        </div>
        <div class="lobby-promotion"><b class="lobby-tier"></b><span class="lobby-next"></span></div>
        <progress max="1"></progress>
        <button type="button" class="remove-ads-btn">🚫 배너 광고 제거 (₩2,900)</button>
      </section>
      <p class="lobby-warning" role="status" hidden></p>
      <section class="lobby-board">
        <div class="lobby-heading"><h2></h2><span></span></div>
        <div class="lobby-tabs" role="tablist"></div>
        <div class="lobby-board-meta">
          <p class="lobby-server-note" role="status" hidden></p>
          <button type="button" class="lobby-refresh" hidden>↻</button>
        </div>
        <p class="lobby-empty"></p>
        <ol class="lobby-rows" role="tabpanel"></ol>
        <details class="lobby-tiers">
          <summary></summary>
          <ol></ol>
        </details>
      </section>
    </div>
    <div class="lobby-actions">
      <button type="button" class="lobby-switch-account-btn">👤 계정</button>
      <button type="button" class="lobby-tutorial-btn">📖 튜토리얼</button>
      <select class="lobby-language">
        <option value="0">한국어</option><option value="1">English</option><option value="2">日本語</option>
      </select>
      <button type="button" class="lobby-play"></button>
    </div>`;
  document.body.append(dialog);

  const get = selector => dialog.querySelector(selector);
  const profile = get('.lobby-profile');
  const select = get('.lobby-select');
  const input = get('input');
  const error = get('#lobby-error');
  const language = get('.lobby-language');
  const tabs = get('.lobby-tabs');
  const note = get('.lobby-server-note');
  const refresh = get('.lobby-refresh');
  let player;
  let view = null;          // {board, lang} of the last open() call
  let tab = 'local';        // 'local' | 'global'
  let seq = 0;
  const server = {status: 'idle', items: [], total: 0, me: null, at: 0, source: 'local', error: null};

  const T = {
    local: ['이 브라우저', 'This device', 'この端末'],
    global: ['전국 랭킹', 'National', '全国ランキング'],
    localSource: ['이 브라우저 기준', 'This browser only', 'このブラウザ内'],
    globalSource: ['전국 셰프 순위', 'Chefs nationwide', '全国シェフ順位'],
    loading: ['전국 랭킹 불러오는 중…', 'Loading the national ranking…', '全国ランキングを読み込み中…'],
    ready: ['전국 랭킹 · {n}명 참가', 'National ranking · {n} players', '全国ランキング · {n}人参加'],
    myRank: ['전국 내 순위 {r}위 · {s}', 'National rank #{r} · {s}', '全国順位 {r}位 · {s}'],
    offlineCache: ['서버에 연결하지 못했어요 · 마지막으로 받은 기록', 'Couldn’t reach the server · last received standings', 'サーバーに接続できません · 最後に取得した記録'],
    offlineLocal: ['서버에 연결하지 못했어요 · 이 브라우저 기록을 보여드려요', 'Couldn’t reach the server · showing this browser’s scores', 'サーバーに接続できません · この端末の記録を表示します'],
    retry: ['다시 시도', 'Retry', '再試行'],
    refresh: ['전국 랭킹 새로 고침', 'Refresh national ranking', '全国ランキングを更新'],
    emptyLocal: ['첫 접시를 서빙하면 순위에 올라요.', 'Serve a dish to join the ranking.', '最初の一皿を提供すると順位が付きます。'],
    emptyGlobal: ['아직 전국 기록이 없어요. 첫 셰프가 되어 보세요!', 'No national scores yet. Be the first chef!', '全国記録はまだありません。最初のシェフになりましょう！'],
    emptyOffline: ['아직 이 브라우저에 기록이 없어요.', 'No scores saved in this browser yet.', 'この端末にはまだ記録がありません。'],
    updated: ['{t} 기준', 'as of {t}', '{t} 時点'],
    you: ['나', 'Me', '自分'],
  };

  function tabButton(key) {
    let button = tabs.querySelector('[data-tab="' + key + '"]');
    if (!button) {
      button = document.createElement('button');
      button.type = 'button';
      button.className = 'lobby-tab';
      button.dataset.tab = key;
      button.setAttribute('role', 'tab');
      button.addEventListener('click', () => {
        if (tab === key) return;
        tab = key;
        renderBoard();
        if (key === 'global') loadGlobal();
      });
      tabs.append(button);
    }
    return button;
  }

  function localRows() {
    const {board, lang} = view;
    const t = (...values) => values[lang];
    const money = n => '₩' + n.toLocaleString('en-US');
    return board.rows.map(row => ({
      rank: row.rank,
      name: row.name || (row.id === board.me.id ? t('나', 'Me', '自分') : t('기본 셰프', 'Default chef', '初期シェフ')),
      amount: money(row.total),
      tier: board.tiers[row.tier].name[lang],
      me: row.id === board.me.id,
    }));
  }

  function serverRows() {
    const {board, lang} = view;
    const money = n => '₩' + n.toLocaleString('en-US');
    const tierName = id => (board.tiers[Math.max(0, Math.min(board.tiers.length - 1, id))] || board.tiers[0]).name[lang];
    return server.items.map(row => ({
      rank: row.rank,
      name: row.nickname,
      amount: money(row.score),
      tier: tierName(row.tierId),
      me: !!(server.me && server.me.rank === row.rank),
    }));
  }

  function fillRows(rows) {
    const list = get('.lobby-rows');
    list.replaceChildren();
    for (const row of rows) {
      const entry = document.createElement('li');
      entry.innerHTML = '<span></span><b></b><strong></strong><small></small>';
      entry.children[0].textContent = view.lang === 0 ? row.rank + '위'
        : view.lang === 1 ? '#' + row.rank : row.rank + '位';
      entry.children[1].textContent = row.name;
      entry.children[2].textContent = row.amount;
      entry.children[3].textContent = row.tier;
      if (row.me) entry.setAttribute('aria-current', 'true');
      list.append(entry);
    }
  }

  function revealBoard() {
    // Scroll just enough that the list's last row is not cut by the action bar.
    try {
      const scroller = get('.lobby-scroll');
      const board = get('.lobby-board');
      const bottom = board.offsetTop + board.offsetHeight + 8;
      if (bottom > scroller.scrollTop + scroller.clientHeight) {
        scroller.scrollTop = Math.max(0, Math.min(board.offsetTop - 8, bottom - scroller.clientHeight));
      }
    } catch {}
  }

  function renderBoard() {
    if (!view) return;
    const {board, lang} = view;
    const t = (...values) => values[lang];
    const money = n => '₩' + n.toLocaleString('en-US');
    for (const key of ['local', 'global']) {
      const button = tabButton(key);
      button.textContent = t(...T[key]);
      button.setAttribute('aria-selected', String(tab === key));
      button.tabIndex = tab === key ? 0 : -1;
    }
    get('.lobby-rows').setAttribute('aria-label', t(...T[tab]));
    get('.lobby-heading span').textContent = tab === 'local' ? t(...T.localSource) : t(...T.globalSource);
    refresh.hidden = tab === 'local';
    refresh.disabled = server.status === 'loading';
    refresh.setAttribute('aria-label', t(...T.refresh));
    refresh.title = t(...T.refresh);
    note.hidden = tab === 'local';
    note.dataset.state = server.status;
    const empty = get('.lobby-empty');

    if (tab === 'local') {
      const rows = localRows();
      empty.hidden = rows.length > 0;
      empty.textContent = t(...T.emptyLocal);
      empty.dataset.state = 'ready';
      fillRows(rows);
      return;
    }

    if (server.status === 'loading') {
      note.textContent = t(...T.loading);
      empty.hidden = false;
      empty.textContent = t(...T.loading);
      empty.dataset.state = 'loading';
      fillRows([]);
      return;
    }
    const rows = server.items.length ? serverRows()
      : (server.source === 'local' ? localRows() : []);
    const hasRows = rows.length > 0;
    empty.hidden = hasRows;
    empty.dataset.state = hasRows ? 'ready' : 'empty';
    if (!hasRows) {
      empty.textContent = server.status === 'error' && server.source === 'local'
        ? t(...T.emptyOffline) : t(...T.emptyGlobal);
    }

    if (server.status === 'ready') {
      let line = t(...T.ready).replace('{n}', String(server.total || server.items.length));
      if (server.me && server.me.rank) line += ' · ' + t(...T.myRank)
        .replace('{r}', String(server.me.rank)).replace('{s}', money(server.me.score));
      note.textContent = line;
    } else if (server.status === 'error') {
      const stamp = server.at ? new Date(server.at).toLocaleTimeString(
        lang === 1 ? 'en-US' : lang === 2 ? 'ja-JP' : 'ko-KR', {hour: '2-digit', minute: '2-digit'}) : '';
      const base = server.source === 'cache' ? t(...T.offlineCache) : t(...T.offlineLocal);
      note.textContent = (server.source === 'cache' && stamp
        ? base + ' · ' + t(...T.updated).replace('{t}', stamp) : base) + ' · ' + t(...T.retry);
    } else {
      note.textContent = '';
    }
    fillRows(rows);
    revealBoard();
  }

  async function loadGlobal() {
    if (!window.pochaRankApi) return;
    if (server.status === 'loading') return;
    const run = ++seq;
    server.status = 'loading';
    renderBoard();
    const result = await window.pochaRankApi.fetchLeaderboard({limit: 20});
    if (run !== seq) return;
    server.status = result.ok ? 'ready' : 'error';
    server.items = result.items || [];
    server.total = result.total || server.items.length;
    server.me = result.me || null;
    server.at = result.at || 0;
    server.source = result.source || (result.ok ? 'server' : 'local');
    server.error = result.error || null;
    if (tab === 'global') renderBoard();
  }

  refresh.addEventListener('click', () => {
    server.status = 'idle';
    loadGlobal();
  });
  tabs.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    const order = ['local', 'global'];
    const next = order[(order.indexOf(tab) + (event.key === 'ArrowRight' ? 1 : order.length - 1)) % order.length];
    tab = next;
    renderBoard();
    tabButton(next).focus();
    if (next === 'global') loadGlobal();
  });

  function open(board, lang, hasRun, onPlay, onSwitch, onLanguage, onTutorial) {
    view = {board, lang};
    const {me, tiers, rows, profiles, storageOK} = board;
    const t = (...values) => values[lang];
    const money = n => '₩' + n.toLocaleString('en-US');
    const text = (selector, value) => { get(selector).textContent = value; };
    const name = p => p.name || (p.id === me.id
      ? t('나', 'Me', '自分') : t('기본 셰프', 'Default chef', '初期シェフ'));
    const rank = n => t(n+'위', '#'+n, n+'位');
    const reset = !dialog.open || player !== me.id;
    if (reset) {
      player = me.id;
      profile.open = false;
      get('.lobby-tiers').open = false;
      input.value = '';
      error.hidden = true;
    }
    text('#lobby-title', t('볼탱이 포차', 'Boltaeng Pocha', 'ボルテン屋台'));
    text('.lobby-name', name(me));
    text('.lobby-switch', t('셰프 변경', 'Switch chef', 'シェフ変更'));
    text('.lobby-total-label', t('누적 매출', 'Total sales', '累計売上'));
    text('.lobby-total', money(me.total));
    text('.lobby-rank-label', t('내 순위 · 이 기기', 'My rank · this device', '自分の順位 · この端末'));
    text('.lobby-rank', me.rank === null ? t('미참여', 'Unranked', '未参加') : rank(me.rank));

    const tier = tiers[me.tier], next = tiers[me.tier+1];
    text('.lobby-tier', tier.name[lang]);
    let goal = t('최고 계급', 'Highest tier', '最高ランク');
    if (next) {
      const label = next.name[lang], left = money(next.min-me.total);
      goal = t(label+'까지 '+left, left+' to '+label, label+'まで '+left);
    }
    text('.lobby-next', goal);
    get('progress').value = next ? (me.total-tier.min)/(next.min-tier.min) : 1;
    get('progress').setAttribute('aria-label', goal);
    text('.lobby-tiers summary', t('승급 기준', 'Tier thresholds', '昇格の基準'));
    const ladder = get('.lobby-tiers ol');
    ladder.replaceChildren();
    for (const item of tiers) {
      const entry = document.createElement('li');
      entry.innerHTML = '<b></b><span></span>';
      entry.children[0].textContent = item.name[lang];
      entry.children[1].textContent = money(item.min);
      if (item === tier) entry.setAttribute('aria-current', 'step');
      ladder.append(entry);
    }

    text('.lobby-heading h2', t('매출 순위', 'Sales ranking', '売上順位'));
    get('.lobby-empty').hidden = rows.length > 0;
    get('.lobby-empty').textContent = t(...T.emptyLocal);
    get('.lobby-warning').hidden = storageOK;
    text('.lobby-warning', t('기록을 저장할 수 없어 새로고침하면 매출이 사라질 수 있어요.', 'Saving is unavailable. New sales may be lost on reload.', '保存できません。再読込で売上が失われる場合があります。'));

    text('#lobby-error', t('다른 이름을 써 주세요. 글자나 숫자를 포함해 1~12자까지 가능해요.', 'Choose a unique name of 1–12 characters with letters or numbers.', '文字か数字を含む1〜12文字の別の名前を入力してください。'));
    select.replaceChildren();
    for (const p of profiles) select.add(new Option(name(p), p.id));
    select.value = me.id;
    select.hidden = profiles.length < 2;
    select.setAttribute('aria-label', get('.lobby-switch').textContent);
    select.onchange = () => {
      if (onSwitch({id:select.value}) === false) {
        select.value = me.id;
        error.hidden = false;
      }
    };
    input.placeholder = t('새 셰프 이름', 'New chef name', '新しいシェフ名');
    input.setAttribute('aria-label', input.placeholder);
    input.oninput = () => { error.hidden = true; };
    text('.lobby-form button', t('추가', 'Add', '追加'));
    get('form').onsubmit = event => {
      event.preventDefault();
      if (onSwitch({name:input.value}) === false) {
        error.hidden = false;
        error.scrollIntoView({block:'nearest'});
      }
    };
    language.value = lang;
    language.setAttribute('aria-label', t('언어', 'Language', '言語'));
    language.onchange = () => onLanguage(Number(language.value));
    text('.lobby-play', hasRun ? t('계속하기','Resume','再開') : t('영업 시작','Open stall','営業開始'));
    get('.lobby-play').onclick = onPlay;
    const tutBtn = get('.lobby-tutorial-btn');
    if (tutBtn) {
      tutBtn.textContent = t('📖 튜토리얼', '📖 Tutorial', '📖 遊び方');
      tutBtn.onclick = () => { if (typeof onTutorial === 'function') onTutorial(); };
    }
    get('.remove-ads-btn').onclick = () => window.pochaAuth?.purchaseRemoveAds();
    get('.lobby-switch-account-btn').onclick = () => {
      dialog.close();
      window.pochaAuth?.openLogin(() => {
        if (typeof onSwitch === 'function') onSwitch({ id: window.ranking.playerId() });
      });
    };
    window.pochaAuth?.applyNoAdsUI();
    if (!dialog.open) dialog.showModal();
    if (reset) get('.lobby-scroll').scrollTop = 0;
    renderBoard();
    // Keep the shared board warm without hammering the server on every open.
    if (tab === 'global' && (server.status === 'idle' ||
        (server.status === 'ready' && Date.now() - server.at > 120000))) loadGlobal();
  }
  get('.lobby-tiers').ontoggle = event => {
    if (event.target.open) event.target.scrollIntoView({block:'nearest'});
  };
  window.lobby = {open, close: () => dialog.close()};
})();
