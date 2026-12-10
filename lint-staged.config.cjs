module.exports = {
  // Auto-format staged files; lint-staged re-stages whatever Prettier rewrites.
  '*.{js,cjs,mjs,ts,astro,json,css,md}': 'prettier --write',
  '*.{js,cjs,mjs,ts,astro}': 'eslint --max-warnings 0',
  // astro check covers the whole project, not individual files, so the staged filenames
  // lint-staged would normally append are ignored here.
  '*.{ts,astro}': () => 'astro check',
  // Only runs the tests that cover the staged files, not the full suite.
  'src/**/*.{ts,astro}': 'vitest related --run',
};
