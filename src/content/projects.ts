import { readdir, readFile, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { z } from 'astro/zod';
import { parse } from 'yaml';
import { diagramSchema, type Diagram } from './diagram';
import { icons, linkTypes, stackTagNames } from './lists';
import { endKey, month } from './period';
import { ContentError, describeIssues, localized } from './shared';
import { probeVideo } from './video';

/**
 * The content loader's core: reads `content/projects/<slug>/` folders (`project.yaml` + `fr.md` +
 * `en.md` + media + optional diagram data) and returns one validated Project per folder, in
 * display order. Every broken rule fails the load with a ContentError naming the folder. A
 * Project carries no presentation data.
 */

export const VIDEO_LIMITS = { seconds: 30, bytes: 4_000_000 } as const;

const media = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('image'), src: z.string().min(1), alt: localized }).strict(),
  z
    .object({
      kind: z.literal('video'),
      webm: z.string().endsWith('.webm'),
      mp4: z.string().endsWith('.mp4'),
      poster: z.string().min(1),
      alt: localized,
    })
    .strict(),
  /** `src` is a diagram data file (YAML) of the folder. */
  z.object({ kind: z.literal('diagram'), src: z.string().min(1), alt: localized }).strict(),
]);

const projectYaml = z
  .object({
    context: z.enum(['personal', 'course', 'internship']),
    /** The course code, e.g. LOG430, when the context is an ÉTS course. */
    course: z.string().min(1).optional(),
    /** No `to`: ongoing. */
    period: z
      .object({ from: month, to: month.optional() })
      .strict()
      .refine((p) => !p.to || endKey(p.to) >= p.from, { message: 'period ends before it starts' }),
    role: localized,
    stack: z.array(z.enum(stackTagNames)).min(1),
    links: z
      .array(
        z.object({ type: z.enum(linkTypes), url: z.url(), label: localized.optional() }).strict(),
      )
      .default([]),
    /** The first item is the Cover. */
    media: z.array(media).default([]),
    icon: z.enum(icons).optional(),
    /** Rank in the sequence; at most one Project per rank. */
    featured: z.union([z.literal(1), z.literal(2), z.literal(3)]).optional(),
    draft: z.boolean().default(false),
  })
  .strict()
  .refine((p) => p.context !== 'course' || p.course, {
    message: 'an ÉTS course needs its course code',
    path: ['course'],
  })
  .refine((p) => !p.featured || p.media.length > 0, {
    message: 'a Featured Project needs a Cover (its first media item)',
    path: ['media'],
  });

const langFrontmatter = z
  .object({
    /** The Project's name in this language (page heading, index row, `<title>`). */
    name: z.string().min(1).max(40),
    /** Doubles as the page's meta description. */
    tagline: z.string().min(1).max(90),
    summary: z.string().min(1).max(300),
    proofPoints: z
      .array(
        z
          .object({
            /** Shown alone in the sequence captions. */
            title: z.string().min(1).max(50),
            text: z.string().min(1),
            evidence: z.url().optional(),
          })
          .strict(),
      )
      .min(2)
      .max(5),
  })
  .strict();

type ProjectYaml = z.infer<typeof projectYaml>;
type MediaYaml = ProjectYaml['media'][number];

export type Media =
  | Exclude<MediaYaml, { kind: 'diagram' }>
  | (Extract<MediaYaml, { kind: 'diagram' }> & { diagram: Diagram });

export type LangContent = z.infer<typeof langFrontmatter> & {
  /** The Case Study, as Markdown; empty when the Project has none. */
  caseStudy: string;
};

export type Project = Omit<ProjectYaml, 'media'> & {
  /** The folder name: unique, permanent, shared by both languages' URLs. */
  slug: string;
  media: Media[];
  fr: LangContent;
  en: LangContent;
};

export { ContentError };

export interface LoadOptions {
  /** Keep `draft: true` Projects (dev server); the production build leaves them out. */
  includeDrafts?: boolean;
}

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

const folder = (slug: string) => `content/projects/${slug}`;

/** Every Project under `root`, validated and in display order. */
export async function loadProjects(root: string, options: LoadOptions = {}): Promise<Project[]> {
  const slugs = (await readdir(root, { withFileTypes: true }))
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
  const folders = await Promise.all(slugs.map((slug) => loadFolder(root, slug)));
  const published = folders.filter((f) => f.project && (options.includeDrafts || !f.project.draft));

  for (const f of published) {
    const rank = f.project?.featured;
    for (const rival of published) {
      if (rank && rival !== f && rival.project?.featured === rank) {
        f.issues.push(
          `project.yaml: featured: rank ${rank} is also taken by ${folder(rival.slug)}`,
        );
      }
    }
  }

  const failed = folders.filter((f) => f.issues.length > 0);
  if (failed.length > 0) {
    throw new ContentError(
      failed
        .map((f) => [`${folder(f.slug)}:`, ...f.issues.map((i) => `  - ${i}`)].join('\n'))
        .join('\n'),
    );
  }
  return published.flatMap((f) => (f.project ? [f.project] : [])).sort(byDisplayOrder);
}

/** Featured ranks first, then ongoing Projects, then the latest end date; the slug breaks ties. */
export function byDisplayOrder(a: Project, b: Project): number {
  const rank = (p: Project) => p.featured ?? 4;
  const end = (p: Project) => (p.period.to ? endKey(p.period.to) : '9999-99');
  return (
    rank(a) - rank(b) ||
    end(b).localeCompare(end(a)) ||
    b.period.from.localeCompare(a.period.from) ||
    a.slug.localeCompare(b.slug)
  );
}

interface Folder {
  slug: string;
  project?: Project;
  issues: string[];
}

/** Reads and validates the files of one folder, collecting every problem found in it. */
class FolderReader {
  readonly issues: string[] = [];
  constructor(readonly dir: string) {}

  async text(file: string, issuePrefix = ''): Promise<string | undefined> {
    try {
      return await readFile(join(this.dir, file), 'utf8');
    } catch {
      this.issues.push(`${issuePrefix}${file} is missing`);
      return undefined;
    }
  }

  async size(file: string, issuePrefix: string): Promise<number | undefined> {
    try {
      return (await stat(join(this.dir, file))).size;
    } catch {
      this.issues.push(`${issuePrefix}${file} is missing`);
      return undefined;
    }
  }

  /** Parses YAML text and validates it, reporting issues under `file`. */
  yaml<T>(file: string, text: string, schema: z.ZodType<T>): T | undefined {
    let data: unknown;
    try {
      data = parse(text);
    } catch (e) {
      this.issues.push(`${file}: invalid YAML: ${(e as Error).message.split('\n')[0]}`);
      return undefined;
    }
    const result = schema.safeParse(data ?? {});
    if (result.success) return result.data;
    this.issues.push(...describeIssues(file, result.error));
    return undefined;
  }
}

async function loadFolder(root: string, slug: string): Promise<Folder> {
  const reader = new FolderReader(join(root, slug));
  const { issues } = reader;
  if (!SLUG.test(slug)) issues.push('the folder name is the URL slug: use lowercase kebab-case');

  const yamlText = await reader.text('project.yaml');
  const yaml =
    yamlText === undefined ? undefined : reader.yaml('project.yaml', yamlText, projectYaml);

  const langs: Partial<Record<'fr' | 'en', LangContent>> = {};
  for (const lang of ['fr', 'en'] as const) {
    const file = `${lang}.md`;
    const text = await reader.text(file);
    if (text === undefined) continue;
    const { frontmatter, body } = splitMarkdown(text);
    const data = reader.yaml(file, frontmatter, langFrontmatter);
    if (yaml?.featured && !body) {
      issues.push(`${file}: a Featured Project needs a Case Study (the Markdown body)`);
    }
    if (data) langs[lang] = { ...data, caseStudy: body };
  }

  const items: Media[] = [];
  for (const [index, item] of (yaml?.media ?? []).entries()) {
    const loaded = await loadMedia(reader, item, `project.yaml: media.${index}: `);
    if (loaded) items.push(loaded);
  }

  const { fr, en } = langs;
  if (!yaml || !fr || !en || issues.length > 0) return { slug, issues };
  return { slug, issues, project: { slug, ...yaml, media: items, fr, en } };
}

async function loadMedia(
  reader: FolderReader,
  item: MediaYaml,
  at: string,
): Promise<Media | undefined> {
  if (item.kind === 'image') {
    await reader.size(item.src, at);
    return item;
  }

  if (item.kind === 'diagram') {
    const text = await reader.text(item.src, at);
    const diagram = text === undefined ? undefined : reader.yaml(item.src, text, diagramSchema);
    return diagram && { ...item, diagram };
  }

  await reader.size(item.poster, at);
  for (const format of ['webm', 'mp4'] as const) {
    const file = item[format];
    const bytes = await reader.size(file, at);
    if (bytes === undefined) continue;
    if (bytes > VIDEO_LIMITS.bytes) {
      const mb = (n: number) => `${(n / 1e6).toFixed(1)} MB`;
      reader.issues.push(`${at}${file} weighs ${mb(bytes)}, over ${mb(VIDEO_LIMITS.bytes)}`);
      continue;
    }
    try {
      const facts = probeVideo(await readFile(join(reader.dir, file)), format);
      if (facts.duration > VIDEO_LIMITS.seconds) {
        reader.issues.push(
          `${at}${file} lasts ${facts.duration.toFixed(1)} s, over ${VIDEO_LIMITS.seconds} s`,
        );
      }
      if (facts.audio) {
        reader.issues.push(`${at}${file} has an audio track; videos ship without sound`);
      }
    } catch (e) {
      reader.issues.push(`${at}${file} cannot be read: ${(e as Error).message}`);
    }
  }
  return item;
}

function splitMarkdown(source: string) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(source);
  return { frontmatter: match?.[1] ?? '', body: (match ? match[2] : source).trim() };
}
