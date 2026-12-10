import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { stringify } from 'yaml';
import { ContentError } from './projects';
import { internshipsLine, loadExperience } from './experience';

const entry = (employer: string, period: Record<string, string>, extra = {}) => ({
  employer,
  kind: 'internship',
  role: { fr: 'Développeur (stage)', en: 'Developer (internship)' },
  period,
  summary: { fr: 'Ce que j’ai fait.', en: 'What I did.' },
  keywords: ['Python'],
  ...extra,
});

const education = [
  {
    degree: { fr: 'Baccalauréat', en: 'Bachelor' },
    school: 'ÉTS',
    period: { from: '2023', to: '2027-05' },
  },
];

async function writeExperience(data: unknown) {
  const file = join(await mkdtemp(join(tmpdir(), 'experience-')), 'experience.yaml');
  await writeFile(file, stringify(data));
  return file;
}

describe('loadExperience', () => {
  it('loads Experience entries in reverse chronological order, and Education', async () => {
    const file = await writeExperience({
      experience: [
        entry('Older', { from: '2022', to: '2024' }),
        entry('Latest', { from: '2026-09', to: '2026-12' }),
        entry('Middle', { from: '2025-05', to: '2025-08' }),
      ],
      education,
    });

    const { experience, education: degrees } = await loadExperience(file);

    expect(experience.map((e) => e.employer)).toEqual(['Latest', 'Middle', 'Older']);
    expect(degrees).toEqual(education);
  });

  it.each([
    ['a role in one language', { role: { fr: 'Développeur' } }, /role\.en/],
    ['a summary in one language', { summary: { en: 'What I did.' } }, /summary\.fr/],
    ['an unknown keyword', { keywords: ['COBOL'] }, /keywords\.0/],
    ['no period', { period: undefined }, /period/],
  ])('fails naming the file on %s', async (_, patch, detail) => {
    const file = await writeExperience({
      experience: [entry('Broken', { from: '2025-01', to: '2025-04' }, patch)],
      education,
    });

    const error = await loadExperience(file).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ContentError);
    expect((error as Error).message).toContain('experience.yaml');
    expect((error as Error).message).toMatch(detail);
  });
});

describe('internshipsLine', () => {
  it('names every internship employer, latest first, with its client in the page language', async () => {
    const file = await writeExperience({
      experience: [
        entry('CH régional du Suroît', { from: '2022', to: '2024' }),
        entry('A full-time job', { from: '2027-06' }, { kind: 'job' }),
        entry('Paragon Faction', { from: '2026-09', to: '2026-12' }),
        entry(
          'OODA Technologies',
          { from: '2025-05', to: '2025-08' },
          { client: { fr: 'Défense nationale', en: 'National Defence' } },
        ),
      ],
      education,
    });
    const { experience } = await loadExperience(file);

    expect(internshipsLine(experience, 'fr')).toBe(
      'Paragon Faction · OODA Technologies (Défense nationale) · CH régional du Suroît',
    );
    expect(internshipsLine(experience, 'en')).toBe(
      'Paragon Faction · OODA Technologies (National Defence) · CH régional du Suroît',
    );
  });
});
