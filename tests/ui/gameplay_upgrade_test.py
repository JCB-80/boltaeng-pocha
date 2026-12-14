#!/usr/bin/env python3
"""Screen tests for the six gameplay upgrades.

Covers, in a real Chromium:

* combo banner at 2 / 3 / 5+ (fever), the gold bonus, and the break banner + reset
* the progressive slider curve (speed factor drops, ⚡ chip appears)
* ingredient squash + sparks and layered tap audio voices
* adaptive BGM rate following its target and staying under 1.25x
* the national ranking tab: GET rows, POST of the shift's sales, cache fallback
  when the server is offline, and the local-browser fallback with no cache
* the portrait guard on a touch phone held sideways (and its dismissal)

Run:  python3 tests/ui/gameplay_upgrade_test.py
Deps: pip install playwright && playwright install chromium
      (CHROME_PATH=/path/to/chrome reuses an existing build)
"""

import asyncio
import json
import sys
from pathlib import Path

from playwright.async_api import async_playwright

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from slider_overlap_test import (  # noqa: E402  (path set above)
    ARTIFACTS, BASE, MEASURE, Report, ensure_pan_visible, open_game, serve_static,
)

RANK_HOST = "https://rank.pocha.test"
GLOBAL_ROW = ".lobby-rows li"


async def snap(page):
    return await page.evaluate("() => window.pochaDebug ? window.pochaDebug.snapshot() : null")


async def banner(page):
    return await page.evaluate("""() => {
      const layer = document.getElementById('combo-layer');
      const banner = layer && layer.querySelector('.combo-banner');
      return layer && !layer.hidden && banner
        ? {text: banner.textContent, fever: layer.classList.contains('fever'),
           breaking: banner.classList.contains('breaking'), count: layer.dataset.count}
        : null;
    }""")


async def tap_first_guest_open_order(page):
    """Guest -> recipe -> '외웠어요' -> mix phase (returns the recipe steps).

    Waits out the plating cooldown (1.2s after a serve) and, when the counter is
    empty, the next guest's arrival — the game no longer refills it on serve.
    """
    for _ in range(300):
        state = await snap(page)
        has_guest = await page.evaluate(
            "() => !!document.querySelector('#queue .guest')")
        if state and not state["cooling"] and has_guest:
            break
        await page.wait_for_timeout(30)
    await page.evaluate("() => document.querySelector('#queue .guest').click()")
    await page.wait_for_timeout(320)
    steps = await page.evaluate(
        "() => [...document.querySelectorAll('#recipe li')].map(li => li.dataset.item)")
    await page.evaluate("() => document.getElementById('pan-button').click()")
    await page.wait_for_timeout(320)
    return steps


async def tap_step(page, item):
    await page.evaluate(
        """(item) => {
             const b = [...document.querySelectorAll('#tray .ingredient')]
               .find(x => x.dataset.item === item);
             if (b) b.click();
           }""", item)
    await page.wait_for_timeout(160)


async def wait_good(page, limit=700):
    for _ in range(limit):
        state = await page.evaluate(
            "() => ({phase: document.getElementById('app').dataset.phase,"
            " heat: document.getElementById('app').dataset.heat || null})")
        if state["phase"] != "heat":
            return False
        if state["heat"] == "good":
            return True
        await page.wait_for_timeout(20)
    return False


async def cook_and_serve(page):
    """One full order. Returns (served, banner_text, snapshot)."""
    steps = await tap_first_guest_open_order(page)
    if not steps:
        return False, None, await snap(page)
    for item in steps:
        await tap_step(page, item)
    await page.wait_for_timeout(150)
    if not await wait_good(page):
        return False, None, await snap(page)
    await page.evaluate("() => document.getElementById('pan-button').click()")
    await page.wait_for_timeout(140)
    state = await snap(page)
    text = await banner(page)
    served = state and state["phase"] == "pick" and state["served"] >= 1
    return bool(served), text, state


async def ingredient_juice(page):
    """Tap every recipe step in one quick run and read the tap feedback.

    Ends in the heat phase with the order fully cooked.
    """
    steps = await tap_first_guest_open_order(page)
    if not steps:
        return None
    boxes = await page.evaluate(
        """(items) => items.map(item => {
             const b = [...document.querySelectorAll('#tray .ingredient')]
               .find(x => x.dataset.item === item);
             if (!b) return null;
             const r = b.getBoundingClientRect();
             return {x: r.x + r.width / 2, y: r.y + r.height / 2};
           })""", steps)
    if not all(boxes):
        return None
    await page.screenshot(path=str(ARTIFACTS / "390x844_ingredient_tray.png"))
    for box in boxes:
        await page.mouse.click(box["x"], box["y"])
        await page.wait_for_timeout(28)
    await page.screenshot(path=str(ARTIFACTS / "390x844_ingredient_juice.png"))
    juice = await page.evaluate("""(count) => {
      const button = document.querySelector('#tray .ingredient.pop');
      const snap = window.pochaDebug.snapshot();
      return {
        pop: !!button,
        sparks: document.querySelectorAll('#tray .tap-spark').length,
        voices: snap.sfxVoices,
        taps: snap.sfxTotal,
        peak: snap.sfxPeak,
        steps: count,
      };
    }""", len(steps))
    return juice


async def test_combo_speed_juice_bgm(browser, report):
    label = "390x844"
    page = await browser.new_page(viewport={"width": 390, "height": 844})
    page.on("pageerror", lambda e: report.check(f"{label} pageerror", False, str(e)))
    try:
        await open_game(page)

        # --- ingredient feel on the first order ------------------------------
        juice = await ingredient_juice(page)
        if report.check(f"{label} ingredient tap measured", juice is not None, "ingredient missing"):
            report.check(f"{label} ingredient squash-stretch", juice["pop"], "no .pop class")
            report.check(f"{label} ingredient sparkles", juice["sparks"] > 0, str(juice))
            report.check(f"{label} every tap started its own audio voice",
                         juice["taps"] == juice["steps"] and juice["peak"] >= 1, str(juice))
        # finish that first order
        if not await wait_good(page):
            report.check(f"{label} first order reaches green", False, "needle never hit")
            return
        await page.evaluate("() => document.getElementById('pan-button').click()")
        await page.wait_for_timeout(200)
        first = await snap(page)
        report.check(f"{label} first serve recorded", first and first["served"] == 1, str(first))
        report.check(f"{label} no banner at 1 combo", (await banner(page)) is None, "banner shown at 1")

        # --- combo ladder: 2 -> 5 fever --------------------------------------
        banners = {}
        for want in (2, 3, 4, 5):
            served, text, state = await cook_and_serve(page)
            if not report.check(f"{label} serve #{want}", served, str(state)):
                break
            banners[want] = text
            if want == 2:
                report.check(f"{label} 2 COMBO banner", text and "2 COMBO" in text["text"], str(text))
                report.check(f"{label} combo bonus paid", state["lastComboBonus"] > 0, str(state))
                await page.screenshot(path=str(ARTIFACTS / f"{label}_combo2.png"))
            if want == 3:
                report.check(f"{label} 3 COMBO banner", text and "3 COMBO" in text["text"], str(text))
            if want == 5:
                report.check(f"{label} 5 COMBO FEVER", text and "FEVER" in text["text"] and text["fever"], str(text))
                report.check(f"{label} fever counted", state["fever"] >= 1, str(state))
                await page.screenshot(path=str(ARTIFACTS / f"{label}_fever.png"))

        last = await snap(page)
        report.check(f"{label} streak reached 5", last and last["streak"] >= 5, str(last))
        report.check(f"{label} combo bonus accumulated", last and last["comboBonus"] > 0, str(last))

        # --- speed curve ------------------------------------------------------
        report.check(f"{label} speed factor drops with service",
                     last and last["speedFactor"] < first["speedFactor"] - 0.02,
                     f"{first['speedFactor']} -> {last['speedFactor']}")
        report.check(f"{label} speedup reported", last and last["speedup"] >= 1.03, str(last["speedup"]))

        # chip appears in the heat phase of the next order
        steps = await tap_first_guest_open_order(page)
        for item in steps:
            await tap_step(page, item)
        await page.wait_for_timeout(150)
        if await wait_good(page):
            chip = await page.evaluate("""() => {
              const el = document.getElementById('speed-chip');
              return {hidden: el.hidden, text: el.textContent, tier: el.dataset.tier};
            }""")
            report.check(f"{label} speed chip visible", not chip["hidden"] and "×" in chip["text"], str(chip))
            await ensure_pan_visible(page)
            await page.screenshot(path=str(ARTIFACTS / f"{label}_speed_chip.png"))
        else:
            report.check(f"{label} speed order reaches green", False, "needle never hit")

        # --- BGM target / rate ------------------------------------------------
        bgm = await snap(page)
        report.check(f"{label} BGM target rises", bgm and bgm["bgmTarget"] > 1.0, str(bgm))
        for _ in range(60):  # smoothing needs a few ticks
            await page.wait_for_timeout(50)
            bgm = await snap(page)
            if abs(bgm["bgmRate"] - bgm["bgmTarget"]) <= 0.02:
                break
        report.check(f"{label} BGM rate follows target",
                     bgm and abs(bgm["bgmRate"] - bgm["bgmTarget"]) <= 0.02,
                     f"rate {bgm and bgm['bgmRate']} target {bgm and bgm['bgmTarget']}")
        report.check(f"{label} BGM stays at or under 1.25x", bgm and 1.0 <= bgm["bgmRate"] <= 1.25,
                     str(bgm and bgm["bgmRate"]))

        # --- combo break on a mistimed serve ----------------------------------
        if await wait_good(page):
            # leave the window, then serve: a miss cuts the streak
            for _ in range(400):
                state = await page.evaluate(
                    "() => document.getElementById('app').dataset.heat || null")
                if state != "good":
                    break
                await page.wait_for_timeout(20)
            await page.evaluate("() => document.getElementById('pan-button').click()")
            await page.wait_for_timeout(120)
            after = await snap(page)
            broken = await banner(page)
            report.check(f"{label} mistimed serve resets combo", after and after["streak"] == 0, str(after))
            report.check(f"{label} combo break banner", broken and broken["breaking"], str(broken))
            await page.screenshot(path=str(ARTIFACTS / f"{label}_combo_break.png"))
    finally:
        await page.close()


async def install_rank_mock(page, state):
    async def handler(route):
        request = route.request
        if request.method == "OPTIONS":
            await route.fulfill(status=204, headers={"access-control-allow-origin": "*"})
            return
        if state["fail"]:
            await route.fulfill(status=503, body="{}", headers={"content-type": "application/json"})
            return
        if request.method == "POST":
            try:
                state["posts"].append(json.loads(request.post_data or "{}"))
            except json.JSONDecodeError:
                state["posts"].append({"bad": True})
            await route.fulfill(
                status=200, content_type="application/json",
                body=json.dumps({"ok": True, "best": True, "score": 5000, "rank": 1, "total": 2}))
            return
        state["gets"] += 1
        await route.fulfill(
            status=200, content_type="application/json",
            body=json.dumps({
                "ok": True,
                "items": [
                    {"rank": 1, "nickname": "어묵왕자", "score": 9800, "bestStage": 3, "tierId": 2},
                    {"rank": 2, "nickname": "테스터", "score": 4200, "bestStage": 2, "tierId": 1},
                ],
                "total": 2,
                "me": {"nickname": "테스터", "rank": 2, "score": 4200},
            }))
    await page.route(RANK_HOST + "/**", handler)


async def test_server_ranking(browser, report):
    label = "rank"
    state = {"posts": [], "gets": 0, "fail": False}
    page = await browser.new_page(viewport={"width": 390, "height": 844})
    page.on("pageerror", lambda e: report.check(f"{label} pageerror", False, str(e)))
    try:
        await page.add_init_script(
            "window.POCHA_RANK_CONFIG = {baseUrl: '%s', timeoutMs: 2500};" % RANK_HOST)
        await page.add_init_script(
            "try { localStorage.setItem('pocha-guest-cue-v1:lang', 'ko-KR'); } catch (e) {}")
        await install_rank_mock(page, state)
        await open_game(page)

        served, _, snap1 = await cook_and_serve(page)
        report.check(f"{label} shift has sales", served and snap1["income"] > 0, str(snap1))

        # The lobby syncs the shift's best to the shared board.
        await page.evaluate("() => document.getElementById('to-lobby').click()")
        for _ in range(100):
            if state["posts"]:
                break
            await page.wait_for_timeout(50)
        report.check(f"{label} POST submitted on lobby", len(state["posts"]) == 1, str(state["posts"]))
        if state["posts"]:
            post = state["posts"][0]
            report.check(f"{label} POST nickname", post.get("nickname") == "테스터", str(post))
            report.check(f"{label} POST score", isinstance(post.get("score"), int) and post["score"] > 0, str(post))
            report.check(f"{label} POST playerId", bool(post.get("playerId")), str(post))

        # National tab renders the server rows.
        await page.click('.lobby-tab[data-tab="global"]')
        for _ in range(100):
            if await page.locator(GLOBAL_ROW).count() >= 2:
                break
            await page.wait_for_timeout(50)
        rows = await page.locator(GLOBAL_ROW).all_inner_texts()
        report.check(f"{label} national rows shown", len(rows) == 2, str(rows))
        report.check(f"{label} national row content",
                     any("어묵왕자" in row for row in rows) and any("9,800" in row for row in rows), str(rows))
        note = await page.evaluate("() => document.querySelector('.lobby-server-note').textContent")
        report.check(f"{label} server note", "전국 랭킹" in note and "2" in note, note)
        current = await page.evaluate(
            "() => document.querySelectorAll('.lobby-rows [aria-current]').length")
        report.check(f"{label} my national row highlighted", current == 1, str(current))
        status = await page.evaluate("() => window.pochaRankApi.status()")
        report.check(f"{label} rank status ready", status["state"] == "ready" and status["source"] == "server", str(status))
        await page.screenshot(path=str(ARTIFACTS / f"{label}_national.png"))

        # Server down: cached standings stay, note explains the offline state.
        state["fail"] = True
        await page.click(".lobby-refresh")
        for _ in range(100):
            note_state = await page.evaluate(
                "() => document.querySelector('.lobby-server-note').dataset.state")
            if note_state == "error":
                break
            await page.wait_for_timeout(50)
        rows = await page.locator(GLOBAL_ROW).all_inner_texts()
        note = await page.evaluate("() => document.querySelector('.lobby-server-note').textContent")
        status = await page.evaluate("() => window.pochaRankApi.status()")
        report.check(f"{label} offline keeps cached rows", len(rows) == 2, str(rows))
        report.check(f"{label} offline note", "연결" in note, note)
        report.check(f"{label} offline status", status["state"] == "error" and status["source"] == "cache", str(status))
        await page.screenshot(path=str(ARTIFACTS / f"{label}_offline.png"))

        # No cache at all: fall back to this browser's own board.
        await page.evaluate("() => localStorage.removeItem('pocha-guest-cue-v1:rank:server-cache')")
        await page.click(".lobby-refresh")
        for _ in range(100):
            status = await page.evaluate("() => window.pochaRankApi.status()")
            if status["state"] == "error" and status["source"] == "local":
                break
            await page.wait_for_timeout(50)
        rows = await page.locator(GLOBAL_ROW).all_inner_texts()
        report.check(f"{label} local fallback rows", len(rows) >= 1, str(rows))
        report.check(f"{label} local fallback names", any("테스터" in row for row in rows), str(rows))
    finally:
        await page.close()


async def test_rotate_guard(browser, report):
    label = "rotate"
    context = await browser.new_context(
        viewport={"width": 844, "height": 390}, is_mobile=True, has_touch=True,
        user_agent="Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 "
                   "(KHTML, like Gecko) Chrome/126.0 Mobile Safari/537.36")
    page = await context.new_page()
    page.on("pageerror", lambda e: report.check(f"{label} pageerror", False, str(e)))
    try:
        await page.route(BASE + "**", serve_static)
        await page.goto(BASE + "index.html", wait_until="load")
        await page.wait_for_timeout(700)
        guard = await page.evaluate("""() => {
          const el = document.getElementById('rotate-guard');
          const open = window.pochaRotateGuard ? window.pochaRotateGuard.isOpen() : false;
          const style = getComputedStyle(el);
          return {open, display: style.display, visibility: style.visibility,
                  text: el.querySelector('h2').textContent,
                  touch: navigator.maxTouchPoints,
                  coarse: matchMedia('(pointer: coarse)').matches};
        }""")
        report.check(f"{label} guard shown on touch landscape",
                     guard["open"] and guard["display"] != "none", str(guard))
        report.check(f"{label} guard asks for portrait", "세로" in guard["text"], guard["text"])
        report.check(f"{label} guard blocks the screen", guard["display"] == "grid", guard["display"])
        await page.screenshot(path=str(ARTIFACTS / f"{label}_guard.png"))

        await page.click(".rotate-keep")
        await page.wait_for_timeout(150)
        hidden = await page.evaluate("() => window.pochaRotateGuard.isOpen()")
        report.check(f"{label} continue dismisses guard", hidden is False, str(hidden))

        await page.set_viewport_size({"width": 390, "height": 844})
        await page.wait_for_timeout(300)
        report.check(f"{label} no guard in portrait",
                     await page.evaluate("() => window.pochaRotateGuard.isOpen()") is False, "shown in portrait")

        await page.set_viewport_size({"width": 844, "height": 390})
        await page.wait_for_timeout(300)
        report.check(f"{label} guard returns on next rotation",
                     await page.evaluate("() => window.pochaRotateGuard.isOpen()") is True, "not reshown")
    finally:
        await context.close()

    # A desktop window that happens to be wide keeps plain gameplay.
    plain = await browser.new_page(viewport={"width": 844, "height": 390})
    try:
        await plain.route(BASE + "**", serve_static)
        await plain.goto(BASE + "index.html", wait_until="load")
        await plain.wait_for_timeout(500)
        shown = await plain.evaluate("() => window.pochaRotateGuard.isOpen()")
        report.check(f"{label} no guard on desktop landscape", shown is False, str(shown))
    finally:
        await plain.close()


async def main():
    ARTIFACTS.mkdir(parents=True, exist_ok=True)
    report = Report()
    async with async_playwright() as p:
        for name, fn in (("combo/speed/juice/bgm", test_combo_speed_juice_bgm),
                         ("server ranking", test_server_ranking),
                         ("rotate guard", test_rotate_guard)):
            print(f"== {name}")
            browser = await p.chromium.launch(
                headless=True, args=["--no-sandbox", "--disable-dev-shm-usage"],
                **({"executable_path": __import__("os").environ["CHROME_PATH"]}
                   if __import__("os").environ.get("CHROME_PATH") else {}))
            try:
                await fn(browser, report)
            finally:
                await browser.close()

    print(f"\n{report.checks - len(report.failures)}/{report.checks} checks passed")
    if report.failures:
        print("\nFAILURES")
        for failure in report.failures:
            print(" -", failure)
        return 1
    return 0


if __name__ == "__main__":
    try:
        sys.exit(asyncio.run(main()))
    except Exception:
        import traceback
        traceback.print_exc()
        sys.exit(1)
