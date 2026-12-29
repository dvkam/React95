import { fromAction } from 'svelte/attachments';

import { mountCheckbox, type CheckboxOptions } from './dom';

export type { CheckboxOptions } from './dom';

export function attachCheckbox(options: () => CheckboxOptions) {
  return fromAction(mountCheckbox, options);
}
