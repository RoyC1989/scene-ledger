import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Relative paths, so the build works under the GitHub Pages sub-path.
  base: './',
  test: {
    include: ['src/**/*.test.ts'],
    environment: 'node',
  },
});
