import { CAMERA } from './camera';
import { particleSeeds, stillAngle, type PointCloud } from './shapes';

/**
 * A software rendering of the particle engine, for the build: the same camera, point sizes and
 * glow as the shader, so the stills and the OG cards look like the live particles at rest.
 * Returns straight-alpha RGBA pixels with a transparent background.
 */

/** Point size factor of the engine's shader at a 720 px still (the prototype's stills). */
const POINT_SIZE_AT_720 = 1.6;

const smoothstep = (e0: number, e1: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

export function rasterize(shape: PointCloud, size: number): Uint8ClampedArray {
  const n = shape.positions.length / 3;
  const seeds = particleSeeds(n);
  const angle = stillAngle(shape);
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);

  // Camera basis looking at the origin
  const [cx, cy, cz] = CAMERA.position;
  const fl = Math.hypot(cx, cy, cz);
  const f = [-cx / fl, -cy / fl, -cz / fl] as const;
  // right = normalize(f × up), up' = right × f
  const rl = Math.hypot(f[2], f[0]);
  const right = [-f[2] / rl, 0, f[0] / rl] as const;
  const up = [
    right[1] * f[2] - right[2] * f[1],
    right[2] * f[0] - right[0] * f[2],
    right[0] * f[1] - right[1] * f[0],
  ] as const;
  const tanHalf = Math.tan(((CAMERA.fov / 2) * Math.PI) / 180);
  const pointSize = (POINT_SIZE_AT_720 * size) / 720;

  // Premultiplied colour and coverage, accumulated additively like the engine's blending
  const color = new Float32Array(size * size * 3);
  const cover = new Float32Array(size * size);

  for (let i = 0; i < n; i++) {
    const px = shape.positions[i * 3]!;
    const py = shape.positions[i * 3 + 1]!;
    const pz = shape.positions[i * 3 + 2]!;
    // Rotation around the vertical axis, then into camera space
    const wx = px * cos + pz * sin - cx;
    const wy = py - cy;
    const wz = -px * sin + pz * cos - cz;
    const depth = wx * f[0] + wy * f[1] + wz * f[2];
    if (depth <= 0.1) continue;
    const vx = wx * right[0] + wy * right[1] + wz * right[2];
    const vy = wx * up[0] + wy * up[1] + wz * up[2];
    const sx = ((vx / (depth * tanHalf) + 1) / 2) * size;
    const sy = ((1 - vy / (depth * tanHalf)) / 2) * size;

    const seed = seeds[i]!;
    const glow = seed >= 0.95;
    const diameter = Math.max(1, pointSize * (2 + seed * 2 + (glow ? 8 : 0)) * (4.2 / depth));
    const radius = diameter / 2;
    const bright = 0.75 + seed * 0.35;
    const r = shape.colors[i * 3]! * bright;
    const g = shape.colors[i * 3 + 1]! * bright;
    const b = shape.colors[i * 3 + 2]! * bright;

    const x0 = Math.max(0, Math.floor(sx - radius));
    const x1 = Math.min(size - 1, Math.ceil(sx + radius));
    const y0 = Math.max(0, Math.floor(sy - radius));
    const y1 = Math.min(size - 1, Math.ceil(sy + radius));
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        // Distance from the sprite's centre in point-coordinate units (0 at centre, 0.5 at edge)
        const d = Math.hypot(x + 0.5 - sx, y + 0.5 - sy) / diameter;
        if (d > 0.5) continue;
        const alpha = (glow ? Math.exp(-d * d * 28) * 0.5 : smoothstep(0.5, 0, d)) * 0.9;
        const core = glow ? 0 : smoothstep(0.16, 0, d) * 0.45;
        const k = y * size + x;
        color[k * 3] += (r + core) * alpha;
        color[k * 3 + 1] += (g + core) * alpha;
        color[k * 3 + 2] += (b + core) * alpha;
        cover[k] += alpha;
      }
    }
  }

  const out = new Uint8ClampedArray(size * size * 4);
  for (let k = 0; k < size * size; k++) {
    const pr = Math.min(1, color[k * 3]!);
    const pg = Math.min(1, color[k * 3 + 1]!);
    const pb = Math.min(1, color[k * 3 + 2]!);
    const a = Math.min(1, Math.max(cover[k]!, pr, pg, pb));
    if (a <= 0) continue;
    out[k * 4] = (pr / a) * 255;
    out[k * 4 + 1] = (pg / a) * 255;
    out[k * 4 + 2] = (pb / a) * 255;
    out[k * 4 + 3] = a * 255;
  }
  return out;
}
