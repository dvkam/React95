import { createControlElements } from '../common/controlElements';
import { monthSelect, months, syncMonth } from './calendar';
import { mount, type DatePickerOptions, type MonthControl } from './domBase';

export type { DatePickerOptions } from './domBase';

// The twelve choices never change, so the browser can own the popup and typeahead.
const nativeMonth: MonthControl = (host, value, onChange) => {
  const { el } = createControlElements(host.ownerDocument);
  const root = el('div', 'kit95-select');
  root.dataset['native'] = '';
  root.dataset['variant'] = 'default';
  root.style.width = monthSelect.width + 'px';
  const arrow = el('div', 'kit95-button kit95-select__button');
  arrow.setAttribute('aria-hidden', 'true');
  arrow.dataset['size'] = 'md';
  arrow.dataset['variant'] = 'raised';
  arrow.append(el('span', 'kit95-select__icon'));
  const trigger = el('div', 'kit95-select__trigger');
  const select = el('select', 'kit95-select__native');
  select.setAttribute('aria-label', 'Month');
  for (const month of months) {
    const option = el('option', '', month.label);
    option.value = String(month.value);
    select.append(option);
  }
  syncMonth(select, value);
  select.onchange = () => onChange(Number(select.value));
  trigger.append(select, arrow);
  root.append(trigger);
  host.append(root);
  return {
    update(next) {
      syncMonth(select, next);
    },
    destroy() {
      select.onchange = null;
      root.remove();
    }
  };
};

export function mountDatePickerWithNativeMonth(
  host: HTMLElement,
  options: DatePickerOptions = {}
) {
  return mount(host, options, nativeMonth);
}
