import { parseDatePickerDate, type DatePickerDate } from './core';

export const months = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December'
].map((label, index) => ({ label, value: index + 1 }));

export const monthSelect = {
  'aria-label': 'Month',
  role: 'combobox',
  options: months,
  width: 128,
  menuMaxHeight: 200
};

export const weekdays = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday'
];

export function initialDate(value?: string): DatePickerDate {
  const supplied = value && parseDatePickerDate(value);
  if (supplied) return supplied;
  const today = new Date();
  return {
    year: today.getUTCFullYear(),
    month: today.getUTCMonth() + 1,
    day: today.getUTCDate()
  };
}

// A form reset must leave the month in sync with the calendar grid.
export function syncMonth(select: HTMLSelectElement, value: number) {
  for (const option of select.options) {
    const active = option.value === String(value);
    if (option.defaultSelected !== active) option.defaultSelected = active;
  }
  const field = select;
  field.value = String(value);
}
