// Talks to the FastAPI backend from step 1. In development Vite forwards
// /api/... to http://127.0.0.1:8000 (see vite.config.ts).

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

async function getJson<T>(url: string): Promise<T> {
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

export function fetchObjects(): Promise<SkyObject[]> {
  return getJson<SkyObject[]>("/api/objects");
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
  const resp = await fetch(`/api/place?${q}`);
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
}

export function fetchConstellations(): Promise<ConstellationColumns> {
  return getJson<ConstellationColumns>("/api/constellations");
}
