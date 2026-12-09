// Entry point: sets up the 3D scene, loads stars from the backend and wires
// up the controls in the side panel.

import * as THREE from "three";
import { AsciiEffect } from "three/addons/effects/AsciiEffect.js";
import { CSS2DRenderer } from "three/addons/renderers/CSS2DRenderer.js";
import { DEMO_RADIUS_LY, fetchConstellations, fetchNamedStars, fetchObjects, fetchPlanets, fetchSkyBands, fetchStars, isDemo, type NamedStar, type SkyBand } from "./api";
import { SkyBackdrop } from "./sky";
import { createConstellationLines } from "./constellations";
import { planetLine, planetsByStar, type Planet } from "./planets";
import { PlanetMarkers } from "./planetMarkers";
import { apparentMagnitude, equatorialToScene } from "./astro";
import { buildStarTable, createStarPoints, type StarTable } from "./starField";
import { pickStar } from "./picking";
import { StarLabels } from "./labels";
import { FlyCamera } from "./flyCamera";
import { DeepSky, type PlacedObject } from "./objects";
import { LensingPass } from "./lensing";
import { HologramRenderer } from "./hologram/hologram";
import { pyramidFace, pyramidTemplateSvg } from "./hologram/layout";
import { isTypingTarget } from "./keys";
import { setupApod } from "./apod";
import { tourStops } from "./tour";
import { isOwnPicture, ownPictureObject } from "./ownPicture";

/** How long the tour stays at each place. */
const TOUR_SECONDS = 20;

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const statusEl = $<HTMLParagraphElement>("status");
const infoEl = $<HTMLDivElement>("info");
const radius = $<HTMLInputElement>("radius");

// The online demo (VITE_DEMO=1) has no backend, only a snapshot of one bubble
// of stars. Lock the radius to it and hide what needs the live server.
if (isDemo) {
  radius.disabled = true;
  $("own").hidden = true;
  $("apod").hidden = true;
  $("demo-radius").textContent = String(DEMO_RADIUS_LY);
  $("demo-note").hidden = false;
}

// ---------- Scene, camera, renderers ----------
// One scene unit = one light year.

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.01, 100000);
camera.position.set(0, 8, 30); // start a little outside the Sun's neighbourhood

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
$("app").appendChild(renderer.domElement);

const labelRenderer = new CSS2DRenderer();
labelRenderer.setSize(innerWidth, innerHeight);
Object.assign(labelRenderer.domElement.style, { position: "fixed", inset: "0", pointerEvents: "none", zIndex: "1" });
$("app").appendChild(labelRenderer.domElement);

// Mouse and keyboard go to the #app box, so they work in both normal and
// ASCII mode (each mode draws into its own element inside it).
const appEl = $<HTMLDivElement>("app");
const fly = new FlyCamera(camera, appEl);
fly.lookAt(new THREE.Vector3(0, 0, 0));

// ASCII mode: three.js's AsciiEffect draws the scene small, then swaps each
// block of pixels for a character, darkest " " to brightest "@".
const ascii = new AsciiEffect(renderer, " .:-+*=%@#", { invert: true, color: true, resolution: 0.15 });
ascii.setSize(innerWidth, innerHeight);
Object.assign(ascii.domElement.style, { position: "fixed", inset: "0", background: "#000", display: "none" });
appEl.appendChild(ascii.domElement);
let asciiMode = false;

// A faint polar grid in the plane of the celestial equator: rings every 10 ly.
const grid = new THREE.PolarGridHelper(100, 12, 10, 64, 0x1c2a44, 0x111a2c);
scene.add(grid);

const labels = new StarLabels();
scene.add(labels.group);
// Constellation lines, filled in when /api/constellations answers.
const constellationGroup = new THREE.Group();
scene.add(constellationGroup);
fetchConstellations()
  .then((cols) => constellationGroup.add(createConstellationLines(cols)))
  .catch((err) => console.error(err));

const planetMarkers = new PlanetMarkers();
scene.add(planetMarkers.points);
/** Put rings on the loaded stars that have planets (after either list changes). */
function markPlanetStars() {
  if (table) planetMarkers.update(table, (id) => planets.has(id));
}

// Step 3: nebulas and black holes.
const deepSky = new DeepSky((o) => visitObject(o));
scene.add(deepSky.group);

// The sky backdrop: real all-sky telescope surveys (see sky.ts and backend/app/sky.py).
const skyBackdrop = new SkyBackdrop();
scene.add(skyBackdrop.mesh);
let skyBands: SkyBand[] = [];
/** The band you picked, or null for "Off". Hologram mode hides it, since a pyramid needs a black background. */
let skyChoice: SkyBand | null = null;
const skySelect = document.getElementById("sky") as HTMLSelectElement;

async function chooseSky(id: string) {
  const band = skyBands.find((b) => b.id === id) ?? null;
  skySelect.value = band?.id ?? "";
  document.getElementById("sky-about")!.textContent = band?.about ?? "";
  if (!band) {
    skyChoice = null;
    await skyBackdrop.show(null);
    return;
  }
  statusEl.textContent = `Loading the ${band.label.toLowerCase()} sky. The first time, NASA builds the map, which can take a minute…`;
  try {
    await skyBackdrop.show(band);
    skyChoice = band;
    statusEl.textContent = `Showing the ${band.label.toLowerCase()} sky from NASA's SkyView.`;
  } catch {
    // Keep whatever sky was showing before.
    console.warn(`No ${band.id} sky: NASA's SkyView didn't answer, or the backend is offline`);
    if (skyChoice) await skyBackdrop.show(skyChoice);
    skySelect.value = skyChoice?.id ?? "";
    document.getElementById("sky-about")!.textContent = skyChoice?.about ?? "";
    statusEl.textContent = `Couldn't get the ${band.label.toLowerCase()} sky from NASA's SkyView. Try again in a while.`;
  }
}

const lensing = new LensingPass(renderer);

// Step 4: Pepper's ghost hologram mode.
const hologram = new HologramRenderer(renderer);
let hologramMode = false;

addEventListener("resize", () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  labelRenderer.setSize(innerWidth, innerHeight);
  ascii.setSize(innerWidth, innerHeight);
  lensing.setSize();
});

// ---------- Loading stars ----------

let table: StarTable | null = null;
let loadedRadius = 0;
let points: ReturnType<typeof createStarPoints> | null = null;
let limitMag = 7;
/** What the status line says when nothing else is going on. */
let starsStatus = "";

/** Counts loadStars calls, so a slow old reply can't replace a newer one. */
let loadRequest = 0;

async function loadStars(radiusLy: number) {
  if (isDemo) radiusLy = DEMO_RADIUS_LY; // the demo only has this one bubble
  const request = ++loadRequest;
  radius.value = String(radiusLy);
  $("radius-out").textContent = String(radiusLy);
  statusEl.textContent = `Loading stars within ${radiusLy} ly…`;
  try {
    const cols = await fetchStars(radiusLy);
    if (request !== loadRequest) return; // a newer request has taken over
    // `selected` is a row number in the old table, and row numbers change when
    // a new bubble loads. Remember which star it was, to find it again below.
    const selectedId = table && selected !== null ? table.ids[selected] : null;
    if (points) {
      scene.remove(points);
      points.geometry.dispose();
      points.material.dispose();
    }
    table = buildStarTable(cols);
    points = createStarPoints(cols, table);
    points.material.uniforms.uLimitMag.value = limitMag;
    points.material.uniforms.uSizeScale.value = asciiMode ? 4 : 1;
    scene.add(points);
    labels.setStars(table);
    markPlanetStars();
    if (selectedId !== null) {
      const row = table.ids.indexOf(selectedId);
      selected = row === -1 ? null : row; // gone if the new bubble is smaller
    }
    hovered = null;
    loadedRadius = radiusLy;
    starsStatus = `${cols.count.toLocaleString()} stars within ${radiusLy} ly`;
    statusEl.textContent = starsStatus;
  } catch (err) {
    console.error(err);
    statusEl.textContent = isDemo
      ? "Could not load the demo's star data. Try reloading the page."
      : "Could not reach the backend. Is uvicorn running on port 8000?";
  }
}

// ---------- Flying ----------

function flyTo(pos: THREE.Vector3, viewDist = 3) {
  selectedObject = null;
  fly.flyTo(pos, viewDist);
}

let selectedObject: PlacedObject | null = null;

/**
 * Put the name of what we flew to in the address bar (#Sirius), so the link
 * opens at the same place, for example on the phone under the pyramid.
 * replaceState changes the address without adding a "Back" step each time.
 */
function setHash(name: string | null) {
  const url = name ? `#${encodeURIComponent(name)}` : location.pathname + location.search;
  history.replaceState(null, "", url);
}

function visitObject(o: PlacedObject) {
  selected = null;
  setHash(o.data.name);
  if (o.data.kind === "black_hole") {
    // Stop on the far side, looking back toward the Sun, so the stars we have
    // loaded sit behind the black hole and get bent by it. Those stars are
    // very faint from out here, so open up the "exposure" too.
    fly.flyTo(o.position, DeepSky.viewDistance(o), o.position.clone().normalize());
    // A real sky behind the black hole gives the lensing something to bend.
    if (!skyChoice && skyBands.some((b) => b.id === "visible")) void chooseSky("visible");
    const needed = o.position.length() > 10000 ? 13 : 11;
    if (limitMag < needed) {
      setLimit(needed);
      statusEl.textContent = `Raised the faintest magnitude to ${limitMag} so distant stars show behind the black hole.`;
    }
  } else {
    fly.flyTo(o.position, DeepSky.viewDistance(o));
  }
  selectedObject = o;
}

// ---------- Info box and clicking ----------

/** Exoplanets by star id. Empty until /api/planets answers (or for good, if it can't). */
let planets = new Map<number, Planet[]>();
fetchPlanets()
  .then((cols) => {
    planets = planetsByStar(cols);
    markPlanetStars();
  })
  .catch((err) => console.error(err));

/** Make text safe to put inside innerHTML. */
function escapeHtml(text: string) {
  return text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

function showInfo(i: number | null) {
  if (i === null && selectedObject) {
    infoEl.innerHTML = DeepSky.infoHtml(selectedObject, camera);
    infoEl.hidden = false;
    return;
  }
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
  const found = planets.get(table.ids[i]);
  if (found) {
    rows.push(`<span class="planets">${found.length} known planet${found.length > 1 ? "s" : ""}:</span>`);
    rows.push(...found.map((p) => `<span class="planet">${escapeHtml(planetLine(p))}</span>`));
  }
  infoEl.innerHTML = rows.filter(Boolean).join("<br>");
  infoEl.hidden = false;
}

let downAt = { x: 0, y: 0 };
/** Fingers (or mouse buttons) down right now, and whether this press used more than one. */
const pressed = new Set<number>();
let multiTouch = false;
appEl.addEventListener("pointerdown", (e) => {
  pressed.add(e.pointerId);
  if (pressed.size === 1) {
    downAt = { x: e.clientX, y: e.clientY };
    multiTouch = false;
  } else {
    multiTouch = true;
  }
});
appEl.addEventListener("pointercancel", (e) => pressed.delete(e.pointerId));
appEl.addEventListener("pointerup", (e) => {
  pressed.delete(e.pointerId);
  // A pinch or two-finger slide is never a tap, even when one finger lifts first.
  if (multiTouch) return;
  // Only treat it as a click if the mouse barely moved (otherwise it was a drag).
  if (Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) > 4 || !table) return;
  // In hologram mode the screen shows four other views, so a click can't be matched to a star.
  if (hologramMode) return;
  const i = pickStar(table, camera, e.clientX, e.clientY, innerWidth, innerHeight, limitMag);
  if (i !== null) {
    flyTo(new THREE.Vector3().fromArray(table.positions, i * 3));
    selected = i;
    setHash(table.names[i] || null);
  }
});

let selected: number | null = null;
let hovered: number | null = null;
let lastHover = 0;
appEl.addEventListener("pointermove", (e) => {
  const now = performance.now();
  if (now - lastHover < 80 || !table || e.buttons) return; // throttle, skip while dragging
  lastHover = now;
  hovered = pickStar(table, camera, e.clientX, e.clientY, innerWidth, innerHeight, limitMag);
  appEl.style.cursor = hovered === null ? "" : "pointer";
});

// ---------- Side panel ----------

radius.addEventListener("input", () => ($("radius-out").textContent = radius.value));
radius.addEventListener("change", () => loadStars(Number(radius.value)));

const limit = $<HTMLInputElement>("limit");
function setLimit(mag: number) {
  limitMag = mag;
  limit.value = String(mag);
  $("limit-out").textContent = limitMag.toFixed(1);
  if (points) points.material.uniforms.uLimitMag.value = limitMag;
}
limit.addEventListener("input", () => setLimit(Number(limit.value)));

$<HTMLInputElement>("constellations").addEventListener("change", (e) => {
  constellationGroup.visible = (e.target as HTMLInputElement).checked && !hologramMode;
});

$<HTMLInputElement>("planet-marks").addEventListener("change", (e) => {
  planetMarkers.points.visible = (e.target as HTMLInputElement).checked && !hologramMode;
});

$<HTMLInputElement>("labels").addEventListener("change", (e) => {
  labels.enabled = (e.target as HTMLInputElement).checked;
});

$<HTMLInputElement>("ascii").addEventListener("change", (e) => {
  asciiMode = (e.target as HTMLInputElement).checked;
  renderer.domElement.style.display = asciiMode ? "none" : "";
  ascii.domElement.style.display = asciiMode ? "" : "none";
  // Stars are tiny dots, which vanish when a block of pixels becomes one
  // character. Draw them bigger in ASCII mode.
  if (points) points.material.uniforms.uSizeScale.value = asciiMode ? 4 : 1;
});

// ---------- Hologram panel ----------

$<HTMLInputElement>("holo").addEventListener("change", (e) => {
  hologramMode = (e.target as HTMLInputElement).checked;
  // The grid and the HTML name labels can't be turned with the four views, so hide them.
  grid.visible = !hologramMode;
  planetMarkers.points.visible = !hologramMode && $<HTMLInputElement>("planet-marks").checked;
  constellationGroup.visible = !hologramMode && $<HTMLInputElement>("constellations").checked;
  labelRenderer.domElement.style.display = hologramMode ? "none" : "";
  $("holo-options").hidden = !hologramMode;
  if (!hologramMode) stopTour();
  statusEl.textContent = hologramMode ? "Hologram mode. Press H (or the button below) to hide this panel." : starsStatus;
});
$<HTMLInputElement>("spin").addEventListener("change", (e) => (hologram.spinning = (e.target as HTMLInputElement).checked));
$<HTMLInputElement>("flip").addEventListener("change", (e) => (hologram.flipped = (e.target as HTMLInputElement).checked));

const pyramidBottom = $<HTMLInputElement>("pyramid-bottom");
function describePyramid() {
  const bottom = Number(pyramidBottom.value);
  const top = bottom / 6; // the classic 6 cm : 1 cm shape
  const f = pyramidFace(bottom, top);
  $("pyramid-out").textContent =
    `Each face: ${bottom} cm long edge, ${top.toFixed(1)} cm short edge, ${f.slantHeight.toFixed(1)} cm tall. ` +
    `It stands ${f.standingHeight.toFixed(1)} cm high.`;
}
pyramidBottom.addEventListener("input", describePyramid);
describePyramid();

$("template").addEventListener("click", () => {
  const bottom = Number(pyramidBottom.value);
  const svg = pyramidTemplateSvg(bottom, bottom / 6);
  const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: `pyramid-${bottom}cm.svg` });
  a.click();
  // Give the browser a moment to start the download before freeing the file.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});

/** Hide or show the side panel. The ☰ button brings it back without a keyboard. */
function togglePanel() {
  const panel = $("panel");
  panel.hidden = !panel.hidden;
  $("show-panel").hidden = !panel.hidden;
}
$("hide-panel").addEventListener("click", togglePanel);
$("show-panel").addEventListener("click", togglePanel);

addEventListener("keydown", (e) => {
  if (isTypingTarget(e.target)) return;
  if (e.key.toLowerCase() === "h") togglePanel();
});

$("home").addEventListener("click", () => {
  selected = 0;
  setLimit(7);
  statusEl.textContent = starsStatus;
  flyTo(new THREE.Vector3(0, 0, 0), 30);
  setHash(null);
});

if (!isDemo) setupApod($<HTMLDetailsElement>("apod"), $("apod-body"));

let named: NamedStar[] = [];
const search = $<HTMLInputElement>("search");
/**
 * Fly to a nebula, black hole or named star by name. Used by the search box,
 * the #name in the address and the tour. Returns false for an unknown name.
 */
async function goTo(name: string): Promise<boolean> {
  const obj = deepSky.find(name);
  if (obj) {
    visitObject(obj);
    return true;
  }
  const q = name.trim().toLowerCase();
  const star = named.find((s) => s.name.toLowerCase() === q);
  if (!star) return false;
  // Too far for the stars we have loaded? Load a bigger bubble first, so
  // there is something around the star when we get there.
  if (star.dist_ly > loadedRadius) {
    await loadStars(Math.min(Math.ceil((star.dist_ly + 50) / 25) * 25, 1000));
  }
  const pos = new THREE.Vector3(...equatorialToScene(star.x, star.y, star.z));
  flyTo(pos);
  setHash(star.name);
  selected = table ? table.ids.indexOf(star.id) : null;
  if (selected === -1) selected = null;
  return true;
}

search.addEventListener("change", () => {
  stopTour();
  const name = search.value;
  if (deepSky.find(name) || named.some((s) => s.name.toLowerCase() === name.trim().toLowerCase())) search.blur();
  goTo(name);
});

// ---------- Your own picture ----------

const ownForm = $<HTMLFormElement>("own-form");
ownForm.addEventListener("submit", async (e) => {
  e.preventDefault(); // stay on the page
  const out = $("own-out");
  const file = $<HTMLInputElement>("own-file").files?.[0];
  if (!file) return;
  out.textContent = "Placing it…";
  try {
    const obj = await ownPictureObject({
      file,
      name: $<HTMLInputElement>("own-name").value,
      ra: $<HTMLInputElement>("own-ra").value,
      dec: $<HTMLInputElement>("own-dec").value,
      distLy: Number($<HTMLInputElement>("own-dist").value),
      widthLy: Number($<HTMLInputElement>("own-width").value),
    });
    const placed = deepSky.add(obj);
    $("star-names").append(Object.assign(document.createElement("option"), { value: obj.name }));
    out.textContent = `Placed "${obj.name}" ${obj.dist_ly.toLocaleString()} ly away. Flying there now.`;
    stopTour();
    visitObject(placed);
  } catch (err) {
    out.textContent = err instanceof Error ? err.message : String(err);
  }
});

// Someone typed a new #name in the address bar.
addEventListener("hashchange", () => goTo(decodeURIComponent(location.hash.slice(1))));

// ---------- Tour (hologram mode) ----------

const tourBox = $<HTMLInputElement>("tour");
let tourTimer: number | undefined;
let tourIndex = 0;

function stopTour() {
  clearInterval(tourTimer);
  tourTimer = undefined;
  tourBox.checked = false;
}

function tourStep() {
  const stops = tourStops(
    deepSky.objects.filter((o) => !isOwnPicture(o.data.id)).map((o) => ({ name: o.data.name, kind: o.data.kind })),
    new Set(named.filter((s) => s.dist_ly <= loadedRadius).map((s) => s.name)),
  );
  if (stops.length === 0) return;
  // Put the exposure back to normal; visiting a black hole raises it again.
  setLimit(7);
  goTo(stops[tourIndex++ % stops.length]);
}

tourBox.addEventListener("change", () => {
  if (!tourBox.checked) return stopTour();
  tourStep();
  tourTimer = setInterval(tourStep, TOUR_SECONDS * 1000);
});

// Any flying of your own ends the tour.
appEl.addEventListener("pointerdown", stopTour);
appEl.addEventListener("wheel", stopTour);
addEventListener("keydown", (e) => {
  if (!isTypingTarget(e.target) && "wasdqe".includes(e.key.toLowerCase()) && tourTimer !== undefined) stopTour();
});

Promise.all([fetchNamedStars(), fetchObjects()]).then(([list, objects]) => {
  named = list.sort((a, b) => a.name.localeCompare(b.name));
  // Keep any of your own pictures placed before the list arrived.
  const own = deepSky.objects.filter((o) => isOwnPicture(o.data.id)).map((o) => o.data);
  const all = [...objects, ...own];
  deepSky.set(all);
  const names = [...all.map((o) => o.name), ...named.map((s) => s.name)];
  // Build the <option>s with the DOM rather than an HTML string, so a name
  // with a quote or < in it can't break the page.
  $("star-names").replaceChildren(...names.map((n) => Object.assign(document.createElement("option"), { value: n })));
  // Opened with a #name in the address? Fly there.
  // Wait for the first stars, so goTo knows how big a bubble is already loaded.
  if (location.hash.length > 1) firstLoad.then(() => goTo(decodeURIComponent(location.hash.slice(1))));
}).catch((err) => console.error(err));

// ---------- Sky backdrop panel ----------

if (isDemo) {
  // The online demo has no backend to ask NASA for the sky.
  document.getElementById("sky-controls")!.hidden = true;
} else {
  fetchSkyBands()
    .then((bands) => {
      skyBands = bands;
      for (const b of bands) skySelect.append(new Option(b.label, b.id));
    })
    .catch((err) => console.error(err));
}
skySelect.addEventListener("change", () => void chooseSky(skySelect.value));
const skyBright = document.getElementById("sky-bright") as HTMLInputElement;
skyBright.addEventListener("input", () => (skyBackdrop.brightness = Number(skyBright.value)));

// ---------- Render loop ----------

const timer = new THREE.Timer();
let frame = 0;
renderer.setAnimationLoop((time) => {
  timer.update(time);
  const dt = timer.getDelta();
  fly.update(dt);
  if (table && frame++ % 10 === 0) labels.update(table, camera, limitMag);
  if (hologramMode) infoEl.hidden = true;
  else showInfo(hovered ?? selected);
  const lenses = deepSky.objects
    .filter((o) => o.data.kind === "black_hole")
    .map((o) => ({ position: o.position, massMsun: o.data.mass_msun ?? 1 }));
  skyBackdrop.mesh.visible = skyChoice !== null && !hologramMode;
  skyBackdrop.follow(camera);
  if (hologramMode) {
    hologram.render(scene, fly.focus, camera.position, dt, lenses);
  } else if (asciiMode) {
    ascii.render(scene, camera);
  } else {
    // Draw through the lensing pass if a black hole is on screen, otherwise normally.
    if (!lensing.render(scene, camera, lenses)) renderer.render(scene, camera);
  }
  labelRenderer.render(scene, camera);
});

/** The first bubble of stars. Opening a #name link waits for it (see above). */
const firstLoad = loadStars(Number(radius.value));
