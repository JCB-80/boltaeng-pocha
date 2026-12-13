// Run: node --test rank-server/test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRankServer, cleanNickname } from './server.mjs';

async function withServer(fn, options = {}) {
  const dir = await mkdtemp(join(tmpdir(), 'pocha-rank-'));
  const dataFile = join(dir, 'rankings.json');
  const rank = createRankServer({dataFile, ...options});
  const address = await rank.listen(0);
  const base = `http://127.0.0.1:${address.port}/api/v1/pocha`;
  try {
    await fn({base, dataFile, rank});
  } finally {
    await rank.close();
  }
}

const post = (base, body) => fetch(`${base}/rankings`, {
  method: 'POST',
  headers: {'Content-Type': 'application/json'},
  body: JSON.stringify(body),
});

test('nickname rule matches the game', () => {
  assert.equal(cleanNickname('  철판   불꽃 '), '철판 불꽃');
  assert.equal(cleanNickname('볼탱이셰프12'), '볼탱이셰프12');
  assert.equal(cleanNickname(''), null);
  assert.equal(cleanNickname('   '), null);
  assert.equal(cleanNickname('a'.repeat(13)), null);
  assert.equal(cleanNickname('😀'), null);
  assert.equal(cleanNickname(42), null);
});

test('health and preflight answer without a board', async () => {
  await withServer(async ({base}) => {
    const health = await fetch(base + '/health');
    assert.equal(health.status, 200);
    const body = await health.json();
    assert.equal(body.ok, true);
    assert.equal(body.players, 0);

    const preflight = await fetch(base + '/rankings', {method: 'OPTIONS'});
    assert.equal(preflight.status, 204);
    assert.equal(preflight.headers.get('access-control-allow-origin'), '*');
    assert.match(preflight.headers.get('access-control-allow-methods'), /POST/);
  });
});

test('best score per player wins and the board is ordered', async () => {
  await withServer(async ({base, dataFile}) => {
    const one = await (await post(base, {playerId: 'g_aaa', nickname: '철판불꽃', score: 1200, bestStage: 2, tierId: 1})).json();
    assert.equal(one.ok, true);
    assert.equal(one.rank, 1);

    await post(base, {playerId: 'g_bbb', nickname: '어묵왕자', score: 3400, bestStage: 3, tierId: 2});
    const lower = await (await post(base, {playerId: 'g_aaa', nickname: '철판불꽃', score: 900, bestStage: 1})).json();
    assert.equal(lower.best, false);
    assert.equal(lower.score, 1200, 'a lower replay must not overwrite the best');

    const higher = await (await post(base, {playerId: 'g_aaa', nickname: '철판불꽃', score: 5000, bestStage: 4, tierId: 3})).json();
    assert.equal(higher.best, true);
    assert.equal(higher.score, 5000);

    const board = await (await fetch(base + '/rankings?limit=10&playerId=g_aaa')).json();
    assert.equal(board.ok, true);
    assert.equal(board.total, 2);
    assert.deepEqual(board.items.map(row => row.nickname), ['철판불꽃', '어묵왕자']);
    assert.deepEqual(board.items.map(row => row.rank), [1, 2]);
    assert.equal(board.items[0].score, 5000);
    assert.equal(board.items[0].tierId, 3);
    assert.equal(board.me.rank, 1);
    assert.equal(board.me.score, 5000);

    const limited = await (await fetch(base + '/rankings?limit=1')).json();
    assert.equal(limited.items.length, 1);
    assert.equal(limited.limit, 1);
    assert.equal(limited.total, 2);

    const stored = JSON.parse(await readFile(dataFile, 'utf8'));
    assert.equal(stored.players.g_aaa.score, 5000);
    assert.ok(stored.updatedAt);
  });
});

test('invalid submissions are rejected', async () => {
  await withServer(async ({base}) => {
    const cases = [
      [{playerId: 'g_x', nickname: '', score: 100}, 'nickname_invalid'],
      [{playerId: 'g_x', nickname: '<script>', score: 100}, 'nickname_invalid'],
      [{playerId: 'g_x', nickname: '요리사', score: 0}, 'score_invalid'],
      [{playerId: 'g_x', nickname: '요리사', score: 'abc'}, 'score_invalid'],
      [{playerId: '', nickname: '요리사', score: 100}, 'playerId_invalid'],
      [{playerId: 'a b', nickname: '요리사', score: 100}, 'playerId_invalid'],
    ];
    for (const [body, error] of cases) {
      const res = await post(base, body);
      assert.equal(res.status, 400, JSON.stringify(body));
      assert.equal((await res.json()).error, error);
    }
    const board = await (await fetch(base + '/rankings')).json();
    assert.equal(board.total, 0);
  });
});

test('scores are clamped and oversized bodies rejected', async () => {
  await withServer(async ({base}) => {
    const clamped = await (await post(base, {playerId: 'g_big', nickname: '대식가', score: 999999999})).json();
    assert.equal(clamped.score, 9999999);
    const stage = await (await fetch(base + '/rankings?playerId=g_big')).json();
    assert.equal(stage.items[0].bestStage, 1);

    const res = await fetch(base + '/rankings', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({playerId: 'g_big', nickname: '대식가', score: 1, pad: 'x'.repeat(9000)}),
    });
    assert.equal(res.status, 413);
  });
});

test('rate limit and unknown routes', async () => {
  await withServer(async ({base}) => {
    assert.equal((await fetch(base + '/nope')).status, 404);
    const statuses = [];
    for (let i = 0; i < 5; i++) statuses.push((await fetch(base + '/health')).status);
    assert.ok(statuses.includes(429), statuses.join(','));
  }, {rateLimit: 3});
});
