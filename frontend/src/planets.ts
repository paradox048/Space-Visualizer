// Known exoplanets, from GET /api/planets (step 5), looked up by star.
//
// The backend sends every planet once, as parallel arrays like /api/stars.
// We file them in a Map keyed by the star's catalog id, so finding a star's
// planets is instant. That matters: the info box is redrawn every frame.

import type { PlanetColumns } from "./api";

export interface Planet {
  name: string;
  periodDays: number | null;
  radiusEarth: number | null;
  massEarth: number | null;
  year: number | null;
  method: string;
}

export function planetsByStar(cols: PlanetColumns): Map<number, Planet[]> {
  const map = new Map<number, Planet[]>();
  for (let i = 0; i < cols.count; i++) {
    const list = map.get(cols.star_id[i]) ?? [];
    list.push({
      name: cols.name[i],
      periodDays: cols.period_days[i],
      radiusEarth: cols.radius_earth[i],
      massEarth: cols.mass_earth[i],
      year: cols.year[i],
      method: cols.method[i],
    });
    map.set(cols.star_id[i], list);
  }
  return map;
}

/** "2,690 days" for long orbits, "4.2 days" for short ones, "11.2 hours" for very short. */
export function formatPeriod(days: number): string {
  if (days < 1) return `${(days * 24).toFixed(1)} hours`;
  if (days < 100) return `${days.toFixed(1)} days`;
  if (days < 3650) return `${Math.round(days).toLocaleString("en-US")} days`;
  return `${(days / 365.25).toFixed(0)} years`;
}

/** One short line per planet, for the info box. Plain text: escape it before using it as HTML. */
export function planetLine(p: Planet): string {
  const size =
    p.radiusEarth !== null ? `${p.radiusEarth.toFixed(1)}× Earth's size`
    : p.massEarth !== null ? `${p.massEarth.toFixed(0)}× Earth's mass`
    : "";
  const parts = [p.name, size, p.periodDays !== null ? `year of ${formatPeriod(p.periodDays)}` : "", p.year ? `found ${p.year}` : ""];
  return parts.filter(Boolean).join(", ");
}
