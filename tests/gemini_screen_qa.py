#!/usr/bin/env python3
"""Two-stage Gemini screen QA for 볼탱이 포차.

Stage 1 looks at each screenshot on its own and lists layout problems.
Stage 2 hands those findings back to the model with the same screenshot and
asks it to confirm or reject each one and to flag anything blocking that stage 1
missed. Only confirmed/blocking issues count in the summary.

Usage:
    GEMINI_API_KEY=... python3 tests/gemini_screen_qa.py shot_dir [more_dirs...]

The API key is read from the environment and never written to the report; the
model name and the produced JSON are safe to keep.
"""

import base64
import glob
import json
import os
import sys
import time
import urllib.error
import urllib.request

MODEL = "gemini-3.1-flash-lite"
URL = f"https://generativelanguage.googleapis.com/v1beta/models/{MODEL}:generateContent"

STAGE1 = """당신은 모바일 게임 UI 품질 검사관입니다. 첨부한 스크린샷은 '볼탱이 포차'라는
한국어/영어/일본어 3분 요리 타이밍 게임의 한 화면입니다.
화면 파일명: {name} (뷰포트 {viewport})

이 게임에는 의도된 연출이 있습니다: 중앙의 큰 "N COMBO / COMBO FEVER!" 배너,
서빙 직후 "PERFECT!/GREAT!" 팝, 재료 버튼의 반짝이, 세로 화면 안내 오버레이.
이들은 겹침 결함이 아닙니다.

다음만 찾아 JSON으로 보고하세요. 추측하지 말고, 이미지에서 실제로 보이는 것만 적으세요.
1. overlap: 요소끼리 겹쳐 글자/그림이 가려짐 (의도된 연출은 제외)
2. clipping: 글자나 그림이 잘리거나 화면/박스 밖으로 넘침
3. alignment: 버튼·텍스트 정렬이 어긋나 보임
4. stray: 불필요하거나 깨진 문구, 맥락에 맞지 않는 텍스트, 번역 누락
5. contrast: 읽기 어려운 색 대비
6. spacing: 너무 붙거나 지나치게 비어 보이는 배치

출력 형식(JSON만):
{{"verdict":"pass" 또는 "fail","issues":[{{"severity":"high|medium|low","type":"overlap|clipping|alignment|stray|contrast|spacing","where":"화면에서의 위치(짧게)","detail":"무엇이 어떻게 잘못됐는지 20자~60자"}}]}}
문제가 없으면 issues를 빈 배열로 두고 verdict는 pass로 하세요. 오탐을 만들지 마세요."""

STAGE2 = """당신은 이 게임의 수석 QA입니다. 같은 스크린샷과 1차 검사 결과를 받았습니다.
화면: {name} (뷰포트 {viewport})
1차 결과: {findings}

할 일:
1. 1차가 찾은 각 이슈를 스크린샷에서 다시 확인해 confirm 또는 reject 하세요.
   의도된 연출(콤보/피버 배너, PERFECT 팝, 반짝이, 세로 화면 안내)은 reject 입니다.
2. 1차가 놓친 'blocking' 문제(플레이를 막거나 글자를 못 읽게 하는 것)만 추가하세요.
   blocking은 이미지에서 직접 확인된 경우에만 적으세요. 잘린 글자·가려진 버튼처럼
   화면에 실제로 보이는 증거가 있어야 하고, 보이지 않는 값(예: 숫자를 추측)은 근거가 아닙니다.
3. 사소한 미관 문제는 blocking이 아닙니다.

출력 형식(JSON만):
{{"confirmed":[{{"severity":"high|medium|low","type":"...","where":"...","detail":"..."}}],
"rejected":[{{"where":"...","reason":"..."}}],
"blocking":[{{"where":"...","detail":"..."}}],
"stage2_verdict":"pass" 또는 "fail"}}
blocking은 플레이를 막는 치명적 문제만 담고, 없으면 빈 배열로 두세요."""


def call(prompt, path, key, retries=3):
    with open(path, "rb") as handle:
        b64 = base64.b64encode(handle.read()).decode()
    body = {
        "contents": [{"parts": [
            {"text": prompt},
            {"inline_data": {"mime_type": "image/png", "data": b64}},
        ]}],
        "generationConfig": {"temperature": 0.1, "responseMimeType": "application/json",
                             "maxOutputTokens": 900},
    }
    last = None
    for attempt in range(retries):
        req = urllib.request.Request(URL, data=json.dumps(body).encode(),
                                     headers={"Content-Type": "application/json",
                                              "x-goog-api-key": key})
        try:
            with urllib.request.urlopen(req, timeout=180) as response:
                data = json.load(response)
            text = data["candidates"][0]["content"]["parts"][0]["text"]
            return json.loads(text)
        except (urllib.error.HTTPError, urllib.error.URLError, TimeoutError, KeyError,
                json.JSONDecodeError) as error:
            last = error
            time.sleep(1.5 * (attempt + 1))
    raise RuntimeError(f"gemini call failed: {last}")


def main():
    roots = sys.argv[1:]
    if not roots:
        print(__doc__)
        return 2
    key = os.environ.get("GEMINI_API_KEY")
    if not key:
        print("GEMINI_API_KEY is not set")
        return 2

    report = {"model": MODEL, "stage1": {}, "stage2": {}, "blocking": [], "summary": {}}
    total = 0
    for root in roots:
        for png in sorted(glob.glob(os.path.join(root, "**", "*.png"), recursive=True)):
            rel = os.path.relpath(png, root)
            name = os.path.splitext(os.path.basename(png))[0]
            viewport = rel.split(os.sep)[-2] if len(rel.split(os.sep)) >= 2 else "?"
            try:
                first = call(STAGE1.format(name=name, viewport=viewport), png, key)
            except RuntimeError as error:
                print(f"ERR stage1 {rel}: {error}")
                continue
            issues = first.get("issues") or []
            report["stage1"][rel] = first
            line = "; ".join(f"[{i.get('severity')}] {i.get('type')}: {i.get('where')} — "
                             f"{i.get('detail')}" for i in issues)
            print(f"stage1 {rel}: {first.get('verdict')} ({len(issues)}) {line[:240]}")
            try:
                second = call(STAGE2.format(
                    name=name, viewport=viewport,
                    findings=json.dumps(first, ensure_ascii=False)), png, key)
            except RuntimeError as error:
                print(f"ERR stage2 {rel}: {error}")
                continue
            report["stage2"][rel] = second
            blocking = second.get("blocking") or []
            for item in blocking:
                report["blocking"].append({"screen": rel, **item})
            print(f"stage2 {rel}: {second.get('stage2_verdict')} "
                  f"confirmed={len(second.get('confirmed') or [])} blocking={len(blocking)}")
            total += 1

    report["summary"] = {
        "screens": total,
        "blocking": len(report["blocking"]),
        "stage2_fail": sum(1 for s in report["stage2"].values() if s.get("stage2_verdict") != "pass"),
    }
    out = os.path.join(roots[0], "gemini_qa.json")
    with open(out, "w", encoding="utf-8") as handle:
        json.dump(report, handle, ensure_ascii=False, indent=1)
    print("\nSUMMARY", json.dumps(report["summary"], ensure_ascii=False))
    print("saved", out)
    return 0 if report["summary"]["blocking"] == 0 else 1


if __name__ == "__main__":
    sys.exit(main())
