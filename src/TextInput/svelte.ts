import { fromAction } from 'svelte/attachments';

import { mountTextInput, type TextInputOptions } from './dom';

export type { TextInputOptions } from './dom';

export function attachTextInput(options: () => TextInputOptions) {
  return fromAction(mountTextInput, options);
}
