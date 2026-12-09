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
Merged as #6.

### Tests run on GitHub for every PR

Added `.github/workflows/tests.yml`: backend `pytest` and frontend `npm test`
plus `npm run build`, on every pull request and push to `main`. The code
challenges are not run, so unfinished ones don't turn it red. Its first run
passed. Merged as #7. From here on, every PR waits for a green run before merging.

### Black holes bend light in hologram mode too

Hologram mode skipped the lensing shader, so a black hole was just a black
ball, though `docs/hologram.md` suggests flying to one. Each of the four views
now goes through the lensing pass (`LensingPass` can now draw into an
off-screen picture). Found and fixed a catch on the way: three.js only updates
a camera's matrices when it draws, so the hologram camera has to call
`updateMatrixWorld()` before the lensing pass projects the black hole with it.
Screenshot: `docs/hologram-black-hole.png`.
Merged as #8.

### Step 5: NASA's Astronomy Picture of the Day

From the README's "What's next" list ("Live data, such as NASA's Astronomy
Picture of the Day"). Decisions from the design-doc advisor:

- Show it as a folded card at the bottom of the panel, fetched only when opened, so it's off by default and saves the small `DEMO_KEY` allowance.
- Keep it out of the 3D scene, because everything there sits at a real sky position and the picture of the day has none. Keep it out of the info box and status line, which other code rewrites.
- Cache one JSON file per day in `backend/data/apod/`; if today's isn't posted yet, fall back to yesterday's.

Backend `GET /api/apod` (`backend/app/apod.py`), key from `NASA_API_KEY` or
`DEMO_KEY`, 503 when NASA can't be reached. Frontend `src/apod.ts`. 5 new tests
with a fake NASA. This sandbox can't reach api.nasa.gov, so the card was
checked in headless Chrome with a hand-written cache file and with no internet
(it shows a friendly message). **Not tested against the real API.**
Merged as #9.

### Step 5: exoplanets around the stars you visit

From "What's next" ("newly found exoplanets around the stars you visit").
Decisions from the design-doc advisor:

- Download the whole planet table once (about 6,000 planets), like the star catalog, rather than asking per star. Re-download when a week old so new discoveries appear; keep the old copy if that fails.
- Match planets to HYG stars by Hipparcos, then Henry Draper, then Gliese number, never by name (the archive says "eps Eri", HYG says "Ran").
- Serve `GET /api/planets` as parallel arrays, not `/api/stars/{id}/planets`, because `/api/stars/{id}` is one of Derek's "Try this yourself" exercises.
- Show planets as extra lines in the info box. No orbit rings: at real scale an orbit is far smaller than anything drawn.

Fetched lazily on the first request so the server starts fast offline.
Checked the archive's column names against its documentation
(`pl_name, hostname, hip_name, hd_name, pl_orbper, pl_rade, pl_bmasse, disc_year, discoverymethod`
are all in `pscomppars`). 8 backend tests and 3 frontend tests; checked in headless
Chrome with a small test file (Ran shows "eps Eri b"). **Not tested against the real archive**, which this sandbox can't reach.
Merged as #10.

### Using it on a phone

`docs/hologram.md` says to open the app on a phone lying flat, but the phone
flow didn't work: the camera only understood a mouse and keys, and the panel
could only be hidden with the H key. The advisor called the panel a bug to fix
first. Changes:

- "Hide this panel (H)" button, and a dim ☰ corner button to bring it back.
- Touch controls in `flyCamera.ts`, in their own section (the mouse code and everything the step 2 challenges point to are unchanged): one finger turns, pinch moves, two fingers slide, tap still flies to a star. `twoFingerChange` is a small tested helper.
- The panel scrolls on short screens and is narrower on phones; the info box is capped in height.
- In hologram mode a tap no longer picks a star, because the screen shows the four views, not the normal camera.

Advisor said **not** to code-split the bundle (most of it is three.js, and
the warning doesn't fail anything). Tested in headless Chrome emulating a
Pixel 7: drag and pinch move the view, hide/show works. Screenshot: `docs/phone-hologram.png`.
Merged as #11.

### README brought up to date

"What's next" now says step 5 has started (live data and phone support are
done; Gaia DR3 and Looking Glass are still to come) and links to this log. The
lensing entry under "Things to read" moved into the step 3 section, where it
belongs. "Try this yourself" is untouched.
Merged as #12.

### Info box showed the wrong star after changing "Load stars within"

Bug found by the advisor and confirmed in headless Chrome: select Sirius,
move the slider to 150 ly, and the info box switched to "HYG 113849". The
selection was a row number, and rows change when a new bubble of stars loads.
Now the star is found again by its catalog id (or deselected if it's no longer
loaded). Also, turning Hologram mode off now puts the star count back in the
status line instead of leaving "Hologram mode. Press H…".

The advisor also ranked the remaining ideas. **Not built tonight, on purpose:**
Gaia DR3 (the README describes it as replacing HYG with chunked loading, an
architecture decision for Derek, and it can't be tested here) and Looking
Glass (new dependency, needs hardware). **Built next:** a link that opens at a
named object, and a hands-free tour for the hologram.
Merged as #13.

### Links that open at an object, and a hands-free tour

Both from the advisor's ranking, to make the phone-under-the-pyramid flow in
`docs/hologram.md` work without typing on a tiny screen:

- **Address links:** the address bar now ends in the name of what you flew to (`#Sirius`, `#Orion%20Nebula`). Opening such a link flies there. "Back to the Sun" clears it, unknown names are ignored, and `history.replaceState` is used so "Back" doesn't fill up. The search code became one `goTo(name)` function that the search box, the link and the tour share.
- **Tour:** a checkbox under Hologram mode that flies to a new place every 20 seconds, taking a nebula, a black hole and a star with planets in turn (`src/tour.ts`, 3 tests). It resets the exposure after a black hole, and stops when you touch the screen, scroll, fly with the keys, search, or leave hologram mode.

Advisor's limits, followed: no new keyboard shortcuts (G and roll keys are Derek's exercises), no changes inside `flyCamera.ts`, only names in the link. Tested in headless Chrome: `#Betelgeuse` opens at Betelgeuse; the tour went Orion Nebula, then Gaia BH1 20 s later, and stopped on a click.
Merged as #14.

### Fixes from an independent review of tonight's code

A separate reviewer agent read everything changed tonight (`git diff 7150db1..HEAD`), ran the tests, and found four problems. All fixed:

1. **APOD showed yesterday's picture every other day.** If yesterday's was cached and today's wasn't, the cache check returned yesterday's without asking NASA. Now today is tried first (cache, then NASA), and yesterday only if today's isn't available. New test.
2. **Two requests saving the same file at once could crash (500).** Images, APOD and the planet table all used one fixed `.part` name. They now share `write_atomically` in `data.py`, which uses a unique temporary name per write and copes with Windows refusing a rename while the file is open. New test.
3. **Opening a `#name` link could end with the wrong bubble of stars.** The link's flight could start a second star load while the first was still on its way, and whichever came back last won (opening `#Sirius` could leave only 75 ly loaded). Now the link waits for the first load, and an older reply can never replace a newer one.
4. **Lifting one finger after a pinch could count as a tap** and fly to a random star. A press that used two fingers is now never a tap.

Re-ran every headless Chrome check from tonight after these fixes; all still pass.
Merged as #15.

## Where things stand

- `main` has steps 1 to 4, plus step 5's live data (APOD, exoplanets) and phone support. CI runs on every PR.
- Tests at the end of the night: backend `pytest` 25 passed, frontend `npm test` 29 passed, `npm run build` passes.
- **Not tested from here** (this sandbox can't reach these): the real NASA APOD API, the NASA Exoplanet Archive download, nebula pictures from NASA's image library, and a real phone under a real pyramid. Worth trying once on your PC.
- **Left for Derek on purpose:** Gaia DR3 and Looking Glass (see the README's "What's next"), and every challenge and "Try this yourself" exercise, which nobody touched.

## Part 2 (from about 09:40 UTC)

The coordinator passed on that Derek wanted work to continue all night, so
the design-doc advisor was asked for a second batch. Its picks, in order:
3D nebulas, markers for stars with planets, and placing your own telescope
picture. It said **no** to an accretion disk for black holes, because that is
Derek's "Hard" shader-playground exercise in `frontend/challenges/step3`,
and no to an `angular_size_deg` field, which is a backend step 3 bonus.

### Nebulas look 3D from every side

The early feasibility study said 3D nebulas are "artistic reconstructions via
layering". Each nebula was one flat photo facing the Sun, so it vanished
edge-on, which happens a lot in the hologram's side views. Now each photo has
a cloud of 600 soft glowing dots in clumps in front of and behind it. Each dot
takes the colour of the photo pixel it sits over, so from Earth it lines up
with the picture, and from the side it still looks like gas. Without a photo,
the dots use the placeholder glow's colour. The shape comes from a seeded random
generator, so each nebula looks the same on every load. New
`src/nebulaCloud.ts` with 4 tests. Checked in headless Chrome with a
stand-in picture (the real NASA ones can't be fetched here). Screenshot:
`docs/nebula-cloud-hologram.png`.
Merged as #17.

### Rings around stars with planets

A small green ring (fixed size on screen) marks every loaded star with known
planets, so you can find them while flying. There's a "Ring stars with known
planets" checkbox, on by default. The rings are hidden in hologram mode like
the grid and labels. They're rebuilt whenever the star bubble or the planet
list changes, and found by catalog id, not row number (the lesson from #13).
New `src/planetMarkers.ts`, 2 tests. Checked in headless Chrome with a test
planet file: Ran gets its ring, and the checkbox hides it.
Merged as #18.

### Place your own picture

The original goal starts with "intake images ... from telescopes", and
nothing did that yet. A folded "Place your own picture" section in the panel
takes a photo file, a name, RA and Dec (astronomers' notation or plain
numbers), the distance and the width in light years. The picture then
appears in 3D like the built-in nebulas, with the same 3D cloud, and you can
search for it.

- The file never leaves the browser (a `blob:` address). It lasts until you reload, so there's nothing to store or clean up.
- Decided by me, not the advisor: the advisor suggested converting RA/Dec in TypeScript, but writing that conversion and the `"05h35m17s"` parsing by hand is exactly Derek's backend step 3 challenges 1 and 2. So the frontend asks a new backend endpoint, `GET /api/place`, which uses astropy like the rest of the backend (`app/place.py`). Nothing from the challenges is solved.
- The tour skips your own pictures. Names you type are escaped in the info box.

Tests: 3 backend (both ways of writing a position agree, the result matches
the Orion Nebula's catalog position, and bad input gives 400 or 422) and 4
frontend. Checked in headless Chrome: a bad position shows the reason, and a
good one places the picture and flies there. Screenshot: `docs/own-picture.png`.

### Second independent review (part 2's code)

A fresh reviewer read `git diff da387c6..HEAD`. Fixed before merging #19:

1. **The type check failed** on the new `ownPicture.test.ts`, which would have broken `npm run build`. CI caught it too (red frontend job on #19). Fixed the mock's type.
2. **`/api/place` gave a 500 for `nan` or `inf`**, which `float()` accepts. Plain numbers are now range-checked (RA 0 to 24 h, Dec -90 to 90), so they get a 400. Tests added.
3. **Cloud colours were washed out:** photo pixels are sRGB but were used as linear colours. Now converted.
4. **A picture placed before the object list loaded got wiped** when the list arrived. Your own pictures are now kept.

Not changed, on purpose: the `blob:` address of your picture isn't freed
until reload (it's needed if the objects are rebuilt).
Merged as #19.

## Where things stand after part 2

- 19 PRs merged in total tonight (#1 to #19), each with green tests first.
- Tests: backend `pytest` 28 passed, frontend `npm test` 39 passed, `npm run build` passes.
- New since part 1: 3D nebula clouds, rings around stars with planets, and placing your own picture.
- Still **not tested from here**: anything that needs NASA's or the exoplanet archive's servers, and a real phone and pyramid.
- Still left for Derek on purpose: Gaia DR3, Looking Glass, the accretion disk (his shader exercise), and every challenge and "Try this yourself" item.

## Part 3 (9 December, afternoon)

Derek said "continue". From here on, commits are authored by Derek with no
Claude trailers, as he asked. The design-doc advisor ranked the next work:
one-command production mode, constellation lines, a README refresh for his
portfolio, and a static demo build (built but not published, since making
anything public is his call). It rejected galaxies (they're past the camera's
100,000 ly far plane and overlap a step 3 bonus) and anything over 1,000 ly
(that's Gaia's job, which is Derek's).

### Run everything from one command

If `frontend/dist` exists, the backend now serves it at `/`, after all the
`/api` routes so the API still wins. So `npm run build` once, then
`uvicorn app.main:app`, and http://127.0.0.1:8000 is the whole app. The
folder can be changed with the `FRONTEND_DIST` environment variable. 2 new
tests (site served with the API intact, and API-only when there's no build).
Checked in headless Chrome against uvicorn alone: `#Sirius` loads and flies there.
Merged as #21.

### Constellation lines in 3D

The stick figures come from d3-celestial (BSD licence; the licence file is
kept next to the data in `backend/app/static_data/`). They only give
directions on the sky, so `backend/app/constellations.py` finds the catalog
star at each corner (within 0.25 degrees, brighter than magnitude 6.5) with
one matrix multiplication, and uses its real distance. 724 of the 743 lines
find both stars. New `GET /api/constellations`, a "Constellation lines"
checkbox (on by default, hidden in hologram mode), 4 backend and 2 frontend
tests. The README gets a Credits section for HYG, d3-celestial and NASA.
Screenshot: `docs/constellations.png`.
Merged as #22.

### README for a portfolio, and small accessibility fixes

The README now opens with a two-line pitch, a 2x2 hero image made from
existing screenshots (`docs/hero.png`), a feature list, the tech stack, a
mermaid diagram of how the data flows, and a quick start. Everything below
it ("Run the backend on Windows" onwards, including "Try this yourself" and
"Things to read in the code") is unchanged. The status line now announces
changes to screen readers (`aria-live`), the 3D view has a label, and the
panel shows a clear outline for keyboard focus.
Merged as #23.

### An online demo for GitHub Pages (built, not published)

Pages can't run the backend, so the demo is the frontend built with
`VITE_DEMO=1` plus a snapshot of the API. `backend/app/demo_export.py` asks
the real endpoints once (through FastAPI's TestClient) and saves stars and
named stars within 300 ly, the nebulas and black holes, exoplanets,
constellation lines and the nebula pictures. Anything it can't fetch is left
out instead of failing. In the frontend every API path goes through
`apiUrl` in `api.ts`, which points at `demo-data/` in the demo; the radius
slider is locked there, APOD and "Place your own picture" are hidden, and a
note links to the repository. `vite.config.ts` reads `VITE_BASE` because
Pages serves the site from `/<repository name>/`. The workflow
(`.github/workflows/pages.yml`) only runs when started by hand, and Pages
isn't turned on, so nothing is published. 4 backend and 4 frontend tests,
none of them use the network. Checked in headless Chrome, served from
`/Space-Visualizer/`: 21,867 stars load, `#Sirius` works, no failed requests.
An independent review of everything since part 3 started found nothing
blocking. Fixed from it: the Pages base path now also works for a
`<user>.github.io` repository, and the exporter's docstring says exactly what
it skips. Left as is: constellation lines can end at stars beyond the loaded
radius (cosmetic). Merged as #24.
