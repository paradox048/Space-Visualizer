// SPOILERS: answers to the step 3 frontend challenges. Try them yourself first!

export function lensSourceOffset(dx: number, dy: number, einsteinRadius: number): [number, number] {
  const r2 = dx * dx + dy * dy;
  if (r2 === 0) return [0, 0];
  const k = 1 - (einsteinRadius * einsteinRadius) / r2;
  return [dx * k, dy * k];
}

export function magnification(theta: number, einsteinRadius: number): number {
  return Math.abs(1 / (1 - Math.pow(einsteinRadius / theta, 4)));
}

export function realEinsteinRadiusMas(massMsun: number, lensDistLy: number, sourceDistLy: number): number {
  const G = 6.674e-11, c = 2.998e8, mSun = 1.989e30, ly = 9.461e15;
  const dl = lensDistLy * ly;
  const ds = sourceDistLy * ly;
  const radians = Math.sqrt(((4 * G * massMsun * mSun) / (c * c)) * ((ds - dl) / (dl * ds)));
  return ((radians * 180) / Math.PI) * 3600 * 1000;
}
