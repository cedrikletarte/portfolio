import type { APIRoute } from 'astro';
import { faviconSvg } from '../images/render';

/** The favicon's single source: a teal particle sphere. The PNG and ICO versions derive from it. */
export const GET: APIRoute = () =>
  new Response(faviconSvg(), { headers: { 'Content-Type': 'image/svg+xml' } });
