import { solidControl } from '../common/adapters/solid';
import { mountDatePicker } from './dom';
import { mountDatePickerWithNativeMonth } from './nativeMonth';

export type { DatePickerOptions } from './dom';
export const createDatePicker = /* @__PURE__ */ solidControl(mountDatePicker);

export const createDatePickerWithNativeMonth = /* @__PURE__ */ solidControl(
  mountDatePickerWithNativeMonth
);
