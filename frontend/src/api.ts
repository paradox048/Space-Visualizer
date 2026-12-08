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
