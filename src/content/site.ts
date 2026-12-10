import { getCollection, getEntry } from 'astro:content';
import type { SiteProject } from '../content.config';
import type { ExperienceData } from './experience';

export type { SiteProject };

/** Every published Project, in display order (featured ranks, then latest first). */
export async function getProjects(): Promise<SiteProject[]> {
  const entries = await getCollection('projects');
  return entries.map((entry) => entry.data).sort((a, b) => a.order - b.order);
}

export async function getExperience(): Promise<ExperienceData> {
  const entry = await getEntry('experience', 'experience');
  if (!entry) throw new Error('content/experience.yaml did not load');
  return entry.data;
}
