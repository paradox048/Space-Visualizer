// Name tags for stars that have a proper name. CSS2DRenderer draws ordinary
// HTML elements on top of the 3D canvas and moves them to follow 3D points.

import * as THREE from "three";
import { CSS2DObject } from "three/addons/renderers/CSS2DRenderer.js";
import type { StarTable } from "./starField";
import { apparentMagnitude } from "./astro";

const MAX_LABELS = 40;

export class StarLabels {
  readonly group = new THREE.Group();
  private items: { index: number; obj: CSS2DObject }[] = [];
  enabled = true;

  setStars(table: StarTable) {
    this.group.clear();
    this.items = [];
    for (let i = 0; i < table.count; i++) {
      if (!table.names[i]) continue;
      const el = document.createElement("div");
      el.className = i === 0 ? "star-label sun" : "star-label";
      el.textContent = table.names[i];
      const obj = new CSS2DObject(el);
      obj.position.fromArray(table.positions, i * 3);
      obj.visible = false;
      this.group.add(obj);
      this.items.push({ index: i, obj });
    }
  }

  /** Move the labels after the stars moved (time machine, HR diagram). */
  refresh(table: StarTable) {
    for (const { index, obj } of this.items) obj.position.fromArray(table.positions, index * 3);
  }

  /** Show only the brightest named stars, as seen from the camera right now. */
  update(table: StarTable, camera: THREE.Camera, limitMag: number) {
    const ranked = this.items
      .map((it) => ({ it, m: apparentMagnitude(table.absmag[it.index], it.obj.position.distanceTo(camera.position)) }))
      .sort((a, b) => a.m - b.m);
    ranked.forEach(({ it, m }, rank) => {
      // Never label stars fainter than magnitude 6, even with the exposure turned up.
      it.obj.visible = this.enabled && rank < MAX_LABELS && m < Math.min(limitMag - 1, 6);
    });
  }
}
