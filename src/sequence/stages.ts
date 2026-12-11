import { categoryHues, type StackCategory } from '../design/tokens';
import { categoryOf, type Icon, type StackTag } from '../content/lists';

/**
 * The particle sequence of the home, derived from the published Projects: hero sphere →
 * Positioning → each Featured Project's Icon by rank → a ring of every Project. Each stage names
 * the shape the particles take (a `ShapeSpec`, drawn by `src/particles/shapes.ts` in the engine,
 * the stills and the OG cards) and the two nebula hues behind it.
 */

/** What the sequence needs to know about a Project. */
export interface SequenceProject {
  slug: string;
  stack: readonly StackTag[];
  icon?: Icon;
  featured?: 1 | 2 | 3;
}

/** The shape of one Project: its Icon, or a graph of its stack when it names none. */
export type ProjectShape =
  { kind: 'icon'; icon: Icon } | { kind: 'stack'; slug: string; hues: number[] };

export type ShapeSpec =
  | { kind: 'sphere' }
  | { kind: 'positioning' }
  | ProjectShape
  | { kind: 'ring'; members: ProjectShape[] };

/** Two hues (HSL degrees) of the nebula behind a stage. */
export type Nebula = readonly [number, number];

export type Stage =
  | { kind: 'hero'; shape: ShapeSpec; nebula: Nebula }
  | { kind: 'positioning'; shape: ShapeSpec; nebula: Nebula }
  | { kind: 'featured'; slug: string; shape: ShapeSpec; nebula: Nebula }
  | { kind: 'ring'; count: number; shape: ShapeSpec; nebula: Nebula };

const CATEGORY_ORDER: readonly StackCategory[] = ['language', 'framework', 'infra', 'tool'];

/** Hue of the stack category with the most tags; ties go to the earlier category. */
export function dominantHue(stack: readonly StackTag[]): number {
  const count = (c: StackCategory) => stack.filter((tag) => categoryOf(tag) === c).length;
  const best = CATEGORY_ORDER.reduce((a, b) => (count(b) > count(a) ? b : a));
  return categoryHues[best];
}

/** The nebula of a Project: its dominant stack category's hue, and a neighbour. */
export function projectNebula(project: SequenceProject): Nebula {
  const hue = dominantHue(project.stack);
  return [hue, (hue + 40) % 360];
}

export function projectShape(project: SequenceProject): ProjectShape {
  return project.icon
    ? { kind: 'icon', icon: project.icon }
    : {
        kind: 'stack',
        slug: project.slug,
        hues: project.stack.map((tag) => categoryHues[categoryOf(tag)]),
      };
}

/** `projects` are the published Projects, in display order. */
export function sequenceStages(projects: readonly SequenceProject[]): Stage[] {
  const { framework, infra, language } = categoryHues;
  const featured = projects
    .filter((p) => p.featured)
    .sort((a, b) => (a.featured ?? 0) - (b.featured ?? 0));
  return [
    { kind: 'hero', shape: { kind: 'sphere' }, nebula: [framework, infra] },
    { kind: 'positioning', shape: { kind: 'positioning' }, nebula: [framework, infra] },
    ...featured.map((p): Stage => ({
      kind: 'featured',
      slug: p.slug,
      shape: projectShape(p),
      nebula: projectNebula(p),
    })),
    {
      kind: 'ring',
      count: projects.length,
      shape: { kind: 'ring', members: projects.map(projectShape) },
      nebula: [framework, language],
    },
  ];
}
