import type { APIRoute, GetStaticPaths } from 'astro';
import { getProjects } from '../../content/site';
import {
  STILL_FORMATS,
  STILL_SIZES,
  stillKey,
  type StillFormat,
  type StillSize,
} from '../../images/paths';
import { renderStill } from '../../images/render';
import { projectShape, sequenceStages, type ShapeSpec } from '../../sequence/stages';

/**
 * `/stills/<shape>-<width>.<avif|webp>`: every shape of the sequence and every Project's shape
 * at rest, rendered at build. A new Project gets its still, and a new ring, from its data alone.
 */
export const getStaticPaths = (async () => {
  const projects = await getProjects();
  const shapes = new Map<string, ShapeSpec>();
  for (const shape of [
    ...sequenceStages(projects).map((s) => s.shape),
    ...projects.map(projectShape),
  ])
    shapes.set(stillKey(shape), shape);
  return [...shapes.entries()].flatMap(([key, shape]) =>
    STILL_SIZES.flatMap((size) =>
      STILL_FORMATS.map((format) => ({
        params: { file: `${key}-${size}.${format}` },
        props: { shape, size, format },
      })),
    ),
  );
}) satisfies GetStaticPaths;

interface Props {
  shape: ShapeSpec;
  size: StillSize;
  format: StillFormat;
}

export const GET: APIRoute<Props> = async ({ props }) =>
  new Response(new Uint8Array(await renderStill(props.shape, props.size, props.format)), {
    headers: { 'Content-Type': `image/${props.format}` },
  });
