import type { APIRoute } from 'astro';
import { renderFaviconIco } from '../images/render';

export const GET: APIRoute = async () =>
  new Response(new Uint8Array(await renderFaviconIco()), {
    headers: { 'Content-Type': 'image/x-icon' },
  });
