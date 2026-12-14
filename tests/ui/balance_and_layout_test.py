#!/usr/bin/env python3
"""Screen regression test for the 2026-12-14 audit fixes.

Guards, in a real Chromium against www/:

Layout (390x844, 844x390, 1280x720)
  * the settings dialog keeps '계속하기 / 로비 · 순위 / 처음부터' inside the
    viewport and tappable (P1-1: the buttons used to sit below the screen).
  * in landscape the plate on the pan keeps a real height (#food was 0px, so the
    dish was invisible while cooking) (P1-2).

Balance (390x844)
  * a served plate starts a ~1.2s plating cooldown: the next order is refused
    until it ends (P: no more machine-gun serving).
  * guests no longer refill the counter after every serve — only the arrival
    timer adds them.
  * patience is 55s or less from the first guest, and a timing miss costs 8
    satisfaction points.
  * three or more guests waiting drains satisfaction.
  * tier thresholds are the raised ladder (중수 ₩50,000 … 마스터 ₩3,000,000).

The full 3-minute shift (receipt layout, plates-per-shift) is checked by
`POCHA_FULL_SHIFT=1 python3 tests/ui/balance_and_layout_test.py`, which plays a
whole shift and asserts the grouped receipt has no duplicated 매출 row.

Run:  python3 tests/ui/balance_and_layout_test.py
Deps: pip install playwright && playwright install chromium
      (CHROME_PATH=/path/to/chrome reuses an existing build)
"""

import asyncio
import os
import sys
from pathlib import Path

from playwright.async_api import async_playwright

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from slider_overlap_test import (  # noqa: E402  (path set above)
    ARTIFACTS, Report, open_game, serve_static,
)

LAYOUT_VIEWPORTS = [(390, 844), (844, 390), (1280, 720)]
FULL_SHIFT = os.environ.get("POCHA_FULL_SHIFT") == "1"

SETTINGS_BOX = """() => {
  const rect = el => {
    const b = el.getBoundingClientRect();
    const hit = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2);
    const owner = hit && hit.closest ? hit.closest('button') : null;
    return {id: el.id, x: b.x, y: b.y, w: b.width, h: b.height,
            bottom: b.bottom, right: b.right, hit: owner ? owner.id : (hit ? hit.id : null)};
  };
  const dialog = document.getElementById('settings');
  const scroll = document.getElementById('settings-scroll');
  return {
    open: dialog.open,
    vw: window.innerWidth, vh: window.innerHeight,
    dialog: rect(dialog),
    scroll: {sh: scroll.scrollHeight, ch: scroll.clientHeight,
             overflow: getComputedStyle(scroll).overflowY},
    actions: [...document.querySelectorAll('#settings-actions button')].map(rect),
  };
}"""

FOOD_BOX = """() => {
  const f = document.getElementById('food');
  const b = f.getBoundingClientRect();
  const c = f.querySelector('canvas');
  const cb = c ? c.getBoundingClientRect() : null;
  return {phase: document.getElementById('app').dataset.phase, hidden: f.hidden,
          w: b.width, h: b.height, canvas: cb ? {w: cb.width, h: cb.height} : null,
          vh: window.innerHeight};
}"""

SNAP = "() => window.pochaDebug ? window.pochaDebug.snapshot() : null"


async def snap(page):
    return await page.evaluate(SNAP)


async def open_settings(page):
    await page.click("#pause")
    await page.wait_for_timeout(320)
    return await page.evaluate(SETTINGS_BOX)


async def layout_viewport(browser, width, height, report):
    label = f"{width}x{height}"
    page = await browser.new_page(viewport={"width": width, "height": height})
    page.on("pageerror", lambda e: report.check(f"{label} pageerror", False, str(e)))
    try:
        await open_game(page)
        state = await open_settings(page)
        report.check(f"{label} settings dialog open", state["open"], str(state["open"]))
        report.check(f"{label} settings body scrolls on its own",
                     state["scroll"]["overflow"] in ("auto", "scroll"),
                     str(state["scroll"]))
        for button in state["actions"]:
            ok_box = (button["h"] > 0 and button["y"] >= -0.5
                      and button["bottom"] <= state["vh"] + 0.5
                      and 0 <= button["x"] and button["right"] <= state["vw"] + 0.5)
            report.check(f"{label} #{button['id']} inside the screen", ok_box,
                         f"y={button['y']:.0f} bottom={button['bottom']:.0f} "
                         f"vh={state['vh']} h={button['h']:.0f}")
            report.check(f"{label} #{button['id']} tappable", button["hit"] == button["id"],
                         f"elementFromPoint hit {button['hit']}")
        report.check(f"{label} settings content fits without scrolling",
                     state["scroll"]["sh"] <= state["scroll"]["ch"] + 2,
                     f"{state['scroll']['sh']} > {state['scroll']['ch']}")
        await page.screenshot(path=str(ARTIFACTS / f"{label}_fix_settings.png"))

        # --- get a plate onto the pan and read its height ---------------------
        await page.click("#resume")
        await page.wait_for_timeout(200)
        await page.evaluate("() => document.querySelector('#queue .guest').click()")
        await page.wait_for_timeout(350)
        steps = await page.evaluate(
            "() => [...document.querySelectorAll('#recipe li')].map(li => li.dataset.item)")
        await page.evaluate("() => document.getElementById('pan-button').click()")
        await page.wait_for_timeout(300)
        for item in steps:
            await page.evaluate(
                """(item) => {
                     const b = [...document.querySelectorAll('#tray .ingredient')]
                       .find(x => x.dataset.item === item);
                     if (b) b.click();
                   }""", item)
            await page.wait_for_timeout(150)
        await page.wait_for_timeout(250)
        food = await page.evaluate(FOOD_BOX)
        report.check(f"{label} cooking plate has height", food["phase"] == "heat" and food["h"] >= 60,
                     f"phase={food['phase']} food={food['w']:.0f}x{food['h']:.0f}")
        report.check(f"{label} cooking plate painted", bool(food["canvas"]) and food["canvas"]["h"] > 20,
                     str(food["canvas"]))
        await page.evaluate("""() => document.getElementById('pan').scrollIntoView({block: 'center'})""")
        await page.wait_for_timeout(150)
        await page.screenshot(path=str(ARTIFACTS / f"{label}_fix_heat.png"))
    except Exception as error:  # noqa: BLE001 — a crashed viewport is a failure, not a stop
        report.check(f"{label} run", False, f"{type(error).__name__}: {error}")
    finally:
        await page.close()


async def settings_controls(browser, report):
    """The pause dialog still drives every control after the layout change."""
    page = await browser.new_page(viewport={"width": 390, "height": 844}, locale="ko-KR")
    page.on("pageerror", lambda e: report.check("settings pageerror", False, str(e)))
    try:
        await open_game(page)
        await page.click("#pause")
        await page.wait_for_timeout(320)

        sound_before = await page.evaluate(
            "() => document.getElementById('sound').textContent")
        await page.click("#sound")
        await page.wait_for_timeout(200)
        sound_after = await page.evaluate(
            "() => document.getElementById('sound').textContent")
        report.check("sound toggle flips", sound_before != sound_after,
                     f"{sound_before} -> {sound_after}")
        await page.click("#sound")
        await page.wait_for_timeout(150)

        await page.select_option("#language", "en-US")
        await page.wait_for_timeout(250)
        title = await page.evaluate(
            "() => document.getElementById('settings-title').textContent")
        report.check("language switches the dialog", "Boltaeng" in title, title)
        await page.select_option("#language", "ko-KR")
        await page.wait_for_timeout(250)

        await page.select_option("#guest-limit", "6")
        await page.wait_for_timeout(200)
        limit = await page.evaluate(
            "() => localStorage.getItem('pocha-guest-cue-v1:guestLimit')")
        report.check("guest count is saved", limit == "6", str(limit))
        await page.select_option("#guest-limit", "4")
        await page.wait_for_timeout(150)

        await page.click("#settings-actions #to-lobby")
        await page.wait_for_timeout(600)
        lobby = await page.evaluate("""() => ({
          lobby: document.getElementById('lobby').open,
          settings: document.getElementById('settings').open}) """)
        report.check("lobby · rank leaves the shift", lobby["lobby"] and not lobby["settings"],
                     str(lobby))

        await page.click(".lobby-play")
        await page.wait_for_timeout(500)
        skip = page.locator("#tutorial-skip")
        if await skip.count() and await skip.is_visible():
            await skip.click()
            await page.wait_for_timeout(200)
        await page.click("#pause")
        await page.wait_for_timeout(300)
        await page.click("#settings-actions #restart")
        await page.wait_for_timeout(700)
        fresh = await page.evaluate("""() => ({
          phase: document.getElementById('app').dataset.phase,
          time: document.getElementById('time').textContent,
          settings: document.getElementById('settings').open}) """)
        report.check("start over opens a fresh shift",
                     fresh["phase"] == "welcome" and fresh["time"] == "03:00"
                     and not fresh["settings"], str(fresh))
    except Exception as error:  # noqa: BLE001
        report.check("settings controls run", False, f"{type(error).__name__}: {error}")
    finally:
        await page.close()


async def balance_serve(browser, report):
    """Cooldown, no refill, miss penalty — one order cooked and served."""
    label = "390x844"
    page = await browser.new_page(viewport={"width": 390, "height": 844})
    page.on("pageerror", lambda e: report.check("balance pageerror", False, str(e)))
    try:
        await open_game(page)

        before = await snap(page)
        report.check("fresh queue has guests", len(before["queue"]) >= 2, str(before["queue"]))
        patience = [g["patience"] for g in before["queue"]]
        report.check("patience is 55s or less", all(p <= 55 for p in patience), str(patience))

        # Tap the first guest and swallow the order -> heat phase at needle 0.
        await page.evaluate("() => document.querySelector('#queue .guest').click()")
        await page.wait_for_timeout(350)
        steps = await page.evaluate(
            "() => [...document.querySelectorAll('#recipe li')].map(li => li.dataset.item)")
        await page.evaluate("() => document.getElementById('pan-button').click()")
        await page.wait_for_timeout(300)
        for item in steps:
            await page.evaluate(
                """(item) => {
                     const b = [...document.querySelectorAll('#tray .ingredient')]
                       .find(x => x.dataset.item === item);
                     if (b) b.click();
                   }""", item)
            await page.wait_for_timeout(140)
        await page.wait_for_timeout(200)

        # A tap on the raw edge of the slider is a timing miss: -8 satisfaction.
        miss_before = await snap(page)
        await page.evaluate("() => document.getElementById('pan-button').click()")
        await page.wait_for_timeout(200)
        miss_after = await snap(page)
        report.check("timing miss costs 8 satisfaction",
                     miss_after["satisfaction"] == miss_before["satisfaction"] - 8,
                     f"{miss_before['satisfaction']} -> {miss_after['satisfaction']}")

        # Serve inside the green window.
        for _ in range(400):
            heat = await page.evaluate(
                "() => ({p: document.getElementById('app').dataset.phase,"
                " h: document.getElementById('app').dataset.heat || null})")
            if heat["p"] == "heat" and heat["h"] == "good":
                break
            await page.wait_for_timeout(30)
        queued = (await snap(page))["queue"]
        await page.evaluate("() => document.getElementById('pan-button').click()")
        await page.wait_for_timeout(120)
        served = await snap(page)
        report.check("a served plate is counted", served["served"] == 1, str(served["served"]))
        report.check("plating cooldown starts after serving",
                     served["cooling"] and 0.5 <= served["readyIn"] <= 1.25,
                     f"cooling={served['cooling']} readyIn={served['readyIn']}")
        if served["nextArrivalIn"] > 0.6:
            report.check("counter is not refilled by serving",
                         len(served["queue"]) == len(queued) - 1,
                         f"{len(queued)} -> {len(served['queue'])} (arrival in {served['nextArrivalIn']})")
        else:
            report.note("refill probe skipped: guest arrived in the same window")

        # The next order stays refused while the plate is still on the pan.
        await page.evaluate("() => document.querySelector('#queue .guest').click()")
        await page.wait_for_timeout(120)
        blocked = await snap(page)
        report.check("order refused during cooldown", blocked["phase"] == "pick",
                     f"phase={blocked['phase']}")
        notice = await page.evaluate("() => document.getElementById('notice').textContent")
        report.check("cooldown explains itself", "준비" in notice or "Plating" in notice, notice)

        await page.wait_for_timeout(1400)
        await page.evaluate("() => document.querySelector('#queue .guest').click()")
        await page.wait_for_timeout(250)
        open_again = await page.evaluate("() => document.getElementById('app').dataset.phase")
        report.check("order accepted once the plate is ready", open_again in ("peek", "mix"),
                     f"phase={open_again}")
    except Exception as error:  # noqa: BLE001
        report.check("balance serve run", False, f"{type(error).__name__}: {error}")
    finally:
        await page.close()


async def balance_queue(browser, report):
    """Three guests waiting drains satisfaction; toast explains it."""
    page = await browser.new_page(viewport={"width": 390, "height": 844})
    page.on("pageerror", lambda e: report.check("queue pageerror", False, str(e)))
    try:
        await open_game(page)
        await page.evaluate("() => document.querySelector('#queue .guest').click()")
        await page.wait_for_timeout(350)
        await page.evaluate("() => document.getElementById('pan-button').click()")
        await page.wait_for_timeout(300)

        crowded = False
        for _ in range(200):
            state = await snap(page)
            if len(state["queue"]) >= 3:
                crowded = True
                break
            await page.wait_for_timeout(100)
        report.check("guest queue builds to three", crowded,
                     f"queue={[g['n'] for g in state['queue']]}")
        if crowded:
            before = state["satisfaction"]
            await page.wait_for_timeout(3400)
            after = await snap(page)
            report.check("three waiting guests cost satisfaction",
                         after["satisfaction"] <= before - 1 and len(after["queue"]) >= 3,
                         f"{before} -> {after['satisfaction']} queue={len(after['queue'])}")
            await page.evaluate("""() => document.getElementById('app')
                .querySelectorAll('.guest').length""")
            await page.screenshot(path=str(ARTIFACTS / "390x844_fix_waiting.png"))

        tiers = await page.evaluate(
            "() => window.ranking.board().tiers.map(t => [t.name[0], t.min])")
        report.check("tier ladder raised",
                     tiers == [["하수", 0], ["중수", 50000], ["고수", 250000],
                               ["달인", 750000], ["수석 셰프", 1500000],
                               ["마스터 셰프", 3000000]], str(tiers))
    except Exception as error:  # noqa: BLE001
        report.check("queue run", False, f"{type(error).__name__}: {error}")
    finally:
        await page.close()


async def full_shift(browser, report):
    """POCHA_FULL_SHIFT=1: play a whole shift and check the receipt + pace."""
    page = await browser.new_page(viewport={"width": 390, "height": 844})
    try:
        await open_game(page)
        while True:
            state = await snap(page)
            if state["phase"] == "end":
                break
            if state["phase"] in ("welcome", "pick"):
                g = await page.evaluate(
                    "() => !!document.querySelector('#queue .guest')")
                if g:
                    await page.evaluate("() => document.querySelector('#queue .guest').click()")
                await page.wait_for_timeout(80)
            elif state["phase"] == "peek":
                steps = await page.evaluate(
                    "() => [...document.querySelectorAll('#recipe li')].map(li => li.dataset.item)")
                fire = await page.evaluate("() => !document.getElementById('fire-controls').hidden")
                await page.evaluate(
                    "(sel) => document.getElementById(sel).click()", "normal-fire" if fire else "pan-button")
                await page.wait_for_timeout(90)
                for item in steps:
                    await page.evaluate(
                        """(item) => {
                             const b = [...document.querySelectorAll('#tray .ingredient')]
                               .find(x => x.dataset.item === item);
                             if (b) b.click();
                           }""", item)
                    await page.wait_for_timeout(70)
            elif state["phase"] == "heat":
                for _ in range(400):
                    heat = await page.evaluate(
                        "() => ({p: document.getElementById('app').dataset.phase,"
                        " h: document.getElementById('app').dataset.heat || null})")
                    if heat["p"] != "heat":
                        break
                    if heat["h"] == "good":
                        await page.evaluate("() => document.getElementById('pan-button').click()")
                        break
                    await page.wait_for_timeout(20)
                await page.wait_for_timeout(60)
            else:
                await page.wait_for_timeout(80)
        await page.wait_for_timeout(500)
        receipt = await page.evaluate("""() => ({
          open: document.getElementById('result').open,
          rows: [...document.querySelectorAll('#totals > *')].reduce((rows, node) => {
            if (node.tagName === 'DT') rows.push({k: node.textContent, cls: node.className, v: null});
            else if (rows.length) rows[rows.length - 1].v = node.textContent;
            return rows;
          }, []),
        })""")
        labels = [r["k"] for r in receipt["rows"]]
        pairs = [r for r in receipt["rows"] if r["cls"] != "group"]
        report.check("shift ends on the receipt", receipt["open"], str(receipt["open"]))
        report.check("receipt has two groups",
                     sum(1 for r in receipt["rows"] if r["cls"] == "group") == 2, str(labels))
        sales = [(r["k"], r["v"]) for r in pairs if "매출" in r["k"]]
        report.check("receipt does not print 매출 and 최고 매출 with one number",
                     not (len(sales) == 2 and sales[0][1] == sales[1][1]), str(sales))
        report.check("receipt drops zero-valued rows",
                     all((r["v"] or "0") != "0" for r in pairs),
                     str([(r["k"], r["v"]) for r in pairs]))
        report.check("receipt rows all carry a value",
                     all(r["v"] for r in pairs), str([(r["k"], r["v"]) for r in pairs]))
        served = await page.evaluate(
            """() => [...document.querySelectorAll('#totals dd')]
                 .find(d => d.dataset.stat === 'served')?.textContent""")
        report.note("served", served)
        report.check("a shift lands in the 35–70 plate band", 35 <= int(served.replace(",", "")) <= 70,
                     f"served={served}")
        await page.screenshot(path=str(ARTIFACTS / "390x844_fix_result.png"))
    except Exception as error:  # noqa: BLE001
        report.check("full shift run", False, f"{type(error).__name__}: {error}")
    finally:
        await page.close()


async def main():
    ARTIFACTS.mkdir(parents=True, exist_ok=True)
    report = Report()
    async with async_playwright() as p:
        launch = {"headless": True, "args": ["--no-sandbox", "--disable-dev-shm-usage",
                                            "--autoplay-policy=no-user-gesture-required",
                                            "--mute-audio"]}
        if os.environ.get("CHROME_PATH"):
            launch["executable_path"] = os.environ["CHROME_PATH"]
        browser = await p.chromium.launch(**launch)
        try:
            for width, height in LAYOUT_VIEWPORTS:
                print(f"viewport {width}x{height}")
                await layout_viewport(browser, width, height, report)
            print("== settings controls")
            await settings_controls(browser, report)
            print("== balance: serve")
            await balance_serve(browser, report)
            print("== balance: queue")
            await balance_queue(browser, report)
            if FULL_SHIFT:
                print("== full shift")
                await full_shift(browser, report)
        finally:
            await browser.close()
    total = report.checks
    failed = len(report.failures)
    print(f"\n{total - failed}/{total} checks passed")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(asyncio.run(main()))
