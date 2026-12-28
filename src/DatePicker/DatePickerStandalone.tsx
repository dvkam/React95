import { Select } from '../Select/SelectStandalone';
import { monthSelect } from './calendar';
import { createDatePicker, type MonthProps } from './DatePickerBase';
import { parts } from './parts';

function Month({ value, onChange }: MonthProps) {
  return (
    <Select
      {...monthSelect}
      value={value}
      onChange={option => onChange(option.value)}
    />
  );
}

export const DatePicker = /* @__PURE__ */ createDatePicker({ ...parts, Month });
export { DATE_PICKER_CLASS_NAME, type DatePickerProps } from './DatePickerBase';
export { DatePickerWithNativeMonth } from './NativeMonthPicker';
