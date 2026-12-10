/**
 * The hero's 3D backdrop: a field of contour lines receding to a horizon, like terrain seen from
 * above. The ground rolls slowly on its own; the cursor raises a swell in the ground under it, and
 * the view tilts a little toward the cursor. Drawn with Canvas 2D in perspective, far rows first, each
 * row filled below with the page colour so nearer ridges hide the lines behind them.
 */

/** The camera and screen the field is drawn for (world units; the ground is the plane y = 0). */
export interface View {
  w: number; // screen size, CSS px
  h: number;
  f: number; // focal length, px
  pitch: number; // radians the camera looks down
  yaw: number; // radians the field is turned about its centre
}

/** A swell in the ground: where it is (world x, z) and how high (world units). */
export interface Swell {
  x: number;
  z: number;
  height: number;
}

export interface Backdrop {
  dispose(): void;
}

const CAM_H = 3; // camera height above the ground
const CENTRE_Z = 14; // depth the field turns about
const Z_NEAR = 3; // nearest and farthest rows
const Z_FAR = 40;
const ROWS = 44; // contour lines, spaced geometrically so near rows are wider apart
const COLS = 72; // samples along each line
const PITCH = 0.2; // resting downward look; the horizon sits a little above the middle
const TILT_YAW = 0.22; // how far the view turns toward the cursor (radians, at the screen edge)
const TILT_PITCH = 0.05; // ...and tips up or down
const SWELL = 1.1; // height of the swell under the cursor
const SWELL_WIDTH = 1.6; // its spread (world units squared)
const EASE = 0.08; // share of the way the tilt and swell catch up with the cursor each frame

/**
 * Height of the ground at world (x, z) at `time` seconds: two slow interfering waves plus the
 * cursor's swell, a smooth bump that is `swell.height` tall right under it.
 *
 * Example: `heightAt(2, 8, 0, { x: 2, z: 8, height: 1 })` is 1 plus the small wave there (within ±0.3).
 */
export function heightAt(x: number, z: number, time: number, swell: Swell): number {
  const wave = 0.18 * Math.sin(0.7 * x + 0.9 * time) * Math.cos(0.55 * z - 0.6 * time) + 0.1 * Math.sin(1.3 * x - 0.4 * z + 1.1 * time);
  const d2 = (x - swell.x) ** 2 + (z - swell.z) ** 2;
  return wave + swell.height * Math.exp(-d2 / SWELL_WIDTH);
}

/**
 * Projects world point (x, y, z) to the screen: turns it by `view.yaw` about the field's centre,
 * then puts it in the coordinates of a camera `CAM_H` up, looking down by `view.pitch`, and divides
 * by depth. Returns [screen x, screen y, depth]; depth <= 0 means behind the camera.
 *
 * Example: with yaw 0, a point straight ahead (x = 0) lands on the vertical centre line, w / 2.
 */
export function project(x: number, y: number, z: number, view: View): [number, number, number] {
  const [c, s] = [Math.cos(view.yaw), Math.sin(view.yaw)];
  const dz = z - CENTRE_Z;
  const X = x * c - dz * s;
  const Z = CENTRE_Z + x * s + dz * c;
  const [cp, sp] = [Math.cos(view.pitch), Math.sin(view.pitch)];
  const dy = y - CAM_H;
  const depth = -dy * sp + Z * cp;
  const up = dy * cp + Z * sp;
  return [view.w / 2 + (view.f * X) / depth, view.h / 2 - (view.f * up) / depth, depth];
}

/**
 * The point on the flat ground (y = 0) that is under screen point (sx, sy): the inverse of `project`
 * for the ground plane. Returns undefined above the horizon, where the ray never meets the ground.
 *
 * Example: `groundAt(...project(3, 0, 10, view), view)` gives back about [3, 10].
 */
export function groundAt(sx: number, sy: number, view: View): [number, number] | undefined {
  const xc = (sx - view.w / 2) / view.f;
  const yc = -(sy - view.h / 2) / view.f;
  const [cp, sp] = [Math.cos(view.pitch), Math.sin(view.pitch)];
  const dirY = yc * cp - sp;
  if (dirY > -1e-3) return undefined;
  const t = CAM_H / -dirY;
  const X = t * xc;
  const dz = t * (yc * sp + cp) - CENTRE_Z;
  const [c, s] = [Math.cos(view.yaw), Math.sin(view.yaw)];
  return [X * c + dz * s, CENTRE_Z - X * s + dz * c]; // undo the yaw
}

/**
 * Starts the backdrop on a canvas behind the hero text and lets the pointer over `pointerTarget`
 * move it (mouse hover, or a finger pressed and dragging). Runs only while the canvas is on screen;
 * with reduced motion it draws one still frame and ignores the pointer.
 *
 * Example: `const backdrop = createBackdrop(canvas, heroElement, false); ... backdrop.dispose();`
 */
export function createBackdrop(canvas: HTMLCanvasElement, pointerTarget: HTMLElement, reducedMotion: boolean): Backdrop | null {
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const view: View = { w: 0, h: 0, f: 1, pitch: PITCH, yaw: 0 };
  const swell: Swell = { x: 0, z: CENTRE_Z, height: 0 };
  const pointer = { x: 0, y: 0, active: false };
  let dpr = 1;
  let time = 0;
  let ink = '#000';
  let paper = '#fff';

  /**
   * Matches the canvas's backing store to its CSS size and pixel density, sets the focal length
   * from the larger side (so phones and desktops see a similar field), and re-reads the page colours.
   *
   * Example: a 1440x900 hero at 2x gets a 2880x1800 canvas and a focal length of 864px.
   */
  const resize = (): void => {
    const { clientWidth: w, clientHeight: h } = canvas;
    const d = Math.min(window.devicePixelRatio || 1, 2);
    if (!w || !h || (w === view.w && h === view.h && d === dpr)) return;
    Object.assign(view, { w, h, f: Math.max(w, h) * 0.6 });
    dpr = d;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    const style = getComputedStyle(canvas);
    ink = style.getPropertyValue('--sw-ink').trim() || ink;
    paper = style.getPropertyValue('--sw-paper').trim() || paper;
    draw();
  };

  /**
   * Draws the contour lines far to near. Each row is sampled across just wider than the screen at
   * its depth; below it the page colour is filled down to the bottom so it hides farther rows behind
   * its ridges. Far rows fade out toward the horizon.
   *
   * Example: with the cursor on the ground, the rows near it bulge upward into a hill and cover the rows behind.
   */
  const draw = (): void => {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, view.w, view.h);
    ctx.lineWidth = 1;
    ctx.strokeStyle = ink;
    ctx.fillStyle = paper;
    const xs: number[] = [];
    const ys: number[] = [];
    for (let r = ROWS - 1; r >= 0; r--) {
      const z = Z_NEAR * (Z_FAR / Z_NEAR) ** (r / (ROWS - 1));
      const half = ((view.w / 2) * (z / view.f)) * 1.5 + 2; // a margin for the yaw
      for (let c = 0; c < COLS; c++) {
        const x = -half + (2 * half * c) / (COLS - 1);
        [xs[c], ys[c]] = project(x, heightAt(x, z, time, swell), z, view);
      }
      ctx.beginPath();
      ctx.moveTo(xs[0], ys[0]);
      for (let c = 1; c < COLS; c++) ctx.lineTo(xs[c], ys[c]);
      ctx.globalAlpha = 1;
      ctx.lineTo(xs[COLS - 1], view.h);
      ctx.lineTo(xs[0], view.h);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(xs[0], ys[0]);
      for (let c = 1; c < COLS; c++) ctx.lineTo(xs[c], ys[c]);
      ctx.globalAlpha = 0.04 + 0.3 * (1 - r / (ROWS - 1)) ** 1.5;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  };

  /**
   * One animation step: the tilt eases toward the cursor (or drifts slowly without one), and the
   * swell eases toward the ground point under the cursor, sinking away when there is none.
   *
   * Example: the cursor at the right edge turns the field toward yaw = TILT_YAW over about a second.
   */
  const step = (): void => {
    time += 1 / 60;
    const px = pointer.active ? pointer.x / view.w - 0.5 : 0.08 * Math.sin(time * 0.2);
    const py = pointer.active ? pointer.y / view.h - 0.5 : 0;
    view.yaw += (px * 2 * TILT_YAW - view.yaw) * EASE;
    view.pitch += (PITCH + py * 2 * TILT_PITCH - view.pitch) * EASE;
    const ground = pointer.active ? groundAt(pointer.x, pointer.y, view) : undefined;
    if (ground) {
      swell.x += (ground[0] - swell.x) * EASE * 2;
      swell.z += (ground[1] - swell.z) * EASE * 2;
    }
    swell.height += ((ground ? SWELL : 0) - swell.height) * EASE;
  };

  /** Pointer position relative to the canvas. Example: a hover 10px from its left edge gives x = 10. */
  const onMove = (e: PointerEvent): void => {
    const r = canvas.getBoundingClientRect();
    Object.assign(pointer, { x: e.clientX - r.left, y: e.clientY - r.top, active: true });
  };
  /** The pointer left, or a touch became a scroll: the view settles back. Example: mouse leaves the hero. */
  const onLeave = (): void => {
    pointer.active = false;
  };

  let dprQuery: MediaQueryList | undefined;
  /** Re-arms a `resolution` query so a change of pixel density (another monitor, zoom) resizes the canvas. Example: 1x -> 2x. */
  const watchDpr = (): void => {
    dprQuery?.removeEventListener('change', onDpr);
    dprQuery = window.matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`);
    dprQuery.addEventListener('change', onDpr);
  };
  /** The density changed: resize and listen for the next change. Example: dragging the window to a 2x monitor. */
  const onDpr = (): void => {
    resize();
    watchDpr();
  };

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(canvas);
  resize();
  watchDpr();

  let frameId = 0;
  let visibility: IntersectionObserver | undefined;
  if (!reducedMotion) {
    pointerTarget.addEventListener('pointermove', onMove);
    pointerTarget.addEventListener('pointerdown', onMove);
    pointerTarget.addEventListener('pointerleave', onLeave);
    pointerTarget.addEventListener('pointercancel', onLeave);

    let last = performance.now();
    let carry = 0;
    // Fixed 1/60 s steps so the easing does not depend on the refresh rate; capped after a background tab.
    const frame = (now: number): void => {
      carry = Math.min(carry + (now - last) / 1000, 0.1);
      last = now;
      for (; carry >= 1 / 60; carry -= 1 / 60) step();
      draw();
      frameId = requestAnimationFrame(frame);
    };
    visibility = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frameId);
      if (entry.isIntersecting) {
        last = performance.now();
        frameId = requestAnimationFrame(frame);
      }
    });
    visibility.observe(canvas);
  }

  return {
    dispose(): void {
      cancelAnimationFrame(frameId);
      visibility?.disconnect();
      resizeObserver.disconnect();
      dprQuery?.removeEventListener('change', onDpr);
      pointerTarget.removeEventListener('pointermove', onMove);
      pointerTarget.removeEventListener('pointerdown', onMove);
      pointerTarget.removeEventListener('pointerleave', onLeave);
      pointerTarget.removeEventListener('pointercancel', onLeave);
    },
  };
}
