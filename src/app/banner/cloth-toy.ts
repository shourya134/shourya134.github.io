// A small hanging-cloth simulation drawn on a canvas (Verlet integration, no libraries).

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
}

export interface ClothToy {
  /** Stops the loop and removes every listener. */
  dispose(): void;
}

const GRAVITY = 900; // px/s^2, downward
const DAMPING = 0.992; // keeps a little energy per step; lower = floppier stop
const ITERATIONS = 5; // spring passes per step; more = stiffer cloth

/**
 * Builds a rectangular cloth that hangs from pins along its top edge.
 * Nodes start on an even grid spanning `width`; springs start at their grid distance, so the
 * cloth begins at rest and then sags under gravity between the pins (every 4th top node).
 *
 * Example: `createCloth(26, 16, 600, 400)` -> 416 nodes, 790 springs, top row at y = 0.
 */
export function createCloth(cols: number, rows: number, width: number, height: number): Cloth {
  const dx = width / (cols - 1);
  const dy = (height * 0.78) / (rows - 1); // the cloth hangs down to ~78% of the panel
  const nodes: Node[] = [];
  const links: Link[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = c * dx;
      const y = r * dy;
      nodes.push({ x, y, px: x, py: y, pinned: r === 0 && c % 4 === 0 });
      const i = r * cols + c;
      if (c > 0) links.push({ a: i - 1, b: i, rest: dx });
      if (r > 0) links.push({ a: i - cols, b: i, rest: dy });
    }
  }
  return { nodes, links, cols, rows };
}

/**
 * Advances the cloth by `dt` seconds.
 * Step 1 (Verlet): each free node continues with its last velocity plus gravity.
 * Step 2 (relaxation): every spring moves its two nodes toward their rest distance, a few
 * passes in a row. Pinned nodes never move, so the cloth stays attached.
 *
 * Example: a free node 100px below a pin, `dt = 1/60`, falls about 0.25px in the first step.
 */
export function stepCloth(cloth: Cloth, dt: number): void {
  const g = GRAVITY * dt * dt;
  for (const n of cloth.nodes) {
    if (n.pinned) continue;
    const vx = (n.x - n.px) * DAMPING;
    const vy = (n.y - n.py) * DAMPING;
    n.px = n.x;
    n.py = n.y;
    n.x += vx;
    n.y += vy + g;
  }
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
 * Starts the interactive cloth on a canvas.
 * Moving a pointer (or dragging a finger) across it brushes the cloth along; a tap pokes it
 * outward. The canvas uses `touch-action: pan-y` in CSS, so vertical page scrolling still works
 * over it on phones. With reduced motion it draws one settled, non-interactive frame.
 *
 * Example: `const toy = createClothToy(canvas, false); ... toy.dispose();`
 */
export function createClothToy(canvas: HTMLCanvasElement, reducedMotion: boolean): ClothToy | null {
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const css = getComputedStyle(document.documentElement);
  const ink = css.getPropertyValue('--sw-ink').trim() || '#000';
  const signal = css.getPropertyValue('--sw-signal').trim() || '#ff3b00';

  let cloth: Cloth;
  let width = 0;
  let height = 0;
  const pointer = { x: -999, y: -999, active: false };

  /** Sizes the canvas for the screen's pixel density and rebuilds (and, if still, settles) the cloth. */
  const resize = (): void => {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (!width || !height) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cloth = createCloth(26, 16, width, height);
    if (reducedMotion) {
      for (let i = 0; i < 300; i++) stepCloth(cloth, 1 / 60); // let it hang, then draw once
      draw();
    }
  };

  /** Draws every spring as a thin ink line, and nodes near the pointer as signal-coloured dots. */
  const draw = (): void => {
    ctx.clearRect(0, 0, width, height);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (const l of cloth.links) {
      const a = cloth.nodes[l.a];
      const b = cloth.nodes[l.b];
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
    }
    ctx.stroke();
    if (!pointer.active) return;
    ctx.fillStyle = signal;
    for (const n of cloth.nodes) {
      if (Math.hypot(n.x - pointer.x, n.y - pointer.y) < 40) {
        ctx.beginPath();
        ctx.arc(n.x, n.y, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  };

  /** Pointer position inside the canvas, in CSS pixels. */
  const local = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  /**
   * Brushes nearby nodes along the pointer's motion. Each node within 48px is displaced by the
   * pointer's movement, scaled by closeness (full strength at the pointer, zero at 48px).
   * Moving a node without moving its previous position gives it velocity, so it keeps swinging.
   *
   * Example: dragging 10px right across a node 12px away shifts it about 10 * 0.75 * 0.6 = 4.5px.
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
      if (d < 48) {
        const f = (1 - d / 48) * 0.6;
        n.x += mx * f;
        n.y += my * f;
      }
    }
  };

  /** A tap pushes nodes within 70px away from the tap point. */
  const onDown = (e: PointerEvent): void => {
    const p = local(e);
    pointer.x = p.x;
    pointer.y = p.y;
    pointer.active = true;
    for (const n of cloth.nodes) {
      if (n.pinned) continue;
      const dx = n.x - p.x;
      const dy = n.y - p.y;
      const d = Math.hypot(dx, dy) || 1;
      if (d < 70) {
        const f = (1 - d / 70) * 14;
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
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointerleave', onLeave);
    canvas.addEventListener('pointercancel', onLeave);

    let last = performance.now();
    let carry = 0;
    // Fixed 1/60s physics steps (so behaviour does not depend on the monitor's refresh rate),
    // capped so returning to a background tab does not run hundreds of catch-up steps.
    const frame = (now: number): void => {
      carry = Math.min(carry + (now - last) / 1000, 0.1);
      last = now;
      while (carry >= 1 / 60) {
        stepCloth(cloth, 1 / 60);
        carry -= 1 / 60;
      }
      draw();
      frameId = requestAnimationFrame(frame);
    };

    // Only simulate while the panel is on screen.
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
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointerleave', onLeave);
      canvas.removeEventListener('pointercancel', onLeave);
    },
  };
}
