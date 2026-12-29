// The browser's files, as Vite puts them together: plain names, and a record of what each script brings with it, for the steps after
// the build (assets.mjs).

/** A built script's file → the scripts it imports at once. */
export const imports = new Map();

/** «AgeGate.astro_astro_type_script_index_0_lang» → «age-gate», «about@_@astro» → «about» */
const plain = (name) =>
  name
    .replace(/(\.|@_@)astro(_astro_type_script.*)?$/, '')
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/^_+|_+$/g, '')
    .toLowerCase();

const script = (chunk) => `_astro/${plain(chunk.name)}.[hash].js`;
const asset = (file) => `_astro/${plain((file.names?.[0] ?? 'file').replace(/\.\w+$/, ''))}.[hash][extname]`;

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
    generateBundle(_, files) {
      if (this.environment?.name !== 'client') return;
      for (const f of Object.values(files))
        if (f.type === 'chunk')
          imports.set(
            `/${f.fileName}`,
            f.imports.map((i) => `/${i}`),
          );
    },
  };
}
