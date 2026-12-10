import eslintPluginAstro from 'eslint-plugin-astro';
import { defineConfig, globalIgnores } from 'eslint/config';
import tseslint from 'typescript-eslint';

export default defineConfig([
  globalIgnores(['.claude/', 'dist/', '.astro/', '.lighthouseci/', 'node_modules/']),
  ...tseslint.configs.recommended,
  ...eslintPluginAstro.configs.recommended,
]);
