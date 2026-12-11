import { describe, expect, it } from 'vitest';
import { sequenceStages, type SequenceProject } from './stages';

const project = (slug: string, extra: Partial<SequenceProject> = {}): SequenceProject => ({
  slug,
  stack: ['TypeScript'],
  ...extra,
});

describe('sequenceStages', () => {
  it('runs hero, Positioning, the Featured Projects by rank, then the ring', () => {
    const stages = sequenceStages([
      project('globe', { featured: 3, icon: 'globe' }),
      project('homelab', { featured: 1, icon: 'server' }),
      project('drums', { icon: 'drum' }),
      project('brokerx', { featured: 2, icon: 'chart' }),
    ]);

    expect(stages.map((s) => s.kind)).toEqual([
      'hero',
      'positioning',
      'featured',
      'featured',
      'featured',
      'ring',
    ]);
    expect(stages.filter((s) => s.kind === 'featured').map((s) => s.slug)).toEqual([
      'homelab',
      'brokerx',
      'globe',
    ]);
  });

  it('closes on a ring holding one slot per published Project', () => {
    const stages = sequenceStages([
      project('homelab', { featured: 1, icon: 'server' }),
      project('drums', { icon: 'drum' }),
      project('game', { icon: 'city' }),
    ]);

    expect(stages.at(-1)).toEqual({
      kind: 'ring',
      count: 3,
      shape: {
        kind: 'ring',
        members: [
          { kind: 'icon', icon: 'server' },
          { kind: 'icon', icon: 'drum' },
          { kind: 'icon', icon: 'city' },
        ],
      },
      nebula: [205, 352],
    });
  });

  it('tints a Featured stage with the hue of its dominant stack category', () => {
    const [, , homelab] = sequenceStages([
      project('homelab', {
        featured: 1,
        icon: 'server',
        // infra wins 3 to 1 against tool: the infra teal, 168
        stack: ['Docker', 'Traefik', 'Linux', 'Renovate'],
      }),
    ]);

    expect(homelab?.nebula[0]).toBe(168);
  });

  it('draws a Project without an Icon as a graph of its stack', () => {
    const [, , featured, ring] = sequenceStages([
      project('noicon', { featured: 1, stack: ['Rust', 'Docker', 'k6'] }),
    ]);

    // language 352, infra 168, tool 44
    const stack = { kind: 'stack', slug: 'noicon', hues: [352, 168, 44] };
    expect(featured?.shape).toEqual(stack);
    expect(ring?.shape).toEqual({ kind: 'ring', members: [stack] });
  });
});
