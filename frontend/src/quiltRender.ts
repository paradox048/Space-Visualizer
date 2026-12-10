// Draws a Looking Glass quilt (see quilt.ts for the idea and the maths) and
// turns it into a PNG file.

import * as THREE from "three";
import { quiltView, tileOrigin, type QuiltPreset } from "./quilt";

/**
 * Render `count` views of the scene from a row of cameras centred on
 * `camera`, aimed so that `focusDist` light years ahead sits at the display's
 * surface, and tile them into one image.
 */
export function renderQuilt(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
  focusDist: number,
  preset: QuiltPreset,
): Promise<Blob> {
  const { width, height } = preset;
  const target = new THREE.WebGLRenderTarget(width, height, { samples: 4 });
  target.texture.colorSpace = THREE.SRGBColorSpace; // same colours as on screen
  const view = camera.clone();
  view.aspect = preset.aspect;
  // Sideways, as the main camera sees it: the first column of its rotation.
  const right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0).normalize();
  const count = preset.columns * preset.rows;

  renderer.setRenderTarget(target);
  renderer.clear();
  for (let i = 0; i < count; i++) {
    const { offset, shear } = quiltView(i, count, focusDist, camera.fov, preset.aspect);
    view.position.copy(camera.position).addScaledVector(right, offset);
    view.quaternion.copy(camera.quaternion);
    view.updateMatrixWorld();
    view.updateProjectionMatrix();
    // elements[8] is row 0, column 2: how much x on screen shifts with depth.
    view.projectionMatrix.elements[8] += shear;
    view.projectionMatrixInverse.copy(view.projectionMatrix).invert();

    // Draw into this view's tile only.
    const t = tileOrigin(i, preset);
    target.viewport.set(t.x, t.y, t.w, t.h);
    target.scissor.set(t.x, t.y, t.w, t.h);
    target.scissorTest = true;
    renderer.setRenderTarget(target); // picks up the new viewport
    renderer.render(scene, view);
  }

  // Read the pixels back. WebGL rows start at the bottom, images at the top.
  const pixels = new Uint8Array(width * height * 4);
  renderer.readRenderTargetPixels(target, 0, 0, width, height, pixels);
  renderer.setRenderTarget(null);
  target.dispose();

  const canvas = Object.assign(document.createElement("canvas"), { width, height });
  const ctx = canvas.getContext("2d")!;
  const image = ctx.createImageData(width, height);
  const row = width * 4;
  for (let y = 0; y < height; y++) image.data.set(pixels.subarray((height - 1 - y) * row, (height - y) * row), y * row);
  ctx.putImageData(image, 0, 0);
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Couldn't make the PNG"))), "image/png"),
  );
}
