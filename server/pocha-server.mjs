import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 8787);
const DATA_FILE = path.join(__dirname, 'pocha-leaderboard.json');

const EXPECTED_PACKAGE = 'com.boltaeng.pocha';
const ALLOWED_CERT_SHA256 = new Set([
  // boltaeng-upload.keystore
  '1761A1E0725150751E225F79756657E561FBD022940499A293EC69F356C9093C',
  // radam-upload.jks
  'D0AD5928FBC40DF081F4A6FBC21684AB0B463C4ED3533DC521EAF21A3D94AE72',
]);

if (process.env.EXTRA_CERT_SHA256) {
  for (const s of process.env.EXTRA_CERT_SHA256.split(',')) {
    const clean = s.replace(/:/g, '').trim().toUpperCase();
    if (clean) ALLOWED_CERT_SHA256.add(clean);
  }
}

const nonces = new Map(); // nonce -> expiresAt
const sessions = new Map(); // token -> { packageName, certSha256, issuedAt }
const leaderboard = new Map(); // playerId -> { playerId, name, total, tier, updatedAt }

function loadLeaderboard() {
  try {
    if (!fs.existsSync(DATA_FILE)) return;
    const raw = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
    if (Array.isArray(raw)) {
      for (const row of raw) {
        if (row && typeof row.playerId === 'string') leaderboard.set(row.playerId, row);
      }
    }
  } catch { /* ignore */ }
}

function saveLeaderboard() {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(Array.from(leaderboard.values()), null, 2));
  } catch { /* ignore */ }
}

loadLeaderboard();

function sendJson(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Cache-Control': 'no-store',
  });
  res.end(JSON.stringify(data));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', chunk => {
      raw += chunk;
      if (raw.length > 65536) {
        reject(new Error('BODY_TOO_LARGE'));
        req.destroy();
      }
    });
    req.on('end', () => {
      try { resolve(raw ? JSON.parse(raw) : {}); }
      catch { reject(new Error('INVALID_JSON')); }
    });
    req.on('error', reject);
  });
}

function getAuthSession(req) {
  const auth = req.headers.authorization || '';
  if (!auth.startsWith('Bearer ')) return null;
  const token = auth.slice(7).trim();
  const sess = sessions.get(token);
  if (!sess) return null;
  if (Date.now() - sess.issuedAt > 12 * 3600 * 1000) {
    sessions.delete(token);
    return null;
  }
  return sess;
}

function buildSortedRows(playerId) {
  const rows = Array.from(leaderboard.values()).sort((a, b) => b.total - a.total || a.updatedAt - b.updatedAt);
  let myRank = null;
  rows.forEach((row, idx) => {
    const prev = rows[idx - 1];
    row.rank = prev && prev.total === row.total ? prev.rank : idx + 1;
    if (playerId && row.playerId === playerId) myRank = row;
  });
  return { rows: rows.slice(0, 50), myRank, totalPlayers: rows.length };
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') return sendJson(res, 204, {});
  const url = new URL(req.url || '/', `http://localhost:${PORT}`);

  if (req.method === 'GET' && url.pathname === '/api/pocha/health') {
    return sendJson(res, 200, { ok: true, service: 'boltaeng-pocha-server', players: leaderboard.size });
  }

  if (req.method === 'POST' && url.pathname === '/api/pocha/auth/challenge') {
    const nonce = crypto.randomBytes(16).toString('hex');
    const expiresAt = Date.now() + 60_000;
    nonces.set(nonce, expiresAt);
    return sendJson(res, 200, { ok: true, nonce, expiresAt });
  }

  if (req.method === 'POST' && url.pathname === '/api/pocha/auth/verify') {
    try {
      const body = await readBody(req);
      const { packageName, certSha256, userId, cloned, cloneReason, nonce } = body || {};
      const exp = nonces.get(nonce);
      nonces.delete(nonce);
      if (!exp || Date.now() > exp) {
        return sendJson(res, 403, { ok: false, error: 'INVALID_OR_EXPIRED_NONCE', reason: '인증 세션이 만료되었습니다.' });
      }
      const normSha = String(certSha256 || '').replace(/:/g, '').trim().toUpperCase();
      if (cloned === true) {
        return sendJson(res, 403, { ok: false, error: 'CLONED_APP_BLOCKED', reason: cloneReason || '복제 앱 환경이 감지되어 서버에 참여할 수 없습니다.' });
      }
      if (Number(userId) !== 0) {
        return sendJson(res, 403, { ok: false, error: 'CLONED_USER_PROFILE', reason: `보조/복제 사용자 프로필(userId=${userId})에서는 서버에 참여할 수 없습니다.` });
      }
      if (packageName !== EXPECTED_PACKAGE) {
        return sendJson(res, 403, { ok: false, error: 'PACKAGE_MISMATCH', reason: `허용되지 않은 패키지(${packageName})입니다.` });
      }
      if (!ALLOWED_CERT_SHA256.has(normSha)) {
        return sendJson(res, 403, { ok: false, error: 'SIGNATURE_MISMATCH', reason: '공식 서명 앱이 아니므로 서버에 참여할 수 없습니다.' });
      }
      const sessionToken = crypto.randomBytes(24).toString('hex');
      sessions.set(sessionToken, { packageName, certSha256: normSha, issuedAt: Date.now() });
      return sendJson(res, 200, { ok: true, sessionToken });
    } catch (e) {
      return sendJson(res, 400, { ok: false, error: e.message });
    }
  }

  if (req.method === 'POST' && url.pathname === '/api/pocha/rank/submit') {
    const sess = getAuthSession(req);
    if (!sess) return sendJson(res, 401, { ok: false, error: 'UNAUTHORIZED_OR_CLONED' });
    try {
      const body = await readBody(req);
      const playerId = String(body.playerId || '').trim().slice(0, 64);
      const name = String(body.name || '셰프').trim().slice(0, 20) || '셰프';
      const total = Math.max(0, Math.floor(Number(body.total || 0)));
      const tier = Math.max(0, Math.min(5, Math.floor(Number(body.tier || 0))));
      if (!playerId) return sendJson(res, 400, { ok: false, error: 'MISSING_PLAYER_ID' });

      const existing = leaderboard.get(playerId);
      const bestTotal = existing ? Math.max(existing.total, total) : total;
      const bestTier = existing ? Math.max(existing.tier, tier) : tier;
      leaderboard.set(playerId, {
        playerId,
        name,
        total: bestTotal,
        tier: bestTier,
        updatedAt: Date.now(),
      });
      saveLeaderboard();
      const board = buildSortedRows(playerId);
      return sendJson(res, 200, { ok: true, ...board });
    } catch (e) {
      return sendJson(res, 400, { ok: false, error: e.message });
    }
  }

  if (req.method === 'GET' && url.pathname === '/api/pocha/rank/leaderboard') {
    const sess = getAuthSession(req);
    if (!sess) return sendJson(res, 401, { ok: false, error: 'UNAUTHORIZED_OR_CLONED' });
    const playerId = url.searchParams.get('playerId') || '';
    return sendJson(res, 200, { ok: true, ...buildSortedRows(playerId) });
  }

  sendJson(res, 404, { ok: false, error: 'NOT_FOUND' });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Boltaeng Pocha Server listening on http://0.0.0.0:${PORT}`);
});
