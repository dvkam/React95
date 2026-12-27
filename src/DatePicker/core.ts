/** A calendar date with a one-based month. */
export type DatePickerDate = {
  year: number;
  month: number;
  day: number;
};

// UTC arithmetic avoids daylight saving transitions. setUTCFullYear also
// keeps years 1 through 99 in their own century.
function utcDate(year: number, month: number, day: number): Date {
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  return date;
}

function parts(date: Date): DatePickerDate {
  return {
    year: date.getUTCFullYear(),
    month: date.getUTCMonth() + 1,
    day: date.getUTCDate()
  };
}

function validYear(year: number) {
  return Number.isInteger(year) && year >= 1 && year <= 9999;
}

export function formatDatePickerDate({ year, month, day }: DatePickerDate) {
  return [
    String(year).padStart(4, '0'),
    String(month).padStart(2, '0'),
    String(day).padStart(2, '0')
  ].join('-');
}

export function parseDatePickerDate(value: string): DatePickerDate | undefined {
  const result = parts(new Date(value));
  if (!validYear(result.year)) return undefined;
  // Date accepts some nonexistent dates by rolling them into the next month.
  if (
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    formatDatePickerDate(result) !== value
  )
    return undefined;
  return result;
}

function daysInMonth(year: number, month: number) {
  return utcDate(year, month + 1, 0).getUTCDate();
}

export function changeDatePickerMonth(
  current: DatePickerDate,
  year: number,
  month: number
): DatePickerDate {
  if (!validYear(year) || !Number.isInteger(month) || month < 1 || month > 12)
    return current;
  if (current.year === year && current.month === month) return current;
  return { year, month, day: Math.min(current.day, daysInMonth(year, month)) };
}

/** Six Sunday-first weeks. Blank cells fall outside the visible month. */
export function getDatePickerWeeks({
  year,
  month
}: DatePickerDate): (number | null)[][] {
  const start = utcDate(year, month, 1).getUTCDay();
  const end = daysInMonth(year, month);
  return Array.from({ length: 6 }, (_, week) =>
    Array.from({ length: 7 }, (_, column) => {
      const day = week * 7 + column - start + 1;
      return day > 0 && day <= end ? day : null;
    })
  );
}

export function moveDatePickerDate(
  current: DatePickerDate,
  key: string,
  shiftKey = false
): DatePickerDate | undefined {
  const { year, month, day } = current;
  const date = utcDate(year, month, day);
  let offset: number;
  switch (key) {
    case 'ArrowLeft':
      offset = -1;
      break;
    case 'ArrowRight':
      offset = 1;
      break;
    case 'ArrowUp':
      offset = -7;
      break;
    case 'ArrowDown':
      offset = 7;
      break;
    case 'Home':
      offset = -date.getUTCDay();
      break;
    case 'End':
      offset = 6 - date.getUTCDay();
      break;
    case 'PageUp':
    case 'PageDown': {
      const delta = (key === 'PageUp' ? -1 : 1) * (shiftKey ? 12 : 1);
      const next = parts(utcDate(year, month + delta, 1));
      return changeDatePickerMonth(current, next.year, next.month);
    }
    default:
      return undefined;
  }
  date.setUTCDate(day + offset);
  const next = parts(date);
  return validYear(next.year) ? next : current;
}
