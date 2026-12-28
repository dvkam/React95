import { fromAction } from 'svelte/attachments';

import { mountDatePicker, type DatePickerOptions } from './dom';

export type { DatePickerOptions } from './dom';

export function attachDatePicker(options: () => DatePickerOptions) {
  return fromAction(mountDatePicker, options);
}
