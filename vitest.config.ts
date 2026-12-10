/// <reference types="vitest/config" />
import { getViteConfig } from 'astro/config';

export default getViteConfig({
  test: {
    environment: 'node',
    exclude: ['**/node_modules/**', '.claude/**', 'dist/**'],
    // The first suites (content loader) arrive with the content model; until then, none is fine
    passWithNoTests: true,
  },
});
