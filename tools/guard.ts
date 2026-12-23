// The last thing a build does to its pages: nothing in them for robots to collect, nothing for anyone to slip in.
//   - The pages' own scripts are written short.
//   - A mail stands in the code written apart, and is put back in the browser by scripts/inline/reach.ts. The build stops
//     if a mail or a phone number can still be read in a page, a script or a stylesheet.
//   - Only the page's own scripts may run: the few that stand inside the pages are named by their fingerprints in the
//     server's content policy (public/.htaccess) or, in a copy without a server, in each page.
import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { AstroIntegration } from 'astro';
import { inlineScript } from '../src/data/inline';

const METRICA = 'https://mc.yandex.ru https://mc.yandex.com https://yastatic.net';
const PIECES = /(<script\b[^>]*>[\s\S]*?<\/script>|<style\b[^>]*>[\s\S]*?<\/style>)/i;
const LEAK =
  /mailto:[a-z]|tel:\+?\d|\+7[\s\u00a0(-]*\d{3}[\s\u00a0)-]*\d{3}[\s\u00a0-]*\d{2}|[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+\.(?:ru|su|com|club|net|org)\b/;
const coded = (s: string) => Buffer.from(s, 'utf8').toString('base64');

function hide(html: string, reach: string) {
  let n = 0;
  const out = html
    .split(PIECES)
    .map((s, i) =>
      i % 2
        ? s
        : s
            .replace(/\bhref="(mailto:[^"]+)"/g, (_, to) => (n++, `href="#" data-k="${coded(to)}" data-mail`))
            // a mail in the text; what stands inside a tag is passed over whole
            .replace(/<[^>]*>|([A-Za-z0-9._%+-]+)@([A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+)/g, (all, who, where) =>
              who ? (n++, `<span data-km="${coded(`${who}@${where}`)}">${who} [at] ${where}</span>`) : all,
            ),
    )
    .join('');
  return n ? out.replace('</body>', () => `<script>${reach}</script></body>`) : out;
}

/** The fingerprints of the scripts that stand inside a page, as a content policy names them. */
const fingerprints = (html: string) =>
  [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)]
    .filter(([, attributes, code]) => code && !/\ssrc=|type="application\//i.test(attributes))
    .map(([, , code]) => `'sha256-${createHash('sha256').update(code).digest('base64')}'`);

export default function guard({ server }: { server: boolean }): AstroIntegration {
  return {
    name: 'guard',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        const dist = fileURLToPath(dir);
        const all = (await fs.readdir(dist, { withFileTypes: true, recursive: true }))
          .filter((e) => e.isFile())
          .map((e) => path.join(e.parentPath, e.name));
        const reach = await inlineScript('reach');
        const scripts = new Set<string>();
        for (const file of all) {
          const where = path.relative(dist, file);
          if (!/\.(?:html|js|css)$/.test(where)) continue;
          let text = await fs.readFile(file, 'utf8');
          if (where.endsWith('.html')) {
            text = hide(text, reach);
            const handler = /<[^>]+\son[a-z]+=/i.exec(text.replace(/"[^"]*"/g, '""'));
            if (handler) throw new Error(`guard: an on…= attribute in ${where}: the content policy stops it`);
            const own = fingerprints(text);
            for (const f of own) scripts.add(f);
            if (!server)
              text = text.replace(
                /<meta charset="?utf-8"?>/i,
                (charset) =>
                  `${charset}<meta http-equiv="Content-Security-Policy" content="script-src 'self' ${own.join(' ')} ${METRICA}; object-src 'none'; base-uri 'self'">`,
              );
            await fs.writeFile(file, text);
          }
          const leak = LEAK.exec(text);
          if (leak) throw new Error(`guard: «${leak[0]}» can be read in ${where}`);
        }
        if (server) {
          const rules = path.join(dist, '.htaccess');
          const text = await fs.readFile(rules, 'utf8');
          const place = "script-src 'self' SCRIPTS-IN-PAGES";
          if (!text.includes(place)) throw new Error('guard: the content policy has no place for the scripts');
          await fs.writeFile(rules, text.replace(place, `script-src 'self' ${[...scripts].sort().join(' ')}`));
        } else {
          // a copy for review has no server: neither its rules nor the form's file go with it
          await fs.rm(path.join(dist, 'api'), { recursive: true, force: true });
          for (const f of all) if (path.basename(f) === '.htaccess') await fs.rm(f, { force: true });
        }
        logger.info(`${scripts.size} scripts inside the pages, named in the content policy`);
      },
    },
  };
}
