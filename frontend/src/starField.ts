// Turns the columns from /api/stars into one three.js Points object.
//
// Every star is a single vertex. A custom shader decides how big and bright
// each point is, based on how far the *camera* is from that star. Fly close to
// a star and it blazes; fly away and it fades, just like in real space.

import * as THREE from "three";
import type { StarColumns } from "./api";
import { equatorialToScene, SUN_ABSMAG } from "./astro";

/** Everything we know about the loaded stars, kept in plain typed arrays. */
export interface StarTable {
  count: number;
  /** Scene positions, 3 numbers per star, in light years. */
  positions: Float32Array;
  absmag: Float32Array;
  names: string[];
  ids: number[];
  distLy: Float32Array;
  mag: Float32Array;
  spect: string[];
  con: string[];
}

export function buildStarTable(cols: StarColumns): StarTable {
  // We add the Sun ourselves at index 0, because the catalog skips it
  // (its distance is 0).
  const n = cols.count + 1;
  const t: StarTable = {
    count: n,
    positions: new Float32Array(n * 3),
    absmag: new Float32Array(n),
    names: new Array<string>(n),
    ids: new Array<number>(n),
    distLy: new Float32Array(n),
    mag: new Float32Array(n),
    spect: new Array<string>(n),
    con: new Array<string>(n),
  };
  t.absmag[0] = SUN_ABSMAG;
  t.names[0] = "Sun";
  t.ids[0] = 0;
  t.mag[0] = -26.74;
  t.spect[0] = "G2V";
  t.con[0] = "";

  for (let i = 0; i < cols.count; i++) {
    const j = i + 1;
    const [sx, sy, sz] = equatorialToScene(cols.x[i], cols.y[i], cols.z[i]);
    t.positions[j * 3] = sx;
    t.positions[j * 3 + 1] = sy;
    t.positions[j * 3 + 2] = sz;
    t.absmag[j] = cols.absmag[i];
    t.names[j] = cols.name[i];
    t.ids[j] = cols.id[i];
    t.distLy[j] = cols.dist_ly[i];
    t.mag[j] = cols.mag[i];
    t.spect[j] = cols.spect[i];
    t.con[j] = cols.con[i];
  }
  return t;
}

const vertexShader = /* glsl */ `
  attribute vec3 aColor;
  attribute float aAbsMag;
  attribute float aHideInHr; // 1 for stars whose colour isn't known, so they have no place on the HR diagram

  uniform float uPixelRatio;
  uniform float uLimitMag;   // stars fainter than this fade out
  uniform float uSizeScale;  // 1 normally, bigger in ASCII mode
  uniform float uFlat;       // 0 normally, 1 in the HR diagram: every star visible, brighter ones bigger

  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);

    // Distance from the camera, in light years, then in parsecs.
    float distLy = max(length(mvPosition.xyz), 0.001);
    float distPc = distLy / 3.26156;

    // Apparent magnitude from where the camera is (same formula as astro.ts).
    float apparentMag = aAbsMag + 5.0 * log(distPc / 10.0) / log(10.0);
    // In the HR diagram distance means nothing, so show every star, sized by
    // its true brightness instead.
    apparentMag = mix(apparentMag, uLimitMag - 2.5 + 0.1 * aAbsMag, uFlat);

    // Brightness relative to the limit: 1 at the limit, 100 at 5 mags brighter.
    float flux = pow(10.0, -0.4 * (apparentMag - uLimitMag));

    // Faint stars get dimmer; bright stars get bigger (the 4th root keeps
    // Sirius from filling the screen).
    vAlpha = clamp(flux, 0.0, 1.0) * (1.0 - aHideInHr * uFlat);
    float size = clamp(3.0 * pow(max(flux, 1.0), 0.25), 2.0, 64.0);

    vColor = aColor;
    gl_PointSize = size * uSizeScale * uPixelRatio;
    gl_Position = projectionMatrix * mvPosition;

    // Skip stars too faint to see at all.
    if (vAlpha < 0.02) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    // gl_PointCoord runs 0..1 across the square point; turn it into a soft disc.
    float d = length(gl_PointCoord - 0.5) * 2.0;
    if (d > 1.0) discard;
    float core = exp(-d * d * 4.0);
    float glow = 0.4 * (1.0 - d);
    // With additive blending the output colour is multiplied by alpha and
    // added to what is already on screen.
    gl_FragColor = vec4(vColor * (core + glow), vAlpha);
  }
`;

export function createStarPoints(cols: StarColumns, table: StarTable): THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial> {
  const colors = new Float32Array(table.count * 3);
  colors.set([1.0, 0.95, 0.85], 0); // the Sun
  for (let i = 0; i < cols.count; i++) {
    colors[(i + 1) * 3] = cols.r[i];
    colors[(i + 1) * 3 + 1] = cols.g[i];
    colors[(i + 1) * 3 + 2] = cols.b[i];
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(table.positions, 3));
  geometry.setAttribute("aColor", new THREE.BufferAttribute(colors, 3));
  geometry.setAttribute("aAbsMag", new THREE.BufferAttribute(table.absmag, 1));

  const material = new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: {
      uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
      uLimitMag: { value: 7.0 },
      uSizeScale: { value: 1.0 },
      uFlat: { value: 0.0 },
    },
    transparent: true,
    depthWrite: false,
    // Additive blending: overlapping stars add their light together.
    blending: THREE.AdditiveBlending,
  });

  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  return points;
}
