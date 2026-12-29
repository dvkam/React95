import { fromAction } from 'svelte/attachments';

import { mountTokenField, type TokenFieldOptions } from './dom';

export type { PersonRef, TokenFieldOptions } from './dom';

export function attachTokenField(options: () => TokenFieldOptions) {
  return fromAction(mountTokenField, options);
}
