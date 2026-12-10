import { t, type Lang } from '../i18n';
import { formatPeriod } from './period';
import type { SiteProject } from './site';

/** The frame line of a Project: `Projet personnel · depuis mars 2026 · Solo`. */
export function projectFrame(project: SiteProject, lang: Lang): string {
  const context = t(lang).project.contexts[project.context].replace(
    '{course}',
    project.course ?? '',
  );
  return [context, formatPeriod(project.period, lang), project.role[lang]].join(' · ');
}
