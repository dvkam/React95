import path from 'path';

import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    conditions: ['browser'],
    alias: {
      react95: path.resolve(import.meta.dirname, 'src/index.ts')
    }
  },
  test: {
    css: true,
    environment: 'jsdom',
    globals: true,
    pool: 'vmThreads',
    include: [
      'src/**/*.spec.{ts,tsx}',
      'playground/src/**/*.spec.{ts,tsx}',
      'scripts/**/*.spec.{mjs,ts}'
    ],
    setupFiles: ['./test/setup-test.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/**/*.spec.{ts,tsx}', 'src/**/*.stories.*']
    }
  }
});
