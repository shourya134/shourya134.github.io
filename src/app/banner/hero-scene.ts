// Loaded lazily by BannerComponent so three.js stays out of the initial bundle.
import { BufferGeometry, Color, Float32BufferAttribute, Group, PerspectiveCamera, Points, PointsMaterial, Scene, WebGLRenderer } from 'three';

export interface HeroScene {
  /** Stops the loop and frees every GPU resource and listener. */
  dispose(): void;
}

/**
 * Spreads `count` points almost evenly over a sphere using the golden angle.
 * Point i sits at height y = 1 - 2i/(count-1) and turns by 137.5 degrees per step, so no two
 * points line up in columns. A small wave is added to the radius so it reads as a data cloud,
 * not a perfect ball.
 *
 * Example: `fibonacciSphere(1000, 1.6)` returns 3000 numbers (x, y, z per point); the first
 * point is the top pole (0, ~1.6, 0).
 */
export function fibonacciSphere(count: number, radius: number): Float32Array {
  const out = new Float32Array(count * 3);
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < count; i++) {
    const y = 1 - (2 * i) / (count - 1);
    const ring = Math.sqrt(1 - y * y); // radius of the horizontal slice at this height
    const theta = goldenAngle * i;
    const wave = 1 + 0.06 * Math.sin(5 * theta) * Math.cos(3 * y * Math.PI);
    out[i * 3] = Math.cos(theta) * ring * radius * wave;
    out[i * 3 + 1] = y * radius * wave;
    out[i * 3 + 2] = Math.sin(theta) * ring * radius * wave;
  }
  return out;
}

/**
 * Builds the hero's rotating point cloud on the given canvas and starts rendering it.
 * Returns null when WebGL is unavailable so the page keeps working with text only.
 *
 * The cloud turns slowly and tilts a little toward the pointer. With reduced motion it renders
 * a single still frame (and again on resize). It pauses while scrolled out of view.
 *
 * Example: `const scene = createHeroScene(canvas, false); ... scene?.dispose();`
 */
export function createHeroScene(canvas: HTMLCanvasElement, reducedMotion: boolean): HeroScene | null {
  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: 'low-power' });
  } catch {
    return null; // no WebGL: the hero is text-only
  }
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  // Colours follow the CSS tokens so the scene stays in step with the design.
  const css = getComputedStyle(document.documentElement);
  const ink = new Color(css.getPropertyValue('--sw-ink').trim() || '#000000');
  const signal = new Color(css.getPropertyValue('--sw-signal').trim() || '#ff3b00');

  const count = 2200;
  const positions = fibonacciSphere(count, 1.6);
  const colors = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    // About 1 point in 14 is accent-coloured, picked by a fixed pattern so it never flickers between loads.
    const c = i % 14 === 0 ? signal : ink;
    colors.set([c.r, c.g, c.b], i * 3);
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
  const material = new PointsMaterial({ size: 0.03, vertexColors: true, sizeAttenuation: true });

  const group = new Group();
  group.add(new Points(geometry, material));
  const scene = new Scene();
  scene.add(group);
  const camera = new PerspectiveCamera(40, 1, 0.1, 20);
  camera.position.z = 6;

  /** Fits the renderer and camera to the canvas box; wide screens push the cloud right, away from the text. */
  const resize = (): void => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const wide = camera.aspect > 1.2;
    group.position.set(wide ? 1.5 : 0, wide ? 0 : 1, 0);
    group.scale.setScalar(wide ? 1 : 0.8);
    if (reducedMotion) renderer.render(scene, camera);
  };
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(canvas);
  resize();

  // Pointer position in -1..1 across the window; the cloud eases toward it.
  const pointer = { x: 0, y: 0 };
  const onPointerMove = (e: PointerEvent): void => {
    pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
  };

  let last = performance.now();
  const frame = (now: number): void => {
    const dt = Math.min((now - last) / 1000, 0.05); // cap so a background tab does not cause a jump
    last = now;
    group.rotation.y += dt * 0.1;
    // Ease 4% of the remaining distance per frame-equivalent, framerate independent.
    const ease = 1 - Math.pow(0.96, dt * 60);
    group.rotation.x += (pointer.y * 0.25 - group.rotation.x) * ease;
    group.rotation.z += (-pointer.x * 0.1 - group.rotation.z) * ease;
    renderer.render(scene, camera);
  };

  let visibilityObserver: IntersectionObserver | undefined;
  if (reducedMotion) {
    renderer.render(scene, camera);
  } else {
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    // Only animate while the hero is on screen.
    visibilityObserver = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        last = performance.now();
        renderer.setAnimationLoop(frame);
      } else {
        renderer.setAnimationLoop(null);
      }
    });
    visibilityObserver.observe(canvas);
  }

  return {
    dispose(): void {
      renderer.setAnimationLoop(null);
      visibilityObserver?.disconnect();
      resizeObserver.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
