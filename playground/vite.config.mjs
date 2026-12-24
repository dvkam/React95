import path from 'node:path';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const playgroundDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(playgroundDir, '..');

export default defineConfig({
  root: playgroundDir,
  plugins: [react({ jsxRuntime: 'classic' })],
  resolve: {
    alias: {
      react95: path.resolve(repoRoot, 'src/index.ts')
    }
  },
  server: {
    port: 5173,
    fs: {
      allow: [repoRoot]
    }
  },
  build: {
    outDir: path.resolve(repoRoot, 'playground-dist'),
    emptyOutDir: true
  }
});
