// Answers for lesson 8.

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

export function apiUrl(apiPath: string, demo: boolean, base: string): string {
  if (!demo) return apiPath;
  const file = demoPath(apiPath);
  if (file === null) throw new Error("This needs the full app with its backend; the online demo can't do it.");
  return `${base}demo-data/${file}`;
}
