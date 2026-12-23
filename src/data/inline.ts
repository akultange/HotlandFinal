// Scripts that have to run before the page is first drawn stand inside the page itself. They are written as modules like
// any other (scripts/inline) and put together and minified here.
import { build } from 'esbuild';

/** The script at src/scripts/inline/<name>.ts, as one line to stand in the page. */
export async function inlineScript(name: string): Promise<string> {
  const { outputFiles } = await build({
    entryPoints: [`src/scripts/inline/${name}.ts`],
    bundle: true,
    minify: true,
    format: 'iife',
    target: 'es2020',
    charset: 'utf8',
    legalComments: 'none',
    write: false,
  });
  return outputFiles[0].text.trim();
}
