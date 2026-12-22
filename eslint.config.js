// The recommended rules, for the pages, the scripts, the workers and the build's own tools.
import js from '@eslint/js';
import astro from 'eslint-plugin-astro';
import { defineConfig } from 'eslint/config';
import globals from 'globals';
import ts from 'typescript-eslint';

export default defineConfig(
  { ignores: ['dist/', '.astro/', 'public/'] },
  js.configs.recommended,
  ts.configs.recommended,
  astro.configs.recommended,
  { languageOptions: { globals: { ...globals.browser, ...globals.node } } },
  // a name that is not there is the type checker's to find
  { files: ['**/*.ts', '**/*.astro'], rules: { 'no-undef': 'off' } },
);
