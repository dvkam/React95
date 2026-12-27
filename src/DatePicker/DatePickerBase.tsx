import {
  forwardRef,
  useCallback,
  useLayoutEffect,
  useRef,
  useState
} from 'react';

import type { ButtonProps } from '../Button/Button';
import { mergeClassName } from '../common/layout';
import type { NumberInput } from '../NumberInput/NumberInput';
import type { ScrollView } from '../ScrollView/ScrollView';
import type { Select } from '../Select/SelectStandalone';
import type { ToolbarProps } from '../Toolbar/Toolbar';
import type { Window, WindowContent, WindowHeader } from '../Window/Window';
import {
  changeDatePickerMonth,
  formatDatePickerDate,
  getDatePickerWeeks,
  moveDatePickerDate,
  parseDatePickerDate,
  type DatePickerDate
} from './core';

export const DATE_PICKER_CLASS_NAME = 'kit95-date-picker';

export type DatePickerProps = {
  className?: string;
  date?: string;
  onAccept?: (chosenDate: string) => void;
  onCancel?: React.MouseEventHandler<HTMLButtonElement>;
  shadow?: boolean;
};

type Parts = {
  Button: React.ComponentType<ButtonProps<'button'>>;
  NumberInput: typeof NumberInput;
  ScrollView: typeof ScrollView;
  Select: typeof Select;
  Toolbar: React.ComponentType<ToolbarProps>;
  Window: typeof Window;
  WindowHeader: typeof WindowHeader;
  WindowContent: typeof WindowContent;
};

const months = [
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
const weekdays = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday'
];

function initialDate(value?: string): DatePickerDate {
  const supplied = value && parseDatePickerDate(value);
  if (supplied) return supplied;
  const today = new Date();
  return {
    year: today.getUTCFullYear(),
    month: today.getUTCMonth() + 1,
    day: today.getUTCDate()
  };
}

function Calendar({
  date,
  setDate
}: {
  date: DatePickerDate;
  setDate: (next: DatePickerDate) => void;
}) {
  const selectedRef = useRef<HTMLButtonElement>(null);
  const focusDay = useRef(false);
  const label = months[date.month - 1]?.label;

  useLayoutEffect(() => {
    if (focusDay.current) {
      focusDay.current = false;
      selectedRef.current?.focus();
    }
  }, [date]);

  const onKeyDown: React.KeyboardEventHandler<HTMLButtonElement> = event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const next = moveDatePickerDate(date, event.key, event.shiftKey);
    if (!next) return;
    event.preventDefault();
    if (next === date) return;
    focusDay.current = true;
    setDate(next);
  };

  return (
    <div role='grid' aria-label={`${label} ${date.year}`}>
      <div role='row' className='kit95-date-picker__weekdays'>
        {weekdays.map(name => (
          <span
            role='columnheader'
            className='kit95-date-picker__cell'
            aria-label={name}
            key={name}
          >
            {name[0]}
          </span>
        ))}
      </div>
      {getDatePickerWeeks(date).map((week, index) => (
        <div role='row' className='kit95-date-picker__week' key={index}>
          {week.map((day, column) => {
            const selected = day === date.day;
            return (
              <div
                role='gridcell'
                className='kit95-date-picker__cell'
                key={column}
                aria-selected={selected}
              >
                {day !== null && (
                  <button
                    className='kit95-date-picker__day'
                    aria-label={`${weekdays[column]}, ${label} ${day}, ${date.year}`}
                    onClick={() => setDate({ ...date, day })}
                    onKeyDown={onKeyDown}
                    ref={selected ? selectedRef : undefined}
                    tabIndex={selected ? 0 : -1}
                    type='button'
                  >
                    <span>{day}</span>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

export function createDatePicker({
  Button,
  NumberInput,
  ScrollView,
  Select,
  Toolbar,
  Window,
  WindowContent,
  WindowHeader
}: Parts) {
  const DatePicker = forwardRef<HTMLDivElement, DatePickerProps>(
    ({ className, date: initial, onAccept, onCancel, shadow = true }, ref) => {
      const [date, setDate] = useState(() => initialDate(initial));
      const changeMonth = useCallback(({ value }: { value: number }) => {
        setDate(current => changeDatePickerMonth(current, current.year, value));
      }, []);
      const changeYear = useCallback((year: number) => {
        setDate(current => changeDatePickerMonth(current, year, current.month));
      }, []);

      return (
        <Window
          className={mergeClassName(DATE_PICKER_CLASS_NAME, className)}
          ref={ref}
          shadow={shadow}
          style={{ margin: 20 }}
        >
          <WindowHeader>
            <span role='img' aria-label='Calendar'>
              📆
            </span>
            Date
          </WindowHeader>
          <WindowContent>
            <Toolbar
              noPadding
              onChangeCapture={event => {
                // Earlier controlled NumberInput versions only reported steps.
                const input = event.target;
                if (
                  input instanceof HTMLInputElement &&
                  input.type === 'number'
                )
                  changeYear(input.valueAsNumber);
              }}
            >
              <Select
                aria-label='Month'
                options={months}
                value={date.month}
                onChange={changeMonth}
                width={128}
                menuMaxHeight={200}
              />
              <NumberInput
                aria-label='Year'
                min={1}
                max={9999}
                value={date.year}
                onChange={changeYear}
                width={100}
              />
            </Toolbar>
            <ScrollView className='kit95-date-picker__calendar'>
              <Calendar date={date} setDate={setDate} />
            </ScrollView>
            <Toolbar noPadding>
              <Button
                type='button'
                fullWidth
                onClick={onCancel}
                disabled={!onCancel}
              >
                Cancel
              </Button>
              <Button
                type='button'
                fullWidth
                onClick={() => onAccept?.(formatDatePickerDate(date))}
                disabled={!onAccept}
              >
                OK
              </Button>
            </Toolbar>
          </WindowContent>
        </Window>
      );
    }
  );
  DatePicker.displayName = 'DatePicker';
  return DatePicker;
}
