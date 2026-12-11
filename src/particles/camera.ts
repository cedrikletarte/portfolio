/**
 * The camera every particle view shares: the live engine, the Project Icon and the build-time
 * stills, so a still and its live shape line up.
 */
export const CAMERA = {
  /** Vertical field of view, degrees. */
  fov: 35,
  /** Where the stills are seen from; the live views move along z to frame the shape. */
  position: [0, 0.2, 7.4] as const,
};
