import { generateHydrationScript, renderToString } from '@solidjs/web';

import App from './App.tsx';

export const html = renderToString(App);
export const bootstrap = generateHydrationScript();
