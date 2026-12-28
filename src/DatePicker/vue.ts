import { vueControl } from '../common/adapters/vue';
import { mountDatePicker } from './dom';

export type { DatePickerOptions } from './dom';
export const DatePicker = /* @__PURE__ */ vueControl(
  'DatePicker',
  mountDatePicker
);
