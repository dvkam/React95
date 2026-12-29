import {
  forwardRef,
  useCallback,
  useLayoutEffect,
  useRef,
  useState
} from 'react';

import type { ButtonProps } from '../Button/Button';
import { useNativePreview } from '../common/hooks/useNativePreview';
import { isComposing } from '../common/isComposing';
import { mergeClassName } from '../common/layout';
import type { NumberInput } from '../NumberInput/NumberInput';
import type { ScrollView } from '../ScrollView/ScrollView';
import type { ToolbarProps } from '../Toolbar/Toolbar';
import type { Window, WindowContent, WindowHeader } from '../Window/Window';
import { initialDate, months, weekdays } from './calendar';
import {
  changeDatePickerMonth,
  formatDatePickerDate,
  getDatePickerWeeks,
  moveDatePickerDate,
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

export type MonthProps = {
  onDraft: (month: number) => void;
  value: number;
  onChange: (month: number) => void;
};

type Parts = {
  Button: React.ComponentType<ButtonProps<'button'>>;
  NumberInput: typeof NumberInput;
  ScrollView: typeof ScrollView;
  Month: React.ComponentType<MonthProps>;
  Toolbar: React.ComponentType<ToolbarProps>;
  Window: typeof Window;
  WindowHeader: typeof WindowHeader;
  WindowContent: typeof WindowContent;
};

function enabledAction(action?: React.MouseEventHandler<HTMLButtonElement>) {
  return (event: React.MouseEvent<HTMLButtonElement>) => {
    if (!event.currentTarget.matches(':disabled')) action?.(event);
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
    if (
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.defaultPrevented ||
      isComposing(event) ||
      event.currentTarget.matches(':disabled')
    )
      return;
    let key = event.key;
    if (
      (key === 'ArrowLeft' || key === 'ArrowRight') &&
      getComputedStyle(event.currentTarget).direction === 'rtl'
    ) {
      key = key === 'ArrowLeft' ? 'ArrowRight' : 'ArrowLeft';
    }
    const next = moveDatePickerDate(date, key, event.shiftKey);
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
                    onClick={event => {
                      if (!event.currentTarget.matches(':disabled'))
                        setDate({ ...date, day });
                    }}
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
  Month,
  Toolbar,
  Window,
  WindowContent,
  WindowHeader
}: Parts) {
  const DatePicker = forwardRef<HTMLDivElement, DatePickerProps>(
    ({ className, date: initial, onAccept, onCancel, shadow = true }, ref) => {
      const [date, setDate] = useState(() => initialDate(initial));
      const hydrating = useNativePreview();
      const draft = useRef<number | undefined>(undefined);
      // The month mounts before the year. Read both before NumberInput
      // restores its controlled value and clamp the day only once.
      const readYear = useCallback(
        (input: HTMLInputElement | null) => {
          if (!input || !hydrating) return;
          const year =
            input.value && input.validity.valid
              ? input.valueAsNumber
              : undefined;
          const month = draft.current;
          setDate(current =>
            changeDatePickerMonth(
              current,
              year ?? current.year,
              month ?? current.month
            )
          );
        },
        [hydrating]
      );
      const changeMonth = useCallback((value: number) => {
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
        >
          <WindowHeader>
            <span role='img' aria-label='Calendar'>
              📆
            </span>
            Date
          </WindowHeader>
          <WindowContent>
            <Toolbar noPadding>
              <Month
                onDraft={month => {
                  draft.current = month;
                }}
                value={date.month}
                onChange={changeMonth}
              />
              <NumberInput
                ref={readYear}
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
                onClick={enabledAction(onCancel)}
                disabled={!onCancel}
              >
                Cancel
              </Button>
              <Button
                type='button'
                fullWidth
                onClick={enabledAction(() =>
                  onAccept?.(formatDatePickerDate(date))
                )}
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
