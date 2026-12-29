import { mountSelect } from '../Select/dom';
import { monthSelect } from './calendar';
import { mount, type DatePickerOptions, type MonthControl } from './domBase';

export type { DatePickerOptions } from './domBase';

const customMonth: MonthControl = (host, value, onChange) => {
  const options = {
    ...monthSelect,
    onChange: (option: { value: number }) => onChange(option.value)
  };
  const select = mountSelect(host, { ...options, value });
  return {
    update: next => select.update({ ...options, value: next }),
    destroy: () => select.destroy()
  };
};

export function mountDatePicker(
  host: HTMLElement,
  options: DatePickerOptions = {}
) {
  return mount(host, options, customMonth);
}
export { mountDatePickerWithNativeMonth } from './nativeMonth';
export { enhanceDatePicker } from './enhance';
