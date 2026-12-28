import { fromAction } from 'svelte/attachments';

import { mountSlider, type SliderOptions } from './dom';

export type { SliderOptions, SliderMark, SliderOnChangeHandler } from './dom';

export function attachSlider(options: () => SliderOptions) {
  return fromAction(mountSlider, options);
}
