// A fly camera written by hand, without three.js's ready-made controls.
//
// The idea: instead of storing the camera's rotation directly, we store two
// angles, like a person turning their head:
//
//   yaw   = turning left and right, around the world's "up" axis (+y)
//   pitch = looking up and down, limited to just under +/- 90 degrees
//
// From those two angles we build three direction vectors (forward, right, up),
// write them into a rotation matrix, and give that to the camera.

import * as THREE from "three";
import { isTypingTarget } from "./keys";

const WORLD_UP = new THREE.Vector3(0, 1, 0);
const MAX_PITCH = THREE.MathUtils.degToRad(89);

/**
 * The direction you are looking in, from yaw and pitch (both in radians).
 *
 * With yaw = 0 and pitch = 0 we look down -z, which is three.js's default.
 * Picture a unit circle on the floor (x, z) for yaw, then tilt it up by pitch:
 *
 *   x = -sin(yaw) * cos(pitch)
 *   y =  sin(pitch)
 *   z = -cos(yaw) * cos(pitch)
 */
export function forwardFromAngles(yaw: number, pitch: number, out = new THREE.Vector3()): THREE.Vector3 {
  const c = Math.cos(pitch);
  return out.set(-Math.sin(yaw) * c, Math.sin(pitch), -Math.cos(yaw) * c);
}

/** The reverse: which yaw and pitch look along a direction? */
export function anglesFromDirection(dir: THREE.Vector3): { yaw: number; pitch: number } {
  const d = dir.clone().normalize();
  return {
    yaw: Math.atan2(-d.x, -d.z),
    pitch: Math.asin(THREE.MathUtils.clamp(d.y, -1, 1)),
  };
}

/** A finger's place on the screen, in pixels. */
export interface Point2 {
  x: number;
  y: number;
}

/**
 * How two fingers moved between two moments.
 *
 *   scale  = new distance between the fingers / old distance (above 1 = spreading apart)
 *   dx, dy = how far the point halfway between them moved, in pixels
 */
export function twoFingerChange(a0: Point2, b0: Point2, a1: Point2, b1: Point2) {
  const d0 = Math.hypot(b0.x - a0.x, b0.y - a0.y);
  const d1 = Math.hypot(b1.x - a1.x, b1.y - a1.y);
  return {
    scale: d0 > 0 ? d1 / d0 : 1,
    dx: (a1.x + b1.x) / 2 - (a0.x + b0.x) / 2,
    dy: (a1.y + b1.y) / 2 - (a0.y + b0.y) / 2,
  };
}

export class FlyCamera {
  yaw = 0;
  pitch = 0;
  /** The point we last flew to. Flying speed scales with the distance to it. */
  readonly focus = new THREE.Vector3();
  /** Radians of turn per pixel of mouse movement. */
  lookSensitivity = 0.003;

  private keys = new Set<string>();
  private forward = new THREE.Vector3();
  private right = new THREE.Vector3();
  private up = new THREE.Vector3();
  private basis = new THREE.Matrix4();
  private flight: {
    from: THREE.Vector3;
    to: THREE.Vector3;
    lookAt: THREE.Vector3;
    start: number;
    duration: number;
  } | null = null;

  constructor(private camera: THREE.PerspectiveCamera, dom: HTMLElement) {
    // Mouse: left drag turns your head, right drag slides sideways.
    dom.addEventListener("contextmenu", (e) => e.preventDefault());
    dom.addEventListener("pointermove", (e) => {
      if (e.pointerType === "touch") return; // fingers are handled below
      if (e.buttons & 1) {
        this.yaw -= e.movementX * this.lookSensitivity;
        this.pitch -= e.movementY * this.lookSensitivity;
        this.pitch = THREE.MathUtils.clamp(this.pitch, -MAX_PITCH, MAX_PITCH);
        this.flight = null;
      } else if (e.buttons & 2) {
        const step = this.speed() * 0.002;
        this.camera.position.addScaledVector(this.right, -e.movementX * step);
        this.camera.position.addScaledVector(this.up, e.movementY * step);
        this.flight = null;
      }
    });

    // Scroll: move forward or back. Each notch covers 10% of the way to the focus.
    dom.addEventListener("wheel", (e) => {
      e.preventDefault();
      this.camera.position.addScaledVector(this.forward, -Math.sign(e.deltaY) * this.speed() * 0.12);
      this.flight = null;
    }, { passive: false });

    // Touch, for phones and tablets (like the hologram's phone lying flat):
    //   one finger turns your head, like a left drag;
    //   two fingers pinch to move forward and back, like the scroll wheel,
    //   and drag together to slide sideways, like a right drag.
    // We remember where each finger was and use the difference, because some
    // phone browsers don't fill in movementX for touches.
    const fingers = new Map<number, Point2>();
    dom.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "touch") fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    });
    const lift = (e: PointerEvent) => fingers.delete(e.pointerId);
    dom.addEventListener("pointerup", lift);
    dom.addEventListener("pointercancel", lift);
    dom.addEventListener("pointermove", (e) => {
      const before = fingers.get(e.pointerId);
      if (e.pointerType !== "touch" || !before) return;
      const now = { x: e.clientX, y: e.clientY };
      if (fingers.size === 1) {
        this.yaw -= (now.x - before.x) * this.lookSensitivity;
        this.pitch -= (now.y - before.y) * this.lookSensitivity;
        this.pitch = THREE.MathUtils.clamp(this.pitch, -MAX_PITCH, MAX_PITCH);
        this.flight = null;
      } else if (fingers.size === 2) {
        const other = [...fingers.entries()].find(([id]) => id !== e.pointerId)![1];
        const g = twoFingerChange(before, other, now, other);
        // Spreading your fingers by 10% moves you about 8% of the way to the focus.
        this.camera.position.addScaledVector(this.forward, (g.scale - 1) * this.speed());
        const step = this.speed() * 0.002;
        this.camera.position.addScaledVector(this.right, -g.dx * step);
        this.camera.position.addScaledVector(this.up, g.dy * step);
        this.flight = null;
      }
      fingers.set(e.pointerId, now);
    });

    addEventListener("keydown", (e) => {
      if (isTypingTarget(e.target)) return;
      this.keys.add(e.key.toLowerCase());
    });
    addEventListener("keyup", (e) => this.keys.delete(e.key.toLowerCase()));
    addEventListener("blur", () => this.keys.clear());

    this.applyRotation();
  }

  /** Turn to face a point. */
  lookAt(point: THREE.Vector3) {
    const dir = point.clone().sub(this.camera.position);
    if (dir.lengthSq() < 1e-12) return;
    const a = anglesFromDirection(dir);
    this.yaw = a.yaw;
    this.pitch = THREE.MathUtils.clamp(a.pitch, -MAX_PITCH, MAX_PITCH);
  }

  /**
   * Glide so we end up `viewDist` light years from `point`, facing it.
   * By default we stop on the side we're coming from; pass `side` (a
   * direction from the point) to stop somewhere else.
   */
  flyTo(point: THREE.Vector3, viewDist = 3, side?: THREE.Vector3) {
    const back = side ? side.clone() : this.camera.position.clone().sub(point);
    if (back.lengthSq() < 1e-9) back.set(0, 0, 1);
    back.setLength(viewDist);
    this.focus.copy(point);
    this.flight = {
      from: this.camera.position.clone(),
      to: point.clone().add(back),
      lookAt: point.clone(),
      start: performance.now(),
      duration: 1800,
    };
  }

  /** Call once per frame with the seconds since the last frame. */
  update(dt: number) {
    if (this.flight) {
      const f = this.flight;
      const t = Math.min((performance.now() - f.start) / f.duration, 1);
      // "Ease in-out": start slow, speed up, slow down again.
      const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      // lerp = linear interpolation: from + (to - from) * e
      this.camera.position.lerpVectors(f.from, f.to, e);
      this.lookAt(f.lookAt);
      if (t >= 1) this.flight = null;
    }

    this.applyRotation();

    // W/S forward and back, A/D sideways, Q/E down and up.
    const move = new THREE.Vector3();
    if (this.keys.has("w")) move.add(this.forward);
    if (this.keys.has("s")) move.sub(this.forward);
    if (this.keys.has("d")) move.add(this.right);
    if (this.keys.has("a")) move.sub(this.right);
    if (this.keys.has("e")) move.add(WORLD_UP);
    if (this.keys.has("q")) move.sub(WORLD_UP);
    if (move.lengthSq() > 0) {
      this.flight = null;
      const boost = this.keys.has("shift") ? 4 : 1;
      this.camera.position.addScaledVector(move.normalize(), this.speed() * boost * dt);
    }
  }

  /** Light years per second: fast when far from the focus, slow when close. */
  private speed() {
    return Math.max(this.camera.position.distanceTo(this.focus), 1) * 0.8;
  }

  /**
   * Turn yaw and pitch into the camera's rotation.
   *
   *   forward = from the angles (see forwardFromAngles)
   *   right   = forward x worldUp   (cross product: at right angles to both)
   *   up      = right x forward
   *
   * A camera looks down its own -z axis, so the matrix columns are
   * (right, up, -forward).
   */
  private applyRotation() {
    forwardFromAngles(this.yaw, this.pitch, this.forward);
    this.right.crossVectors(this.forward, WORLD_UP).normalize();
    this.up.crossVectors(this.right, this.forward);
    this.basis.makeBasis(this.right, this.up, this.forward.clone().negate());
    this.camera.quaternion.setFromRotationMatrix(this.basis);
  }
}
