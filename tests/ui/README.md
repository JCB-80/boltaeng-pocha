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
python3 tests/ui/slider_overlap_test.py      # or: npm run test:ui
```

`CHROME_PATH=/path/to/chrome` runs it against an existing Chromium build.
Screenshots from the last run land in `tests/ui/artifacts/` (git-ignored).

The app is served straight from `www/` through Playwright request interception,
so no local web server or network access is needed.
