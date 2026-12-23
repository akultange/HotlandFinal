// The first page, a page for each job, and the documents they lead to.
import type { APIRoute } from 'astro';
import { docs } from '../data/legal';
import { roles } from '../data/roles';

export const GET: APIRoute = ({ site }) => {
  const urls = ['', ...[...roles, ...docs].map((page) => `${page.slug}/`)].map(
    (p) => `<url><loc>${new URL(`/${p}`, site).href}</loc></url>`,
  );
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join('')}</urlset>\n`,
    { headers: { 'content-type': 'application/xml; charset=utf-8' } },
  );
};
