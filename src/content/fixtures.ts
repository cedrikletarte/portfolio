import { mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { stringify } from 'yaml';
import type { Lang } from '../i18n/dictionary';

/**
 * Test helpers: write Project folders on disk, in a fresh temporary `content/projects` root, from
 * a valid minimal Project that each test overrides. Used by the loader tests only.
 */

export type Yaml = Record<string, unknown>;

export interface LangFile {
  frontmatter: Yaml;
  body?: string;
}

export interface ProjectFixture {
  yaml?: Yaml;
  fr?: LangFile | null;
  en?: LangFile | null;
  /** Extra files of the folder (media, diagram data), by file name. */
  files?: Record<string, string | Uint8Array>;
}

export const proofPoints = (n: number, lang: Lang = 'fr') =>
  Array.from({ length: n }, (_, i) => ({
    title: lang === 'fr' ? `Preuve ${i + 1}` : `Proof ${i + 1}`,
    text:
      lang === 'fr' ? `Un fait vérifiable numéro ${i + 1}.` : `Verifiable fact number ${i + 1}.`,
  }));

export const minimalYaml = (): Yaml => ({
  context: 'personal',
  period: { from: '2025-01' },
  role: { fr: 'Solo', en: 'Solo' },
  stack: ['TypeScript', 'Docker'],
});

export const minimalLang = (lang: Lang): LangFile => ({
  frontmatter: {
    name: lang === 'fr' ? 'Projet minimal' : 'Minimal Project',
    tagline:
      lang === 'fr' ? 'Un projet qui fait une chose utile.' : 'A Project that does one thing.',
    summary:
      lang === 'fr' ? 'Le problème, puis ce que j’ai fait.' : 'The problem, then what I did.',
    proofPoints: proofPoints(2, lang),
  },
  body: '',
});

/** A valid Featured Project at a rank, with its Case Study and an image Cover. */
export const featured = (rank: 1 | 2 | 3): ProjectFixture => ({
  yaml: {
    ...minimalYaml(),
    featured: rank,
    icon: 'server',
    media: [{ kind: 'image', src: 'cover.png', alt: { fr: 'Une capture', en: 'A screenshot' } }],
  },
  fr: { ...minimalLang('fr'), body: '## Le problème\n\nUn texte.' },
  en: { ...minimalLang('en'), body: '## The problem\n\nSome text.' },
  files: { 'cover.png': PNG_1X1 },
});

/** A 1×1 transparent PNG. */
export const PNG_1X1 = Uint8Array.from(
  atob(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
  ),
  (c) => c.charCodeAt(0),
);

const markdown = ({ frontmatter, body = '' }: LangFile) =>
  `---\n${stringify(frontmatter)}---\n${body}\n`;

/** A fresh, empty projects root in the OS temp directory. */
export const projectsRoot = () => mkdtemp(join(tmpdir(), 'projects-'));

/** Writes one Project folder; omitted parts take the minimal valid values, `null` leaves a file out. */
export async function writeProject(root: string, slug: string, fixture: ProjectFixture = {}) {
  const dir = join(root, slug);
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, 'project.yaml'), stringify(fixture.yaml ?? minimalYaml()));
  for (const lang of ['fr', 'en'] as const) {
    const file = fixture[lang] === undefined ? minimalLang(lang) : fixture[lang];
    if (file) await writeFile(join(dir, `${lang}.md`), markdown(file));
  }
  for (const [name, content] of Object.entries(fixture.files ?? {})) {
    await writeFile(join(dir, name), content);
  }
  return dir;
}

// --- Videos: the smallest MP4 / WebM structures that carry a duration and track types ---------

const bytes = (...parts: (Uint8Array | number[])[]) => {
  const all = parts.map((p) => Uint8Array.from(p));
  const out = new Uint8Array(all.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of all) {
    out.set(p, at);
    at += p.length;
  }
  return out;
};
const u32 = (n: number) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
const ascii = (s: string) => [...s].map((c) => c.charCodeAt(0));

const box = (type: string, ...payload: (Uint8Array | number[])[]) => {
  const body = bytes(...payload);
  return bytes(u32(body.length + 8), ascii(type), body);
};

export interface VideoSpec {
  seconds: number;
  audio?: boolean;
}

/** An MP4 with a movie header (timescale 1000) and a video track, plus an audio track if asked. */
export function mp4({ seconds, audio = false }: VideoSpec): Uint8Array {
  const track = (handler: string) =>
    box('trak', box('mdia', box('hdlr', u32(0), u32(0), ascii(handler), new Uint8Array(13))));
  const mvhd = box(
    'mvhd',
    u32(0),
    u32(0),
    u32(0),
    u32(1000),
    u32(seconds * 1000),
    new Uint8Array(80),
  );
  return bytes(
    box('ftyp', ascii('isom'), u32(0), ascii('isom')),
    box('moov', mvhd, track('vide'), ...(audio ? [track('soun')] : [])),
  );
}

const element = (id: number[], ...payload: (Uint8Array | number[])[]) => {
  const body = bytes(...payload);
  // 8-byte size: the 0x01 length marker, then 7 bytes of length
  return bytes(id, [1, 0, 0, 0], u32(body.length), body);
};

/** A WebM with segment info (1 ms timecode scale, float64 duration) and its track types. */
export function webm({ seconds, audio = false }: VideoSpec): Uint8Array {
  const duration = new Uint8Array(8);
  new DataView(duration.buffer).setFloat64(0, seconds * 1000);
  const trackEntry = (type: number) => element([0xae], element([0x83], [type]));
  return bytes(
    element([0x1a, 0x45, 0xdf, 0xa3], element([0x42, 0x82], ascii('webm'))),
    element(
      [0x18, 0x53, 0x80, 0x67],
      element(
        [0x15, 0x49, 0xa9, 0x66],
        element([0x2a, 0xd7, 0xb1], [0x0f, 0x42, 0x40]),
        element([0x44, 0x89], duration),
      ),
      element([0x16, 0x54, 0xae, 0x6b], trackEntry(1), ...(audio ? [trackEntry(2)] : [])),
    ),
  );
}

/** A video media item and its three files, all named after `name`. */
export const video = (name: string, spec: VideoSpec) => ({
  item: {
    kind: 'video',
    webm: `${name}.webm`,
    mp4: `${name}.mp4`,
    poster: `${name}.png`,
    alt: { fr: 'Une démo', en: 'A demo' },
  },
  files: { [`${name}.webm`]: webm(spec), [`${name}.mp4`]: mp4(spec), [`${name}.png`]: PNG_1X1 },
});
