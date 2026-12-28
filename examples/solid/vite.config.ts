import solid from '@solidjs/vite-plugin';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [solid()],
  build: {
    target: 'es2026',
    modulePreload: { polyfill: false }
  }
});
