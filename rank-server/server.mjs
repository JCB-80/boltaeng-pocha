// 볼탱이 포차 national ranking API — a dependency-free Node server.
//
//   GET  /api/v1/pocha/health
//   GET  /api/v1/pocha/rankings?limit=20&playerId=...
//   POST /api/v1/pocha/rankings   {playerId,nickname,provider,score,bestStage,tierId}
//
// Scores are stored in one JSON file (best score per player wins) and served
// under CORS so the Capacitor/web build can call it from any origin. Put it
// behind Caddy at https://programs.hamankorea.me/pocha (see README.md).
//
//   PORT=8091 DATA_FILE=/srv/pocha/rankings.json node rank-server/server.mjs
import { createServer } from 'node:http';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const PATH = '/api/v1/pocha/rankings';
const HEALTH = '/api/v1/pocha/health';
const MAX_BODY = 8 * 1024;
const MAX_ITEMS = 50;
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type,Accept',
  'Access-Control-Max-Age': '86400',
};

const int = (value, min, max, fallback) => {
  const n = Math.floor(Number(value));
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
};

// Same rule the game uses for chef names (rank.js validName): 1–12 letters,
// numbers, spaces, dash or underscore, at least one letter/number.
export function cleanNickname(raw) {
  if (typeof raw !== 'string') return null;
  const name = raw.normalize('NFKC').replace(/^ +| +$/g, '').replace(/ +/g, ' ');
  if (!/^[\p{L}\p{N}_ -]{1,12}$/u.test(name)) return null;
  if (!/[\p{L}\p{N}]/u.test(name)) return null;
  if (/\p{Default_Ignorable_Code_Point}/u.test(name)) return null;
  return name;
}

function json(res, status, data) {
  res.writeHead(status, {...CORS, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store'});
  res.end(JSON.stringify(data));
}

async function readBody(req) {
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY) {
      const error = new Error('body_too_large');
      error.status = 413;
      throw error;
    }
    chunks.push(chunk);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
  } catch {
    const error = new Error('bad_json');
    error.status = 400;
    throw error;
  }
}

export function createRankStore(file) {
  const dataFile = resolve(file);
  let state = null;
  let writing = Promise.resolve();

  async function load() {
    if (state) return state;
    try {
      const raw = await readFile(dataFile, 'utf8');
      const parsed = JSON.parse(raw);
      state = {
        updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : '',
        players: parsed.players && typeof parsed.players === 'object' ? parsed.players : {},
      };
    } catch {
      state = {updatedAt: '', players: {}};
    }
    return state;
  }

  async function save() {
    const snapshot = JSON.stringify(state);
    writing = writing.then(async () => {
      await mkdir(dirname(dataFile), {recursive: true});
      const temp = dataFile + '.' + process.pid + '.tmp';
      await writeFile(temp, snapshot, 'utf8');
      await rename(temp, dataFile);
    }).catch(() => {});
    return writing;
  }

  return {load, save, dataFile};
}

export function createRankServer({dataFile, rateLimit = 120} = {}) {
  const store = createRankStore(
    dataFile || process.env.DATA_FILE || resolve(dirname(fileURLToPath(import.meta.url)), 'data', 'rankings.json'));
  const buckets = new Map();

  function allow(ip) {
    const now = Date.now();
    const bucket = buckets.get(ip) || {count: 0, reset: now + 60000};
    if (now > bucket.reset) {
      bucket.count = 0;
      bucket.reset = now + 60000;
    }
    bucket.count++;
    buckets.set(ip, bucket);
    return bucket.count <= rateLimit;
  }

  function board(limit, playerId) {
    const all = Object.values(storeState.players)
      .filter(row => row && typeof row.nickname === 'string' && Number.isFinite(Number(row.score)))
      .sort((a, b) => Number(b.score) - Number(a.score) || String(a.updatedAt).localeCompare(String(b.updatedAt)));
    const items = all.slice(0, limit).map((row, i) => ({
      rank: i + 1,
      nickname: row.nickname,
      score: Number(row.score),
      bestStage: Number(row.bestStage) || 1,
      tierId: Number(row.tierId) || 0,
      updatedAt: row.updatedAt || '',
    }));
    const me = playerId && storeState.players[playerId]
      ? {
        rank: all.findIndex(row => row.playerId === playerId) + 1 || null,
        nickname: storeState.players[playerId].nickname,
        score: Number(storeState.players[playerId].score) || 0,
      }
      : null;
    return {items, total: all.length, me};
  }

  let storeState = {updatedAt: '', players: {}};

  const server = createServer(async (req, res) => {
    const ip = req.socket.remoteAddress || 'unknown';
    const url = new URL(req.url || '/', 'http://localhost');
    const method = req.method || 'GET';

    if (method === 'OPTIONS') {
      res.writeHead(204, CORS);
      res.end();
      return;
    }
    if (!allow(ip)) {
      json(res, 429, {ok: false, error: 'rate_limited'});
      return;
    }
    if (url.pathname !== PATH && url.pathname !== HEALTH) {
      json(res, 404, {ok: false, error: 'not_found'});
      return;
    }

    storeState = await store.load();

    if (url.pathname === HEALTH && method === 'GET') {
      json(res, 200, {
        ok: true,
        service: 'pocha-rankings',
        players: Object.keys(storeState.players).length,
        updatedAt: storeState.updatedAt,
      });
      return;
    }

    if (url.pathname === PATH && method === 'GET') {
      const limit = int(url.searchParams.get('limit'), 1, MAX_ITEMS, 20);
      const playerId = String(url.searchParams.get('playerId') || '').slice(0, 64);
      const data = board(limit, playerId);
      json(res, 200, {ok: true, scope: 'global', limit, ...data, updatedAt: storeState.updatedAt});
      return;
    }

    if (url.pathname === PATH && method === 'POST') {
      let body;
      try {
        body = await readBody(req);
      } catch (error) {
        json(res, error.status || 400, {ok: false, error: error.message});
        return;
      }
      const playerId = String(body.playerId || '').trim().slice(0, 64);
      const nickname = cleanNickname(body.nickname);
      const score = int(body.score, 0, 9999999, null);
      if (!playerId || !/^[\p{L}\p{N}_.:-]{1,64}$/u.test(playerId)) {
        json(res, 400, {ok: false, error: 'playerId_invalid'});
        return;
      }
      if (!nickname) {
        json(res, 400, {ok: false, error: 'nickname_invalid'});
        return;
      }
      if (score === null || score <= 0) {
        json(res, 400, {ok: false, error: 'score_invalid'});
        return;
      }
      const now = new Date().toISOString();
      const prev = storeState.players[playerId];
      const best = Math.max(Number(prev?.score) || 0, score);
      storeState.players[playerId] = {
        playerId,
        nickname,
        provider: String(body.provider || 'guest').slice(0, 16),
        score: best,
        bestStage: Math.max(Number(prev?.bestStage) || 1, int(body.bestStage, 1, 999, 1)),
        tierId: Math.max(Number(prev?.tierId) || 0, int(body.tierId, 0, 5, 0)),
        updatedAt: score >= best ? now : (prev?.updatedAt || now),
      };
      if (score >= best) storeState.updatedAt = now;
      await store.save();
      const rank = board(MAX_ITEMS, playerId);
      json(res, 200, {
        ok: true,
        best: best === score,
        score: best,
        rank: rank.me ? rank.me.rank : null,
        total: rank.total,
      });
      return;
    }

    json(res, 405, {ok: false, error: 'method_not_allowed'});
  });

  server.on('clientError', (error, socket) => {
    try { socket.end('HTTP/1.1 400 Bad Request\r\n\r\n'); } catch {}
  });

  return {
    server,
    store,
    listen(port = 0, host = '127.0.0.1') {
      return new Promise((done, fail) => {
        server.once('error', fail);
        server.listen(port, host, () => {
          server.off('error', fail);
          done(server.address());
        });
      });
    },
    close() {
      return new Promise(done => server.close(() => done()));
    },
  };
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const port = int(process.env.PORT, 1, 65535, 8091);
  const host = process.env.HOST || '127.0.0.1';
  const rank = createRankServer({dataFile: process.env.DATA_FILE});
  rank.listen(port, host).then(() => {
    console.log(`pocha rankings on http://${host}:${port}${PATH} (data: ${rank.store.dataFile})`);
  }).catch(error => {
    console.error('failed to start:', error.message);
    process.exit(1);
  });
}
