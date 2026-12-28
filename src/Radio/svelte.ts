import { fromAction } from 'svelte/attachments';

import { mountRadio, type RadioOptions } from './dom';

export type { RadioOptions } from './dom';

export function attachRadio(options: () => RadioOptions) {
  return fromAction(mountRadio, options);
}
