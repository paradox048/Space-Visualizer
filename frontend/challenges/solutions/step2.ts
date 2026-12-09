// SPOILERS: answers to the step 2 challenges. Try them yourself first!

export type Vec3 = [number, number, number];

export function absoluteMagnitude(apparentMag: number, distLy: number): number {
  // m = M + 5 log10(d / 10)  =>  M = m - 5 log10(d / 10)
  const distPc = distLy / 3.26156;
  return apparentMag - 5 * Math.log10(distPc / 10);
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export function cross(a: Vec3, b: Vec3): Vec3 {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}

export function normalize(v: Vec3): Vec3 {
  const len = Math.hypot(v[0], v[1], v[2]);
  return [v[0] / len, v[1] / len, v[2] / len];
}

export function forwardFromAngles(yaw: number, pitch: number): Vec3 {
  const c = Math.cos(pitch);
  return [-Math.sin(yaw) * c, Math.sin(pitch), -Math.cos(yaw) * c];
}

export function projectToScreen(point: Vec3, fovDeg: number, width: number, height: number): [number, number] | null {
  const [x, y, z] = point;
  const depth = -z; // how far in front of the camera
  if (depth <= 0) return null;
  const f = 1 / Math.tan((fovDeg * Math.PI) / 180 / 2);
  const aspect = width / height;
  const ndcX = (x * f) / aspect / depth; // -1 (left) .. 1 (right)
  const ndcY = (y * f) / depth; // -1 (bottom) .. 1 (top)
  return [(ndcX * 0.5 + 0.5) * width, (-ndcY * 0.5 + 0.5) * height];
}
