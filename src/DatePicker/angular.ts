import { angularControl } from '../common/adapters/angular';
import { mountDatePicker } from './dom';
import { mountDatePickerWithNativeMonth } from './nativeMonth';

export type { DatePickerOptions } from './dom';
export const connectDatePicker =
  /* @__PURE__ */ angularControl(mountDatePicker);

export const connectDatePickerWithNativeMonth = /* @__PURE__ */ angularControl(
  mountDatePickerWithNativeMonth
);
