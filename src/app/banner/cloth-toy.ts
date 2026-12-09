// A hanging curtain simulation drawn on a canvas (Verlet integration, no libraries).
// The canvas sits over the hero text with `mix-blend-mode: difference`; see banner.component.css.

/** One cloth node. Velocity is implicit: it is the distance from (px, py) to (x, y). */
interface Node {
  x: number;
  y: number;
  px: number;
  py: number;
  pinned: boolean;
}

/** A spring between two nodes that tries to keep them `rest` pixels apart. */
interface Link {
  a: number;
  b: number;
  rest: number;
}

export interface Cloth {
  nodes: Node[];
  links: Link[];
  cols: number;
  rows: number;
  /** Rest distance between horizontal neighbours; used to tell where the fabric is bunched up. */
  dx: number;
}

/** A sideways push that travels along the curtain as waves. */
export interface Wind {
  /** Strength in px/s^2 at the bottom edge (the top is pinned and feels none). */
  amp: number;
  /** Seconds since start. */
  time: number;
}

export interface ClothToy {
  /** Stops the loop and removes every listener. */
  dispose(): void;
}

const GRAVITY = 900; // px/s^2, downward
const DAMPING = 0.992; // keeps a little energy per step; lower = floppier stop
const ITERATIONS = 8; // spring passes per step; more = stiffer cloth
const SPACING = 28; // target distance between nodes in px
const BLEED = SPACING * 2; // the cloth extends this far past each side so its edges never show as it pulls in
const HANG = 0.62; // the curtain reaches about this fraction of the hero's height
// Fill opacity per shade bucket, from stretched fabric to bunched-up folds.
const SHADES = [0.78, 0.86, 0.93, 1];

/**
 * Builds a rectangular cloth that hangs from pins along its top edge.
 * Nodes start on an even grid spanning `width` and `hangHeight`; springs start at their grid
 * distance, so the cloth begins at rest and then drapes between the pins (every 4th top node,
 * plus the last one so the right edge is held too).
 *
 * Example: `createCloth(26, 16, 600, 400)` -> 416 nodes, 790 springs, top row at y = 0, bottom at y = 400.
 */
export function createCloth(cols: number, rows: number, width: number, hangHeight: number): Cloth {
  const dx = width / (cols - 1);
  const dy = hangHeight / (rows - 1);
  const nodes: Node[] = [];
  const links: Link[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = c * dx;
      const y = r * dy;
      nodes.push({ x, y, px: x, py: y, pinned: r === 0 && (c % 4 === 0 || c === cols - 1) });
      const i = r * cols + c;
      if (c > 0) links.push({ a: i - 1, b: i, rest: dx });
      if (r > 0) links.push({ a: i - cols, b: i, rest: dy });
    }
  }
  return { nodes, links, cols, rows, dx };
}

/**
 * Advances the cloth by `dt` seconds.
 * Step 1 (Verlet): each free node continues with its last velocity, plus gravity and, if given,
 * wave motion: two sine waves travelling across the columns (one quick, one slow and offset down
 * the rows) so the folds visibly ripple from side to side. It grows toward the bottom edge.
 * Step 2 (relaxation): every spring moves its two nodes toward their rest distance, a few
 * passes in a row. Pinned nodes never move, so the cloth stays attached.
 *
 * Example: a free node 100px below a pin, `dt = 1/60`, falls about 0.25px in the first step.
 */
export function stepCloth(cloth: Cloth, dt: number, wind?: Wind): void {
  const g = GRAVITY * dt * dt;
  const { cols, rows } = cloth;
  cloth.nodes.forEach((n, i) => {
    if (n.pinned) return;
    const c = i % cols;
    const r = Math.floor(i / cols);
    // Two travelling waves. `c * 0.5` is about 12 columns (~350px) per wavelength, so on a normal
    // screen several folds are visible at once. The second wave also shifts with the row.
    const wave = Math.sin(wind ? wind.time * 1.4 - c * 0.5 : 0) + 0.6 * Math.sin(wind ? wind.time * 0.8 + c * 0.23 + r * 0.35 : 0);
    const ax = wind ? wind.amp * wave * (r / (rows - 1)) * dt * dt : 0;
    const vx = (n.x - n.px) * DAMPING;
    const vy = (n.y - n.py) * DAMPING;
    n.px = n.x;
    n.py = n.y;
    n.x += vx + ax;
    n.y += vy + g;
  });
  for (let k = 0; k < ITERATIONS; k++) {
    for (const l of cloth.links) {
      const a = cloth.nodes[l.a];
      const b = cloth.nodes[l.b];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy) || 1e-6;
      // Fraction of the error each end absorbs: pinned ends absorb none, free pairs split it.
      const wa = a.pinned ? 0 : b.pinned ? 1 : 0.5;
      const wb = b.pinned ? 0 : a.pinned ? 1 : 0.5;
      const diff = (d - l.rest) / d;
      a.x += dx * diff * wa;
      a.y += dy * diff * wa;
      b.x -= dx * diff * wb;
      b.y -= dy * diff * wb;
    }
  }
}

/**
 * Starts the curtain on a canvas that covers the hero, and lets the hero's pointer movement stir it.
 *
 * The fabric is drawn in plain white. The canvas has `mix-blend-mode: difference`, so over the
 * pale page it shows as dark cloth, and over black text it flips the text to light: the text
 * "changes colour" exactly where the curtain passes over it. Bunched-up folds are drawn more
 * opaque than stretched fabric, which gives the cloth some depth.
 *
 * Moving a pointer brushes the cloth along; a tap pokes it outward. Listeners are on `pointerTarget`
 * (not the canvas, which ignores the pointer so links underneath stay clickable). On phones the
 * target should use `touch-action: pan-y`: sideways finger drags then reach the cloth while
 * vertical drags still scroll the page. With reduced motion it draws one settled, non-interactive frame.
 *
 * Example: `const toy = createClothToy(canvas, heroElement, false); ... toy.dispose();`
 */
export function createClothToy(canvas: HTMLCanvasElement, pointerTarget: HTMLElement, reducedMotion: boolean): ClothToy | null {
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  let cloth: Cloth;
  let width = 0;
  let height = 0;
  let time = 0;
  let dpr = 1;

  /** Sizes the canvas for the screen's pixel density and rebuilds (and, if still, settles) the cloth. */
  const resize = (): void => {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (!width || !height) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    const clothWidth = width + 2 * BLEED;
    const cols = Math.min(Math.max(Math.round(clothWidth / SPACING) + 1, 12), 80);
    const rows = Math.min(Math.max(Math.round((height * HANG) / SPACING) + 1, 6), 40);
    cloth = createCloth(cols, rows, clothWidth, height * HANG);
    if (reducedMotion) {
      for (let i = 0; i < 300; i++) stepCloth(cloth, 1 / 60); // let it hang, then draw once
      draw();
    }
  };

  /**
   * Fills every cell of the cloth, batched into four shade buckets so it is four fills per frame
   * rather than one per cell. A cell's shade comes from how squeezed its width is compared with rest:
   * squeezed (folded) cells land in the most opaque bucket.
   *
   * Example: a cell 20px wide where the rest width is 28px is squeezed by 29%, so it takes the top bucket.
   */
  const draw = (): void => {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    // Shift left by BLEED so the cloth's overhang sits off-screen.
    ctx.setTransform(dpr, 0, 0, dpr, -BLEED * dpr, 0);
    const buckets = SHADES.map(() => new Path2D());
    const { nodes, cols, rows, dx } = cloth;
    for (let r = 0; r < rows - 1; r++) {
      for (let c = 0; c < cols - 1; c++) {
        const i = r * cols + c;
        const a = nodes[i];
        const b = nodes[i + 1];
        const d = nodes[i + cols + 1];
        const e = nodes[i + cols];
        const w = (Math.hypot(b.x - a.x, b.y - a.y) + Math.hypot(d.x - e.x, d.y - e.y)) / 2;
        const t = Math.min(Math.max(0.5 + ((dx - w) / dx) * 4, 0), 0.999);
        const p = buckets[Math.floor(t * SHADES.length)];
        p.moveTo(a.x, a.y);
        p.lineTo(b.x, b.y);
        p.lineTo(d.x, d.y);
        p.lineTo(e.x, e.y);
        p.closePath();
      }
    }
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 0.75; // a thin outline closes hairline gaps between neighbouring cells
    buckets.forEach((path, k) => {
      ctx.globalAlpha = SHADES[k];
      ctx.fill(path);
      ctx.stroke(path);
    });
    ctx.globalAlpha = 1;
  };

  const pointer = { x: 0, y: 0, active: false };

  /** Pointer position relative to the canvas, in CSS pixels. */
  const local = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left + BLEED, y: e.clientY - r.top }; // cloth coordinates start BLEED left of the canvas
  };

  /**
   * Brushes nearby nodes along the pointer's motion. Each node within 60px is displaced by the
   * pointer's movement, scaled by closeness (full strength at the pointer, zero at 60px).
   * Moving a node without moving its previous position gives it velocity, so it keeps swinging.
   *
   * Example: dragging 10px right across a node 15px away shifts it about 10 * 0.75 * 0.6 = 4.5px.
   */
  const onMove = (e: PointerEvent): void => {
    const p = local(e);
    const mx = pointer.active ? p.x - pointer.x : 0;
    const my = pointer.active ? p.y - pointer.y : 0;
    pointer.x = p.x;
    pointer.y = p.y;
    pointer.active = true;
    for (const n of cloth.nodes) {
      if (n.pinned) continue;
      const d = Math.hypot(n.x - p.x, n.y - p.y);
      if (d < 60) {
        const f = (1 - d / 60) * 0.6;
        n.x += mx * f;
        n.y += my * f;
      }
    }
  };

  /**
   * A tap or click pushes nodes away from that point: within 90px with a mouse, and within 130px
   * and about twice as hard with a finger, because a tap is the only quick gesture a phone gets.
   *
   * Example: a finger tap 40px from a node pushes it about (1 - 40/130) * 32 = 22px outward.
   */
  const onDown = (e: PointerEvent): void => {
    const touch = e.pointerType === 'touch';
    const radius = touch ? 130 : 90;
    const strength = touch ? 32 : 16;
    const p = local(e);
    pointer.x = p.x;
    pointer.y = p.y;
    pointer.active = true;
    for (const n of cloth.nodes) {
      if (n.pinned) continue;
      const dx = n.x - p.x;
      const dy = n.y - p.y;
      const d = Math.hypot(dx, dy) || 1;
      if (d < radius) {
        const f = (1 - d / radius) * strength;
        n.x += (dx / d) * f;
        n.y += (dy / d) * f;
      }
    }
  };

  const onLeave = (): void => {
    pointer.active = false;
  };

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(canvas);
  resize();

  let frameId = 0;
  let visibility: IntersectionObserver | undefined;

  if (!reducedMotion) {
    pointerTarget.addEventListener('pointermove', onMove);
    pointerTarget.addEventListener('pointerdown', onDown);
    pointerTarget.addEventListener('pointerleave', onLeave);
    pointerTarget.addEventListener('pointercancel', onLeave);

    let last = performance.now();
    let carry = 0;
    // Fixed 1/60s physics steps (so behaviour does not depend on the monitor's refresh rate),
    // capped so returning to a background tab does not run hundreds of catch-up steps.
    const frame = (now: number): void => {
      carry = Math.min(carry + (now - last) / 1000, 0.1);
      last = now;
      while (carry >= 1 / 60) {
        time += 1 / 60;
        // A little weaker on narrow screens, where there are few columns to carry the wave.
        stepCloth(cloth, 1 / 60, { amp: 150 * Math.min(1, 0.4 + width / 1500), time });
        carry -= 1 / 60;
      }
      draw();
      frameId = requestAnimationFrame(frame);
    };

    // Only simulate while the hero is on screen.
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
      pointerTarget.removeEventListener('pointermove', onMove);
      pointerTarget.removeEventListener('pointerdown', onDown);
      pointerTarget.removeEventListener('pointerleave', onLeave);
      pointerTarget.removeEventListener('pointercancel', onLeave);
    },
  };
}
