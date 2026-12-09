// The Pepper's ghost render mode.
//
// We draw the scene four times, from the front, right, back and left of the
// thing you're looking at, each into its own off-screen picture. Then we lay
// those four pictures out in a plus shape (see layout.ts), each turned so its
// top points away from the centre. A clear pyramid on the screen reflects
// each picture toward a different side, so it looks like the object floats
// inside the pyramid and you can walk around it.

import * as THREE from "three";
import { hologramLayout, rotateAroundY } from "./layout";
import { LensingPass, type Lens } from "../lensing";

const RENDER_SIZE = 512;

export class HologramRenderer {
  /** Spin the object slowly, in radians per second. */
  spinSpeed = 0.3;
  spinning = true;
  /** Turn every picture upside down, for pyramids that sit the other way up. */
  flipped = false;

  private targets: THREE.WebGLRenderTarget[] = [];
  private quads: THREE.Mesh[] = [];
  private viewCamera = new THREE.PerspectiveCamera(40, 1, 0.01, 100000);
  private composite = new THREE.Scene();
  private compositeCamera = new THREE.OrthographicCamera(0, 1, 1, 0, -1, 1);
  private spin = 0;
  /** Bends each view around a black hole, like the normal view does. */
  private lensing: LensingPass;

  constructor(private renderer: THREE.WebGLRenderer) {
    this.lensing = new LensingPass(renderer, new THREE.Vector2(RENDER_SIZE, RENDER_SIZE));
    for (let i = 0; i < 4; i++) {
      const target = new THREE.WebGLRenderTarget(RENDER_SIZE, RENDER_SIZE, { samples: 4 });
      const quad = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: target.texture }));
      this.targets.push(target);
      this.quads.push(quad);
      this.composite.add(quad);
    }
  }

  /**
   * Draw one frame. `focus` is what floats in the pyramid; `eye` is where the
   * main camera is, which sets the starting angle and how close we are.
   * `lenses` are the black holes, so each view can bend light around them.
   */
  render(scene: THREE.Scene, focus: THREE.Vector3, eye: THREE.Vector3, dt: number, lenses: Lens[] = []) {
    if (this.spinning) this.spin += this.spinSpeed * dt;

    // Our offset from the focus point. If we're right on top of it, back off a bit.
    const offset = eye.clone().sub(focus);
    if (offset.lengthSq() < 1e-6) offset.set(0, 0, 3);

    // 1. Render the four views into their off-screen pictures.
    for (let i = 0; i < 4; i++) {
      // A quarter turn around the object for each view.
      const [x, y, z] = rotateAroundY(offset.x, offset.y, offset.z, this.spin + (i * Math.PI) / 2);
      this.viewCamera.position.set(focus.x + x, focus.y + y, focus.z + z);
      this.viewCamera.lookAt(focus);
      // three.js only refreshes a camera's matrices when it draws with it. The
      // lensing pass projects the black hole with this camera first, so do it now.
      this.viewCamera.updateMatrixWorld();
      // Through the lensing shader if a black hole is in view, otherwise plainly.
      if (this.lensing.render(scene, this.viewCamera, lenses, this.targets[i])) continue;
      this.renderer.setRenderTarget(this.targets[i]);
      this.renderer.clear();
      this.renderer.render(scene, this.viewCamera);
    }
    this.renderer.setRenderTarget(null);

    // 2. Lay the four pictures out in a plus shape on a flat 2D "scene".
    const size = this.renderer.getSize(new THREE.Vector2());
    const cam = this.compositeCamera;
    cam.right = size.x;
    cam.top = size.y;
    cam.updateProjectionMatrix();

    hologramLayout(size.x, size.y).forEach((view, i) => {
      const quad = this.quads[i];
      quad.scale.set(view.size, view.size, 1);
      // layout.ts counts y from the top; this camera counts from the bottom.
      quad.position.set(view.cx, size.y - view.cy, 0);
      quad.rotation.z = THREE.MathUtils.degToRad(view.rotationDeg + (this.flipped ? 180 : 0));
    });
    this.renderer.render(this.composite, cam);
  }
}
