// AWS Lambda (Node.js 20.x) — 볼탱이 포차 요리왕 반/학교/전국 실시간 랭킹 API
// DynamoDB 테이블: BoltaengRankings (PK: playerId)
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, GetCommand, PutCommand, ScanCommand } from "@aws-sdk/lib-dynamodb";

const client = new DynamoDBClient({});
const ddb = DynamoDBDocumentClient.from(client);
const TABLE_NAME = process.env.TABLE_NAME || "BoltaengRankings";

const CORS_HEADERS = {
  "Content-Type": "application/json; charset=utf-8",
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

const json = (statusCode, data) => ({
  statusCode,
  headers: CORS_HEADERS,
  body: JSON.stringify(data),
});

export const handler = async (event) => {
  const method = event.requestContext?.http?.method || event.httpMethod || "GET";
  const path = event.rawPath || event.path || "/";

  if (method === "OPTIONS") {
    return { statusCode: 204, headers: CORS_HEADERS, body: "" };
  }

  try {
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
