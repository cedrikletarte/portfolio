/**
 * The path gate's runtime side. The decision itself is made before first paint by the inline
 * script in the layout (`<html data-motion="live">` when WebGL works and motion is welcome);
 * this module reads it, and falls back to the static path when the engine fails at runtime.
 */

export const isLive = () => document.documentElement.dataset.motion === 'live';

/** Runs `load` on the live path, once the page has painted and the main thread is idle. */
export function whenLive(load: () => Promise<{ start: () => void }>) {
  if (!isLive()) return;
  const go = () => {
    const idle = window.requestIdleCallback ?? ((cb: () => void) => setTimeout(cb, 200));
    idle(() => {
      load()
        .then((module) => module.start())
        .catch(() => fallBackToStatic());
    });
  };
  if (document.readyState === 'complete') go();
  else window.addEventListener('load', go, { once: true });
}

/** A WebGL failure at runtime: back to the static path, for good on this page. */
export function fallBackToStatic() {
  delete document.documentElement.dataset.motion;
  delete document.documentElement.dataset.engine;
}
