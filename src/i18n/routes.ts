import { langs, type Lang } from './dictionary';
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

/** `hreflang` alternates of a page: each language, then x-default (`/` for the home, else FR). */
export function alternatesOf(page: Page): { hreflang: string; path: string }[] {
  return [
    ...langs.map((lang) => ({ hreflang: lang, path: pathOf(page, lang) })),
    { hreflang: 'x-default', path: page.kind === 'home' ? '/' : pathOf(page, 'fr') },
  ];
}

export const otherLang = (lang: Lang): Lang => (lang === 'fr' ? 'en' : 'fr');
