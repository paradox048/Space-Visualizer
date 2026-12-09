// Lesson 8 challenges. Replace each `throw` with your code.
// Run the tests with:  npm run challenge lesson8

/**
 * 1. Which demo-data file stands in for an API path? null if the demo has none.
 *   /api/stars?max_dist=300      -> "stars.json"   (ignore the ?query)
 *   /api/stars/named             -> "named.json"
 *   /api/objects                 -> "objects.json"
 *   /api/planets                 -> "planets.json"
 *   /api/constellations          -> "constellations.json"
 *   /api/objects/<id>/image      -> "images/<id>.jpg"  (id: a-z, 0-9, _ and -)
 */
export function demoPath(apiPath: string): string | null {
  throw new Error("TODO: challenge 1");
}

/**
 * 2. Where to fetch from. Not a demo: the API path unchanged. A demo:
 * base + "demo-data/" + the file, or throw an Error if there's no file.
 */
export function apiUrl(apiPath: string, demo: boolean, base: string): string {
  throw new Error("TODO: challenge 2");
}
