// Gravitational lensing as a "post-processing" pass:
//   1. draw the whole scene into an off-screen picture (a render target),
//   2. draw that picture onto the screen through a shader that bends it
//      around the black hole, using the lens equation from lens.ts.

import * as THREE from "three";
import { EINSTEIN_PER_SHADOW, radiusInPixels, SHADOW_PER_HORIZON, visualHorizonLy } from "./lens";

const vertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0); // a quad covering the screen
  }
`;

const fragmentShader = /* glsl */ `
  uniform sampler2D tScene;
  uniform vec2 uResolution;  // screen size in pixels
  uniform vec2 uCenter;      // black hole position on screen, in pixels
  uniform float uShadow;     // shadow radius in pixels
  uniform float uEinstein;   // Einstein ring radius in pixels
  varying vec2 vUv;

  void main() {
    vec2 d = vUv * uResolution - uCenter;  // this pixel, relative to the black hole
    float r = length(d);

    // Inside the shadow no light escapes.
    if (r < uShadow) {
      gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0);
      return;
    }

    // Lens equation: beta = theta - thetaE^2 / theta.
    vec2 source = uCenter + d * (1.0 - (uEinstein * uEinstein) / (r * r));
    vec4 color = texture2D(tScene, source / uResolution);

    // A thin glowing "photon ring" hugging the shadow.
    float ring = exp(-pow((r - uShadow * 1.04) / (uShadow * 0.05 + 0.75), 2.0));
    color.rgb += vec3(1.0, 0.8, 0.55) * ring * 0.7;

    gl_FragColor = color;
  }
`;

export interface Lens {
  position: THREE.Vector3;
  massMsun: number;
}

export class LensingPass {
  private target: THREE.WebGLRenderTarget;
  private quadScene = new THREE.Scene();
  private quadCamera = new THREE.Camera();
  private material: THREE.ShaderMaterial;
  private tmp = new THREE.Vector3();

  /**
   * `fixedSize` is for drawing into an off-screen picture of a set size (the
   * hologram's four views). Leave it out to follow the screen size.
   */
  constructor(private renderer: THREE.WebGLRenderer, private fixedSize?: THREE.Vector2) {
    const size = fixedSize?.clone() ?? renderer.getDrawingBufferSize(new THREE.Vector2());
    this.target = new THREE.WebGLRenderTarget(size.x, size.y, { samples: 4 });
    this.material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: {
        tScene: { value: this.target.texture },
        uResolution: { value: size },
        uCenter: { value: new THREE.Vector2() },
        uShadow: { value: 0 },
        uEinstein: { value: 0 },
      },
      depthTest: false,
    });
    this.quadScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.material));
  }

  setSize() {
    if (this.fixedSize) return;
    const size = this.renderer.getDrawingBufferSize(new THREE.Vector2());
    this.target.setSize(size.x, size.y);
    this.material.uniforms.uResolution.value.copy(size);
  }

  /**
   * Draw the scene, bent by whichever black hole looks biggest right now.
   * Returns false (and draws nothing) if no black hole is big enough on screen
   * to matter, so the caller can just render normally.
   * `output` is where the result goes: null for the screen, or an off-screen picture.
   */
  render(
    scene: THREE.Scene,
    camera: THREE.PerspectiveCamera,
    lenses: Lens[],
    output: THREE.WebGLRenderTarget | null = null,
  ): boolean {
    const res = this.material.uniforms.uResolution.value as THREE.Vector2;
    let best: { x: number; y: number; shadow: number } | null = null;

    for (const lens of lenses) {
      const dist = lens.position.distanceTo(camera.position);
      const shadowLy = visualHorizonLy(lens.massMsun) * SHADOW_PER_HORIZON;
      const shadow = radiusInPixels(shadowLy, dist, camera.fov, res.y);
      if (!isFinite(shadow)) continue;

      this.tmp.copy(lens.position).project(camera);
      if (this.tmp.z > 1) continue; // behind us
      const x = (this.tmp.x * 0.5 + 0.5) * res.x;
      const y = (this.tmp.y * 0.5 + 0.5) * res.y; // GPU pixels count up from the bottom
      // Skip it if the lensed area is entirely off screen.
      const reach = shadow * EINSTEIN_PER_SHADOW * 3;
      if (x < -reach || x > res.x + reach || y < -reach || y > res.y + reach) continue;
      if (!best || shadow > best.shadow) best = { x, y, shadow };
    }

    if (!best || best.shadow < 0.75) return false;

    const u = this.material.uniforms;
    u.uCenter.value.set(best.x, best.y);
    u.uShadow.value = best.shadow;
    u.uEinstein.value = best.shadow * EINSTEIN_PER_SHADOW;

    this.renderer.setRenderTarget(this.target);
    this.renderer.render(scene, camera);
    this.renderer.setRenderTarget(output);
    this.renderer.render(this.quadScene, this.quadCamera);
    return true;
  }
}
