# Overnight log, 9 to 10 December 2026

Derek asked for the app to keep being built overnight while he slept, with
permission to merge. This file records everything that was done, in order,
and every decision made without him. Times are UTC.

## Ground rules used

An independent "design-doc advisor" agent read the README, `docs/hologram.md`
and the challenge READMEs and answered questions in place of Derek. Its
standing rules, followed all night:

- Don't touch Derek's exercises: the challenge stubs, their tests and
  solutions, and the "Try this yourself" list in the README.
- Don't rename functions the challenge READMEs or "Things to read in the code" point to.
- Keep `backend/pytest.ini` running only `tests/`, so Derek's unfinished challenges don't fail `pytest`.
- No big rewrites or dependency upgrades. Tests must not need the internet.

## Log

### 09:05 Merged PRs 1, 2 and 3 (steps 2 to 4)

Ran the tests on the stacked branches first: backend `pytest` 8 passed,
frontend `npm test` 18 passed, `npm run build` passed. Merged #1, then
retargeted #2 and #3 to `main` and merged them in order, with merge commits
so the step history is kept.

### Keyboard stops working after clicking a checkbox or slider

Bug found by the advisor: key presses were ignored whenever focus was on any
`<input>`, including checkboxes and sliders. So "tick Hologram mode, then press
H" from `docs/hologram.md` did nothing, and W A S D stopped after moving a
slider. New `src/keys.ts` (`isTypingTarget`) ignores keys only in text boxes.
Tested with 2 new unit tests and in headless Chrome (tick Hologram mode, press H, panel hides).
Merged as #4.

### Small panel fixes

- The "Raised the faintest magnitude" message showed on every black hole visit, even when nothing was raised. It now shows only when the slider moved, and "Back to the Sun" puts the star count back.
- "Download cutting template" freed the file in the same instant it started the download, which some browsers cancel. It now waits a second.
- The search suggestions were built from an HTML string; they are now built with DOM calls, so an odd name can't break the page.

Tested in headless Chrome: 452 suggestions load, the status line behaves, and the SVG downloads.
Merged as #5.

### NASA picture downloads fail safely

`backend/app/images.py` turned an unexpected reply from NASA (not JSON, or a
different shape) into a 500 error, and wrote pictures straight into the cache,
so a download cut off halfway stayed broken forever. Now an odd reply means
"no picture" (404, and the frontend shows its coloured glow), an HTML page
instead of a picture is not cached, and pictures are written to a `.part`
file and renamed. 3 new tests, which fail on the old code; `pytest` 11 passed.
