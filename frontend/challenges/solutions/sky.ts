// SPOILERS: answers to the sky backdrop challenges. Try them yourself first!

export function sceneToEquatorial(x: number, y: number, z: number): [number, number, number] {
  // equatorialToScene: (ex, ey, ez) -> (ex, ez, -ey). So ex = x, ez = y, ey = -z.
  return [x, -z, y];
}

export function skyUv(x: number, y: number, z: number): [number, number] {
  const len = Math.hypot(x, y, z);
  const [ex, ey, ez] = sceneToEquatorial(x / len, y / len, z / len);
  let ra = Math.atan2(ey, ex);
  if (ra < 0) ra += 2 * Math.PI;
  const dec = Math.asin(Math.max(-1, Math.min(1, ez)));
  return [ra / (2 * Math.PI), 0.5 + dec / Math.PI];
}
