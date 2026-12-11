import type { Icon } from '../content/lists';
import { categoryHues } from '../design/tokens';
import type { ProjectShape, ShapeSpec } from '../sequence/stages';

/**
 * Shape generators: pure, deterministic functions from a `ShapeSpec` to a point cloud with a
 * colour per point. The live engine, the build-time stills and the OG cards all draw from here,
 * so a shape looks the same everywhere. The maths come from the Art Direction prototype (v6).
 */

export type Vec3 = [number, number, number];
export type Rgb = [number, number, number];

/** How a shape moves at rest: round shapes spin, flat ones sway, the ring faces the camera. */
export type Motion = 'spin' | 'sway' | 'face';

export interface PointCloud {
  /** x, y, z per point. */
  positions: Float32Array;
  /** r, g, b per point, 0–1. */
  colors: Float32Array;
  motion: Motion;
  /** Resting angle around the vertical axis (radians) a swaying shape oscillates about. */
  baseAngle: number;
}

/** Draws one point of a shape. */
type Sampler = () => [Vec3, Rgb];

interface IconShape {
  motion: 'spin' | 'sway';
  baseAngle?: number;
  /** Size relative to the other Icons in the ring and in a Featured stage. */
  scale: number;
  /** Builds the shape's sampler from a seeded random source. */
  sampler: (r: Rng) => Sampler;
}

/** The stack-category hues (design tokens) the shapes are coloured in, as the tags are. */
const { language, framework, infra, tool } = categoryHues;
/** A warm accent outside the categories: a status light, the top of the hero sphere. */
const AMBER = 28;

// ---------------------------------------------------------------------------------------------
// Random and colour helpers

export type Rng = () => number;

/** FNV-1a hash of a string, to seed a shape from its name. */
export function hash(s: string): number {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}

/** Mulberry32: a small seeded random source, so every build draws the same shapes. */
export function rng(seed: number): Rng {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let x = Math.imul(s ^ (s >>> 15), 1 | s);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

/** Per-point random values: the engine's `seed` attribute and the stills' point sizes. */
export function particleSeeds(n: number): Float32Array {
  const r = rng(7);
  const seeds = new Float32Array(n);
  for (let i = 0; i < n; i++) seeds[i] = r();
  return seeds;
}

/** Roughly normal noise in about [-1, 1]. */
const gauss = (r: Rng) => (r() + r() + r() + r() - 2) / 2;

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a: number, b: number, f: number) => a + (b - a) * f;
const mix = (a: Rgb, b: Rgb, f: number): Rgb => [
  lerp(a[0], b[0], f),
  lerp(a[1], b[1], f),
  lerp(a[2], b[2], f),
];
const dim = (c: Rgb, k: number): Rgb => [c[0] * k, c[1] * k, c[2] * k];
const WHITE: Rgb = [1, 1, 1];

/** HSL (degrees, percent, percent) to RGB 0–1. */
export function hsl(h: number, s: number, l: number): Rgb {
  const sat = s / 100;
  const lig = l / 100;
  const k = (n: number) => (n + h / 30) % 12;
  const a = sat * Math.min(lig, 1 - lig);
  const f = (n: number) => lig - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [f(0), f(8), f(4)];
}

// ---------------------------------------------------------------------------------------------
// Icons drawn from parts: segments, filled rectangles, discs, small blobs

interface Part {
  weight: number;
  draw: () => [Vec3, Rgb];
}

/** Particle jitter of the solid Icon look. */
const JITTER = 0.012;

function partsSampler(r: Rng, parts: Part[]): Sampler {
  const total = parts.reduce((sum, p) => sum + p.weight, 0);
  return () => {
    let x = r() * total;
    let k = 0;
    while (k < parts.length - 1 && (x -= parts[k]!.weight) > 0) k++;
    const [q, c] = parts[k]!.draw();
    return [
      [q[0] + gauss(r) * JITTER, q[1] + gauss(r) * JITTER, q[2] + gauss(r) * JITTER],
      mix(c, WHITE, r() * 0.15),
    ];
  };
}

/** The drawing primitives, bound to one random source. */
function kit(r: Rng) {
  const C = (h: number) => hsl(h, 90, 62);
  const W: Rgb = [0.9, 0.93, 1];
  const len = (A: Vec3, B: Vec3) => Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]);
  const part = (weight: number, draw: () => [Vec3, Rgb]): Part => ({ weight, draw });
  const seg = (A: Vec3, B: Vec3, c: Rgb, w = 1) =>
    part(len(A, B) * w, () => {
      const f = r();
      return [[A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f, A[2] + (B[2] - A[2]) * f], c];
    });
  const rect = (cx: number, cy: number, cz: number, w: number, h: number, c: Rgb, k = 1) =>
    part(w * h * k, () => [[cx + (r() - 0.5) * w, cy + (r() - 0.5) * h, cz], c]);
  const blob = (p: Vec3, R: number, c: Rgb, w = 0.1) =>
    part(w, () => [[p[0] + (r() - 0.5) * R, p[1] + (r() - 0.5) * R, p[2] + (r() - 0.5) * R], c]);
  const boxEdges = (
    cx: number,
    cy: number,
    cz: number,
    w: number,
    h: number,
    d: number,
    c: Rgb,
    k = 1,
  ) => {
    const E: [Vec3, Vec3][] = [];
    for (const y of [-h / 2, h / 2])
      for (const z of [-d / 2, d / 2])
        E.push([
          [cx - w / 2, cy + y, cz + z],
          [cx + w / 2, cy + y, cz + z],
        ]);
    for (const x of [-w / 2, w / 2])
      for (const z of [-d / 2, d / 2])
        E.push([
          [cx + x, cy - h / 2, cz + z],
          [cx + x, cy + h / 2, cz + z],
        ]);
    for (const x of [-w / 2, w / 2])
      for (const y of [-h / 2, h / 2])
        E.push([
          [cx + x, cy + y, cz - d / 2],
          [cx + x, cy + y, cz + d / 2],
        ]);
    return E.map(([A, B]) => seg(A, B, c, k));
  };
  const outline = (cx: number, cy: number, cz: number, w: number, h: number, c: Rgb, k = 1) =>
    (
      [
        [
          [-1, -1],
          [1, -1],
        ],
        [
          [-1, 1],
          [1, 1],
        ],
        [
          [-1, -1],
          [-1, 1],
        ],
        [
          [1, -1],
          [1, 1],
        ],
      ] as const
    ).map(([a, b]) =>
      seg(
        [cx + (a[0] * w) / 2, cy + (a[1] * h) / 2, cz],
        [cx + (b[0] * w) / 2, cy + (b[1] * h) / 2, cz],
        c,
        k,
      ),
    );
  const circle = (c0: Vec3, R: number, c: Rgb, k = 1) =>
    part(2 * Math.PI * R * k, () => {
      const a = r() * Math.PI * 2;
      return [[c0[0] + Math.cos(a) * R, c0[1], c0[2] + Math.sin(a) * R], c];
    });
  const disc = (c0: Vec3, R: number, c: Rgb, k = 1) =>
    part(Math.PI * R * R * k, () => {
      const a = r() * Math.PI * 2;
      const q = Math.sqrt(r()) * R;
      return [[c0[0] + Math.cos(a) * q, c0[1], c0[2] + Math.sin(a) * q], c];
    });
  return { C, W, len, part, seg, rect, blob, boxEdges, outline, circle, disc };
}

// ---------------------------------------------------------------------------------------------
// The Icons. `Record<Icon, …>`: adding an Icon to the controlled list fails the typecheck here
// until it has a shape.

export const iconShapes: Record<Icon, IconShape> = {
  server: {
    motion: 'sway',
    baseAngle: -0.5,
    scale: 0.95,
    sampler: (r) => {
      const { C, W, boxEdges, outline, rect, blob } = kit(r);
      const P = boxEdges(0, 0, 0, 1.6, 2.6, 1.3, W, 1.4);
      for (let k = 0; k < 5; k++) {
        const y = 1.04 - k * 0.52;
        P.push(
          ...outline(0, y, 0.66, 1.4, 0.38, dim(C(framework), 0.9), 1.4),
          rect(-0.25, y, 0.66, 0.75, 0.08, dim(W, 0.7), 6),
        );
        for (let l = 0; l < 3; l++)
          P.push(
            blob([0.33 + l * 0.15, y, 0.67], 0.06, l === 2 && k % 2 ? C(AMBER) : C(infra), 0.25),
          );
      }
      return partsSampler(r, P);
    },
  },
  chart: {
    motion: 'sway',
    scale: 0.82,
    sampler: (r) => {
      const { C, W, seg, rect } = kit(r);
      const P = [
        seg([-2, -1.45, 0], [2, -1.45, 0], dim(W, 0.6), 0.6),
        seg([-2, -1.45, 0], [-2, 1.5, 0], dim(W, 0.6), 0.6),
      ];
      let v = -1.15;
      const closes: Vec3[] = [];
      [0.35, -0.2, 0.4, 0.3, -0.25, 0.45, 0.2, -0.15, 0.4].forEach((step, k) => {
        const d = step * 1.5;
        const open = v;
        const close = v + d;
        v = close;
        const x = -1.6 + k * 0.4;
        const lo = Math.min(open, close);
        const hi = Math.max(open, close);
        const c = d > 0 ? C(infra) : C(language);
        closes.push([x, close, 0.15]);
        P.push(
          rect(x, (lo + hi) / 2, 0, 0.24, hi - lo, c, 5),
          seg([x, lo - 0.18, 0], [x, hi + 0.18, 0], dim(c, 0.85), 0.8),
        );
      });
      for (let k = 0; k < closes.length - 1; k++)
        P.push(seg(closes[k]!, closes[k + 1]!, C(tool), 1.2));
      return partsSampler(r, P);
    },
  },
  globe: { motion: 'spin', scale: 1, sampler: globeSampler },
  browser: {
    motion: 'sway',
    scale: 0.95,
    sampler: (r) => {
      const { C, W, seg, rect, blob, outline } = kit(r);
      const P = [
        ...outline(0, 0, 0, 3.3, 2.3, W, 1.2),
        ...outline(0, 0, -0.2, 3.3, 2.3, dim(W, 0.35), 0.4),
        rect(0, 0.98, 0, 3.3, 0.34, dim(C(framework), 0.55), 1.6),
      ];
      [language, tool, infra].forEach((h, k) =>
        P.push(blob([-1.45 + k * 0.2, 0.98, 0.01], 0.09, C(h), 0.12)),
      );
      P.push(
        rect(-0.35, 0.35, 0, 2.3, 0.6, dim(C(framework), 0.85), 2.2),
        rect(1.15, -0.45, 0, 0.7, 0.75, dim(C(infra), 0.85), 2.2),
      );
      for (const [y, w] of [
        [-0.4, 1.8],
        [-0.62, 1.4],
        [-0.84, 1.6],
      ] as const)
        P.push(seg([-1.45, y, 0], [-1.45 + w, y, 0], dim(W, 0.75), 0.8));
      return partsSampler(r, P);
    },
  },
  drum: {
    motion: 'spin',
    scale: 0.95,
    sampler: (r) => {
      const { C, W, seg, blob, circle, disc } = kit(r);
      const P = [
        circle([0, 0.45, 0], 1.15, C(language)),
        circle([0, -0.45, 0], 1.15, C(language)),
        disc([0, 0.45, 0], 1.12, dim(W, 0.6), 0.35),
      ];
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * Math.PI * 2;
        const b = a + Math.PI / 12;
        P.push(
          seg(
            [Math.cos(a) * 1.15, 0.45, Math.sin(a) * 1.15],
            [Math.cos(b) * 1.15, -0.45, Math.sin(b) * 1.15],
            dim(C(tool), 0.9),
            0.5,
          ),
        );
      }
      P.push(
        seg([-1.5, 1.7, 0.35], [-0.15, 0.6, 0], C(tool), 1.3),
        seg([1.5, 1.7, -0.35], [0.15, 0.6, 0], C(tool), 1.3),
        blob([-0.15, 0.6, 0], 0.12, W),
        blob([0.15, 0.6, 0], 0.12, W),
      );
      return partsSampler(r, P);
    },
  },
  swing: {
    motion: 'sway',
    scale: 0.95,
    sampler: (r) => {
      const { C, W, len, part, seg, blob, boxEdges } = kit(r);
      const P = [
        ...boxEdges(-1.25, -0.35, 0, 0.65, 2.3, 0.65, dim(C(framework), 0.9)),
        ...boxEdges(-0.1, -0.85, 0, 0.6, 1.3, 0.6, dim(C(framework), 0.7)),
        ...boxEdges(1.25, -0.05, 0, 0.65, 2.9, 0.65, dim(C(framework), 0.9)),
      ];
      const anchor: Vec3 = [1.1, 1.4, 0];
      const swinger: Vec3 = [-0.35, 0.25, 0.2];
      const R = len(anchor, swinger);
      const a0 = Math.atan2(swinger[1] - anchor[1], swinger[0] - anchor[0]);
      P.push(
        seg(anchor, swinger, W, 1.4),
        blob(swinger, 0.16, C(language), 0.35),
        // The arc the swinger travels
        part(1.2, () => {
          const a = a0 + (r() - 0.2) * 0.9;
          return [[anchor[0] + Math.cos(a) * R, anchor[1] + Math.sin(a) * R, 0.2], dim(W, 0.35)];
        }),
        seg([-1.9, -1.5, 0], [1.9, -1.5, 0], dim(W, 0.4), 0.5),
      );
      return partsSampler(r, P);
    },
  },
  city: {
    motion: 'spin',
    scale: 0.95,
    sampler: (r) => {
      const { C, W, blob, boxEdges, outline } = kit(r);
      const g = rng(5);
      const P = [];
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 3; j++) {
          const h = 0.4 + g() * 1.4;
          const x = -1.2 + i * 0.8;
          const z = -0.6 + j * 0.6;
          P.push(
            ...boxEdges(
              x,
              -1.2 + h / 2,
              z,
              0.48,
              h,
              0.42,
              dim(C(j % 2 ? infra : framework), 0.75 + g() * 0.25),
              0.8,
            ),
          );
          for (let w = 0; w < 3; w++)
            P.push(blob([x + (g() - 0.5) * 0.3, -1.2 + g() * h, z + 0.22], 0.04, C(tool), 0.06));
        }
      // The ground plate, laid flat
      P.push(
        ...outline(0, -1.2, 0, 3.5, 1.8, dim(W, 0.25), 0.4).map((p) => ({
          weight: p.weight,
          draw: (): [Vec3, Rgb] => {
            const [q, c] = p.draw();
            return [[q[0], -1.2, q[1] + 1.2], c];
          },
        })),
      );
      return partsSampler(r, P);
    },
  },
};

// Earth's land mask (5° cells, rows from 90°N), standing in for sampling a real map.
const LAND = [
  '',
  '18-32,39-40,46-47,55-56',
  '12-32,39-40,47-48,56-57',
  '3-8,11-19,25-31,40-41,48-71',
  '3-23,25-33,38-71',
  '3-16,20-23,26-28,37-71',
  '4-16,20-23,35,37-39,40-68',
  '10-24,34-63,64,67',
  '11-25,35-62,64',
  '11-22,34-36,37-40,44-61,62-64',
  '11-21,34-35,39,40-60,61,62-64',
  '12-20,34-60,62',
  '13-16,19,33-47,48-60',
  '14-16,19-21,32-47,49-57',
  '15-18,32-46,50-52,55-57,60',
  '17-19,32-46,51,55-57,60',
  '20-23,33-45,52,56,61',
  '20-26,37-44,55-59,60',
  '20-29,37-43,56-59,60,62-65',
  '20-29,38-43,57-58,64-65',
  '20-28,38-44,45,62-64',
  '21-28,38-43,44-45,60-65',
  '22-28,38-43,44,58-66',
  '21-26,39-42,58-66',
  '21-25,39-41,59-66',
  '21-24,64-65,70',
  '21-23,65,69-70',
  '21-22,69',
  '21-22',
  '22',
  '23-24',
  '20-30,40-71',
  '0-71',
  '0-71',
  '0-71',
  '0-71',
].map((row) => {
  const cells = new Set<number>();
  for (const group of row ? row.split(',') : []) {
    const [a, b = a] = group.split('-').map(Number) as [number, number?];
    for (let c = a; c <= (b ?? a); c++) cells.add(c);
  }
  return cells;
});

function globeSampler(r: Rng): Sampler {
  const isLand = (row: number, col: number) =>
    row >= 0 && row < 36 && LAND[row]!.has((col + 72) % 72);
  return () => {
    for (;;) {
      const lat = (Math.asin(r() * 2 - 1) * 180) / Math.PI;
      const lon = r() * 360 - 180;
      const row = Math.min(35, Math.floor((90 - lat) / 5));
      const col = Math.min(71, Math.floor((lon + 180) / 5));
      const land = isLand(row, col);
      // About 3 % of the points form a thin atmosphere
      const atmosphere = r() < 0.03;
      if (!atmosphere && !land && r() > 0.03) continue;
      const R = atmosphere ? 1.68 + r() * 0.08 : 1.6;
      const la = (lat * Math.PI) / 180;
      const lo = ((lon + 73) * Math.PI) / 180;
      const desert =
        (lat > 14 && lat < 34 && lon > -17 && lon < 60) ||
        (lat > -31 && lat < -19 && lon > 118 && lon < 145);
      const color: Rgb = atmosphere
        ? hsl(195, 95, 70)
        : !land
          ? hsl(212, 85, 40)
          : Math.abs(lat) > 62
            ? [0.92, 0.95, 1]
            : desert
              ? mix(hsl(38, 85, 62), WHITE, r() * 0.15)
              : mix(hsl(150, 70, 52), hsl(95, 65, 55), r());
      return [
        [Math.cos(la) * Math.sin(lo) * R, Math.sin(la) * R, Math.cos(la) * Math.cos(lo) * R],
        color,
      ];
    }
  };
}

/** A Project without an Icon: one node per stack tag in its category hue, linked as a graph. */
function stackSampler(hues: readonly number[], r: Rng): Sampler {
  const { C, W, seg, blob } = kit(r);
  const n = Math.max(1, hues.length);
  const golden = Math.PI * (3 - Math.sqrt(5));
  const nodes: Vec3[] = hues.map((_, i) => {
    if (n === 1) return [0, 0, 0];
    const y = 1 - (2 * (i + 0.5)) / n;
    const rad = Math.sqrt(1 - y * y);
    return [Math.cos(golden * i) * rad * 1.3, y * 1.3, Math.sin(golden * i) * rad * 1.3];
  });
  const P = nodes.map((p, i) => blob(p, 0.32, C(hues[i]!), 0.6));
  for (let i = 0; i < n && n > 1; i++) {
    for (const step of n > 3 ? [1, 2] : [1]) {
      const j = (i + step) % n;
      if (j === i) continue;
      P.push(seg(nodes[i]!, nodes[j]!, dim(mix(C(hues[i]!), W, 0.4), 0.7), 0.45));
    }
  }
  return partsSampler(r, P);
}

// ---------------------------------------------------------------------------------------------
// Shapes of the sequence

function cloud(n: number, motion: Motion, baseAngle = 0): PointCloud {
  return { positions: new Float32Array(n * 3), colors: new Float32Array(n * 3), motion, baseAngle };
}

/** Writes `count` points from `sample` into `target`, from point `at`, scaled and moved. */
function fill(
  target: PointCloud,
  sample: Sampler,
  count: number,
  at = 0,
  scale = 1,
  offset: Vec3 = [0, 0, 0],
) {
  for (let i = at; i < at + count; i++) {
    const [p, c] = sample();
    target.positions.set(
      [p[0] * scale + offset[0], p[1] * scale + offset[1], p[2] * scale + offset[2]],
      i * 3,
    );
    target.colors.set(c, i * 3);
  }
}

function projectSampler(shape: ProjectShape): {
  sample: Sampler;
  scale: number;
  motion: 'spin' | 'sway';
  baseAngle: number;
} {
  if (shape.kind === 'stack')
    return {
      sample: stackSampler(shape.hues, rng(hash(shape.slug))),
      scale: 0.95,
      motion: 'spin',
      baseAngle: 0,
    };
  const icon = iconShapes[shape.icon];
  return {
    sample: icon.sampler(rng(hash(shape.icon))),
    scale: icon.scale,
    motion: icon.motion,
    baseAngle: icon.baseAngle ?? 0,
  };
}

/** The hero: a calm sphere, blue to teal to amber from bottom to top. */
function sphere(n: number): PointCloud {
  const S = cloud(n, 'spin');
  const golden = Math.PI * (3 - Math.sqrt(5));
  const r = rng(1);
  const C = [hsl(framework, 90, 62), hsl(infra, 85, 55), hsl(AMBER, 95, 60)] as const;
  for (let i = 0; i < n; i++) {
    const y = 1 - (2 * (i + 0.5)) / n;
    const rad = Math.sqrt(1 - y * y);
    const th = golden * i;
    const rr = 1.55 + gauss(r) * 0.06;
    S.positions.set([Math.cos(th) * rad * rr, y * rr, Math.sin(th) * rad * rr], i * 3);
    const f = (y + 1) / 2 + Math.sin(th * 3) * 0.08;
    S.colors.set(
      f < 0.5 ? mix(C[0], C[1], clamp(f * 2)) : mix(C[1], C[2], clamp((f - 0.5) * 2)),
      i * 3,
    );
  }
  return S;
}

/** The Positioning: the product (a framework-blue grid) on top of infrastructure (a teal box). */
function positioning(n: number): PointCloud {
  const S = cloud(n, 'sway');
  const r = rng(2);
  const top = hsl(framework, 90, 65);
  const bottom = hsl(infra, 85, 55);
  for (let i = 0; i < n; i++) {
    let v: Vec3;
    let c: Rgb;
    if (i < n * 0.42) {
      const gx = Math.round((r() - 0.5) * 36) / 10;
      const gz = Math.round((r() - 0.5) * 22) / 10;
      v =
        r() < 0.5
          ? [gx + (r() - 0.5) * 0.05, 0.95 + (r() - 0.5) * 0.02, gz + (r() - 0.5) * 0.05]
          : [(r() - 0.5) * 3.6, 0.95, (r() < 0.5 ? -1.1 : 1.1) + (r() - 0.5) * 0.02];
      c = mix(top, WHITE, r() * 0.3);
    } else {
      const f = r() * 2 - 1;
      const [bx, by, bz, cc] = [1.8, 0.55, 1.1, -0.65];
      const edges: Vec3[] = [
        [f * bx, by, bz],
        [f * bx, -by, bz],
        [f * bx, by, -bz],
        [f * bx, -by, -bz],
        [bx, f * by, bz],
        [-bx, f * by, bz],
        [bx, f * by, -bz],
        [-bx, f * by, -bz],
        [bx, by, f * bz],
        [-bx, by, f * bz],
        [bx, -by, f * bz],
        [-bx, -by, f * bz],
      ];
      const e = edges[Math.floor(r() * 12)]!;
      v =
        r() < 0.7
          ? [e[0], e[1] + cc, e[2]]
          : [(r() - 0.5) * 3.6, cc + (Math.round((r() - 0.5) * 4) / 4) * 0.99, (r() - 0.5) * 2.2];
      c = mix(bottom, WHITE, r() * 0.2);
    }
    S.positions.set([v[0] * 0.78, v[1] * 0.78, v[2] * 0.78], i * 3);
    S.colors.set(c, i * 3);
  }
  return S;
}

/** Every Project's shape, small, on an ellipse facing the camera. */
function ring(members: readonly ProjectShape[], n: number): PointCloud {
  const S = cloud(n, 'face');
  const m = Math.max(1, members.length);
  const each = Math.floor(n / m);
  members.forEach((member, k) => {
    const angle = Math.PI / 2 - (k / m) * Math.PI * 2;
    const { sample, scale } = projectSampler(member);
    const count = k === m - 1 ? n - each * k : each;
    fill(S, sample, count, k * each, 0.26 * scale, [
      Math.cos(angle) * 1.55,
      Math.sin(angle) * 1.3 - 0.1,
      0,
    ]);
  });
  return S;
}

/** Draws `spec` with `n` points. */
export function drawShape(spec: ShapeSpec, n: number): PointCloud {
  switch (spec.kind) {
    case 'sphere':
      return sphere(n);
    case 'positioning':
      return positioning(n);
    case 'ring':
      return ring(spec.members, n);
    case 'icon':
    case 'stack': {
      const { sample, scale, motion, baseAngle } = projectSampler(spec);
      const S = cloud(n, motion, baseAngle);
      fill(S, sample, n, 0, scale);
      return S;
    }
  }
}

/** The angle a still shows a shape at: a three-quarter view, as the live shape rests. */
export function stillAngle(shape: PointCloud): number {
  if (shape.motion === 'sway') return shape.baseAngle + 0.25;
  return shape.motion === 'spin' ? 0.5 : 0;
}
