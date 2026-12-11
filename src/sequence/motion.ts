/**
 * The decided motion of the sequence ("calm", Art Direction refinement): shared by the scroll
 * driver and the sequence's CSS.
 */
export const MOTION = {
  /** Scroll per stage transition, in vh. */
  stageScroll: 180,
  /** Each shape rests for this fraction of its scroll, then morphs over the rest. */
  rest: 0.5,
  /** Per-particle stagger of the morph: particles leave in a wave. */
  stagger: 0.25,
  /** Rotation speed of round shapes, rad/s. */
  spin: 0.15,
  /** Sway amplitude of flat shapes, rad. */
  sway: 0.25,
  /**
   * Angular rate of the sway's sine, rad/s: `sin(t * 0.4)`, as in the prototype the Art
   * Direction was decided on (its "0.4 Hz" label; a full sway takes about 16 s).
   */
  swayRate: 0.4,
  /** Ambient drift amplitude, world units. */
  drift: 0.012,
  /** Vertical shift of a caption as it cross-fades, px. */
  captionShift: 16,
} as const;

/** Particles of the sequence: 18k on desktop, 9k under 760 px. */
export const PARTICLES = { wide: 18_000, narrow: 9_000, narrowBelow: 760 } as const;

/** Particles of a Project page's Icon, a smaller canvas. */
export const ICON_PARTICLES = 9_000;
