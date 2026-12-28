import { fromAction } from 'svelte/attachments';

import {
  mountSelect,
  mountSelectNative,
  type SelectOptions,
  type SelectNativeOptions
} from './dom';

export type {
  SelectOptions,
  SelectNativeGroup,
  SelectNativeOption,
  SelectNativeOptions,
  SelectOption,
  SelectRef
} from './dom';

export function attachSelect(options: () => SelectOptions) {
  return fromAction(mountSelect, options);
}

export function attachSelectNative(options: () => SelectNativeOptions) {
  return fromAction(mountSelectNative, options);
}
