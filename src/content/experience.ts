import { readFile } from 'node:fs/promises';
import { basename } from 'node:path';
import { z } from 'astro/zod';
import { parse } from 'yaml';
import type { Lang } from '../i18n/dictionary';
import { stackTagNames } from './lists';
import { latestFirst, periodSchema, type Period } from './period';
import { ContentError, describeIssues, localized } from './shared';

/**
 * The Experience collection (`content/experience.yaml`): Cédrik's jobs and internships, and his
 * Education. Validated like Projects, every text in FR and EN. The hero's internships line is
 * derived from it.
 */

const experienceFile = z
  .object({
    experience: z
      .array(
        z
          .object({
            employer: z.string().min(1),
            /** Who the work was for, when it says more than the employer (National Defence). */
            client: localized.optional(),
            kind: z.enum(['internship', 'job']),
            role: localized,
            period: periodSchema,
            /** One or two lines. */
            summary: localized,
            keywords: z.array(z.enum(stackTagNames)).min(1),
            link: z.object({ url: z.url(), label: localized }).strict().optional(),
          })
          .strict(),
      )
      .min(1),
    education: z
      .array(
        z.object({ degree: localized, school: z.string().min(1), period: periodSchema }).strict(),
      )
      .min(1),
  })
  .strict();

export type ExperienceData = z.infer<typeof experienceFile>;
export type ExperienceEntry = ExperienceData['experience'][number];

const byPeriod = (a: { period: Period }, b: { period: Period }) => latestFirst(a.period, b.period);

/** The Experience file, validated; entries and Education latest first. */
export async function loadExperience(file: string): Promise<ExperienceData> {
  const name = basename(file);
  let data: unknown;
  try {
    data = parse(await readFile(file, 'utf8'));
  } catch (e) {
    throw new ContentError(`content/${name}: ${(e as Error).message.split('\n')[0]}`);
  }
  const result = experienceFile.safeParse(data);
  if (!result.success) {
    throw new ContentError(
      [`content/${name}:`, ...describeIssues(name, result.error).map((i) => `  - ${i}`)].join('\n'),
    );
  }
  const { experience, education } = result.data;
  return {
    experience: [...experience].sort(byPeriod),
    education: [...education].sort(byPeriod),
  };
}

/** `Paragon Faction · OODA Technologies (National Defence) · …`: every internship, latest first. */
export function internshipsLine(experience: ExperienceEntry[], lang: Lang): string {
  return [...experience]
    .sort(byPeriod)
    .filter((e) => e.kind === 'internship')
    .map((e) => (e.client ? `${e.employer} (${e.client[lang]})` : e.employer))
    .join(' · ');
}
