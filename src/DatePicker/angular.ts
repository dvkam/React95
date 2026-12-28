import { angularControl } from '../common/adapters/angular';
import { mountDatePicker } from './dom';

export type { DatePickerOptions } from './dom';
export const connectDatePicker =
  /* @__PURE__ */ angularControl(mountDatePicker);
