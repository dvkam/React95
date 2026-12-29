import { createControlElements } from '../common/controlElements';
import {
  attribute,
  createRefBinding,
  frame,
  type ElementRef,
  type NativeStyle
} from '../common/elementProps';
import { isComposing } from '../common/isComposing';
import { mountClientNumberInput } from '../NumberInput/dom';
import { initialDate, months, weekdays } from './calendar';
import {
  changeDatePickerMonth,
  formatDatePickerDate,
  getDatePickerWeeks,
  moveDatePickerDate,
  type DatePickerDate
} from './core';

export type DatePickerOptions = {
  date?: string;
  onAccept?: (date: string) => void;
  onCancel?: (event: MouseEvent) => void;
  shadow?: boolean;
  className?: string;
  style?: NativeStyle;
  ref?: ElementRef<HTMLDivElement>;
  dir?: 'ltr' | 'rtl';
};

export type MonthControl = (
  host: HTMLElement,
  value: number,
  onChange: (month: number) => void
) => {
  update(value: number): void;
  destroy(): void;
};

export function mount(
  host: HTMLElement,
  options: DatePickerOptions,
  createMonth: MonthControl
) {
  const doc = host.ownerDocument;
  const { el, button } = createControlElements(doc);
  const root = el('div');
  const bind = createRefBinding<HTMLDivElement>();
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
  calendar.append(view);
  content.append(fields, calendar, actions);
  root.append(header, content);
  host.append(root);

  let current = options;
  let revision = 0;
  let date = initialDate(options.date);
  let destroyed = false;
  const yearOptions = {
    ariaLabel: 'Year',
    min: 1,
    max: 9999,
    width: 100,
    onChange: (value: number) =>
      choose(changeDatePickerMonth(date, value, date.month))
  };
  const month = createMonth(fields, date.month, value =>
    choose(changeDatePickerMonth(date, date.year, value))
  );
  const year = mountClientNumberInput(fields, {
    ...yearOptions,
    value: date.year
  });
  let selected: HTMLButtonElement | undefined;

  const weeks: HTMLDivElement[][] = [];

  function createWeek() {
    const row = el('div', 'kit95-date-picker__week');
    row.role = 'row';
    grid.append(row);
    return weekdays.map(() => {
      const cell = el('div', 'kit95-date-picker__cell');
      cell.role = 'gridcell';
      row.append(cell);
      return cell;
    });
  }

  function createDay(cell: HTMLDivElement) {
    const node = el('button', 'kit95-date-picker__day');
    node.type = 'button';
    node.append(el('span'));
    cell.append(node);
    return node;
  }

  function renderMonth() {
    const label = months[date.month - 1]?.label;
    grid.setAttribute('aria-label', label + ' ' + date.year);
    getDatePickerWeeks(date).forEach((week, index) => {
      const cells = (weeks[index] ??= createWeek());
      week.forEach((day, column) => {
        const cell = cells[column];
        if (!cell) return;
        attribute(cell, 'aria-selected', day === date.day);
        if (day === null) {
          cell.firstChild?.remove();
          return;
        }
        const button =
          (cell.firstElementChild as HTMLButtonElement | null) ??
          createDay(cell);
        const value = String(day);
        if (button.getAttribute('data-day') !== value) {
          button.setAttribute('data-day', value);
          const text = button.firstChild;
          if (text) text.textContent = value;
        }
        attribute(button, 'tabindex', day === date.day ? 0 : -1);
        button.setAttribute(
          'aria-label',
          weekdays[column] + ', ' + label + ' ' + day + ', ' + date.year
        );
        if (day === date.day) selected = button;
      });
    });
  }

  function choose(next: DatePickerDate, focus = false) {
    const changed = next.month !== date.month || next.year !== date.year;
    date = next;
    if (changed) {
      month.update(date.month);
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

  function enabledDay(event: Event) {
    return (event.target as Element).closest<HTMLButtonElement>(
      'button[data-day]:not(:disabled)'
    );
  }
  grid.onclick = event => {
    const day = enabledDay(event)?.dataset['day'];
    if (day) choose({ ...date, day: Number(day) }, true);
  };
  grid.onkeydown = event => {
    if (
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      isComposing(event) ||
      event.defaultPrevented ||
      !enabledDay(event)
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
  accept.onclick = () => {
    if (!accept.matches(':disabled'))
      current.onAccept?.(formatDatePickerDate(date));
  };
  cancel.onclick = event => {
    if (!cancel.matches(':disabled')) current.onCancel?.(event);
  };

  function update(next: DatePickerOptions) {
    if (destroyed) return;
    const version = ++revision;
    const change = next.date !== current.date;
    current = next;
    frame(root, 'kit95-window kit95-date-picker', next);
    root.dataset['shadow'] = String(next.shadow ?? true);
    if (next.dir) root.dir = next.dir;
    else root.removeAttribute('dir');
    cancel.disabled = !next.onCancel;
    accept.disabled = !next.onAccept;
    if (change) choose(initialDate(next.date), grid.matches(':focus-within'));
    if (version === revision) bind(next.ref, root);
  }
  renderMonth();
  if ('hydrate' in options && options.hydrate) {
    // Apply both edits together so a leap day uses the edited year.
    const previous = host.firstElementChild;
    const yearField =
      previous?.querySelector<HTMLInputElement>('input[type=number]');
    if (
      previous?.classList.contains('kit95-date-picker') &&
      previous
        .querySelector('[data-day][tabindex="0"]')
        ?.getAttribute('aria-label') === selected?.getAttribute('aria-label') &&
      yearField
    ) {
      const field = previous.querySelector<HTMLSelectElement>('select');
      const month = field ? Number(field.value) : date.month;
      const editing =
        yearField.matches(':focus') &&
        yearField.value !== yearField.defaultValue;
      const year =
        (editing && month === date.month) ||
        !yearField.validity.valid ||
        !yearField.value
          ? date.year
          : yearField.valueAsNumber;
      choose(changeDatePickerMonth(date, year, month));
      if (editing) {
        const input =
          fields.querySelector<HTMLInputElement>('input[type=number]');
        if (input) input.value = yearField.value;
      }
    }
  }
  view.append(grid);
  update(options);
  return {
    update,
    destroy() {
      if (destroyed) return;
      destroyed = true;
      revision++;
      bind();
      month.destroy();
      year.destroy();
      grid.onclick = grid.onkeydown = cancel.onclick = accept.onclick = null;
      root.remove();
    }
  };
}
