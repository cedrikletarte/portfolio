import { describe, expect, it } from 'vitest';
import { stringify } from 'yaml';
import {
  featured,
  minimalLang,
  minimalYaml,
  PNG_1X1,
  proofPoints,
  projectsRoot,
  video,
  writeProject,
} from './fixtures';
import { ContentError, loadProjects } from './projects';

/** Loading `root` fails with a ContentError naming `folder` and matching `detail`. */
async function expectContentError(root: string, folder: string, detail: RegExp) {
  const error = await loadProjects(root).then(
    () => undefined,
    (e: unknown) => e,
  );
  expect(error).toBeInstanceOf(ContentError);
  const message = (error as Error).message;
  expect(message).toContain(`projects/${folder}`);
  expect(message).toMatch(detail);
}

describe('loadProjects', () => {
  it('loads a valid minimal Project from its folder', async () => {
    const root = await projectsRoot();
    await writeProject(root, 'minimal');

    const [project] = await loadProjects(root);

    expect(project).toMatchObject({
      slug: 'minimal',
      context: 'personal',
      period: { from: '2025-01' },
      role: { fr: 'Solo', en: 'Solo' },
      stack: ['TypeScript', 'Docker'],
      links: [],
      media: [],
      fr: { name: 'Projet minimal', tagline: 'Un projet qui fait une chose utile.', caseStudy: '' },
      en: { tagline: 'A Project that does one thing.' },
    });
    expect(project.en.proofPoints).toHaveLength(2);
  });

  it.each(['fr', 'en'] as const)('fails naming the folder when %s.md is missing', async (lang) => {
    const root = await projectsRoot();
    await writeProject(root, 'good');
    await writeProject(root, 'half-written', { [lang]: null });

    await expectContentError(root, 'half-written', new RegExp(`${lang}\\.md`));
  });

  describe('caps the length of what the sequence and search results show', () => {
    const withFrontmatter = (patch: Record<string, unknown>) => ({
      fr: { frontmatter: { ...minimalLang('fr').frontmatter, ...patch } },
    });

    it('accepts a 90-character Tagline and a 300-character summary', async () => {
      const root = await projectsRoot();
      await writeProject(
        root,
        'at-the-caps',
        withFrontmatter({ tagline: 'x'.repeat(90), summary: 'y'.repeat(300) }),
      );
      await expect(loadProjects(root)).resolves.toHaveLength(1);
    });

    it.each([
      ['a name over 40 characters', { name: 'n'.repeat(41) }, /fr\.md: name/],
      ['a Tagline over 90 characters', { tagline: 'x'.repeat(91) }, /fr\.md: tagline/],
      ['a summary over 300 characters', { summary: 'y'.repeat(301) }, /fr\.md: summary/],
      [
        'a Proof Point title over 50 characters',
        { proofPoints: [{ title: 'z'.repeat(51), text: 'A fact.' }, ...proofPoints(1)] },
        /fr\.md: proofPoints\.0\.title/,
      ],
      ['fewer than 2 Proof Points', { proofPoints: proofPoints(1) }, /fr\.md: proofPoints/],
      ['more than 5 Proof Points', { proofPoints: proofPoints(6) }, /fr\.md: proofPoints/],
    ])('rejects %s', async (_, patch, detail) => {
      const root = await projectsRoot();
      await writeProject(root, 'too-long', withFrontmatter(patch));
      await expectContentError(root, 'too-long', detail);
    });

    it('accepts 5 Proof Points, each with an evidence link', async () => {
      const root = await projectsRoot();
      const withEvidence = proofPoints(5).map((p) => ({ ...p, evidence: 'https://example.com' }));
      await writeProject(root, 'five', withFrontmatter({ proofPoints: withEvidence }));
      const [project] = await loadProjects(root);
      expect(project.fr.proofPoints[4].evidence).toBe('https://example.com');
    });
  });

  describe('requires the frame of every Project', () => {
    it.each(['context', 'period', 'role'])('rejects a Project without %s', async (field) => {
      const root = await projectsRoot();
      const yaml = minimalYaml();
      delete yaml[field];
      await writeProject(root, 'frameless', { yaml });
      await expectContentError(root, 'frameless', new RegExp(`project\\.yaml: ${field}`));
    });

    it('rejects a role written in one language only', async () => {
      const root = await projectsRoot();
      await writeProject(root, 'monolingual', { yaml: { ...minimalYaml(), role: { fr: 'Solo' } } });
      await expectContentError(root, 'monolingual', /project\.yaml: role\.en/);
    });

    it('accepts an ongoing period and requires a course name for an ÉTS course', async () => {
      const root = await projectsRoot();
      await writeProject(root, 'course', {
        yaml: { ...minimalYaml(), context: 'course', period: { from: '2025-09', to: '2025-12' } },
      });
      await expectContentError(root, 'course', /project\.yaml: course/);

      await writeProject(root, 'course', {
        yaml: { ...minimalYaml(), context: 'course', course: 'LOG430' },
      });
      const [project] = await loadProjects(root);
      expect(project).toMatchObject({ context: 'course', course: 'LOG430' });
    });
  });

  describe('only takes values from the controlled lists', () => {
    it.each([
      ['an unknown stack tag', { stack: ['TypeScript', 'COBOL'] }, /project\.yaml: stack\.1/],
      ['an unknown Icon', { icon: 'rocket' }, /project\.yaml: icon/],
      [
        'an unknown link type',
        { links: [{ type: 'blog', url: 'https://example.com' }] },
        /project\.yaml: links\.0\.type/,
      ],
    ])('rejects %s', async (_, patch, detail) => {
      const root = await projectsRoot();
      await writeProject(root, 'off-list', { yaml: { ...minimalYaml(), ...patch } });
      await expectContentError(root, 'off-list', detail);
    });

    it('keeps typed links and the Icon', async () => {
      const root = await projectsRoot();
      const links = [{ type: 'repo', url: 'https://github.com/x/y' }];
      await writeProject(root, 'linked', { yaml: { ...minimalYaml(), icon: 'globe', links } });
      const [project] = await loadProjects(root);
      expect(project).toMatchObject({ icon: 'globe', links });
    });
  });

  describe('Featured Projects', () => {
    it('loads a valid Featured Project with its Case Study and Cover', async () => {
      const root = await projectsRoot();
      await writeProject(root, 'star', featured(1));
      const [project] = await loadProjects(root);
      expect(project).toMatchObject({
        featured: 1,
        media: [{ kind: 'image', src: 'cover.png', alt: { fr: 'Une capture' } }],
        en: { caseStudy: '## The problem\n\nSome text.' },
      });
    });

    it('rejects a fourth featured rank', async () => {
      const root = await projectsRoot();
      await writeProject(root, 'one', featured(1));
      await writeProject(root, 'four', {
        ...featured(1),
        yaml: { ...featured(1).yaml, featured: 4 },
      });
      await expectContentError(root, 'four', /project\.yaml: featured/);
    });

    it('rejects two Projects sharing a rank, naming both folders', async () => {
      const root = await projectsRoot();
      await writeProject(root, 'first', featured(2));
      await writeProject(root, 'second', featured(2));
      await expectContentError(root, 'first', /second/);
    });

    it.each(['fr', 'en'] as const)(
      'rejects a Featured Project without a Case Study in %s',
      async (lang) => {
        const root = await projectsRoot();
        await writeProject(root, 'shallow', { ...featured(1), [lang]: minimalLang(lang) });
        await expectContentError(root, 'shallow', new RegExp(`${lang}\\.md.*Case Study`));
      },
    );

    it('rejects a Featured Project without a Cover', async () => {
      const root = await projectsRoot();
      const { yaml } = featured(3);
      await writeProject(root, 'bare', { ...featured(3), yaml: { ...yaml, media: [] } });
      await expectContentError(root, 'bare', /project\.yaml: media.*Cover/);
    });

    it('accepts a Case Study on a Project that is not featured', async () => {
      const root = await projectsRoot();
      await writeProject(root, 'storied', { fr: { ...minimalLang('fr'), body: 'Un récit.' } });
      const [project] = await loadProjects(root);
      expect(project.fr.caseStudy).toBe('Un récit.');
    });
  });

  describe('media', () => {
    const withMedia = (media: unknown[], files: Record<string, Uint8Array> = {}) => ({
      yaml: { ...minimalYaml(), media },
      files,
    });

    it('rejects an image with alt text in one language only', async () => {
      const root = await projectsRoot();
      await writeProject(
        root,
        'mute',
        withMedia([{ kind: 'image', src: 'a.png', alt: { fr: 'Une capture' } }], {
          'a.png': PNG_1X1,
        }),
      );
      await expectContentError(root, 'mute', /project\.yaml: media\.0\.alt\.en/);
    });

    it('rejects a media file that is not in the folder', async () => {
      const root = await projectsRoot();
      await writeProject(
        root,
        'lost',
        withMedia([{ kind: 'image', src: 'gone.png', alt: { fr: 'Capture', en: 'Capture' } }]),
      );
      await expectContentError(root, 'lost', /gone\.png is missing/);
    });

    it('accepts a silent 30-second video in WebM and MP4 with its poster', async () => {
      const root = await projectsRoot();
      const demo = video('demo', { seconds: 30 });
      await writeProject(root, 'filmed', withMedia([demo.item], demo.files));
      const [project] = await loadProjects(root);
      expect(project.media[0]).toMatchObject({
        kind: 'video',
        mp4: 'demo.mp4',
        poster: 'demo.png',
      });
    });

    it.each(['webm', 'mp4'] as const)('rejects a %s over 30 seconds', async (format) => {
      const root = await projectsRoot();
      const long = video('long', { seconds: 31 });
      const short = video('long', { seconds: 12 });
      const files = { ...short.files, [`long.${format}`]: long.files[`long.${format}`] };
      await writeProject(root, 'epic', withMedia([long.item], files));
      await expectContentError(root, 'epic', new RegExp(`long\\.${format} lasts 31\\.0 s`));
    });

    it.each(['webm', 'mp4'] as const)('rejects a %s with an audio track', async (format) => {
      const root = await projectsRoot();
      const loud = video('loud', { seconds: 10, audio: true });
      const quiet = video('loud', { seconds: 10 });
      const files = { ...quiet.files, [`loud.${format}`]: loud.files[`loud.${format}`] };
      await writeProject(root, 'noisy', withMedia([loud.item], files));
      await expectContentError(root, 'noisy', new RegExp(`loud\\.${format} has an audio track`));
    });

    it('rejects a video file over 4 MB', async () => {
      const root = await projectsRoot();
      const demo = video('heavy', { seconds: 10 });
      const padded = new Uint8Array(4_000_001);
      padded.set(demo.files['heavy.mp4']);
      await writeProject(
        root,
        'heavy',
        withMedia([demo.item], { ...demo.files, 'heavy.mp4': padded }),
      );
      await expectContentError(root, 'heavy', /heavy\.mp4 weighs 4\.0 MB, over 4\.0 MB/);
    });

    it('rejects a video without its poster', async () => {
      const root = await projectsRoot();
      const { item, files } = video('demo', { seconds: 5 });
      const withoutPoster: Record<string, Uint8Array> = { ...files };
      delete withoutPoster['demo.png'];
      await writeProject(root, 'posterless', withMedia([item], withoutPoster));
      await expectContentError(root, 'posterless', /demo\.png is missing/);
    });

    it('loads a diagram data file as the Cover', async () => {
      const root = await projectsRoot();
      const diagram = stringify({
        width: 800,
        height: 400,
        nodes: [
          { id: 'web', label: 'Traefik', tag: 'Traefik', x: 10, y: 10 },
          { id: 'app', label: { fr: 'Appli', en: 'App' }, tag: 'Astro', x: 400, y: 10 },
        ],
        edges: [{ from: 'web', to: 'app' }],
      });
      const alt = { fr: 'Schéma', en: 'Diagram' };
      await writeProject(root, 'drawn', {
        yaml: { ...minimalYaml(), media: [{ kind: 'diagram', src: 'architecture.yaml', alt }] },
        files: { 'architecture.yaml': diagram },
      });
      const [project] = await loadProjects(root);
      expect(project.media[0]).toMatchObject({
        kind: 'diagram',
        diagram: { nodes: [{ id: 'web', w: 240, h: 96 }, { id: 'app' }], edges: [{ from: 'web' }] },
      });
    });

    it.each([
      ['a node with an unknown stack tag', { tag: 'COBOL' }, /architecture\.yaml: nodes\.0\.tag/],
      ['a node outside the canvas', { x: 700 }, /architecture\.yaml: nodes\.0.*outside the canvas/],
      ['an edge to an unknown box', {}, /architecture\.yaml: edges\.0\.to: unknown box 'nowhere'/],
    ])('rejects a diagram with %s', async (_, patch, detail) => {
      const root = await projectsRoot();
      const diagram = stringify({
        width: 800,
        height: 400,
        nodes: [{ id: 'web', label: 'Traefik', tag: 'Traefik', x: 10, y: 10, ...patch }],
        edges: [{ from: 'web', to: 'nowhere' }],
      });
      const alt = { fr: 'Schéma', en: 'Diagram' };
      await writeProject(root, 'misdrawn', {
        yaml: { ...minimalYaml(), media: [{ kind: 'diagram', src: 'architecture.yaml', alt }] },
        files: { 'architecture.yaml': diagram },
      });
      await expectContentError(root, 'misdrawn', detail);
    });

    it('ships a Project with no media', async () => {
      const root = await projectsRoot();
      await writeProject(root, 'plain');
      const [project] = await loadProjects(root);
      expect(project.media).toEqual([]);
    });
  });

  describe('drafts', () => {
    it('leaves drafts out of the production build and keeps them on demand', async () => {
      const root = await projectsRoot();
      await writeProject(root, 'published');
      await writeProject(root, 'wip', { yaml: { ...minimalYaml(), draft: true } });

      const production = await loadProjects(root);
      expect(production.map((p) => p.slug)).toEqual(['published']);

      const dev = await loadProjects(root, { includeDrafts: true });
      expect(dev.map((p) => p.slug).sort()).toEqual(['published', 'wip']);
    });
  });

  describe('ordering', () => {
    it('puts featured ranks first, then ongoing Projects, then by end date, latest first', async () => {
      const root = await projectsRoot();
      const at = (period: Record<string, string>) => ({ yaml: { ...minimalYaml(), period } });
      await writeProject(root, 'old', at({ from: '2022-01', to: '2022-06' }));
      await writeProject(root, 'ongoing', at({ from: '2023-01' }));
      await writeProject(root, 'recent', at({ from: '2025-01', to: '2025-12' }));
      await writeProject(root, 'middle', at({ from: '2024-01', to: '2024-04' }));
      await writeProject(root, 'third', featured(3));
      await writeProject(root, 'first', featured(1));
      await writeProject(root, 'second', featured(2));

      const order = (await loadProjects(root)).map((p) => p.slug);

      expect(order).toEqual(['first', 'second', 'third', 'ongoing', 'recent', 'middle', 'old']);
    });
  });

  it('rejects a folder name that cannot be a URL slug', async () => {
    const root = await projectsRoot();
    await writeProject(root, 'Not A Slug');
    await expectContentError(root, 'Not A Slug', /slug/);
  });
});
