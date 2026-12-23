import { defineConfig } from 'astro/config';
import { site } from './src/data/site';
import guard from './tools/guard';

/** A copy for review stands in a folder of someone else's address and has no server of its own: PAGES_BASE names the
 *  folder, SITE_URL the address (npm run build:github). */
const folder = process.env.PAGES_BASE;

/** A built script by its part's own name: «Film.astro_astro_type_script_index_0_lang» → «film». */
const script = ({ name }: { name: string }) => `_astro/${name.replace(/\.astro.*$/, '').toLowerCase()}.[hash].js`;

export default defineConfig({
  // the address in canonical links, the sitemap and link previews
  site: process.env.SITE_URL || site.url,
  base: folder || '/',
  trailingSlash: 'always',
  devToolbar: { enabled: false },
  // the stylesheet is a file of its own, kept by the browser from page to page
  build: { inlineStylesheets: 'never' },
  integrations: [guard({ server: !folder })],
  vite: {
    build: {
      // a picture under 4 KB goes inside the stylesheet that names it; a script never goes inside the page
      assetsInlineLimit: (file) => (file.endsWith('.js') ? false : undefined),
      // esbuild leaves the -webkit- properties that older iPhones need; Vite's own minifier drops them
      cssMinify: 'esbuild',
    },
    environments: {
      client: { build: { rolldownOptions: { output: { entryFileNames: script, chunkFileNames: script } } } },
    },
    define: {
      // scripts/track.ts: the anonymous counts are kept on the page's own address only
      __HOME__: JSON.stringify(site.url),
      // scripts/send.ts: a copy for review sends nothing
      __SERVER__: JSON.stringify(!folder),
    },
  },
});
