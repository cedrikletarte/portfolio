import { createEngine } from '../particles/engine';
import { CAMERA } from '../particles/camera';
import { drawShape, stillAngle, type PointCloud } from '../particles/shapes';
import { MOTION, PARTICLES } from '../sequence/motion';
import type { ShapeSpec } from '../sequence/stages';
import { fallBackToStatic } from './path';

/**
 * The scroll driver of the live sequence. The section is pinned with `position: sticky`; on each
 * animation frame its scroll progress gives the current transition, which feeds the engine (the
 * morph and the rotation) and the captions (a cross-fade with a small shift). Each shape rests
 * for the first half of its scroll, then morphs over the second half.
 */

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smootherstep = (x: number) => x * x * x * (x * (x * 6 - 15) + 10);
const TAN_HALF_FOV = Math.tan(((CAMERA.fov / 2) * Math.PI) / 180);

export function start() {
  const section = document.querySelector<HTMLElement>('[data-sequence]');
  const stick = section?.querySelector<HTMLElement>('[data-stick]');
  const canvas = section?.querySelector<HTMLCanvasElement>('[data-canvas]');
  if (!section || !stick || !canvas) return;
  const stages = [...section.querySelectorAll<HTMLElement>('[data-stage]')];
  const captions = stages.map((s) => s.querySelector<HTMLElement>('[data-caption]')!);
  const specs = stages.map((s) => JSON.parse(s.dataset.shape ?? '{}') as ShapeSpec);
  const nebulas = stages.map((s) => (s.dataset.nebula ?? '205 168').split(' '));
  const n = stages.length;
  if (n < 2) return;

  const points = window.innerWidth < PARTICLES.narrowBelow ? PARTICLES.narrow : PARTICLES.wide;
  const engine = createEngine(canvas, { points, stagger: MOTION.stagger, drift: MOTION.drift });
  if (!engine) return fallBackToStatic();

  // Shapes are drawn when first needed: the first frame only needs the hero and Positioning
  const clouds = new Map<number, PointCloud>();
  const cloud = (i: number) => {
    let c = clouds.get(i);
    if (!c) clouds.set(i, (c = drawShape(specs[i]!, points)));
    return c;
  };

  let raf = 0;
  let visible = true;
  let pair = -1;
  let shown = -1;
  let last = 0;
  let pointerX = 0;
  let pointerY = 0;
  // Starts at the hero still's angle, so the hand-over from the still is seamless
  let angle = stillAngle(cloud(0));
  let started = false;
  let current = 0;

  const progress = () => {
    const rect = section.getBoundingClientRect();
    return clamp(-rect.top / Math.max(1, rect.height - window.innerHeight));
  };

  function frame(now: number) {
    const dt = Math.min(0.05, (now - (last || now)) / 1000);
    last = now;
    const raw = progress() * (n - 1);
    const from = Math.min(n - 2, Math.floor(raw));
    const mix = clamp((raw - from - MOTION.rest) / (1 - MOTION.rest));
    const position = from + smootherstep(mix);
    const k = Math.round(position);
    current = position;

    if (pair !== from) {
      engine!.setPair(cloud(from), cloud(from + 1));
      pair = from;
    }

    const shape = cloud(k);
    if (shape.motion === 'spin') angle += dt * MOTION.spin;
    else {
      const target =
        shape.motion === 'sway'
          ? shape.baseAngle + Math.sin((now / 1000) * MOTION.swayRate) * MOTION.sway
          : 0;
      // Back to the nearest turn before easing towards the target
      angle = ((((angle + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) - Math.PI;
      angle += (target - angle) * Math.min(1, dt * 2.5);
    }
    const spin = shape.motion === 'spin';
    const narrow = window.innerWidth < PARTICLES.narrowBelow;
    const fit = narrow ? 1.85 : 2.8;
    engine!.render({
      mix,
      time: now / 1000,
      rotationY: angle + pointerX * (spin ? 0.4 : 0.12),
      rotationX: pointerY * (spin ? 0.25 : 0.06),
      offset: narrow ? [0, 1.7] : [1.15, 0],
      distance: Math.max(6.4, fit / (TAN_HALF_FOV * engine!.aspect)),
    });

    if (k !== shown) {
      shown = k;
      stick!.style.setProperty('--ha', nebulas[k]![0]!);
      stick!.style.setProperty('--hb', nebulas[k]![1]!);
    }
    captions.forEach((caption, i) => {
      const opacity = clamp(1 - Math.abs(position - i) * 2.4);
      caption.style.opacity = String(opacity);
      caption.style.transform = `translateY(${(position - i) * -MOTION.captionShift}px)`;
      // Only the caption in view takes clicks; the others stay focusable (see below)
      caption.style.pointerEvents = opacity > 0.5 ? 'auto' : 'none';
    });

    if (!started) {
      started = true;
      document.documentElement.dataset.engine = 'running';
    }
  }

  const loop = (now: number) => {
    if (visible) frame(now);
    raf = requestAnimationFrame(loop);
  };

  // Tabbing into a caption that is out of view scrolls to its stage
  captions.forEach((caption, i) => {
    caption.addEventListener('focusin', () => {
      if (Math.abs(current - i) < 0.2) return;
      const top = section.getBoundingClientRect().top + window.scrollY;
      const perStage = (section.offsetHeight - window.innerHeight) / (n - 1);
      window.scrollTo({ top: top + i * perStage, behavior: 'instant' });
    });
  });

  const onPointer = (e: PointerEvent) => {
    pointerX = e.clientX / window.innerWidth - 0.5;
    pointerY = e.clientY / window.innerHeight - 0.5;
  };
  window.addEventListener('pointermove', onPointer, { passive: true });
  const view = new IntersectionObserver(([entry]) => (visible = entry?.isIntersecting ?? true));
  view.observe(canvas);

  const stop = () => {
    cancelAnimationFrame(raf);
    engine.destroy();
    view.disconnect();
    window.removeEventListener('pointermove', onPointer);
    captions.forEach((c) => c.removeAttribute('style'));
  };
  canvas.addEventListener('webglcontextlost', () => {
    stop();
    fallBackToStatic();
  });

  raf = requestAnimationFrame(loop);

  // Draw the later shapes while the main thread is idle, so no transition waits for one
  const idle = window.requestIdleCallback ?? ((cb: () => void) => setTimeout(cb, 300));
  const prepare = (i: number) => {
    if (i >= n) return;
    idle(() => {
      cloud(i);
      prepare(i + 1);
    });
  };
  prepare(2);
}
