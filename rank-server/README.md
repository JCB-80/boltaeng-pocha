# 볼탱이 포차 전국 랭킹 서버

`www/rank-api.js`가 부르는 공용 랭킹 API입니다. 의존성 없는 Node 20+ HTTP 서버 하나와
JSON 파일 하나로 돌아가고, 게임은 응답이 없으면 마지막으로 받은 기록 → 이 브라우저 기록
순서로 폴백하므로 서버가 꺼져 있어도 랭킹 화면이 비지 않습니다.

## API

| 메서드 | 경로 | 설명 |
| --- | --- | --- |
| GET | `/api/v1/pocha/health` | 상태·참가자 수 |
| GET | `/api/v1/pocha/rankings?limit=20&playerId=...` | 상위 점수 `items`, 전체 인원 `total`, 내 순위 `me` |
| POST | `/api/v1/pocha/rankings` | `{playerId,nickname,provider,score,bestStage,tierId}` 제출, 플레이어별 최고점만 유지 |

- 닉네임은 게임과 같은 규칙(1~12자, 글자·숫자 포함)으로 검증합니다.
- 점수는 0~9,999,999로 제한하고, 응답에는 닉네임·점수·계급만 담습니다(플레이어 ID 비공개).
- 요청 본문 8KB 제한, IP당 분당 120회 제한, CORS `*`(Capacitor/웹 모두에서 호출).
- 저장 형식: `{"updatedAt": "...", "players": {"<playerId>": {...}}}` — 파일 하나를 임시 파일에
  쓴 뒤 rename 하므로 중간에 죽어도 기존 기록이 깨지지 않습니다.

## 실행

```sh
PORT=8091 DATA_FILE=/srv/pocha/data/rankings.json node rank-server/server.mjs
curl -s localhost:8091/api/v1/pocha/health
node --test rank-server/test.mjs        # 6개 테스트
```

## 프로그램스 서버에 붙이기

`programs.hamankorea.me`는 Caddy 뒤에 있습니다. `/pocha` 경로를 이 서버로 넘기면
게임 기본 엔드포인트(`https://programs.hamankorea.me/pocha/api/v1/pocha/rankings`)와
그대로 맞습니다.

```caddyfile
handle_path /pocha/* {
	reverse_proxy 127.0.0.1:8091
}
```

```ini
# /etc/systemd/system/pocha-rank.service
[Unit]
Description=Boltaeng Pocha ranking API
After=network-online.target

[Service]
WorkingDirectory=/srv/pocha
Environment=PORT=8091
Environment=DATA_FILE=/srv/pocha/data/rankings.json
Environment=HOST=127.0.0.1
ExecStart=/usr/bin/node /srv/pocha/server.mjs
Restart=always
User=www-data

[Install]
WantedBy=multi-user.target
```

`/srv/pocha/data/`는 서비스 계정이 쓸 수 있어야 하고, 하루 한 번 파일을 백업하세요.

## 게임 쪽 설정

기본값은 위 프로그램스 서버입니다. 다른 곳에 올릴 때는 `www/index.html`의
`<meta name="pocha-rank-api" content="...">` 또는 스크립트보다 먼저 실행되는
`window.POCHA_RANK_CONFIG = {baseUrl: 'https://...'}`로 바꿉니다.

## AWS Lambda 대안

`aws-rank-server/index.mjs`가 같은 경로(`/api/v1/pocha/rankings`)를 DynamoDB로
처리하도록 확장되어 있습니다. API Gateway 뒤에 배포하면 클라이언트 설정만 바꿔
그대로 쓸 수 있습니다.
