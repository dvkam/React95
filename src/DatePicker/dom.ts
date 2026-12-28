import { createControlElements } from '../common/controlElements';
import { mergeClassName } from '../common/layout';
import { mountNumberInput } from '../NumberInput/dom';
import { mountSelect } from '../Select/dom';
import {
  changeDatePickerMonth,
  formatDatePickerDate,
  getDatePickerWeeks,
  moveDatePickerDate,
  parseDatePickerDate,
  type DatePickerDate
} from './core';

export type DatePickerOptions = {
  date?: string;
  onAccept?: (date: string) => void;
  onCancel?: (event: MouseEvent) => void;
  shadow?: boolean;
  className?: string;
  dir?: 'ltr' | 'rtl';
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

function initialDate(value?: string) {
  const supplied = value && parseDatePickerDate(value);
  if (supplied) return supplied;
  const today = new Date();
  return {
    year: today.getUTCFullYear(),
    month: today.getUTCMonth() + 1,
    day: today.getUTCDate()
  };
}

export function mountDatePicker(
  host: HTMLElement,
  options: DatePickerOptions = {}
) {
  const doc = host.ownerDocument;
  const { el, button } = createControlElements(doc);
  const root = el('div');
  root.style.margin = '20px';
  const header = el('div', 'kit95-window-header');
  header.dataset['active'] = 'true';
  const icon = el('span', '', '📆');
  icon.role = 'img';
  icon.setAttribute('aria-label', 'Calendar');
  header.append(icon, 'Date');
  const content = el('div', 'kit95-window-content');
  const fields = el('div', 'kit95-toolbar');
  const actions = el('div', 'kit95-toolbar');
  fields.dataset['noPadding'] = actions.dataset['noPadding'] = '';
  const cancel = button('Cancel');
  const accept = button('OK');
  for (const action of [cancel, accept]) {
    action.dataset['size'] = 'md';
    action.dataset['fullWidth'] = '';
    action.dataset['variant'] = 'default';
  }
  actions.append(cancel, accept);
  const calendar = el('div', 'kit95-scrollview kit95-date-picker__calendar');
  const view = el('div', 'kit95-scrollview-content');
  const grid = el('div');
  grid.role = 'grid';
  const headings = el('div', 'kit95-date-picker__weekdays');
  headings.role = 'row';
  for (const name of weekdays) {
    const heading = el('span', 'kit95-date-picker__cell', name[0]);
    heading.role = 'columnheader';
    heading.setAttribute('aria-label', name);
    headings.append(heading);
  }
  grid.append(headings);
  view.append(grid);
  calendar.append(view);
  content.append(fields, calendar, actions);
  root.append(header, content);
  host.append(root);

  let current = options;
  let date = initialDate(options.date);
  let destroyed = false;
  const monthOptions = {
    options: months,
    ariaLabel: 'Month',
    width: 128,
    menuMaxHeight: 200,
    onChange: ({ value }: { value: string | number }) =>
      choose(changeDatePickerMonth(date, date.year, Number(value)))
  };
  const yearOptions = {
    ariaLabel: 'Year',
    min: 1,
    max: 9999,
    width: 100,
    onChange: (value: number) =>
      choose(changeDatePickerMonth(date, value, date.month))
  };
  const month = mountSelect(fields, { ...monthOptions, value: date.month });
  const year = mountNumberInput(fields, { ...yearOptions, value: date.year });
  let selected: HTMLButtonElement | undefined;

  function renderMonth() {
    const label = months[date.month - 1]?.label;
    grid.setAttribute('aria-label', label + ' ' + date.year);
    grid.replaceChildren(headings);
    for (const week of getDatePickerWeeks(date)) {
      const row = el('div', 'kit95-date-picker__week');
      row.role = 'row';
      week.forEach((day, column) => {
        const cell = el('div', 'kit95-date-picker__cell');
        cell.role = 'gridcell';
        cell.setAttribute('aria-selected', String(day === date.day));
        row.append(cell);
        if (day === null) return;
        const dayButton = el('button', 'kit95-date-picker__day');
        dayButton.type = 'button';
        dayButton.tabIndex = day === date.day ? 0 : -1;
        dayButton.dataset['day'] = String(day);
        dayButton.setAttribute(
          'aria-label',
          weekdays[column] + ', ' + label + ' ' + day + ', ' + date.year
        );
        dayButton.append(el('span', '', String(day)));
        cell.append(dayButton);
        if (day === date.day) selected = dayButton;
      });
      grid.append(row);
    }
  }

  function choose(next: DatePickerDate, focus = false) {
    const changed = next.month !== date.month || next.year !== date.year;
    date = next;
    if (changed) {
      month.update({ ...monthOptions, value: date.month });
      year.update({ ...yearOptions, value: date.year });
      renderMonth();
    } else if (selected?.dataset['day'] !== String(date.day)) {
      if (selected) {
        selected.tabIndex = -1;
        selected.parentElement?.setAttribute('aria-selected', 'false');
      }
      selected =
        grid.querySelector<HTMLButtonElement>(
          '[data-day="' + date.day + '"]'
        ) ?? undefined;
      if (selected) {
        selected.tabIndex = 0;
        selected.parentElement?.setAttribute('aria-selected', 'true');
      }
    }
    if (focus) selected?.focus();
  }

  grid.onclick = event => {
    const day = (event.target as Element).closest<HTMLElement>('[data-day]')
      ?.dataset['day'];
    if (day) choose({ ...date, day: Number(day) }, true);
  };
  grid.onkeydown = event => {
    if (
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.isComposing ||
      event.defaultPrevented
    )
      return;
    let key = event.key;
    if (
      (key === 'ArrowLeft' || key === 'ArrowRight') &&
      getComputedStyle(event.target as Element).direction === 'rtl'
    ) {
      key = key === 'ArrowLeft' ? 'ArrowRight' : 'ArrowLeft';
    }
    const next = moveDatePickerDate(date, key, event.shiftKey);
    if (!next) return;
    event.preventDefault();
    choose(next, true);
  };
  accept.onclick = () => current.onAccept?.(formatDatePickerDate(date));
  cancel.onclick = event => current.onCancel?.(event);

  function update(next: DatePickerOptions) {
    if (destroyed) return;
    if (next.date !== current.date)
      choose(initialDate(next.date), grid.contains(doc.activeElement));
    current = next;
    root.className = mergeClassName(
      'kit95-window kit95-date-picker',
      next.className
    );
    root.dataset['shadow'] = String(next.shadow ?? true);
    if (next.dir) root.dir = next.dir;
    else root.removeAttribute('dir');
    cancel.disabled = !next.onCancel;
    accept.disabled = !next.onAccept;
  }
  renderMonth();
  update(options);
  return {
    update,
    destroy() {
      if (destroyed) return;
      destroyed = true;
      month.destroy();
      year.destroy();
      grid.onclick = grid.onkeydown = cancel.onclick = accept.onclick = null;
      root.remove();
    }
  };
}
