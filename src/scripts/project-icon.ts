import { whenLive } from './path';

/** Entry of a Project page's Icon: the still shows at first paint; the live path spins it. */
whenLive(() => import('./icon-live'));
