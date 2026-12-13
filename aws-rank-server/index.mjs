// AWS Lambda (Node.js 20.x) — 볼탱이 포차 랭킹 API
// DynamoDB 테이블: BoltaengRankings (PK: playerId)
//
// 공용 랭킹(게임 클라이언트 www/rank-api.js가 사용):
//   GET  /api/v1/pocha/rankings?limit=20&playerId=...
//   POST /api/v1/pocha/rankings  {playerId,nickname,provider,score,bestStage,tierId}
// 기존 반/학교/전국 랭킹:
//   POST /rank/submit
//   GET  /rank/leaderboard?scope=class|school|national
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, GetCommand, PutCommand, ScanCommand } from "@aws-sdk/lib-dynamodb";

const client = new DynamoDBClient({});
const ddb = DynamoDBDocumentClient.from(client);
const TABLE_NAME = process.env.TABLE_NAME || "BoltaengRankings";

const CORS_HEADERS = {
  "Content-Type": "application/json; charset=utf-8",
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type,Accept",
  "Access-Control-Max-Age": "86400",
};

const json = (statusCode, data) => ({
  statusCode,
  headers: CORS_HEADERS,
  body: JSON.stringify(data),
});

const int = (value, min, max, fallback) => {
  const n = Math.floor(Number(value));
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
};

// Same chef-name rule as www/rank.js: 1–12 characters with a letter or number.
const cleanNickname = (raw) => {
  if (typeof raw !== "string") return null;
  const name = raw.normalize("NFKC").replace(/^ +| +$/g, "").replace(/ +/g, " ");
  if (!/^[\p{L}\p{N}_ -]{1,12}$/u.test(name)) return null;
  if (!/[\p{L}\p{N}]/u.test(name)) return null;
  if (/\p{Default_Ignorable_Code_Point}/u.test(name)) return null;
  return name;
};

async function scanScores() {
  const scanRes = await ddb.send(new ScanCommand({ TableName: TABLE_NAME, Limit: 1000 }));
  return (scanRes.Items || [])
    .filter((it) => it && typeof it.nickname === "string" && Number.isFinite(Number(it.score)))
    .sort((a, b) => Number(b.score || 0) - Number(a.score || 0) ||
      String(a.updatedAt || "").localeCompare(String(b.updatedAt || "")));
}

function publicRow(it, index) {
  return {
    rank: index + 1,
    nickname: it.nickname,
    score: Number(it.score) || 0,
    bestStage: Number(it.bestStage) || 1,
    tierId: Number(it.tierId) === Number(it.tierId) ? Number(it.tierId) : 0,
    updatedAt: typeof it.updatedAt === "string" ? it.updatedAt : "",
  };
}

export const handler = async (event) => {
  const method = event.requestContext?.http?.method || event.httpMethod || "GET";
  const path = event.rawPath || event.path || "/";

  if (method === "OPTIONS") {
    return { statusCode: 204, headers: CORS_HEADERS, body: "" };
  }

  try {
    // 공용 랭킹 조회: GET /api/v1/pocha/rankings
    if (method === "GET" && path.endsWith("/api/v1/pocha/rankings")) {
      const qs = event.queryStringParameters || {};
      const limit = int(qs.limit, 1, 50, 20);
      const playerId = String(qs.playerId || "").trim().slice(0, 64);
      const all = await scanScores();
      const items = all.slice(0, limit).map(publicRow);
      let me = null;
      if (playerId) {
        const row = all.find((it) => it.playerId === playerId);
        if (row) {
          me = {rank: all.indexOf(row) + 1, nickname: row.nickname, score: Number(row.score) || 0};
        }
      }
      return json(200, {ok: true, scope: "global", limit, items, total: all.length, me});
    }

    // 공용 랭킹 등록: POST /api/v1/pocha/rankings (플레이어별 최고점 유지)
    if (method === "POST" && path.endsWith("/api/v1/pocha/rankings")) {
      const body = JSON.parse(event.body || "{}");
      const playerId = String(body.playerId || "").trim().slice(0, 64);
      const nickname = cleanNickname(body.nickname);
      const score = int(body.score, 0, 9999999, null);
      if (!playerId || !/^[\p{L}\p{N}_.:-]{1,64}$/u.test(playerId)) {
        return json(400, {error: "playerId_invalid"});
      }
      if (!nickname) return json(400, {error: "nickname_invalid"});
      if (score === null || score <= 0) return json(400, {error: "score_invalid"});

      const existing = await ddb.send(new GetCommand({TableName: TABLE_NAME, Key: {playerId}}));
      const prev = existing.Item;
      const best = Math.max(Number(prev?.score) || 0, score);
      const now = new Date().toISOString();
      await ddb.send(new PutCommand({
        TableName: TABLE_NAME,
        Item: {
          playerId,
          nickname,
          authProvider: String(body.provider || "guest").slice(0, 16),
          score: best,
          bestStage: Math.max(Number(prev?.bestStage) || 1, int(body.bestStage, 1, 999, 1)),
          tierId: Math.max(Number(prev?.tierId) || 0, int(body.tierId, 0, 5, 0)),
          updatedAt: now,
        },
      }));
      const all = await scanScores();
      const index = all.findIndex((it) => it.playerId === playerId);
      return json(200, {
        ok: true,
        best: best === score,
        score: best,
        rank: index >= 0 ? index + 1 : null,
        total: all.length,
      });
    }

    // 1. 점수 등록 / 최고 점수 갱신: POST /rank/submit
    if (method === "POST" && path.endsWith("/rank/submit")) {
      const body = JSON.parse(event.body || "{}");
      const playerId = String(body.playerId || "").trim().slice(0, 64);
      const authProvider = String(body.authProvider || "guest").trim().slice(0, 16);
      const nickname = String(body.nickname || "볼탱이셰프").trim().slice(0, 14);
      const school = String(body.school || "볼탱이고등학교").trim().slice(0, 20);
      const className = String(body.className || "1학년 1반").trim().slice(0, 14);
      const score = Math.max(0, Math.min(9999999, Math.floor(Number(body.score || 0))));
      const bestStage = Math.max(1, Math.min(999, Math.floor(Number(body.bestStage || 1))));
      const tierId = String(body.tierId || "intern").slice(0, 16);

      if (!playerId) return json(400, { error: "playerId is required" });

      const existing = await ddb.send(new GetCommand({ TableName: TABLE_NAME, Key: { playerId } }));
      const prev = existing.Item;
      const finalScore = prev ? Math.max(Number(prev.score || 0), score) : score;
      const finalStage = prev ? Math.max(Number(prev.bestStage || 1), bestStage) : bestStage;

      await ddb.send(new PutCommand({
        TableName: TABLE_NAME,
        Item: {
          playerId,
          authProvider,
          nickname,
          school,
          className,
          score: finalScore,
          bestStage: finalStage,
          tierId,
          updatedAt: new Date().toISOString(),
        },
      }));

      return json(200, { ok: true, score: finalScore, bestStage: finalStage });
    }

    // 2. 반 / 학교 / 전국 랭킹 조회: GET /rank/leaderboard?scope=class|school|national&school=...&className=...
    if (method === "GET" && path.endsWith("/rank/leaderboard")) {
      const qs = event.queryStringParameters || {};
      const scope = qs.scope || "class";
      const school = String(qs.school || "").trim();
      const className = String(qs.className || "").trim();

      const scanRes = await ddb.send(new ScanCommand({ TableName: TABLE_NAME, Limit: 500 }));
      const all = scanRes.Items || [];

      if (scope === "national") {
        const bySchool = new Map();
        for (const it of all) {
          const s = it.school || "미지정";
          const cur = bySchool.get(s) || { school: s, score: 0, bestStage: 1, members: 0 };
          cur.score += Number(it.score || 0);
          cur.bestStage = Math.max(cur.bestStage, Number(it.bestStage || 1));
          cur.members += 1;
          bySchool.set(s, cur);
        }
        const items = [...bySchool.values()]
          .sort((a, b) => b.score - a.score)
          .slice(0, 50);
        return json(200, { scope, items });
      }

      let filtered = all;
      if (scope === "class") {
        filtered = all.filter((it) => it.school === school && it.className === className);
      } else if (scope === "school") {
        filtered = all.filter((it) => it.school === school);
      }

      const items = filtered
        .sort((a, b) => Number(b.score || 0) - Number(a.score || 0))
        .slice(0, 50);

      return json(200, { scope, items });
    }

    return json(404, { error: "Not found" });
  } catch (err) {
    return json(500, { error: err.message || "Internal error" });
  }
};
