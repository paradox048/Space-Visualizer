# Space Visualizer

Fly through a 3D map of over 100,000 real stars, nebulas and black holes, built from public NASA and astronomy data. Black holes bend the light behind them, constellations come apart when you leave the Sun, and a hologram mode turns a phone and a clear plastic pyramid into a floating 3D display.

![Four views of the app: the star map, a black hole lensing the stars behind it, hologram mode, and constellation lines](docs/hero.png)

## Features

- **Real stars, to scale.** The HYG catalog (Hipparcos, Yale and Gliese), placed in 3D with astropy. A custom shader sizes and fades each star by how bright it looks from where you are.
- **Fly anywhere.** A camera written from scratch (yaw and pitch, cross products, eased flights), with mouse, keyboard and touch controls, search, and links that open at an object (`#Betelgeuse`).
- **Nebulas and black holes.** NASA pictures of 9 nebulas, given made-up depth as clouds of glowing dots, and 5 real black holes drawn with a gravitational lensing shader based on the point-lens equation.
- **Live data.** NASA's Astronomy Picture of the Day, and known exoplanets from the NASA Exoplanet Archive, with rings around their stars.
- **The real sky behind it all.** Whole-sky maps from NASA's SkyView in visible light, infrared, X-ray and radio, read from FITS files with astropy and painted on a ball around the camera. Black holes bend it.
- **Your own pictures.** Load a telescope photo, type where it is in the sky, and it appears in 3D.
- **Hologram mode.** Four views laid out for a Pepper's ghost pyramid, a printable cutting template, and a hands-free tour. See [docs/hologram.md](docs/hologram.md).
- **Time machine.** Every star moves along its measured velocity, 100,000 years into the past or the future. Constellations bend and Alpha Centauri comes within 3 light years.
- **HR diagram.** One click morphs the 3D map into the Hertzsprung-Russell diagram, so you can see the main sequence, giants and white dwarfs form out of the same stars.
- **Real depth.** Red-cyan glasses mode, side-by-side for a phone VR viewer, and quilt images for Looking Glass holographic displays.
- **Save and share.** Save a picture, record a video (loop it on a phone under the pyramid, no computer needed), or save a Looking Glass quilt.
- **ASCII art mode**, constellation lines, and a phone-friendly layout.

**Tech:** Python, FastAPI, pandas, NumPy, astropy, Pillow, httpx and pytest on the backend. TypeScript, three.js, GLSL shaders, Vite and Vitest on the frontend. GitHub Actions runs both test suites on every pull request.

## How it works

```mermaid
flowchart LR
  HYG[HYG star catalog] --> API
  NASA[NASA images and APOD] --> API
  EXO[NASA Exoplanet Archive] --> API
  API[FastAPI backend<br/>pandas + astropy<br/>disk cache in backend/data] -- columnar JSON --> WEB[three.js frontend]
  WEB --> S[Star shader]
  WEB --> L[Lensing pass]
  WEB --> H[Hologram: 4 views]
  WEB --> A[ASCII mode]
```

The backend downloads each data source once, converts sky positions to x, y, z in light years, and sends columns of numbers (one array per field) so the browser can put 20,000 stars on the GPU in one go. One unit in the scene is one light year, with the Sun at the centre.

## Quick start

Install the backend and frontend once (below), then build the frontend and run [everything from one command](#run-everything-from-one-command). Code challenges for learning how it works are under [Try this yourself](#try-this-yourself).

## Run the backend on Windows

You need Python 3.11 or newer (`python --version` in PowerShell to check).

```powershell
cd backend
python -m venv .venv
.venv\Scripts\Activate.ps1      # if blocked: Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
pip install -r requirements.txt
uvicorn app.main:app --reload
```

The first start downloads the catalog (about 30 MB) into `backend/data/`. Then open:

- http://127.0.0.1:8000/docs for an interactive page where you can try every endpoint
- http://127.0.0.1:8000/api/stars?max_dist_ly=20 for the stars within 20 light years

Run the tests with `python -m pytest` from the `backend` folder. Code challenges for the backend are in `backend/challenges/` (run them with `python -m pytest challenges/step3`).

Nebula pictures come from NASA's Image and Video Library the first time you look at each one, so the backend needs internet access then. If it can't get one, the app shows a coloured glow instead.

The list of exoplanets (about 1 MB) is downloaded from the NASA Exoplanet Archive the first time the app asks for it, and again once a week so new discoveries show up. Without internet, the app still works; it just shows no planets.

The "Astronomy Picture of the Day" card uses NASA's `DEMO_KEY`, which only allows a few requests an hour. For more, get a free key at https://api.nasa.gov and set it before starting the backend: `$env:NASA_API_KEY = "your key"` in PowerShell.

## Run the frontend on Windows

You need Node.js 22 or newer (`node --version` to check; get it from https://nodejs.org). Keep the backend running in its own PowerShell window, then open a second one:

```powershell
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. Vite forwards every `/api/...` request to the backend on port 8000 (see `frontend/vite.config.ts`), so both must be running.

Other commands, all from the `frontend` folder:

- `npm test` runs the unit tests in `src/`.
- `npm run challenge step2` runs your code challenges (see `frontend/challenges/`).
- `npm run build` type-checks and builds a static site into `frontend/dist/`.

### Using the star map

- Left drag to turn your head, scroll to move forward and back, right drag to slide sideways.
- W A S D to fly, Q and E to go down and up, hold Shift to go faster.
- On a phone or tablet: one finger turns, pinch to move forward and back, drag two fingers to slide, and tap a star to fly to it.
- Click a star, or type a name like Sirius or Betelgeuse in the box, to fly to it.
- The address bar remembers where you flew (like `http://localhost:5173/#Sirius`), so you can bookmark it or open the same place on another device.
- Nebulas are a photo plus a cloud of glowing dots around it, so they still look like gas from the side (and in the hologram's side views). Nebulas have pink labels and black holes have orange ones. Click a label, or type a name like "Orion Nebula" or "Gaia BH1", to fly there.
- "Load stars within" sets how big a bubble of space to load (bigger is slower).
- "Faintest visible magnitude" works like the exposure on a camera.
- "Sky backdrop" puts a real telescope survey of the whole sky behind everything: visible light, infrared (dust), X-ray (hot gas) or radio. The first time you pick one, the backend asks NASA's SkyView to build the map, which can take a minute; after that it's cached in `backend/data/sky/`. Flying to a black hole turns on the visible sky so the lensing has something to bend. Hologram mode hides it, since the pyramid needs a black background.
- "Hologram mode" draws four views for a Pepper's ghost pyramid. Press H, or "Hide this panel", to hide the panel; the dim ☰ button in the corner brings it back. "Tour" flies somewhere new every 20 seconds, so the pyramid runs hands-free. See [docs/hologram.md](docs/hologram.md) to build the pyramid.
- "Constellation lines" draws the usual stick figures between the real stars, in 3D. From the Sun they look normal; fly a few hundred light years away and they come apart, because the stars in a constellation are at very different distances.
- Stars with known planets have a small green ring around them (untick "Ring stars with known planets" to hide them), and list their planets in the info box (name, size or mass, how long a year is there, and when it was found). Try Ran (epsilon Eridani), Pollux or Fomalhaut.
- "Place your own picture" puts a photo you took (or found) into the 3D map: pick the file, type its position (like `05h35m17s` and `-05d23m28s`, or plain numbers in hours and degrees), its distance and its width in light years. The picture stays on your computer, and it lasts until you reload the page.
- "Astronomy Picture of the Day" at the bottom of the panel shows NASA's picture for today.
- "Time machine" moves every star along its real velocity, up to 100,000 years into the past or the future. "Play" runs time forward. Constellation lines move with their stars, and the info box gives the distance and brightness from Earth for that time. Try going 28,000 years ahead: Alpha Centauri is then about 3 ly from the Sun and one of the brightest stars in our sky. (Straight lines are a good guess for this long; over millions of years, stars curve around the galaxy.)
- "HR diagram" lifts every star out of space and sorts it by colour (left is hot and blue, right cool and red) and true brightness (up is brighter). Hover or click a star to see its values. Stars whose colour hasn't been measured fade out.
- "3D glasses" gives real depth. "Red-cyan glasses" needs a pair of cheap paper anaglyph glasses (red on the left eye). "Side by side" is for a phone in a cardboard VR viewer. Whatever you flew to sits at the screen's surface; nearer stars float out of it.
- "Save pictures, videos and 3D quilts" saves a PNG of the view, records a video (MP4 or WebM, depending on the browser), or draws a quilt for a Looking Glass display (see [docs/hologram.md](docs/hologram.md)).
- "ASCII art mode" redraws the whole scene as text characters, coloured like the stars. It's slower, so load fewer stars if it stutters.

One unit in the scene is one light year, and the Sun is at the centre. The circular grid lies in the plane of Earth's equator, with the north celestial pole straight up.

## Run everything from one command

Once you've installed both parts (above), you can skip the second window:

```powershell
cd frontend
npm run build          # once, and again after you change the frontend
cd ..\backend
uvicorn app.main:app
```

Then open http://127.0.0.1:8000. The backend serves the built site from `frontend/dist` as well as the API, so this is also how you'd put it on a server. Use the two-window setup while you're changing the frontend, because Vite reloads the page as you save.

## Put an online demo on GitHub Pages

GitHub Pages only serves files, so the demo is the frontend built with `VITE_DEMO=1` plus a snapshot of the API's answers for the stars within 300 ly. The radius slider is locked there, and NASA's picture of the day and "Place your own picture" are hidden, because they need the live backend.

1. In the repository on GitHub, open Settings, then Pages, and set Source to "GitHub Actions".
2. Open the Actions tab, pick "demo site" and press "Run workflow".

The site appears at `https://<your user name>.github.io/<repository name>/`. It only changes when you run the workflow again. To try the demo build on your own computer:

```powershell
cd frontend
$env:VITE_DEMO = "1"; npm run build; Remove-Item Env:VITE_DEMO
cd ..\backend
python -m app.demo_export --out ..\frontend\dist\demo-data
cd ..\frontend
npx vite preview
```

Run `npm run build` again afterwards, so `frontend/dist` is the normal app again (the backend serves whatever is there).

## Endpoints

| Endpoint | What it returns |
| --- | --- |
| `GET /api/health` | `{ok, stars}` with the number of stars loaded |
| `GET /api/stars?max_dist_ly=&max_mag=&limit=` | Stars as parallel arrays: `x, y, z` (light years), `r, g, b` (colour 0..1), `mag`, `name`, `ci` (B-V, or null), `vx, vy, vz` (ly per 1000 years), ... |
| `GET /api/stars/named` | Only the stars with a proper name, for labels |
| `GET /api/objects` | Nebulas and black holes with `x, y, z`, size or mass, and a short description |
| `GET /api/objects/{id}/image` | A picture of a nebula from NASA's image library, downloaded once and cached in `backend/data/images/` |
| `GET /api/planets` | Known exoplanets around stars in the catalog, as parallel arrays (`star_id`, `name`, `period_days`, ...) |
| `GET /api/constellations` | Constellation stick figures as pairs of real stars with `x, y, z` |
| `GET /api/sky` | The sky backdrops you can pick (visible, infrared, X-ray, radio) |
| `GET /api/sky/{band}` | A whole-sky JPEG map from NASA's SkyView: x is RA (0h at the left), y is Dec (+90 at the top). Built once, then cached |
| `GET /api/place?ra=&dec=&dist_ly=` | Where a sky position is in 3D (`x, y, z`), for placing your own pictures |
| `GET /api/apod?date=` | NASA's Astronomy Picture of the Day (today if no date), cached in `backend/data/apod/` |

## Things to read in the code

Backend:

- `app/data.py` `sky_to_cartesian`: how right ascension, declination and distance become x, y, z.
- `app/colors.py`: how a star's B-V colour index becomes a temperature and then an RGB colour.
- `app/main.py`: why the API sends columns of numbers instead of a list of objects.
- `app/demo_export.py`: how the online demo gets its data without a server, by asking the real endpoints once and saving the answers.

Frontend:

- `src/astro.ts`: the distance modulus, which says how bright a star looks from any distance. This is why stars blaze as you fly up to them.
- `src/starField.ts`: the vertex shader runs that same formula on the graphics card for every star, every frame.
- `src/picking.ts`: how a mouse click is matched to a star by projecting stars onto the screen.
- `src/flyCamera.ts`: the camera, written by hand. Two angles (yaw and pitch) become a direction, cross products turn that into a full rotation, and `lerp` plus an easing curve make the smooth flights.
- `src/main.ts`: how ASCII mode swaps the renderer for three.js's `AsciiEffect`.

Step 3, nebulas and black holes:

- `backend/app/objects.py`: the hand-picked list, written in astronomers' notation (`"05h35m17s"`), and the Schwarzschild radius formula.
- `backend/app/images.py`: calling a real web API (NASA's), and caching the answer on disk.
- `frontend/src/nebulaCloud.ts`, used by `src/objects.ts`: making up believable depth for a flat photo. A seeded random number generator, a bell curve, and reading pixel colours from a picture.
- `frontend/src/lens.ts` then `src/lensing.ts`: the lens equation in TypeScript, then the same maths as a shader that bends the whole picture. Fly to Gaia BH1 to see it: the bubble of stars around the Sun gets wrapped into a ring.

Step 4, the hologram:

- `frontend/src/hologram/layout.ts`: where the four views go, and the 45-degree pyramid maths that also makes the cutting template.
- `frontend/src/hologram/hologram.ts`: rendering the scene four times into off-screen pictures, then laying them out turned in a plus shape.

Step 5, live data:

- `backend/app/apod.py`: a second NASA API, with an API key read from an environment variable, a cache with one file per day, and a fallback to yesterday when today's picture isn't up yet.
- `backend/app/planets.py`: a query in ADQL (SQL for astronomy) against the NASA Exoplanet Archive, then joining two catalogs that name stars differently, using their catalog numbers.
- `frontend/src/planets.ts`: turning parallel arrays into a `Map`, so the info box can find a star's planets instantly every frame.
- `backend/app/constellations.py`: matching points on the sky to catalog stars with one matrix multiplication (the dot product of two unit vectors is the cosine of the angle between them).
- `backend/app/place.py` and `frontend/src/ownPicture.ts`: reading a file in the browser without uploading it (a `blob:` address), and reusing the backend's astropy code so your picture lines up with the catalog.
- `frontend/src/apod.ts`: building HTML safely from someone else's text, and only fetching when the card is opened.

The sky backdrop:

- `backend/app/sky.py`: downloading FITS files (the telescope file format), using the WCS in their header to find which pixel looks where, resampling onto a plain RA/Dec map, an asinh stretch, and combining three filters into one colour picture.
- `frontend/src/sky.ts`: a ball that moves with the camera so it looks infinitely far away, and a shader that turns each viewing direction into RA and Dec.

Time, the HR diagram and real depth:

- `frontend/src/timeTravel.ts`: position plus velocity times time, and where the velocities come from (proper motion plus the Doppler shift).
- `frontend/src/hrDiagram.ts`: mapping colour and true brightness onto a chart, and morphing between two layouts with an easing curve. `src/starField.ts` has the `uFlat` uniform that makes every star visible on the chart.
- `frontend/src/stereo.ts`: two eyes, and why they have to be light years apart here.
- `frontend/src/quilt.ts` then `src/quiltRender.ts`: a fan of cameras, the projection matrix shear that keeps them all aimed at the same spot, and reading pixels back from the graphics card.
- `frontend/src/capture.ts`: recording a canvas to video with `MediaRecorder`.

## Try this yourself

Each step has code challenges with tests:

- Step 2: `frontend/challenges/step2/README.md` (`npm run challenge step2`)
- Step 3: `backend/challenges/step3/README.md` (`python -m pytest challenges/step3`), then `frontend/challenges/step3/README.md` (`npm run challenge step3`)
- Step 4: `frontend/challenges/step4/README.md` (`npm run challenge step4`), which ends with building the pyramid
- Sky backdrop: `backend/challenges/sky/README.md` (`python -m pytest challenges/sky`), then `frontend/challenges/sky/README.md` (`npm run challenge sky`)

Everything added after step 4 (NASA pictures, planets, constellations, phones, the demo site, the sky) is taught in nine lessons in [docs/lessons/](docs/lessons/README.md), each with its own challenges (`lesson1` to `lesson8`, plus `sky`).

The ideas below are more open-ended.

1. Add a `min_dist_ly` filter to `/api/stars`.
2. Add `/api/stars/{id}` that returns one star with all its columns.
3. Change `bv_to_kelvin` to print the temperature of Sirius, Betelgeuse and the Sun. Do they match what you can look up?
4. Fly to Betelgeuse and look back toward the Sun. Can you still see it? Check the "Magnitude from here" in the info box.
5. Change `MAX_LABELS` in `src/labels.ts`, or the `3.0` in the shader's `size` line, and see what changes.
6. Add a key that toggles the grid on and off (`grid.visible = !grid.visible`).
7. Colour stars by spectral type letter (O, B, A, F, G, K, M) instead of their B-V colour.

## What's next

All four steps of the plan are done, and step 5 has started:

- Done: live data. NASA's Astronomy Picture of the Day is in the panel, and stars with known exoplanets list them in the info box.
- Done: phone support, so the hologram can run on a phone lying flat (touch controls and a button to hide the panel).
- Done: the real sky. Whole-sky telescope surveys from NASA's SkyView behind everything, in four bands.
- Done: your own pictures. Place a photo you took in the 3D map, and nebulas (yours and the built-in ones) get a cloud of glowing dots, so they look 3D from every side.
- Next: Gaia DR3 instead of HYG. Over a billion stars, loaded in chunks as you fly.
- Done: real depth. Red-cyan glasses, side-by-side VR, and quilt images for a Looking Glass display.
- Next: drive a Looking Glass live from the browser (its WebXR library), instead of saving quilts.

See [docs/overnight-log.md](docs/overnight-log.md) for what was built on the night of 9 December and why.

## Credits

- Star data: the [HYG database](https://github.com/astronexus/HYG-Database) by David Nash (CC BY-SA 4.0).
- Constellation lines: [d3-celestial](https://github.com/ofrohn/d3-celestial) by Olaf Frohn (BSD 3-clause, see `backend/app/static_data/LICENSE-d3-celestial.txt`).
- Pictures and data from NASA's Image and Video Library, Astronomy Picture of the Day and the NASA Exoplanet Archive.
- Sky backdrops from [NASA's SkyView](https://skyview.gsfc.nasa.gov): the Mellinger all-sky mosaic (Axel Mellinger), IRIS/IRAS 100 micron, the ROSAT All-Sky Survey and the Haslam 408 MHz survey.
