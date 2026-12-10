import type { APIRoute } from 'astro';
import { langs } from '../i18n';

// Both homes with their hreflang alternates; every Project route joins in with the content loader.
export const GET: APIRoute = ({ site }) => {
  const url = (path: string) => new URL(path, site).href;
  const alternates = [
    ...langs.map(
      (lang) => `<xhtml:link rel="alternate" hreflang="${lang}" href="${url(`/${lang}`)}"/>`,
    ),
    `<xhtml:link rel="alternate" hreflang="x-default" href="${url('/')}"/>`,
  ].join('');
  const entries = langs
    .map((lang) => `<url><loc>${url(`/${lang}`)}</loc>${alternates}</url>`)
    .join('');
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${entries}</urlset>\n`;
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
