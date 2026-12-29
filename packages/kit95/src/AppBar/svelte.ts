import { fromAction } from 'svelte/attachments';

import { mountAppBar, type AppBarOptions } from './dom';

export type { AppBarOptions } from './dom';

export function attachAppBar(options: () => AppBarOptions) {
  return fromAction(mountAppBar, options);
}
