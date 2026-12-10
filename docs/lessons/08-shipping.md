# Lesson 8: Shipping it: one command, a demo site, a README

PRs: 21 (run the whole app from one command), 23 (README for a portfolio,
plus accessibility fixes), 24 (online demo for GitHub Pages).

## The problem

Until PR 21, running the app meant two PowerShell windows: the backend
(uvicorn) and the frontend (Vite's dev server, which forwards `/api` to the
backend). Fine while you're changing code. But to show someone, or put it on
a server, you want one thing to start. And to show it in a portfolio, you
want a link people can just click, with no install at all.

## The idea: in production, the frontend is just files

`npm run build` turns the TypeScript into plain HTML, JS and CSS in
`frontend/dist/`. A browser needs nothing else. Any web server can hand those
files out, including FastAPI.

`backend/app/main.py`:

```python
FRONTEND_DIST = Path(os.environ.get("FRONTEND_DIST", Path(__file__).resolve().parents[2] / "frontend" / "dist"))

def mount_frontend(target: FastAPI, dist: Path) -> bool:
    """Serve the built frontend at / if it exists. Returns whether it did.

    This has to come after every /api route: FastAPI checks routes in order,
    and the site at / would otherwise answer for everything.
    """
    if not (dist / "index.html").is_file():
        return False
    target.mount("/", StaticFiles(directory=dist, html=True), name="frontend")
    return True

if mount_frontend(app, FRONTEND_DIST):
    print(f"Serving the built frontend from {FRONTEND_DIST}")
```

- `StaticFiles(..., html=True)` serves `index.html` for `/`.
- **Order matters.** A mount at `/` matches *every* path. If it came first,
  `/api/stars` would look for a file called `api/stars` and 404. Mounted
  last, the API routes get first pick.
- `parents[2]` walks up from `backend/app/main.py` to the repo root. Using
  `__file__` instead of the current folder means it works wherever you start
  uvicorn from.
- `FRONTEND_DIST` can be overridden with an environment variable, like
  `NASA_API_KEY` in lesson 2.
- If there's no build, it does nothing, so the two-window setup still works.

## The idea: a demo with no server at all (PR 24)

GitHub Pages is free but only serves files. No Python. So the demo is:

1. The frontend built with `VITE_DEMO=1`.
2. A **snapshot** of the API's answers saved as JSON files next to it.

`backend/app/demo_export.py` calls the real endpoints (through FastAPI's
`TestClient`, so no server needs to run) and saves each answer:

```python
FILES = {
    "stars.json": "/api/stars",
    "named.json": "/api/stars/named",
    "objects.json": "/api/objects",
    "planets.json": "/api/planets",
    "constellations.json": "/api/constellations",
}
```

plus each nebula's picture as `images/<id>.jpg`.

On the frontend, every fetch goes through `apiUrl` in `frontend/src/api.ts`:

```ts
export function demoPath(apiPath: string): string | null {
  const path = apiPath.split("?")[0];
  const image = /^\/api\/objects\/([a-z0-9_-]+)\/image$/.exec(path);
  if (image) return `images/${image[1]}.jpg`;
  const files: Record<string, string> = { "/api/stars": "stars.json", /* ... */ };
  return files[path] ?? null;
}

export function apiUrl(apiPath: string, demo = isDemo, base = import.meta.env.BASE_URL): string {
  if (!demo) return apiPath;
  const file = demoPath(apiPath);
  if (file === null) throw new Error("This needs the full app with its backend; the online demo can't do it.");
  return `${base}demo-data/${file}`;
}
```

Things to notice:

- `split("?")[0]` drops the query: the demo has *one* star file, whatever
  radius you ask for. That's why the radius slider is locked in the demo.
- The image id regex only allows `a-z0-9_-`, so a path like
  `/api/objects/../../x/image` can't reach outside the folder. The Python side
  uses the same `SAFE_ID` rule. **Keep the two lists in step**: that's why
  there's a comment on both.
- `import.meta.env.VITE_DEMO` is filled in by Vite **at build time**. The
  built JS literally contains `"1" === "1"`, and code for the other case
  can be dropped.
- `BASE_URL`: a project site lives at `/Space-Visualizer/`, not `/`. Paths
  must start from there.
- Features that need the live backend (APOD, placing your own picture) are
  hidden in the demo, instead of showing an error.

`.github/workflows/pages.yml` runs all this on GitHub's machines when you
press "Run workflow": build with `VITE_DEMO=1`, run `demo_export`, upload
`frontend/dist`, deploy.

## The idea: a README is for a stranger (PR 23)

A portfolio README has about 10 seconds to make someone keep reading. PR 23
reorganised it:

1. A two-line pitch and a hero image first (`docs/hero.png`, four screenshots
   in one). People look before they read.
2. A feature list, the tech stack, and a mermaid diagram of how data flows
   from NASA to the screen (GitHub draws mermaid diagrams for you).
3. A quick start that points to the one-command setup and the challenges.
4. The detailed Windows instructions and "Things to read in the code" below that.

The accessibility fixes in the same PR, in `index.html` and `style.css`:

- The status line is a **live region** (`aria-live`), so screen readers
  announce "Loading stars…" without you moving to it.
- The 3D view has a label that says how to use it, since a canvas is
  otherwise silent to a screen reader.
- Panel controls show a clear outline (`:focus-visible`) when you move
  through them with Tab.

## Challenges

```powershell
cd frontend
npm run challenge lesson8
```

1. **`demoPath(apiPath)`**. The tests include a sneaky `../` path.
   - Hint: `/^\/api\/objects\/([a-z0-9_-]+)\/image$/.exec(path)` gives you the id in `[1]`.
2. **`apiUrl(apiPath, demo, base)`**.

Bonus (no tests): build the demo on your own computer and look at it:

```powershell
cd frontend
$env:VITE_DEMO = "1"; npm run build; Remove-Item Env:VITE_DEMO
cd ..\backend
python -m app.demo_export --out ..\frontend\dist\demo-data --radius 300
cd ..\frontend
npx vite preview
```

## Check yourself

- What happens if `mount_frontend` is called before the `/api` routes are defined?
- Why can't the demo show the Astronomy Picture of the Day?
- What would a visitor see if `demoPath` and `demo_export.py` disagreed about a file name?
- What's the difference between `npm run dev` and `npm run build` + `vite preview`?
