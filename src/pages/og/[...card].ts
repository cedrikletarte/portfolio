import type { APIRoute, GetStaticPaths } from 'astro';
import { profile } from '../../content/profile';
import { getProjects } from '../../content/site';
import { ogPath } from '../../images/paths';
import { renderOgCard, type OgCard } from '../../images/render';
import { langs, t } from '../../i18n';
import { projectNebula, projectShape, sequenceStages } from '../../sequence/stages';

/**
 * `/og/<lang>.jpg` and `/og/<lang>/<slug>.jpg`: the link preview card of each page in each
 * language. The home shows the hero sphere with Cédrik's name and title; a Project page, its
 * shape with its name and Tagline.
 */
export const getStaticPaths = (async () => {
  const projects = await getProjects();
  const [hero] = sequenceStages(projects);
  const site = new URL(import.meta.env.SITE).hostname;
  const card = (path: string, data: OgCard) => ({
    // `/og/fr.jpg` → `fr.jpg`
    params: { card: path.replace(/^\/og\//, '') },
    props: { card: data },
  });
  return langs.flatMap((lang) => [
    card(ogPath({ kind: 'home' }, lang), {
      shape: hero!.shape,
      nebula: hero!.nebula,
      heading: profile.name,
      line: t(lang).hero.title,
      site,
    }),
    ...projects.map((p) =>
      card(ogPath({ kind: 'project', slug: p.slug }, lang), {
        shape: projectShape(p),
        nebula: projectNebula(p),
        heading: p[lang].name,
        line: p[lang].tagline,
        site,
      }),
    ),
  ]);
}) satisfies GetStaticPaths;

export const GET: APIRoute<{ card: OgCard }> = async ({ props }) =>
  new Response(new Uint8Array(await renderOgCard(props.card)), {
    headers: { 'Content-Type': 'image/jpeg' },
  });
