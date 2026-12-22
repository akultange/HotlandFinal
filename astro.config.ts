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
      // a picture under 4 KB goes inside the script or stylesheet that names it; a script never goes inside a page
      assetsInlineLimit: (file) => (file.endsWith('.js') ? false : undefined),
      // esbuild leaves the -webkit- properties that older iPhones need; Vite's own minifier drops them
      cssMinify: 'esbuild',
    },
    define: {
      __RISE__: JSON.stringify(RISE.replace(/\s+/g, ' ').trim()),
      // scripts/track.ts: the anonymous counts are kept on the club's own address only
      __HOME__: JSON.stringify(site.url),
      // scripts/send.ts: GitHub Pages runs no PHP, so the forms on that copy give the club's phone instead of sending
      __SERVER__: JSON.stringify(!process.env.PAGES_BASE),
    },
  },
});
