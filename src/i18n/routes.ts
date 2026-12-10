import type { Lang } from './dictionary';
import { t } from './index';

/** A page of the site, independent of its language. */
export type Page = { kind: 'home' } | { kind: 'project'; slug: string };

/** Path of a page in a language: `/fr`, `/en/projects/homelab`. No trailing slash. */
export function pathOf(page: Page, lang: Lang): string {
  if (page.kind === 'home') return `/${lang}`;
  return `/${lang}/${t(lang).routes.projectsSegment}/${page.slug}`;
}

/** The home's Projects section in a language: `/fr#projets`. */
export const projectsAnchorPath = (lang: Lang) => `/${lang}#${t(lang).routes.projectsAnchor}`;

export const otherLang = (lang: Lang): Lang => (lang === 'fr' ? 'en' : 'fr');
