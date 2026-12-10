import type { APIRoute } from 'astro';
import { getProjects } from '../content/site';
import { alternatesOf, pathOf, type Page } from '../i18n/routes';
import { langs } from '../i18n';

/**
 * Both homes and every published Project page in both languages, each with its hreflang
 * alternates. Drafts never reach the production build; the 404 is not a page of the site.
 */
export const GET: APIRoute = async ({ site }) => {
  const url = (path: string) => new URL(path, site).href;
  const pages: Page[] = [
    { kind: 'home' },
    ...(await getProjects()).map((p) => ({ kind: 'project', slug: p.slug }) as const),
  ];
  const entries = pages.flatMap((page) => {
    const alternates = alternatesOf(page)
      .map((a) => `<xhtml:link rel="alternate" hreflang="${a.hreflang}" href="${url(a.path)}"/>`)
      .join('');
    return langs.map((lang) => `<url><loc>${url(pathOf(page, lang))}</loc>${alternates}</url>`);
  });
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${entries.join('')}</urlset>\n`;
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
