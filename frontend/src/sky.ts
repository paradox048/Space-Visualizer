// The sky backdrop: a real telescope survey of the whole sky, painted on the
// inside of a huge ball that always stays centred on the camera. Because it
// moves with you, it looks infinitely far away, like the real sky does.
//
// The picture is a plain RA/Dec map from the backend (see backend/app/sky.py).
// For each pixel on screen, the shader asks "which direction am I looking?",
// turns that into right ascension and declination, and reads the map there.

import * as THREE from "three";

/**
 * Where in the sky map to look for a direction in the scene.
 * Returns [u, v], each 0..1: u = RA / 360 degrees, v = 0 at Dec -90 up to 1 at Dec +90.
 *
 * Scene axes are the equatorial ones turned so that north is up (see
 * equatorialToScene in astro.ts): equatorial (x, y, z) = scene (x, -z, y).
 */
export function skyUv(sx: number, sy: number, sz: number): [number, number] {
  const len = Math.hypot(sx, sy, sz);
  const ex = sx / len;
  const ey = -sz / len;
  const ez = sy / len;
  let ra = Math.atan2(ey, ex); // -pi..pi
  if (ra < 0) ra += 2 * Math.PI;
  const dec = Math.asin(Math.max(-1, Math.min(1, ez)));
  return [ra / (2 * Math.PI), 0.5 + dec / Math.PI];
}

const vertexShader = /* glsl */ `
  varying vec3 vDirection;
  void main() {
    vDirection = position; // the ball is centred on the camera, so this IS the view direction
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

// The same maths as skyUv above, on the GPU.
const fragmentShader = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uBrightness;
  varying vec3 vDirection;
  const float PI = 3.141592653589793;

  void main() {
    vec3 d = normalize(vDirection);
    vec3 eq = vec3(d.x, -d.z, d.y);           // scene -> equatorial axes
    float ra = atan(eq.y, eq.x);              // -PI..PI
    if (ra < 0.0) ra += 2.0 * PI;
    float dec = asin(clamp(eq.z, -1.0, 1.0));
    vec2 uv = vec2(ra / (2.0 * PI), 0.5 + dec / PI);
    gl_FragColor = vec4(texture2D(uMap, uv).rgb * uBrightness, 1.0);
  }
`;

export class SkyBackdrop {
  readonly mesh: THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial>;
  private textures = new Map<string, THREE.Texture>();

  constructor() {
    const material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: { uMap: { value: null }, uBrightness: { value: 0.6 } },
      side: THREE.BackSide, // we're inside the ball
      depthTest: false,
      depthWrite: false,
    });
    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(40000, 64, 32), material);
    this.mesh.renderOrder = -1000; // drawn first, behind everything
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
  }

  set brightness(value: number) {
    this.mesh.material.uniforms.uBrightness.value = value;
  }

  /** Show one band (downloading it the first time), or hide the sky with null. */
  async show(band: { id: string; image: string } | null): Promise<void> {
    if (!band) {
      this.mesh.visible = false;
      return;
    }
    let tex = this.textures.get(band.id);
    if (!tex) {
      tex = await new THREE.TextureLoader().loadAsync(band.image);
      // No mipmaps: they'd draw a thin line where RA wraps from 360 back to 0.
      tex.generateMipmaps = false;
      tex.minFilter = THREE.LinearFilter;
      tex.wrapS = THREE.RepeatWrapping;
      this.textures.set(band.id, tex);
    }
    this.mesh.material.uniforms.uMap.value = tex;
    this.mesh.visible = true;
  }

  /** Call every frame: keep the ball centred on the camera. */
  follow(camera: THREE.Camera) {
    this.mesh.position.copy(camera.position);
  }
}
