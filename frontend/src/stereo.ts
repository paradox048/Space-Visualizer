// Real depth on an ordinary screen, two ways:
//
// - Red-cyan glasses ("anaglyph"): the left eye's view is drawn in red, the
//   right eye's in cyan, on top of each other. The coloured lenses let each eye
//   see only its own picture, and your brain fuses them into depth.
// - Side by side: the two views next to each other, for a phone in a
//   cardboard VR viewer.
//
// The catch is scale. Real eyes are 6.4 cm apart, but here one unit is a light
// year, so with real eyes nothing would look 3D. We pretend the eyes are a
// thirtieth of the way to whatever you're looking at apart: a common rule of
// thumb that gives strong but comfortable depth.

import * as THREE from "three";
import { AnaglyphEffect } from "three/addons/effects/AnaglyphEffect.js";
import { StereoEffect } from "three/addons/effects/StereoEffect.js";

export type StereoMode = "off" | "anaglyph" | "side-by-side";

/** How far apart the two eyes are, for something `focusDist` light years away. */
export function eyeSeparation(focusDist: number): number {
  return Math.max(focusDist, 0.01) / 30;
}

export class StereoView {
  mode: StereoMode = "off";
  private anaglyph: AnaglyphEffect;
  private sideBySide: StereoEffect;

  constructor(private renderer: THREE.WebGLRenderer) {
    this.anaglyph = new AnaglyphEffect(renderer, innerWidth, innerHeight);
    this.sideBySide = new StereoEffect(renderer);
    this.sideBySide.setSize(innerWidth, innerHeight);
  }

  setSize(width: number, height: number) {
    this.anaglyph.setSize(width, height);
    this.sideBySide.setSize(width, height);
  }

  /** Draw one frame with depth, so that `focusDist` away sits at the screen's surface. */
  render(scene: THREE.Scene, camera: THREE.PerspectiveCamera, focusDist: number) {
    const dist = Math.max(focusDist, 0.01);
    if (this.mode === "anaglyph") {
      this.anaglyph.planeDistance = dist;
      this.anaglyph.eyeSep = eyeSeparation(dist);
      this.anaglyph.render(scene, camera);
    } else {
      camera.focus = dist; // StereoCamera aims both eyes at this distance
      this.sideBySide.setEyeSeparation(eyeSeparation(dist));
      this.sideBySide.render(scene, camera);
    }
    // The effects leave the renderer drawing into a corner or a target; put it back.
    this.renderer.setScissorTest(false);
    this.renderer.setRenderTarget(null);
  }
}
