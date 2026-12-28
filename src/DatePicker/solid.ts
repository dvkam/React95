import { solidControl } from '../common/adapters/solid';
import { mountDatePicker } from './dom';

export type { DatePickerOptions } from './dom';
export const createDatePicker = /* @__PURE__ */ solidControl(mountDatePicker);
