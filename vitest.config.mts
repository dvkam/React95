import path from 'path';

import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    conditions: ['browser'],
    alias: {
      kit95: path.resolve(import.meta.dirname, 'src/index.ts')
    }
  },
  test: {
    css: true,
    environment: 'jsdom',
    globals: true,
    pool: 'vmThreads',
    setupFiles: ['./test/setup-test.ts'],
    projects: [
      {
        extends: true,
        test: {
          name: 'unit',
          include: ['src/**/*.spec.{ts,tsx}', 'scripts/**/*.spec.{mjs,ts}']
        }
      },
      {
        extends: true,
        test: {
          name: 'playground',
          include: ['playground/src/**/*.spec.{ts,tsx}'],
          // Avoid jsdom O(N^2) full-stylesheet re-parsing on styled-components TextTag
          // inserts; playground specs do not rely on raw-CSS toHaveStyleRule assertions.
          env: {
            SC_DISABLE_SPEEDY: 'false'
          }
        }
      }
    ],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/**/*.spec.{ts,tsx}', 'src/**/*.stories.*']
    }
  }
});
