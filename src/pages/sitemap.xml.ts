// Sitemap: every page the site leads to, with its other languages. (The occasions' own pages, /membership/birthday/ and
// the rest, are left out: nothing leads to them until the club's texts for them are in.)
import type { APIRoute } from 'astro';
import { langs, langTag } from '../data/i18n';

const paths = [
  '',
  'about/',
  'program/',
  'membership/',
  'menu/',
  'gallery/',
  'karaoke/',
  'interior/',
  'booking/',
  'careers/',
  'privacy/',
  'cookies/',
  'terms/',
  'consent/',
];

export const GET: APIRoute = ({ site }) => {
  const address = (path: string) => new URL(path, site).href;
  const urls = paths.flatMap((path) =>
    langs.map((lang) => {
      const others = langs
        .map((l) => `<xhtml:link rel="alternate" hreflang="${langTag(l)}" href="${address(`/${l}/${path}`)}"/>`)
        .join('');
      return `<url><loc>${address(`/${lang}/${path}`)}</loc>${others}</url>`;
    }),
  );
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${urls.join('')}</urlset>\n`;
  return new Response(xml, { headers: { 'content-type': 'application/xml; charset=utf-8' } });
};
