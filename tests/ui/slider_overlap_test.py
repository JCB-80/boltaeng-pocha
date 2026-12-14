#!/usr/bin/env python3
"""Screen regression test for the 'next guest's dish overlaps the timing slider' bug.

Reported by the owner: "포차경우 다음손님클릭해야 다음 요리 주문받는건대 슬라이더바에
다음손님요리가 겹치는버그".

What is guarded here:

1. The plate that `showPlate()` paints into `#food` must stay inside its food box.
   Before the fix the canvas kept its sprite aspect ratio (402x373) and pushed the
   grid row taller than `#food`, so the plate spilled over the timing slider and
   the "🍽️ 내어주기!" button, and the canvas swallowed the taps aimed at them.
2. Nothing in the food layer may cover the heat-track (the slider) or #pan-button,
   and `elementFromPoint()` at their centres must answer the slider / button.
3. Tapping the serve button with a real mouse click inside the green zone must
   actually serve the dish (sales go up).
4. In the 'welcome' and 'pick' phases the pan must not show another guest's dish:
   the next order appears only after the guest is tapped.

Run:  python3 tests/ui/slider_overlap_test.py
Deps: pip install playwright && playwright install chromium
      (set CHROME_PATH to use an existing Chromium build)
"""

import asyncio
import json
import mimetypes
import os
import sys
import traceback
from pathlib import Path

from playwright.async_api import async_playwright

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
WWW = ROOT / "www"
ARTIFACTS = HERE / "artifacts"
BASE = "http://pocha.test/"
CHROME = os.environ.get("CHROME_PATH") or None
VIEWPORTS = [(390, 844), (360, 640), (430, 932), (844, 390), (768, 1024)]
TOLERANCE = 1.0  # px

MEASURE = """() => {
  const rect = el => {
    if (!el) return null;
    const b = el.getBoundingClientRect();
    return {x: b.x, y: b.y, w: b.width, h: b.height,
            right: b.right, bottom: b.bottom, area: b.width * b.height};
  };
  const overlap = (a, b) => {
    if (!a || !b) return 0;
    const w = Math.max(0, Math.min(a.right, b.right) - Math.max(a.x, b.x));
    const h = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.y, b.y));
    return w * h;
  };
  const hit = (r, pad = -1) => {
    if (!r || r.area === 0) return null;
    const el = document.elementFromPoint(r.x + r.w / 2 + pad, r.y + r.h / 2 + pad);
    if (!el) return null;
    return el.closest('#pan-button') ? 'pan-button'
         : el.closest('#heat-track') ? 'heat-track'
         : el.closest('#food') ? 'food'
         : el.id || el.className || el.tagName;
  };
  const food = document.getElementById('food');
  const plate = food ? food.querySelector('canvas') : null;
  const foodBox = food && !food.hidden ? rect(food) : null;
  const plateBox = plate ? rect(plate) : null;
  const button = rect(document.getElementById('pan-button'));
  const track = rect(document.getElementById('heat-track'));
  const buttonVisible = button && button.area > 0;
  const trackVisible = track && track.area > 0;
  return {
    phase: document.getElementById('app').dataset.phase,
    heat: document.getElementById('app').dataset.heat || null,
    income: document.getElementById('income').textContent,
    hasPlateCanvas: !!plate,
    foodBox, plateBox,
    button: buttonVisible ? button : null,
    track: trackVisible ? track : null,
    overlapButton: overlap(plateBox, buttonVisible ? button : null),
    overlapTrack: overlap(plateBox, trackVisible ? track : null),
    hitButton: buttonVisible ? hit(button) : null,
    hitTrack: trackVisible ? hit(track) : null,
  };
}"""


class Report:
    def __init__(self):
        self.failures = []
        self.checks = 0

    def check(self, label, ok, detail=""):
        self.checks += 1
        if not ok:
            self.failures.append(f"{label} — {detail}")
            print(f"  FAIL {label} — {detail}")
        return ok

    def note(self, key, value):
        print(f"  note {key} = {value}")
        self.notes = getattr(self, "notes", {})
        self.notes[key] = value

    def passed(self):
        return not self.failures


async def serve_static(route):
    """Serve www/ for the game URL so the test needs no network or open port."""
    path = route.request.url.split(BASE, 1)[-1].split("?")[0] or "index.html"
    target = (WWW / path).resolve()
    if not str(target).startswith(str(WWW)) or not target.is_file():
        target = WWW / "index.html"
    ctype = mimetypes.guess_type(str(target))[0] or "application/octet-stream"
    if target.suffix == ".js":
        ctype = "text/javascript"
    elif target.suffix == ".css":
        ctype = "text/css"
    await route.fulfill(status=200, body=target.read_bytes(),
                        headers={"content-type": ctype})


async def open_game(page):
    """Land on the stall: guest login -> nickname -> lobby -> start shift."""
    await page.route(BASE + "**", serve_static)
    await page.goto(BASE + "index.html", wait_until="load")
    await page.wait_for_timeout(600)
    await page.click("button.auth-btn.guest-mode")
    await page.wait_for_timeout(250)
    await page.fill("#auth-nick-input", "테스터")
    await page.click("#auth-nick-submit")
    await page.wait_for_timeout(500)
    await page.click(".lobby-play")
    await page.wait_for_timeout(450)
    skip = page.locator("#tutorial-skip")
    if await skip.count() and await skip.is_visible():
        await skip.click()
        await page.wait_for_timeout(250)


async def take_order(page):
    """Tap the first guest and swallow the recipe, so the tray is revealed."""
    await page.evaluate("() => document.querySelector('#queue .guest').click()")
    await page.wait_for_timeout(350)
    steps = await page.evaluate(
        "() => [...document.querySelectorAll('#recipe li')].map(li => li.dataset.item)")
    await page.evaluate("() => document.getElementById('pan-button').click()")
    await page.wait_for_timeout(350)
    for item in steps:
        await page.evaluate(
            """(item) => {
                 const b = [...document.querySelectorAll('#tray .ingredient')]
                   .find(x => x.dataset.item === item);
                 if (b) b.click();
               }""", item)
        await page.wait_for_timeout(180)
    await page.wait_for_timeout(200)
    return steps


async def ensure_pan_visible(page):
    """Short (landscape) windows scroll the tall stall, so bring the pan on screen."""
    await page.evaluate("""() => {
      const app = document.getElementById('app');
      const pan = document.getElementById('pan');
      const box = document.getElementById('pan-button').getBoundingClientRect();
      if (box.height === 0) return;
      const outside = box.bottom > window.innerHeight - 4 || box.top < 0;
      if (outside) {
        app.scrollTop = Math.max(0, pan.offsetTop - 8);
      }
    }""")
    await page.wait_for_timeout(120)


async def one_viewport(browser, width, height, report):
    label = f"{width}x{height}"
    page = await browser.new_page(viewport={"width": width, "height": height})
    page.on("pageerror", lambda e: report.check(f"{label} pageerror", False, str(e)))
    try:
        await open_game(page)

        # --- welcome: the pan must not carry another guest's dish ------------
        welcome = await page.evaluate(MEASURE)
        report.check(f"{label} welcome phase", welcome["phase"] == "welcome", welcome["phase"])
        report.check(f"{label} welcome shows no guest's dish",
                     not welcome["hasPlateCanvas"],
                     "a plate canvas was drawn before any guest was tapped")
        await page.screenshot(path=str(ARTIFACTS / f"{label}_welcome.png"))

        # --- cook through to the timing slider -------------------------------
        steps = await take_order(page)
        report.check(f"{label} recipe steps captured", bool(steps), "no recipe steps")

        for _ in range(250):  # wait for the needle to enter the green window
            state = await page.evaluate(
                "() => ({phase: document.getElementById('app').dataset.phase,"
                " heat: document.getElementById('app').dataset.heat || null})")
            if state["phase"] == "heat" and state["heat"] == "good":
                break
            await page.wait_for_timeout(40)

        await ensure_pan_visible(page)
        heat = await page.evaluate(MEASURE)
        await page.screenshot(path=str(ARTIFACTS / f"{label}_heat.png"))
        if not report.check(f"{label} reached heat phase", heat["phase"] == "heat", heat["phase"]):
            return

        # 1) the plate stays inside the food box
        food, plate = heat["foodBox"], heat["plateBox"]
        report.check(f"{label} plate drawn", plate is not None, "no plate canvas in heat")
        if plate:
            inside = (plate["x"] >= food["x"] - TOLERANCE
                      and plate["y"] >= food["y"] - TOLERANCE
                      and plate["right"] <= food["right"] + TOLERANCE
                      and plate["bottom"] <= food["bottom"] + TOLERANCE)
            report.check(f"{label} plate inside #food", inside,
                         f"plate {json.dumps(plate)} vs food {json.dumps(food)}")

        # 2) nothing covers the slider or the serve button
        report.check(f"{label} plate does not overlap serve button",
                     heat["overlapButton"] == 0,
                     f"overlap {heat['overlapButton']:.0f}px²")
        report.check(f"{label} plate does not overlap slider",
                     heat["overlapTrack"] == 0,
                     f"overlap {heat['overlapTrack']:.0f}px²")
        report.check(f"{label} serve button reachable at its centre",
                     heat["hitButton"] == "pan-button", str(heat["hitButton"]))
        report.check(f"{label} slider reachable at its centre",
                     heat["hitTrack"] == "heat-track", str(heat["hitTrack"]))

        # 3) a real mouse tap on the button serves the dish
        #    The green window is only ~0.3s wide, so detect it and click at once.
        box = heat["button"]
        served = False
        for _ in range(6):
            for _ in range(400):
                state = await page.evaluate(
                    "() => ({phase: document.getElementById('app').dataset.phase,"
                    " heat: document.getElementById('app').dataset.heat || null})")
                if state["phase"] != "heat":
                    served = True
                    break
                if state["heat"] == "good":
                    await page.mouse.click(box["x"] + box["w"] / 2,
                                           box["y"] + box["h"] / 2)
                    await page.wait_for_timeout(220)
                    served = await page.evaluate(
                        "() => document.getElementById('app').dataset.phase !== 'heat'")
                    break
                await page.wait_for_timeout(20)
            if served:
                break
        after = await page.evaluate(MEASURE)
        await page.screenshot(path=str(ARTIFACTS / f"{label}_served.png"))
        report.check(f"{label} tap on serve button serves the dish", served,
                     f"still {after['phase']} after tapping Serve")
        report.check(f"{label} sales recorded", after["income"].replace(",", "").isdigit()
                     and int(after["income"].replace(",", "")) > 0,
                     f"income {after['income']}")

        # 4) back in pick, the pan is empty again (no next guest's dish)
        if after["phase"] == "pick":
            report.check(f"{label} pick shows no guest's dish",
                         not after["hasPlateCanvas"],
                         "the next guest's dish was drawn before the tap")
    finally:
        await page.close()


async def main():
    ARTIFACTS.mkdir(parents=True, exist_ok=True)
    report = Report()
    async with async_playwright() as p:
        launch = {"headless": True, "args": ["--no-sandbox", "--disable-dev-shm-usage"]}
        if CHROME:
            launch["executable_path"] = CHROME
        for width, height in VIEWPORTS:
            print(f"viewport {width}x{height}")
            for attempt in (1, 2):
                browser = await p.chromium.launch(**launch)
                try:
                    await one_viewport(browser, width, height, report)
                    break
                except Exception as error:  # a crashed renderer once is retried
                    print(f"  retry {width}x{height} ({error.__class__.__name__})")
                    if attempt == 2:
                        report.check(f"{width}x{height} run", False, str(error))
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
        traceback.print_exc()
        sys.exit(1)
