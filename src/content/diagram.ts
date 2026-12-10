import { z } from 'astro/zod';
import { stackTagNames } from './lists';

/**
 * An architecture diagram as data: boxes on a fixed canvas, each with a stack tag that gives it
 * its hue, and the edges between them. The shared Diagram component draws any such file; a new
 * diagram is a data file in the Project folder, never code.
 */

/** Text that is the same in both languages (a product name) or written in each. */
const text = z.union([
  z.string().min(1),
  z.object({ fr: z.string().min(1), en: z.string().min(1) }).strict(),
]);

const box = {
  id: z.string().regex(/^[a-z0-9-]+$/, 'expected a kebab-case id'),
  label: text,
  /** A second, dimmer line. */
  sub: text.optional(),
  /** Gives the box its hue (the tag's category). */
  tag: z.enum(stackTagNames),
  x: z.number(),
  y: z.number(),
};

export const NODE_SIZE = { w: 240, h: 96 } as const;

export const diagramSchema = z
  .object({
    width: z.number().positive(),
    height: z.number().positive(),
    /** Dashed frames drawn under the nodes (a host, a pipeline). */
    groups: z
      .array(z.object({ ...box, w: z.number().positive(), h: z.number().positive() }).strict())
      .default([]),
    nodes: z
      .array(
        z
          .object({
            ...box,
            w: z.number().positive().default(NODE_SIZE.w),
            h: z.number().positive().default(NODE_SIZE.h),
            /** Draws the node filled with its hue (the thing this site is). */
            highlight: z.boolean().default(false),
          })
          .strict(),
      )
      .min(1),
    edges: z
      .array(
        z
          .object({
            from: z.string(),
            to: z.string(),
            /** Hand-routed SVG path; a straight or elbow connector is drawn without one. */
            path: z.string().optional(),
            /** Hue of the edge; the `from` box's tag by default. */
            tag: z.enum(stackTagNames).optional(),
          })
          .strict(),
      )
      .default([]),
  })
  .strict()
  .superRefine((d, ctx) => {
    const ids = new Set<string>();
    for (const [kind, list] of [
      ['groups', d.groups],
      ['nodes', d.nodes],
    ] as const) {
      list.forEach((b, i) => {
        if (ids.has(b.id))
          ctx.addIssue({
            code: 'custom',
            message: `duplicate id '${b.id}'`,
            path: [kind, i, 'id'],
          });
        ids.add(b.id);
        if (b.x < 0 || b.y < 0 || b.x + b.w > d.width || b.y + b.h > d.height) {
          ctx.addIssue({
            code: 'custom',
            message: `'${b.id}' lies outside the canvas`,
            path: [kind, i],
          });
        }
      });
    }
    d.edges.forEach((e, i) => {
      for (const end of ['from', 'to'] as const) {
        if (!ids.has(e[end])) {
          ctx.addIssue({
            code: 'custom',
            message: `unknown box '${e[end]}'`,
            path: ['edges', i, end],
          });
        }
      }
    });
  });

export type Diagram = z.infer<typeof diagramSchema>;
export type DiagramText = z.infer<typeof text>;
