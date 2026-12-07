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
      </section>
      <p class="lobby-warning" role="status" hidden></p>
      <section class="lobby-board">
        <div class="lobby-heading"><h2></h2><span></span></div>
        <p class="lobby-empty"></p>
        <ol class="lobby-rows"></ol>
        <details class="lobby-tiers">
          <summary></summary>
          <ol></ol>
        </details>
      </section>
    </div>
    <div class="lobby-actions">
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
  let player;

  function open(board, lang, hasRun, onPlay, onSwitch, onLanguage) {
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
    text('.lobby-rank-label', t('내 순위', 'My rank', '自分の順位'));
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
    text('.lobby-heading span', t('서버 연결 확인 중...', 'Checking server...', 'サーバー確認中...'));
    text('.lobby-empty', t('첫 접시를 서빙하면 순위에 올라요.', 'Serve a dish to join the ranking.', '最初の一皿を提供すると順位が付きます。'));
    get('.lobby-empty').hidden = rows.length > 0;
    const list = get('.lobby-rows');
    const renderRows = (displayRows, myServerRank) => {
      get('.lobby-empty').hidden = displayRows.length > 0;
      list.replaceChildren();
      for (const row of displayRows) {
        const entry = document.createElement('li');
        entry.innerHTML = '<span></span><b></b><strong></strong><small></small>';
        entry.children[0].textContent = rank(row.rank);
        entry.children[1].textContent = row.isServer ? row.name : name(row);
        entry.children[2].textContent = money(row.total);
        entry.children[3].textContent = tiers[row.tier || 0].name[lang];
        if ((row.isServer && myServerRank && row.playerId === myServerRank.playerId) || (!row.isServer && row.id === me.id)) {
          entry.setAttribute('aria-current', 'true');
        }
        list.append(entry);
      }
      if (myServerRank) {
        text('.lobby-rank', rank(myServerRank.rank));
      }
    };
    renderRows(rows, null);

    if (window.pochaOnline && typeof window.pochaOnline.syncAndFetch === 'function') {
      window.pochaOnline.syncAndFetch(me, lang).then(online => {
        if (!dialog.open) return;
        if (online.status === 'verified') {
          text('.lobby-heading span', t('🛡️ 정품 인증 · 실시간 서버 순위', '🛡️ Verified · Live server rank', '🛡️ 正規認証 · サーバー順位'));
          if (online.serverRows.length > 0) {
            renderRows(online.serverRows.map(r => ({ ...r, isServer: true })), online.serverMyRank);
          }
        } else if (online.status === 'blocked') {
          text('.lobby-heading span', t('🚫 복제/변조 앱 서버 차단', '🚫 Cloned app blocked', '🚫 複製アプリ遮断'));
          get('.lobby-warning').hidden = false;
          text('.lobby-warning', online.blockReason || t('복제되거나 변조된 앱에서는 서버에 참여할 수 없습니다.', 'Cloned or tampered apps cannot join the server.', '複製・改ざんされたアプリではサーバーに参加できません。'));
        } else {
          text('.lobby-heading span', t('오프라인 · 이 기기 기준', 'Offline · This device only', 'オフライン · この端末内'));
        }
      });
    }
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
    if (!dialog.open) dialog.showModal();
    if (reset) get('.lobby-scroll').scrollTop = 0;
  }
  get('.lobby-tiers').ontoggle = event => {
    if (event.target.open) event.target.scrollIntoView({block:'nearest'});
  };
  window.lobby = {open, close: () => dialog.close()};
})();
