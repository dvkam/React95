import { fromAction } from 'svelte/attachments';

import { mountSlider, type SliderOptions } from './dom';

export type { SliderOptions } from './dom';

export function attachSlider(options: () => SliderOptions) {
  return fromAction(mountSlider, options);
}
