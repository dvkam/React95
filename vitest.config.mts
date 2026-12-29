import path from 'path';

import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    conditions: ['browser'],
    alias: {
      kit95: path.resolve(import.meta.dirname, 'packages/kit95/src/index.ts')
    }
  },
  test: {
    css: true,
    // A cached inline stylesheet can keep old values from a changed @import.
    fsModuleCache: false,
    environment: 'jsdom',
    globals: true,
    pool: 'vmThreads',
    setupFiles: ['./internal/renderers/test/setup-test.ts'],
    projects: [
      {
        extends: true,
        test: {
          name: 'unit',
          include: [
            'packages/kit95/src/**/*.spec.{ts,tsx}',
            'internal/renderers/src/**/*.spec.{ts,tsx}',
            'internal/behavior/test/*.spec.ts',
            'scripts/**/*.spec.{mjs,ts}'
          ]
        }
      },
      {
        extends: true,
        test: {
          name: 'playground',
          include: ['playground/src/**/*.spec.{ts,tsx}']
        }
      }
    ],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
      include: [
        'internal/renderers/src/**/*.{ts,tsx}',
        'internal/behavior/src/**/*.ts'
      ],
      exclude: [
        'packages/kit95/src/**/*.spec.{ts,tsx}',
        'internal/renderers/src/**/*.spec.{ts,tsx}',
        'internal/behavior/test/*.spec.ts',
        'internal/renderers/src/**/*.stories.*'
      ]
    }
  }
});
