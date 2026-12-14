(() => {
  'use strict';
  const prefix = 'pocha-guest-cue-v1:rank:';
  const playerKey = prefix + 'current';
  const profileKey = prefix + 'profile:';
  const saleKey = prefix + 'sale:';
  const defaultId = 'default';
  // Thresholds are a cumulative business, not one good night: the old ladder
  // (달인 at ₩150,000) promoted three tiers after a single 3-minute shift.
  const tiers = [
    {name: ['하수', 'Beginner', '初心者'], min: 0},
    {name: ['중수', 'Cook', '中級者'], min: 50000},
    {name: ['고수', 'Expert', '上級者'], min: 250000},
    {name: ['달인', 'Master', '達人'], min: 750000},
    {name: ['수석 셰프', 'Head Chef', '料理長'], min: 1500000},
    {name: ['마스터 셰프', 'Master Chef', 'マスターシェフ'], min: 3000000}
  ];

  function validName(raw) {
    if (typeof raw !== 'string') return null;
    const name = raw.normalize('NFKC').replace(/^ +| +$/g, '').replace(/ +/g, ' ');
    if (!/^[\p{L}\p{N}_ -]{1,12}$/u.test(name) || !/[\p{L}\p{N}]/u.test(name) ||
        /\p{Default_Ignorable_Code_Point}/u.test(name)) return null;
    return name;
  }
  const nameId = name => 'name:' + name.toLowerCase();
  const validSale = id => typeof id === 'string' && id.length > 0 && id.length <= 200 &&
    !/[\s\p{Cc}\p{Cf}]/u.test(id);
  const validAmount = value => Number.isSafeInteger(value) && value > 0;

  let storageOK = true;
  let current = defaultId;
  let names = new Map([[defaultId, '']]);
  let sales = new Set();
  let totals = new Map();

  // Each sale owns one storage record. Different tabs never overwrite a shared
  // total, and replaying a saved sale uses the same key after a reload.
  function load() {
    const nextNames = new Map([[defaultId, '']]);
    const nextSales = new Set();
    const nextTotals = new Map();
    for (const key of Object.keys(localStorage)) {
      if (key.startsWith(profileKey)) {
        const raw = localStorage.getItem(key);
        const keyId = key.slice(profileKey.length);
        if (raw && raw.startsWith('{')) {
          try {
            const obj = JSON.parse(raw);
            const name = validName(obj.name);
            if (name && keyId) nextNames.set(keyId, name);
          } catch {}
        } else {
          const name = validName(raw);
          if (name && key === profileKey + nameId(name)) nextNames.set(nameId(name), name);
        }
      } else if (key.startsWith(saleKey)) {
        const id = key.slice(saleKey.length);
        if (!validSale(id)) continue;
        const raw = localStorage.getItem(key);
        let entry;
        try { entry = JSON.parse(raw); } catch { continue; }
        if (!entry || typeof entry.owner !== 'string' || !validAmount(entry.amount)) continue;
        const total = (nextTotals.get(entry.owner) || 0) + entry.amount;
        if (!Number.isSafeInteger(total)) continue;
        nextSales.add(id);
        nextTotals.set(entry.owner, total);
      }
    }
    names = nextNames;
    sales = nextSales;
    totals = nextTotals;
    if (!names.has(current)) current = defaultId;
  }

  // Keep selection per tab. If storage fails, retain this page's last good
  // snapshot and subsequent sales in memory until it is closed or reloaded.
  try {
    load();
    const selected = sessionStorage.getItem(playerKey);
    if (names.has(selected)) current = selected;
  } catch { storageOK = false; }
  window.addEventListener('storage', event => {
    if (!storageOK || (event.key && !event.key.startsWith(prefix))) return;
    try { load(); } catch { storageOK = false; }
  });

  function switchPlayer(option) {
    if (!option || typeof option !== 'object' || ('id' in option) === ('name' in option)) return false;
    let id = option.id;
    if ('name' in option) {
      const name = validName(option.name);
      if (!name) return false;
      id = nameId(name);
      if (names.has(id)) return false;
      if (storageOK) {
        try {
          if (localStorage.getItem(profileKey + id) !== null) return false;
          localStorage.setItem(profileKey + id, name);
        } catch { storageOK = false; }
      }
      names.set(id, name);
    }
    if (!names.has(id)) return false;
    if (storageOK) {
      try { sessionStorage.setItem(playerKey, id); } catch { storageOK = false; }
    }
    current = id;
    return true;
  }

  function credit(saleId, amount) {
    if (!validSale(saleId) || !validAmount(amount) || sales.has(saleId)) return false;
    const total = (totals.get(current) || 0) + amount;
    if (!Number.isSafeInteger(total)) return false;
    if (storageOK) {
      try {
        if (localStorage.getItem(saleKey + saleId) !== null) return false;
        localStorage.setItem(saleKey + saleId, JSON.stringify({owner: current, amount}));
      } catch { storageOK = false; }
    }
    sales.add(saleId);
    totals.set(current, total);
    return true;
  }

  function board() {
    const profiles = Array.from(names, ([id, name]) => ({id, name}));
    profiles.sort((a, b) => a.name.localeCompare(b.name, 'ko'));
    const rows = profiles.filter(p => totals.has(p.id)).map(p => {
      const total = totals.get(p.id);
      let tier = 0;
      while (tier + 1 < tiers.length && tiers[tier + 1].min <= total) tier++;
      return {...p, total, tier, rank: null};
    });
    rows.sort((a, b) => b.total - a.total);
    rows.forEach((row, i) => {
      const prev = rows[i - 1];
      row.rank = prev && prev.total === row.total ? prev.rank : i + 1;
    });
    const me = rows.find(row => row.id === current) ||
      {id: current, name: names.get(current), total: 0, rank: null, tier: 0};
    return {me, rows, tiers, profiles, storageOK};
  }

  function registerSocialUser(playerId, rawName, provider = 'guest') {
    const cleanId = typeof playerId === 'string' && playerId.trim().length > 0 ? playerId.trim() : defaultId;
    const name = validName(rawName);
    if (!name) return false;
    if (storageOK) {
      try {
        localStorage.setItem(profileKey + cleanId, JSON.stringify({ name, provider }));
        sessionStorage.setItem(playerKey, cleanId);
      } catch { storageOK = false; }
    }
    names.set(cleanId, name);
    current = cleanId;
    return true;
  }

  window.ranking = {board, switchPlayer, registerSocialUser, credit, playerId: () => current, validName};
})();
