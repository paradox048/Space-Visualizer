// The hands-free tour for the hologram: fly somewhere new every few seconds,
// so a phone lying under the pyramid keeps showing something different.

/** Stars with known planets that are always in the catalog (see the README). */
export const TOUR_STARS = ["Ran", "Pollux", "Fomalhaut"];

export interface TourObject {
  name: string;
  kind: string;
}

/**
 * The places to visit, in order: nebulas, black holes and stars taken in
 * turn, so you don't see five nebulas in a row. Stars that aren't loaded are
 * skipped.
 */
export function tourStops(objects: TourObject[], starNames: Set<string>): string[] {
  const groups = [
    objects.filter((o) => o.kind === "nebula").map((o) => o.name),
    objects.filter((o) => o.kind === "black_hole").map((o) => o.name),
    TOUR_STARS.filter((s) => starNames.has(s)),
  ];
  const stops: string[] = [];
  const longest = Math.max(...groups.map((g) => g.length));
  for (let i = 0; i < longest; i++) {
    for (const g of groups) if (i < g.length) stops.push(g[i]);
  }
  return stops;
}
