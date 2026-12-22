import { readFileSync } from 'node:fs';
import { defineConfig } from 'astro/config';
import cms from './cms/integration.mjs';
import { site } from './src/data/site';
import assets from './tools/build/assets.mjs';

// What rises into view as it is reached is listed once, in global.css (html.motion :where(…)); scripts/motion.ts gets the
// same list from here.
const RISE = readFileSync(new URL('./src/styles/global.css', import.meta.url), 'utf8').match(/html\.motion :where\(([^()]*)\):not\(\.is-in/)?.[1];
if (!RISE) throw new Error('global.css: the rising list (html.motion :where(…):not(.is-in, …)) was not found');

export default defineConfig({
  // the address in canonical links, the sitemap and link previews; a copy published elsewhere sets its own
  site: process.env.SITE_URL || (process.argv.includes('dev') ? 'http://localhost:4321' : site.url),
  trailingSlash: 'always',
  devToolbar: { enabled: false },
  // every stylesheet is a file of its own, kept by the browser from page to page
  build: { inlineStylesheets: 'never' },
  integrations: [cms(), assets()],
  vite: {
    build: {
      // small pictures named by the scripts and stylesheets go inside them
      assetsInlineLimit: 4 * 1024,
      // esbuild leaves the -webkit- properties that older iPhones need; Vite's own minifier drops them
      cssMinify: 'esbuild',
    },
    define: { __RISE__: JSON.stringify(RISE.replace(/\s+/g, ' ').trim()) },
  },
});
