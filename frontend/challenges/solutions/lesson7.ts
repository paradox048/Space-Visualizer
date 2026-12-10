// Answers for lesson 7.

export interface Point2 { x: number; y: number }

export function twoFingerChange(a0: Point2, b0: Point2, a1: Point2, b1: Point2) {
  const d0 = Math.hypot(b0.x - a0.x, b0.y - a0.y);
  const d1 = Math.hypot(b1.x - a1.x, b1.y - a1.y);
  return {
    scale: d0 > 0 ? d1 / d0 : 1,
    dx: (a1.x + b1.x) / 2 - (a0.x + b0.x) / 2,
    dy: (a1.y + b1.y) / 2 - (a0.y + b0.y) / 2,
  };
}

export function placeFromHash(hash: string): string | null {
  if (hash.length <= 1) return null;
  return decodeURIComponent(hash.slice(1));
}

export function hashForPlace(name: string): string {
  return "#" + encodeURIComponent(name);
}

export interface TourObject { name: string; kind: string }

export function tourStops(objects: TourObject[], stars: string[]): string[] {
  const groups = [
    objects.filter((o) => o.kind === "nebula").map((o) => o.name),
    objects.filter((o) => o.kind === "black_hole").map((o) => o.name),
    stars,
  ];
  const stops: string[] = [];
  const longest = Math.max(...groups.map((g) => g.length));
  for (let i = 0; i < longest; i++) {
    for (const g of groups) if (i < g.length) stops.push(g[i]);
  }
  return stops;
}
