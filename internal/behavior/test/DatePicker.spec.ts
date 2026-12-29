// @vitest-environment node
import { describe, expect, it } from 'vitest';

import {
  changeDatePickerMonth,
  formatDatePickerDate,
  getDatePickerWeeks,
  moveDatePickerDate,
  parseDatePickerDate
} from '../src/DatePicker/core';

describe('calendar dates', () => {
  it('uses UTC date parts and rejects invalid calendar dates', () => {
    expect(parseDatePickerDate('1995-08-24T23:30:00-03:00')).toEqual({
      year: 1995,
      month: 8,
      day: 25
    });
    expect(parseDatePickerDate('1900-02-29')).toBeUndefined();
    expect(parseDatePickerDate('2000-02-29')).toEqual({
      year: 2000,
      month: 2,
      day: 29
    });
    expect(parseDatePickerDate('invalid')).toBeUndefined();
  });

  it('lays out six Sunday-first weeks including a month that requires all six', () => {
    const weeks = getDatePickerWeeks({ year: 2025, month: 3, day: 1 });
    expect(weeks).toHaveLength(6);
    expect(weeks[0]).toEqual([null, null, null, null, null, null, 1]);
    expect(weeks[5]).toEqual([30, 31, null, null, null, null, null]);
  });

  it('clamps the chosen day after a month or year change', () => {
    const leap = changeDatePickerMonth(
      { year: 2024, month: 1, day: 31 },
      2024,
      2
    );
    expect(formatDatePickerDate(leap)).toBe('2024-02-29');
    expect(formatDatePickerDate(changeDatePickerMonth(leap, 2025, 2))).toBe(
      '2025-02-28'
    );
    for (const year of [NaN, 0, 2.5, 10000]) {
      expect(changeDatePickerMonth(leap, year, 1)).toBe(leap);
    }
  });

  it('crosses centuries below year 100 and keeps both ends of the supported range', () => {
    const start = { year: 1, month: 1, day: 1 };
    const end = { year: 9999, month: 12, day: 31 };
    expect(formatDatePickerDate(start)).toBe('0001-01-01');
    expect(moveDatePickerDate(start, 'ArrowLeft')).toEqual(start);
    expect(moveDatePickerDate(end, 'ArrowRight')).toEqual(end);
    expect(
      moveDatePickerDate({ year: 99, month: 12, day: 31 }, 'ArrowRight')
    ).toEqual({ year: 100, month: 1, day: 1 });
  });

  it('moves by day, week, month or year', () => {
    const leap = { year: 2024, month: 2, day: 29 };
    expect(moveDatePickerDate(leap, 'Home')).toEqual({ ...leap, day: 25 });
    expect(moveDatePickerDate(leap, 'End')).toEqual({
      ...leap,
      month: 3,
      day: 2
    });
    expect(moveDatePickerDate(leap, 'ArrowUp')).toEqual({ ...leap, day: 22 });
    expect(moveDatePickerDate(leap, 'ArrowDown')).toEqual({
      ...leap,
      month: 3,
      day: 7
    });
    expect(moveDatePickerDate(leap, 'PageUp')).toEqual({ ...leap, month: 1 });
    expect(moveDatePickerDate(leap, 'PageDown', true)).toEqual({
      year: 2025,
      month: 2,
      day: 28
    });
    expect(moveDatePickerDate(leap, 'Tab')).toBeUndefined();
  });
});
