import { fromAction } from 'svelte/attachments';

import {
  mountClientNumberInput,
  mountNumberInput,
  type ClientNumberInputOptions,
  type NumberInputOptions
} from './dom';

export type { ClientNumberInputOptions, NumberInputOptions } from './dom';

export function attachNumberInput(options: () => NumberInputOptions) {
  return fromAction(mountNumberInput, options);
}

export function attachClientNumberInput(
  options: () => ClientNumberInputOptions
) {
  return fromAction(mountClientNumberInput, options);
}
