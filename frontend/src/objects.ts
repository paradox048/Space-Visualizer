// Nebulas and black holes from /api/objects, placed in the 3D scene.

import * as THREE from "three";
import { CSS2DObject } from "three/addons/renderers/CSS2DRenderer.js";
import type { SkyObject } from "./api";
import { equatorialToScene } from "./astro";
import { visualHorizonLy } from "./lens";
import { nebulaCloud, pixelUnder } from "./nebulaCloud";

/** Make text safe to put inside innerHTML (your own pictures have names you typed). */
function escapeHtml(text: string) {
  return text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

export interface PlacedObject {
  data: SkyObject;
  position: THREE.Vector3;
}

/**
 * A soft glowing blob, drawn on a <canvas>, used when the real picture can't
 * be downloaded (for example when you're offline).
 */
/** A colour (hue, 0..360) picked from a name, so each nebula has its own. */
function hueOf(seed: string): number {
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) % 360;
  return h;
}

function fallbackTexture(seed: string): THREE.Texture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const h = hueOf(seed);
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

/** A round, soft dot, used for every particle of the nebula clouds. */
let dotTexture: THREE.Texture | null = null;
function softDot(): THREE.Texture {
  if (dotTexture) return dotTexture;
  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.3, "rgba(255,255,255,0.35)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  dotTexture = new THREE.CanvasTexture(canvas);
  return dotTexture;
}

const CLOUD_DOTS = 600;

/**
 * The 3D part of a nebula: glowing dots in front of and behind the photo
 * (see nebulaCloud.ts). Without them, the photo vanishes when you look at it
 * edge-on, which the hologram's side views often do.
 */
function makeCloud(obj: SkyObject, size: number): THREE.Points {
  const cloud = nebulaCloud(obj.id, CLOUD_DOTS, size);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(cloud.positions, 3));
  // Until the photo arrives, tint the dots with the placeholder glow's colour.
  const tint = new THREE.Color().setHSL(hueOf(obj.id) / 360, 0.75, 0.6);
  const colors = new Float32Array(CLOUD_DOTS * 3);
  for (let i = 0; i < CLOUD_DOTS; i++) {
    colors.set([tint.r * cloud.brightness[i], tint.g * cloud.brightness[i], tint.b * cloud.brightness[i]], i * 3);
  }
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  const material = new THREE.PointsMaterial({
    size: size * 0.05, // in light years, so dots shrink with distance like real gas
    map: softDot(),
    vertexColors: true,
    transparent: true,
    opacity: 0.55,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const points = new THREE.Points(geometry, material);
  points.userData.brightness = cloud.brightness;
  return points;
}

/** Recolour the dots from the photo, so the cloud lines up with the picture from Earth. */
function colourCloudFromPhoto(points: THREE.Points, image: CanvasImageSource, size: number) {
  try {
    const w = 64, h = 64; // a small copy of the photo is plenty
    const canvas = Object.assign(document.createElement("canvas"), { width: w, height: h });
    const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
    ctx.drawImage(image, 0, 0, w, h);
    const pixels = ctx.getImageData(0, 0, w, h).data;
    const pos = points.geometry.getAttribute("position") as THREE.BufferAttribute;
    const col = points.geometry.getAttribute("color") as THREE.BufferAttribute;
    const brightness = points.userData.brightness as Float32Array;
    const c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const [px, py] = pixelUnder(pos.getX(i), pos.getY(i), size, w, h);
      const k = (py * w + px) * 4;
      // Picture pixels are sRGB; three.js wants linear colours, so convert.
      c.setRGB(pixels[k] / 255, pixels[k + 1] / 255, pixels[k + 2] / 255, THREE.SRGBColorSpace);
      col.setXYZ(i, c.r * brightness[i], c.g * brightness[i], c.b * brightness[i]);
    }
    col.needsUpdate = true;
  } catch (err) {
    // Reading pixels can fail for pictures from another website. Keep the tint.
    console.warn("Could not colour the nebula cloud from its picture", err);
  }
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
  // The cloud is a child of the photo, so it turns and stretches with it.
  const cloud = makeCloud(obj, size);
  mesh.add(cloud);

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
        colourCloudFromPhoto(cloud, tex.image as CanvasImageSource, size);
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
    for (const data of list) this.add(data);
  }

  /** Place one object (a nebula, a black hole, or your own picture) and its label. */
  add(data: SkyObject): PlacedObject {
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
    return placed;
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
    const d = { ...o.data, name: escapeHtml(o.data.name), about: escapeHtml(o.data.about) };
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
