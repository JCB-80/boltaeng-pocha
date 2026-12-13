// National ranking API client for 볼탱이 포차.
//
// The game keeps its per-browser ranking in localStorage (rank.js). This module
// adds the shared ranking: POST your best shift, GET the top chefs, and fall
// back to the last cached server answer (or the local board) when the network
// is down, so the ranking tab never dead-ends.
//
// Endpoint contract (also implemented in rank-server/server.mjs and
// aws-rank-server/index.mjs):
//   GET  {base}/api/v1/pocha/rankings?limit=20&playerId=...
//        -> {ok, items:[{rank,nickname,score,bestStage,tierId,updatedAt}], total, updatedAt, me}
//   POST {base}/api/v1/pocha/rankings
//        {playerId, nickname, provider, score, bestStage, tierId}
//        -> {ok, best, score, rank, total}
//
// Configure the base URL once with `window.POCHA_RANK_CONFIG = {baseUrl}` before
// this script runs (meta tag `pocha-rank-api` is the fallback for web builds).
(() => {
  'use strict';
  const PREFIX = 'pocha-guest-cue-v1:rank:';
  const CACHE_KEY = PREFIX + 'server-cache';
  const PENDING_KEY = PREFIX + 'server-pending';
  const DEFAULT_BASE = 'https://programs.hamankorea.me/pocha';
  const MAX_ITEMS = 50;
  const MAX_PENDING = 10;

  const cfg = (window.POCHA_RANK_CONFIG && typeof window.POCHA_RANK_CONFIG === 'object')
    ? window.POCHA_RANK_CONFIG
    : {};
  const meta = document.querySelector('meta[name="pocha-rank-api"]');
  const configured = typeof cfg.baseUrl === 'string' && cfg.baseUrl.trim()
    ? cfg.baseUrl.trim()
    : (meta && meta.content ? meta.content.trim() : DEFAULT_BASE);

  let base = '';
  try {
    const url = new URL(configured);
    if (url.protocol === 'https:' || url.protocol === 'http:') base = url.href.replace(/\/+$/, '');
  } catch { /* A broken override leaves the game on local scores only. */ }
  const endpoint = base ? base + '/api/v1/pocha/rankings' : null;
  const timeoutMs = Math.min(15000, Math.max(1500, Number(cfg.timeoutMs) || 4500));

  const status = {state: 'idle', source: 'local', at: 0, error: null};

  const int = (value, min, max, fallback) => {
    const n = Math.floor(Number(value));
    if (!Number.isFinite(n)) return fallback;
    return Math.min(max, Math.max(min, n));
  };
  const cleanName = raw => {
    if (window.ranking && typeof window.ranking.validName === 'function') {
      const name = window.ranking.validName(raw);
      if (name) return name;
    }
    if (typeof raw !== 'string') return null;
    const name = raw.normalize('NFKC').replace(/^ +| +$/g, '').replace(/ +/g, ' ');
    if (!/^[\p{L}\p{N}_ -]{1,12}$/u.test(name) || !/[\p{L}\p{N}]/u.test(name)) return null;
    return name;
  };
  const playerId = () => {
    try {
      if (window.ranking && typeof window.ranking.playerId === 'function') return String(window.ranking.playerId());
    } catch {}
    return 'default';
  };

  function readJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      return JSON.parse(raw);
    } catch { return fallback; }
  }
  function writeJSON(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
  }

  function safeItems(raw) {
    if (!Array.isArray(raw)) return [];
    const out = [];
    for (const item of raw.slice(0, MAX_ITEMS)) {
      if (!item || typeof item !== 'object') continue;
      const nickname = cleanName(item.nickname);
      const score = int(item.score, 0, 9999999, null);
      if (!nickname || score === null) continue;
      out.push({
        nickname,
        score,
        bestStage: int(item.bestStage, 1, 999, 1),
        tierId: int(item.tierId ?? item.tier, 0, 5, 0),
        updatedAt: typeof item.updatedAt === 'string' ? item.updatedAt.slice(0, 40) : '',
      });
    }
    out.sort((a, b) => b.score - a.score);
    out.forEach((row, i) => { row.rank = i + 1; });
    return out;
  }

  function readCache() {
    const cached = readJSON(CACHE_KEY, null);
    if (!cached || !Array.isArray(cached.items)) return null;
    return {items: safeItems(cached.items), at: Number(cached.at) || 0, total: Number(cached.total) || 0};
  }

  async function request(url, options = {}) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, {
        cache: 'no-store',
        credentials: 'omit',
        ...options,
        signal: controller.signal,
        headers: {'Accept': 'application/json', ...(options.headers || {})},
      });
      if (!res.ok) {
        const error = new Error('HTTP ' + res.status);
        error.status = res.status;
        throw error;
      }
      return await res.json();
    } finally {
      clearTimeout(timer);
    }
  }

  function cachedAnswer(error) {
    const cache = readCache();
    status.state = 'error';
    status.source = cache ? 'cache' : 'local';
    status.error = String(error && error.message || error || 'unavailable').slice(0, 120);
    status.at = cache ? cache.at : 0;
    return {
      ok: false,
      source: status.source,
      items: cache ? cache.items : [],
      total: cache ? cache.total : 0,
      at: status.at,
      me: null,
      error: status.error,
    };
  }

  async function fetchLeaderboard(options = {}) {
    if (!endpoint) return cachedAnswer('no_endpoint');
    const limit = int(options.limit, 1, MAX_ITEMS, 20);
    const url = endpoint + '?limit=' + limit + '&playerId=' + encodeURIComponent(playerId());
    status.state = 'loading';
    if (navigator.onLine === false) return cachedAnswer('offline');
    try {
      const data = await request(url);
      if (!data || data.ok === false) throw new Error('bad_response');
      const items = safeItems(data.items);
      const out = {
        ok: true,
        source: 'server',
        items,
        total: int(data.total, 0, 999999, items.length),
        at: Date.now(),
        me: data.me && cleanName(data.me.nickname)
          ? {rank: int(data.me.rank, 1, 999999, null), score: int(data.me.score, 0, 9999999, 0)}
          : null,
        error: null,
      };
      writeJSON(CACHE_KEY, {at: out.at, total: out.total, items});
      status.state = 'ready';
      status.source = 'server';
      status.at = out.at;
      status.error = null;
      return out;
    } catch (error) {
      return cachedAnswer(error);
    }
  }

  function sanitizeEntry(entry) {
    if (!entry || typeof entry !== 'object') return null;
    const nickname = cleanName(entry.nickname);
    const id = typeof entry.playerId === 'string' ? entry.playerId.trim().slice(0, 64) : '';
    const score = int(entry.score, 0, 9999999, null);
    if (!nickname || !id || score === null || score <= 0) return null;
    return {
      playerId: id,
      nickname,
      provider: String(entry.provider || 'guest').slice(0, 16),
      score,
      bestStage: int(entry.bestStage, 1, 999, 1),
      tierId: int(entry.tierId, 0, 5, 0),
    };
  }

  function queue(entry) {
    const rows = readJSON(PENDING_KEY, []);
    const list = Array.isArray(rows) ? rows.filter(row => row && row.playerId && row.nickname) : [];
    const same = list.findIndex(row => row.playerId === entry.playerId);
    if (same >= 0) {
      if (Number(list[same].score) >= entry.score) return;
      list.splice(same, 1);
    }
    list.push(entry);
    writeJSON(PENDING_KEY, list.slice(-MAX_PENDING));
  }

  async function post(entry) {
    return request(endpoint, {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify(entry),
    });
  }

  async function submitScore(entry) {
    const payload = sanitizeEntry(entry);
    if (!payload) return {ok: false, error: 'invalid'};
    if (!endpoint) return {ok: false, error: 'no_endpoint'};
    if (navigator.onLine === false) {
      queue(payload);
      return {ok: false, queued: true, error: 'offline'};
    }
    try {
      const data = await post(payload);
      if (!data || data.ok === false) throw new Error('bad_response');
      return {
        ok: true,
        source: 'server',
        best: data.best !== false,
        score: int(data.score, 0, 9999999, payload.score),
        rank: int(data.rank, 1, 999999, null),
        total: int(data.total, 0, 999999, null),
      };
    } catch (error) {
      if (!error || !error.status || error.status >= 500) queue(payload);
      return {ok: false, queued: !error || !error.status || error.status >= 500, error: String(error.message || error)};
    }
  }

  let flushing = false;
  async function flushPending() {
    if (flushing || !endpoint || navigator.onLine === false) return 0;
    flushing = true;
    let sent = 0;
    try {
      const rows = readJSON(PENDING_KEY, []);
      const list = Array.isArray(rows) ? rows.filter(row => row && row.playerId && row.nickname) : [];
      const keep = [];
      for (const entry of list) {
        try {
          const data = await post(entry);
          if (data && data.ok !== false) sent++;
          else keep.push(entry);
        } catch (error) {
          keep.push(entry);
          if (!error || !error.status || error.status >= 500) break;
        }
      }
      writeJSON(PENDING_KEY, keep.slice(-MAX_PENDING));
    } finally {
      flushing = false;
    }
    return sent;
  }

  window.addEventListener('online', () => { flushPending(); });
  setTimeout(() => { flushPending(); }, 1200);

  window.pochaRankApi = {
    fetchLeaderboard,
    submitScore,
    flushPending,
    status: () => ({...status, base, endpoint, pending: readJSON(PENDING_KEY, []).length || 0}),
    playerId,
    endpoint,
  };
})();
