// Scripts that have to run before a page is first drawn stand inside the page itself. They are written as modules like any
// other (scripts/inline) and put together and minified here.
import { build } from 'esbuild';

const made = new Map<string, Promise<string>>();

/** The script at src/scripts/inline/<name>.ts, as one line to stand in the page. */
export function inlineScript(name: string): Promise<string> {
  if (import.meta.env.DEV || !made.has(name)) {
    made.set(
      name,
      build({
        entryPoints: [`src/scripts/inline/${name}.ts`],
        bundle: true,
        minify: true,
        format: 'iife',
        target: 'es2020',
        charset: 'utf8',
        legalComments: 'none',
        write: false,
      }).then((r) => r.outputFiles[0].text.trim()),
    );
  }
  return made.get(name)!;
}
