# Screen regression tests

`slider_overlap_test.py` replays the bug the owner reported on 2026-12-13 —
"다음 손님 클릭해야 다음 요리 주문받는데 슬라이더바에 다음 손님 요리가 겹치는 버그" —
in a real browser and fails if it comes back.

What it asserts, for every viewport in the list (portrait phones, a tablet, landscape):

1. The plate that `showPlate()` paints into `#food` stays inside its food box.
2. The plate does not overlap the timing slider (`#heat-track`) or the
   "🍽️ 내어주기!" button (`#pan-button`), and `elementFromPoint()` at their
   centres answers the slider / button (nothing swallows the tap).
3. A real mouse tap inside the green window serves the dish and sales go up.
4. `welcome` / `pick` do not show another guest's dish on the pan before the
   guest is tapped.

## Run

```sh
pip install playwright
playwright install chromium
python3 tests/ui/slider_overlap_test.py      # or: npm test / npm run test:ui
python3 tests/ui/balance_and_layout_test.py
python3 tests/ui/gameplay_upgrade_test.py
npm run test:shift                          # + one full 3-minute shift
```

`CHROME_PATH=/path/to/chrome` runs it against an existing Chromium build.
Screenshots from the last run land in `tests/ui/artifacts/` (git-ignored).

`balance_and_layout_test.py` guards the 2026-12-14 audit fixes: the settings
dialog keeps 계속하기 / 로비 · 순위 / 처음부터 inside the screen at 390×844,
844×390 and 1280×720, the plate on the pan keeps a real height in landscape,
and the balance changes — 1.2s plating cooldown after a serve, no counter refill
on serve (guests arrive on the clock), patience 55s→35s, −8 satisfaction per
timing miss, −1 per 3s while three or more guests wait, and the raised tier
ladder. `POCHA_FULL_SHIFT=1` (or `npm run test:shift`) also plays a whole
3-minute shift and checks the grouped receipt and the plates-per-shift pace.

`gameplay_upgrade_test.py` guards the six game-feel upgrades in a real browser:
combo banner at 2/3/5+ with its gold bonus and break reset, the progressive
slider curve and its ⚡ chip, ingredient squash-stretch + sparks + layered tap
voices, the adaptive BGM rate following its target under 1.25x, the lobby's
national-ranking tab (mocked API: GET rows, POST of the shift's sales, cache
fallback offline, local fallback without cache), and the portrait guard on a
touch phone held sideways.

The ranking server itself is tested without a browser: `node --test
rank-server/test.mjs` (or `npm run test:rank`).

The app is served straight from `www/` through Playwright request interception,
so no local web server or network access is needed.
