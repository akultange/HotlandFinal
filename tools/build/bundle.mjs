// The browser's files, as Vite puts them together: plain names, shaders without their comments, and a record of what each
// script brings with it, for the steps after the build (assets.mjs).

/** A built script's file → its source, the scripts it imports at once, the pictures it names. */
export const scripts = new Map();

/** «AgeGate.astro_astro_type_script_index_0_lang» → «age-gate», «about@_@astro» → «about» */
const plain = (name) =>
  name
    .replace(/(\.|@_@)astro(_astro_type_script.*)?$/, '')
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/^_+|_+$/g, '')
    .toLowerCase();

const script = (chunk) => `_astro/${plain(chunk.name)}.[hash].js`;
const asset = (file) => `_astro/${plain((file.names?.[0] ?? 'file').replace(/\.\w+$/, ''))}.[hash][extname]`;

/** A shader without its comments and indents. */
const bare = (glsl) =>
  glsl
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/\/\/[^\n]*/g, '')
    .replace(/[ \t]+/g, ' ')
    .replace(/ ?\n\s*/g, '\n');
const GLSL =
  /\b(?:gl_Position|gl_FragColor|gl_FragCoord|void main|precision (?:highp|mediump)|uniform \w+|vec[234] \w+\()/;

/** Every template string of a parsed script. */
function templates(node, out = []) {
  if (!node || typeof node !== 'object') return out;
  if (Array.isArray(node)) {
    for (const n of node) templates(n, out);
    return out;
  }
  if (node.type === 'TemplateLiteral') out.push(node);
  for (const k in node) if (k !== 'loc' && k !== 'range') templates(node[k], out);
  return out;
}

export default function bundle() {
  return {
    name: 'hotland-bundle',
    apply: 'build',
    enforce: 'post',
    config: () => ({
      build: { rolldownOptions: { output: { assetFileNames: asset } } },
      environments: {
        client: {
          build: {
            rolldownOptions: {
              output: {
                entryFileNames: script,
                chunkFileNames: script,
                assetFileNames: asset,
              },
            },
          },
        },
      },
    }),
    transform(code, id) {
      if (!/\/src\/(scenes|scripts)\/[^?]+\.[jt]s$/.test(id) || !GLSL.test(code)) return null;
      const parts = [];
      for (const t of templates(this.parse(code))) if (GLSL.test(code.slice(t.start, t.end))) parts.push(...t.quasis);
      let out = '',
        at = 0;
      for (const q of parts.sort((a, b) => a.start - b.start)) {
        if (q.start < at) continue;
        out += code.slice(at, q.start) + bare(code.slice(q.start, q.end));
        at = q.end;
      }
      return { code: out + code.slice(at), map: null };
    },
    generateBundle(_, files) {
      if (this.environment?.name !== 'client') return;
      for (const f of Object.values(files)) {
        if (f.type === 'chunk')
          scripts.set(`/${f.fileName}`, {
            source: f.facadeModuleId ?? '',
            imports: f.imports.map((i) => `/${i}`),
            assets: [...(f.viteMetadata?.importedAssets ?? [])].map((a) => `/${a}`),
          });
      }
    },
  };
}
