import { fromAction } from 'svelte/attachments';

import { mountButton, type ButtonOptions } from './dom';

export type { ButtonOptions } from './dom';

export function attachButton(options: () => ButtonOptions) {
  return fromAction(mountButton, options);
}
