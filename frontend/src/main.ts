// Entry point: sets up the 3D scene, loads stars from the backend and wires
// up the controls in the side panel.

import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { CSS2DRenderer } from "three/addons/renderers/CSS2DRenderer.js";
import { fetchNamedStars, fetchStars, type NamedStar } from "./api";
import { apparentMagnitude, equatorialToScene } from "./astro";
import { buildStarTable, createStarPoints, type StarTable } from "./starField";
import { pickStar } from "./picking";
import { StarLabels } from "./labels";

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const statusEl = $<HTMLParagraphElement>("status");
const infoEl = $<HTMLDivElement>("info");
const radius = $<HTMLInputElement>("radius");

// ---------- Scene, camera, renderers ----------
// One scene unit = one light year.

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.001, 10000);
camera.position.set(0, 8, 30); // start a little outside the Sun's neighbourhood

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
$("app").appendChild(renderer.domElement);

const labelRenderer = new CSS2DRenderer();
labelRenderer.setSize(innerWidth, innerHeight);
Object.assign(labelRenderer.domElement.style, { position: "fixed", inset: "0", pointerEvents: "none" });
$("app").appendChild(labelRenderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.minDistance = 0.01;
controls.maxDistance = 3000;

// A faint polar grid in the plane of the celestial equator: rings every 10 ly.
const grid = new THREE.PolarGridHelper(100, 12, 10, 64, 0x1c2a44, 0x111a2c);
scene.add(grid);

const labels = new StarLabels();
scene.add(labels.group);

addEventListener("resize", () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  labelRenderer.setSize(innerWidth, innerHeight);
});

// ---------- Loading stars ----------

let table: StarTable | null = null;
let loadedRadius = 0;
let points: ReturnType<typeof createStarPoints> | null = null;
let limitMag = 7;

async function loadStars(radiusLy: number) {
  radius.value = String(radiusLy);
  $("radius-out").textContent = String(radiusLy);
  statusEl.textContent = `Loading stars within ${radiusLy} ly…`;
  try {
    const cols = await fetchStars(radiusLy);
    if (points) {
      scene.remove(points);
      points.geometry.dispose();
      points.material.dispose();
    }
    table = buildStarTable(cols);
    points = createStarPoints(cols, table);
    points.material.uniforms.uLimitMag.value = limitMag;
    scene.add(points);
    labels.setStars(table);
    loadedRadius = radiusLy;
    statusEl.textContent = `${cols.count.toLocaleString()} stars within ${radiusLy} ly`;
  } catch (err) {
    console.error(err);
    statusEl.textContent = "Could not reach the backend. Is uvicorn running on port 8000?";
  }
}

// ---------- Flying ----------

interface Flight {
  fromTarget: THREE.Vector3;
  toTarget: THREE.Vector3;
  fromCam: THREE.Vector3;
  toCam: THREE.Vector3;
  start: number;
  duration: number;
}
let flight: Flight | null = null;

/** Glide the camera so it ends up `viewDist` light years from `pos`, looking at it. */
function flyTo(pos: THREE.Vector3, viewDist = 3) {
  const dir = camera.position.clone().sub(pos);
  if (dir.lengthSq() < 1e-9) dir.set(0, 0, 1);
  dir.setLength(viewDist);
  flight = {
    fromTarget: controls.target.clone(),
    toTarget: pos.clone(),
    fromCam: camera.position.clone(),
    toCam: pos.clone().add(dir),
    start: performance.now(),
    duration: 1800,
  };
}

function stepFlight(now: number) {
  if (!flight) return;
  const t = Math.min((now - flight.start) / flight.duration, 1);
  const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; // ease in-out
  controls.target.lerpVectors(flight.fromTarget, flight.toTarget, e);
  camera.position.lerpVectors(flight.fromCam, flight.toCam, e);
  if (t >= 1) flight = null;
}

// Keyboard flying: W/S forward/back, A/D sideways, Q/E down/up.
const keys = new Set<string>();
addEventListener("keydown", (e) => {
  if ((e.target as HTMLElement).tagName === "INPUT") return;
  keys.add(e.key.toLowerCase());
});
addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));

function stepKeys(dt: number) {
  if (keys.size === 0) return;
  const forward = new THREE.Vector3();
  camera.getWorldDirection(forward);
  const right = new THREE.Vector3().crossVectors(forward, camera.up).normalize();
  const move = new THREE.Vector3();
  if (keys.has("w")) move.add(forward);
  if (keys.has("s")) move.sub(forward);
  if (keys.has("d")) move.add(right);
  if (keys.has("a")) move.sub(right);
  if (keys.has("e")) move.add(camera.up);
  if (keys.has("q")) move.sub(camera.up);
  if (move.lengthSq() === 0) return;
  // Speed scales with how far we are from what we're looking at, so you can
  // creep around one star or cross hundreds of light years.
  const base = Math.max(camera.position.distanceTo(controls.target), 1);
  const speed = base * (keys.has("shift") ? 3 : 0.8);
  move.normalize().multiplyScalar(speed * dt);
  camera.position.add(move);
  controls.target.add(move);
  flight = null;
}

// ---------- Info box and clicking ----------

function showInfo(i: number | null) {
  if (i === null || !table) {
    infoEl.hidden = true;
    return;
  }
  const pos = new THREE.Vector3().fromArray(table.positions, i * 3);
  const fromCam = pos.distanceTo(camera.position);
  const name = table.names[i] || `HYG ${table.ids[i]}`;
  const rows = [
    `<strong>${name}</strong>`,
    i === 0 ? "Our star" : `${table.distLy[i].toFixed(2)} ly from the Sun`,
    `${fromCam.toFixed(2)} ly from you`,
    table.spect[i] && `Spectral type ${table.spect[i]}`,
    table.con[i] && `Constellation ${table.con[i]}`,
    i === 0 ? "" : `Magnitude from Earth ${table.mag[i].toFixed(2)}`,
    `Magnitude from here ${apparentMagnitude(table.absmag[i], fromCam).toFixed(2)}`,
  ];
  infoEl.innerHTML = rows.filter(Boolean).join("<br>");
  infoEl.hidden = false;
}

let downAt = { x: 0, y: 0 };
renderer.domElement.addEventListener("pointerdown", (e) => (downAt = { x: e.clientX, y: e.clientY }));
renderer.domElement.addEventListener("pointerup", (e) => {
  // Only treat it as a click if the mouse barely moved (otherwise it was a drag).
  if (Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) > 4 || !table) return;
  const i = pickStar(table, camera, e.clientX, e.clientY, innerWidth, innerHeight, limitMag);
  if (i !== null) {
    flyTo(new THREE.Vector3().fromArray(table.positions, i * 3));
    selected = i;
  }
});

let selected: number | null = null;
let hovered: number | null = null;
let lastHover = 0;
renderer.domElement.addEventListener("pointermove", (e) => {
  const now = performance.now();
  if (now - lastHover < 80 || !table || e.buttons) return; // throttle, skip while dragging
  lastHover = now;
  hovered = pickStar(table, camera, e.clientX, e.clientY, innerWidth, innerHeight, limitMag);
  renderer.domElement.style.cursor = hovered === null ? "" : "pointer";
});

// ---------- Side panel ----------

radius.addEventListener("input", () => ($("radius-out").textContent = radius.value));
radius.addEventListener("change", () => loadStars(Number(radius.value)));

const limit = $<HTMLInputElement>("limit");
limit.addEventListener("input", () => {
  limitMag = Number(limit.value);
  $("limit-out").textContent = limitMag.toFixed(1);
  if (points) points.material.uniforms.uLimitMag.value = limitMag;
});

$<HTMLInputElement>("labels").addEventListener("change", (e) => {
  labels.enabled = (e.target as HTMLInputElement).checked;
});

$("home").addEventListener("click", () => {
  selected = 0;
  flyTo(new THREE.Vector3(0, 0, 0), 30);
});

let named: NamedStar[] = [];
const search = $<HTMLInputElement>("search");
search.addEventListener("change", async () => {
  const q = search.value.trim().toLowerCase();
  const star = named.find((s) => s.name.toLowerCase() === q);
  if (!star) return;
  search.blur();
  // Too far for the stars we have loaded? Load a bigger bubble first, so
  // there is something around the star when we get there.
  if (star.dist_ly > loadedRadius) {
    await loadStars(Math.min(Math.ceil((star.dist_ly + 50) / 25) * 25, 1000));
  }
  const pos = new THREE.Vector3(...equatorialToScene(star.x, star.y, star.z));
  flyTo(pos);
  selected = table ? table.ids.indexOf(star.id) : null;
  if (selected === -1) selected = null;
});

fetchNamedStars().then((list) => {
  named = list.sort((a, b) => a.name.localeCompare(b.name));
  $("star-names").innerHTML = named.map((s) => `<option value="${s.name}"></option>`).join("");
}).catch(() => {});

// ---------- Render loop ----------

const timer = new THREE.Timer();
let frame = 0;
renderer.setAnimationLoop((time) => {
  timer.update(time);
  const dt = timer.getDelta();
  stepKeys(dt);
  stepFlight(performance.now());
  controls.update();
  if (table && frame++ % 10 === 0) labels.update(table, camera, limitMag);
  showInfo(hovered ?? selected);
  renderer.render(scene, camera);
  labelRenderer.render(scene, camera);
});

loadStars(Number(radius.value));
