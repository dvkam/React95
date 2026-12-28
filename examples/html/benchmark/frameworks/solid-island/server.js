import { generateHydrationScript, renderToString } from '@solidjs/web';

import { Departments } from './Departments.tsx';

export const markup =
  generateHydrationScript() +
  '<div id="departments">' +
  renderToString(Departments) +
  '</div>';
