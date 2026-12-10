// Talks to the FastAPI backend from step 1. In development Vite forwards
// /api/... to http://127.0.0.1:8000 (see vite.config.ts).
//
// The static demo build (VITE_DEMO=1, for GitHub Pages) has no backend, so it
// reads a snapshot of the answers from demo-data/ instead (written by
// backend/app/demo_export.py).

/** True in the static demo build. */
export const isDemo = import.meta.env.VITE_DEMO === "1";

/** How far out the demo's star snapshot goes, in light years. */
export const DEMO_RADIUS_LY = Number(import.meta.env.VITE_DEMO_RADIUS ?? 300);

/**
 * The demo-data file that stands in for an API path, or null if the demo has
 * none (APOD and placing your own picture need the live backend).
 * backend/app/demo_export.py writes the same names.
 */
export function demoPath(apiPath: string): string | null {
  const path = apiPath.split("?")[0];
  const image = /^\/api\/objects\/([a-z0-9_-]+)\/image$/.exec(path);
  if (image) return `images/${image[1]}.jpg`;
  const files: Record<string, string> = {
    "/api/stars": "stars.json",
    "/api/stars/named": "named.json",
    "/api/objects": "objects.json",
    "/api/planets": "planets.json",
    "/api/constellations": "constellations.json",
  };
  return files[path] ?? null;
}

/** Where to fetch an API path from: the backend, or the demo's snapshot. */
export function apiUrl(apiPath: string, demo = isDemo, base = import.meta.env.BASE_URL): string {
  if (!demo) return apiPath;
  const file = demoPath(apiPath);
  if (file === null) throw new Error("This needs the full app with its backend; the online demo can't do it.");
  return `${base}demo-data/${file}`;
}

/** The columnar JSON that GET /api/stars returns: one array per column. */
export interface StarColumns {
  count: number;
  id: number[];
  name: string[];
  x: number[];
  y: number[];
  z: number[];
  dist_ly: number[];
  mag: number[];
  absmag: number[];
  r: number[];
  g: number[];
  b: number[];
  spect: string[];
  con: string[];
  /** B-V colour index, for the HR diagram. Missing in demo snapshots made before it existed. */
  ci?: (number | null)[];
  /** Velocity in light years per 1000 years (equatorial frame), for the time machine. */
  vx?: number[];
  vy?: number[];
  vz?: number[];
}

export interface NamedStar {
  id: number;
  name: string;
  x: number;
  y: number;
  z: number;
  dist_ly: number;
  mag: number;
}

async function getJson<T>(apiPath: string): Promise<T> {
  const url = apiUrl(apiPath);
  const resp = await fetch(url);
  if (!resp.ok) throw new Error(`${url} answered ${resp.status}`);
  return (await resp.json()) as T;
}

export function fetchStars(maxDistLy: number): Promise<StarColumns> {
  return getJson<StarColumns>(`/api/stars?max_dist_ly=${maxDistLy}`);
}

export function fetchNamedStars(maxDistLy = 1000): Promise<NamedStar[]> {
  return getJson<NamedStar[]>(`/api/stars/named?max_dist_ly=${maxDistLy}`);
}

/** A nebula or black hole from GET /api/objects (step 3). */
export interface SkyObject {
  id: string;
  name: string;
  kind: "nebula" | "black_hole";
  about: string;
  ra_hours: number;
  dec_deg: number;
  dist_ly: number;
  x: number;
  y: number;
  z: number;
  /** Nebulas only: rough width in light years, and a picture URL. */
  size_ly?: number;
  image?: string;
  /** Black holes only. */
  mass_msun?: number;
  schwarzschild_km?: number;
}

export async function fetchObjects(): Promise<SkyObject[]> {
  const objects = await getJson<SkyObject[]>("/api/objects");
  // Picture links are API paths too, so point them at the demo's copies.
  return objects.map((o) => (o.image ? { ...o, image: apiUrl(o.image) } : o));
}

/** NASA's Astronomy Picture of the Day, from GET /api/apod (step 5). */
export interface Apod {
  date: string;
  title: string;
  explanation: string;
  media_type: "image" | "video" | string;
  url: string;
  hdurl?: string;
  thumbnail_url?: string;
  copyright?: string;
}

export function fetchApod(): Promise<Apod> {
  return getJson<Apod>("/api/apod");
}

/** Known exoplanets from GET /api/planets (step 5), as parallel arrays. */
export interface PlanetColumns {
  count: number;
  /** The HYG id of the star each planet goes around (the same as StarColumns.id). */
  star_id: number[];
  name: string[];
  host: string[];
  period_days: (number | null)[];
  radius_earth: (number | null)[];
  mass_earth: (number | null)[];
  year: (number | null)[];
  method: string[];
}

export function fetchPlanets(): Promise<PlanetColumns> {
  return getJson<PlanetColumns>("/api/planets");
}

/** Where a sky position is in 3D, from GET /api/place (for your own pictures). */
export interface Placement {
  ra_hours: number;
  dec_deg: number;
  dist_ly: number;
  x: number;
  y: number;
  z: number;
}

export async function fetchPlacement(ra: string, dec: string, distLy: number): Promise<Placement> {
  const q = new URLSearchParams({ ra, dec, dist_ly: String(distLy) });
  const resp = await fetch(apiUrl(`/api/place?${q}`));
  if (!resp.ok) {
    // FastAPI puts the reason in "detail".
    const body = await resp.json().catch(() => ({}));
    throw new Error(typeof body.detail === "string" ? body.detail : "That position or distance doesn't look right.");
  }
  return (await resp.json()) as Placement;
}

/** Constellation stick figures from GET /api/constellations: each line joins two real stars. */
export interface ConstellationColumns {
  count: number;
  /** The constellation's three-letter name, like "Ori" for Orion. */
  name: string[];
  a_id: number[];
  b_id: number[];
  x1: number[]; y1: number[]; z1: number[];
  x2: number[]; y2: number[]; z2: number[];
  /** Each end's velocity in ly per 1000 years, for the time machine. */
  vx1?: number[]; vy1?: number[]; vz1?: number[];
  vx2?: number[]; vy2?: number[]; vz2?: number[];
}

export function fetchConstellations(): Promise<ConstellationColumns> {
  return getJson<ConstellationColumns>("/api/constellations");
}

/** An all-sky backdrop from GET /api/sky: a real telescope survey. */
export interface SkyBand {
  id: string;
  label: string;
  about: string;
  /** A JPEG map: x is right ascension (0h at the left), y is declination (+90 at the top). */
  image: string;
}

export function fetchSkyBands(): Promise<SkyBand[]> {
  return getJson<SkyBand[]>("/api/sky");
}
