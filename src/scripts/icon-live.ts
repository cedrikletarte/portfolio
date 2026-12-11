import { createEngine } from '../particles/engine';
import { CAMERA } from '../particles/camera';
import { drawShape, stillAngle } from '../particles/shapes';
import { ICON_PARTICLES, MOTION } from '../sequence/motion';
import type { ShapeSpec } from '../sequence/stages';
import { fallBackToStatic } from './path';

/**
 * A Project page's live Icon: the same shape as its still, from the same camera, spinning (round
 * Icons) or swaying (flat ones). It replaces the still once it has drawn.
 */
export function start() {
  const host = document.querySelector<HTMLElement>('[data-icon]');
  const canvas = host?.querySelector<HTMLCanvasElement>('canvas');
  if (!host || !canvas) return;
  const shape = drawShape(JSON.parse(host.dataset.icon ?? '{}') as ShapeSpec, ICON_PARTICLES);
  const engine = createEngine(canvas, {
    points: ICON_PARTICLES,
    stagger: 0,
    drift: MOTION.drift,
    pointScale: 0.8,
  });
  if (!engine) return fallBackToStatic();
  engine.setPair(shape, shape);

  let angle = stillAngle(shape);
  let last = 0;
  let raf = 0;
  let visible = true;
  const loop = (now: number) => {
    const dt = Math.min(0.05, (now - (last || now)) / 1000);
    last = now;
    if (visible) {
      if (shape.motion === 'spin') angle += dt * MOTION.spin;
      else angle = stillAngle(shape) + Math.sin((now / 1000) * MOTION.swayRate) * MOTION.sway;
      engine.render({
        mix: 0,
        time: now / 1000,
        rotationY: angle,
        rotationX: 0,
        offset: [0, 0],
        distance: Math.hypot(...CAMERA.position),
      });
      host.dataset.engine = 'running';
    }
    raf = requestAnimationFrame(loop);
  };
  new IntersectionObserver(([entry]) => (visible = entry?.isIntersecting ?? true)).observe(canvas);
  canvas.addEventListener('webglcontextlost', () => {
    cancelAnimationFrame(raf);
    engine.destroy();
    delete host.dataset.engine;
    fallBackToStatic();
  });
  raf = requestAnimationFrame(loop);
}
