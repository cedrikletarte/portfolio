import { defineCollection } from 'astro:content';
import type { Loader, LoaderContext } from 'astro/loaders';
import { z } from 'astro/zod';
import type { Lang } from './i18n';
import { loadExperience, type ExperienceData } from './content/experience';
import { loadProjects, type LangContent, type Project } from './content/projects';

/**
 * Content Layer collections. The loaders only adapt the tested core (src/content/projects.ts,
 * src/content/experience.ts) to Astro: validation, ordering and drafts live there.
 */

const PROJECTS_DIR = 'content/projects';
const EXPERIENCE_FILE = 'content/experience.yaml';

/** A Project as pages use it: its Case Studies rendered, and its place in the display order. */
export type SiteProject = Omit<Project, 'fr' | 'en'> & {
  order: number;
  fr: LangContent & { caseStudyHtml: string };
  en: LangContent & { caseStudyHtml: string };
};

/** Reloads the collection when anything under `path` changes (dev server). */
function watch(context: LoaderContext, path: string, sync: () => Promise<void>) {
  const { watcher, config } = context;
  if (!watcher) return;
  const absolute = new URL(path, config.root).pathname;
  watcher.add(absolute);
  watcher.on('all', (_, file) => {
    if (file.startsWith(absolute)) void sync();
  });
}

const projectsLoader: Loader = {
  name: 'projects',
  async load(context) {
    const { store, renderMarkdown, generateDigest, config } = context;
    const sync = async () => {
      const root = new URL(PROJECTS_DIR, config.root).pathname;
      const projects = await loadProjects(root, { includeDrafts: import.meta.env.DEV });
      store.clear();
      for (const [order, project] of projects.entries()) {
        const render = async (lang: Lang) => ({
          ...project[lang],
          caseStudyHtml: project[lang].caseStudy
            ? (await renderMarkdown(project[lang].caseStudy)).html
            : '',
        });
        const data: SiteProject = {
          ...project,
          order,
          fr: await render('fr'),
          en: await render('en'),
        };
        store.set({ id: project.slug, data, digest: generateDigest(data) });
      }
    };
    await sync();
    watch(context, PROJECTS_DIR, sync);
  },
};

const experienceLoader: Loader = {
  name: 'experience',
  async load(context) {
    const { store, generateDigest, config } = context;
    const sync = async () => {
      const data = await loadExperience(new URL(EXPERIENCE_FILE, config.root).pathname);
      store.clear();
      store.set({ id: 'experience', data, digest: generateDigest(data) });
    };
    await sync();
    watch(context, EXPERIENCE_FILE, sync);
  },
};

export const collections = {
  projects: defineCollection({ loader: projectsLoader, schema: z.custom<SiteProject>() }),
  experience: defineCollection({ loader: experienceLoader, schema: z.custom<ExperienceData>() }),
};
