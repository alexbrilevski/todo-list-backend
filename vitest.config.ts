import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    setupFiles: ['tests/setup.ts'],
    hookTimeout: 120_000,
    fileParallelism: false,
    passWithNoTests: true,
  },
});
