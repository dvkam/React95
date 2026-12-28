import { generateHydrationScript, renderToString } from '@solidjs/web';

import App from './App.tsx';

export const html = await renderToString(App);
export const bootstrap = generateHydrationScript();
