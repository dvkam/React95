import { vueControl } from '../common/adapters/vue';
import { mountDatePicker } from './dom';
import { mountDatePickerWithNativeMonth } from './nativeMonth';

export type { DatePickerOptions } from './dom';
export const DatePicker = /* @__PURE__ */ vueControl(
  'DatePicker',
  mountDatePicker
);

export const DatePickerWithNativeMonth = /* @__PURE__ */ vueControl(
  'DatePickerWithNativeMonth',
  mountDatePickerWithNativeMonth
);
