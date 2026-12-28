import { fromAction } from 'svelte/attachments';

import { mountDatePicker, type DatePickerOptions } from './dom';
import { mountDatePickerWithNativeMonth } from './nativeMonth';

export type { DatePickerOptions } from './dom';

export function attachDatePicker(options: () => DatePickerOptions) {
  return fromAction(mountDatePicker, options);
}

export function attachDatePickerWithNativeMonth(
  options: () => DatePickerOptions
) {
  return fromAction(mountDatePickerWithNativeMonth, options);
}
