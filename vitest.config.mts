import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    css: {
      include: [/Checkbox\.css/]
    },
    environment: 'jsdom',
    globals: true,
    pool: 'vmThreads',
    include: ['src/**/*.spec.{ts,tsx}'],
    setupFiles: ['./test/setup-test.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/**/*.spec.{ts,tsx}', 'src/**/*.stories.*']
    }
  }
});
