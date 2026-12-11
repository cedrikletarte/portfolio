import { whenLive } from './path';

/**
 * Entry of the home's sequence. On the live path, loads the particle engine and the scroll
 * driver after first paint; on the static path, does nothing, so the engine is never requested.
 */
whenLive(() => import('./sequence-live'));
