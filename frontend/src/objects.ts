// Nebulas and black holes from /api/objects, placed in the 3D scene.

import * as THREE from "three";
import { CSS2DObject } from "three/addons/renderers/CSS2DRenderer.js";
import type { SkyObject } from "./api";
import { equatorialToScene } from "./astro";
import { visualHorizonLy } from "./lens";

export interface PlacedObject {
  data: SkyObject;
  position: THREE.Vector3;
}

/**
 * A soft glowing blob, drawn on a <canvas>, used when the real picture can't
 * be downloaded (for example when you're offline).
 */
function fallbackTexture(seed: string): THREE.Texture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) % 360;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, `hsla(${h}, 80%, 70%, 0.9)`);
  g.addColorStop(0.4, `hsla(${(h + 40) % 360}, 70%, 45%, 0.45)`);
  g.addColorStop(1, "hsla(0, 0%, 0%, 0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeNebula(obj: SkyObject, position: THREE.Vector3): THREE.Mesh {
  const size = obj.size_ly ?? 1;
  const material = new THREE.MeshBasicMaterial({
    map: fallbackTexture(obj.id),
    transparent: true,
    // Additive: the black background of the photo adds nothing, so only the
    // glowing gas shows up.
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size), material);
  mesh.position.copy(position);
  // Turn the picture to face the Sun, so from Earth it looks like the photo.
  mesh.lookAt(0, 0, 0);

  if (obj.image) {
    new THREE.TextureLoader().load(
      obj.image,
      (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        material.map = tex;
        material.needsUpdate = true;
        // Keep the photo's shape: stretch the plane to its aspect ratio.
        const img = tex.image as { width: number; height: number };
        mesh.scale.set(img.width / Math.max(img.width, img.height), img.height / Math.max(img.width, img.height), 1);
      },
      undefined,
      () => console.warn(`No picture for ${obj.name}, using a placeholder glow`),
    );
  }
  return mesh;
}

function makeBlackHole(obj: SkyObject, position: THREE.Vector3): THREE.Mesh {
  // A black ball the size of the (hugely exaggerated) horizon. The lensing
  // pass draws the real show; this just hides whatever is behind it.
  const r = visualHorizonLy(obj.mass_msun ?? 1);
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 16), new THREE.MeshBasicMaterial({ color: 0x000000 }));
  mesh.position.copy(position);
  return mesh;
}

export class DeepSky {
  readonly group = new THREE.Group();
  readonly objects: PlacedObject[] = [];

  constructor(private onPick: (o: PlacedObject) => void) {}

  set(list: SkyObject[]) {
    this.group.clear();
    this.objects.length = 0;
    for (const data of list) {
      const position = new THREE.Vector3(...equatorialToScene(data.x, data.y, data.z));
      const placed = { data, position };
      this.objects.push(placed);
      this.group.add(data.kind === "nebula" ? makeNebula(data, position) : makeBlackHole(data, position));

      const el = document.createElement("div");
      el.className = `object-label ${data.kind}`;
      el.textContent = (data.kind === "nebula" ? "☁ " : "● ") + data.name;
      el.addEventListener("pointerdown", (e) => e.stopPropagation());
      el.addEventListener("click", () => this.onPick(placed));
      const label = new CSS2DObject(el);
      label.position.copy(position);
      this.group.add(label);
    }
  }

  find(name: string): PlacedObject | undefined {
    const q = name.trim().toLowerCase();
    return this.objects.find((o) => o.data.name.toLowerCase() === q);
  }

  /** How far away to stop when flying to an object. */
  static viewDistance(o: PlacedObject): number {
    return o.data.kind === "nebula" ? (o.data.size_ly ?? 1) * 1.4 : visualHorizonLy(o.data.mass_msun ?? 1) * 60;
  }

  static infoHtml(o: PlacedObject, camera: THREE.Camera): string {
    const d = o.data;
    const rows = [
      `<strong>${d.name}</strong>`,
      d.kind === "nebula" ? `Nebula, about ${d.size_ly} ly across` : `Black hole, ${d.mass_msun!.toLocaleString()} times the Sun's mass`,
      `${d.dist_ly.toLocaleString()} ly from the Sun`,
      `${o.position.distanceTo(camera.position).toFixed(1)} ly from you`,
      d.schwarzschild_km !== undefined ? `Real event horizon: ${d.schwarzschild_km.toLocaleString()} km radius (drawn far bigger here)` : "",
      `<span class="about">${d.about}</span>`,
    ];
    return rows.filter(Boolean).join("<br>");
  }
}
