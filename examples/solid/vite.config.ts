import solid from '@solidjs/vite-plugin';
import { defineConfig } from 'vite';

import shared from '../shared/vite.config';

export default defineConfig({
  ...shared,
  plugins: [solid()]
});
