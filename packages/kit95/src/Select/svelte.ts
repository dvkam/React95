import { fromAction } from 'svelte/attachments';

import {
  mountSelect,
  mountSelectNative,
  type SelectOptions,
  type SelectValue,
  type SelectNativeOptions
} from './dom';

export type {
  SelectOptions,
  SelectNativeGroup,
  SelectNativeOption,
  SelectNativeOptions,
  SelectOption,
  SelectValue,
  SelectRef
} from './dom';

export function attachSelect<T extends SelectValue = SelectValue>(
  options: () => SelectOptions<T>
) {
  return fromAction(mountSelect, options);
}

export function attachSelectNative(options: () => SelectNativeOptions) {
  return fromAction(mountSelectNative, options);
}
