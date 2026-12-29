import { mountAnchor } from './Anchor/dom';
import { mountButton } from './Button/dom';
import { mountColorInput } from './ColorInput/dom';
import {
  mountDatePicker,
  mountDatePickerWithNativeMonth
} from './DatePicker/dom';
import { mountFrame } from './Frame/dom';
import { hydrateControl } from './hydrate';
import { mountNumberInput } from './NumberInput/dom';
import { mountRadio } from './Radio/dom';
import { mountSelectNative } from './Select/dom';
import { renderControl } from './server';
import { mountSlider } from './Slider/dom';
import { mountTable } from './Table/dom';
import { mountTabs } from './Tabs/dom';
import { mountTextInput } from './TextInput/dom';
import { mountTokenField } from './TokenField/dom';

function setup() {
  const form = document.body.appendChild(document.createElement('form'));
  onTestFinished(() => form.remove());
  return form;
}

it('escapes labels and attributes and leaves handlers out of HTML', () => {
  const text = '<b>" & </b>';
  const host = setup();
  const onClick = vi.fn();
  const options = {
    href: '#print?a=1&b=2',
    title: text,
    children: text,
    onClick
  };
  host.innerHTML = renderControl(document, mountAnchor, options);
  const link = host.querySelector('a');
  expect(link).toHaveTextContent(text);
  expect(link).toHaveAttribute('title', text);
  expect(link).toHaveAttribute('href', options.href);
  expect(link).not.toHaveAttribute('onclick');
  expect(host.querySelector('b')).toBeNull();
  const control = hydrateControl(host, mountAnchor, options);
  link?.dispatchEvent(new MouseEvent('click'));
  expect(onClick).toHaveBeenCalledOnce();
  control.destroy();
  link?.dispatchEvent(new MouseEvent('click'));
  expect(onClick).toHaveBeenCalledOnce();
});

it('checks URLs and rejects executable content, even inside supplied children', () => {
  const link = '   java\nscript:alert(1)';
  expect(() =>
    renderControl(document, mountButton, { formAction: link })
  ).toThrow(/URL/);
  expect(() => renderControl(document, mountAnchor, { href: link })).toThrow(
    /URL/
  );
  expect(() =>
    renderControl(document, mountFrame, { as: 'script', children: 'alert(1)' })
  ).toThrow(/element/);
  const image = document.createElement('img');
  image.setAttribute('onerror', 'alert(1)');
  const ref = vi.fn();
  expect(() =>
    renderControl(document, mountFrame, { children: image, ref })
  ).toThrow(/attribute/);
  expect(ref).toHaveBeenLastCalledWith(null);
  expect(() =>
    renderControl(document, mountFrame, {
      children: document.createComment('--><script>')
    })
  ).toThrow(/text/);
});

it('preserves a leading newline, a backward selection and the native reset default', () => {
  const host = setup();
  const options = {
    name: 'notes',
    multiline: true,
    defaultValue: '\n</textarea><img src="bad">'
  };
  host.innerHTML = renderControl(document, mountTextInput, options);
  expect(host.querySelector('img')).toBeNull();
  expect(new FormData(host).get('notes')).toBe(options.defaultValue);
  const input = host.querySelector('textarea');
  if (!input) throw new Error('Missing textarea.');
  input.value = 'Draft';
  input.focus();
  input.setSelectionRange(1, 4, 'backward');
  const control = hydrateControl(host, mountTextInput, options);
  control.update({ ...options, rows: 4 });
  expect(host.querySelector('textarea')).toBe(input);
  expect(input).toHaveFocus();
  expect(input.selectionStart).toBe(1);
  expect(input.selectionEnd).toBe(4);
  expect(input.selectionDirection).toBe('backward');
  expect(new FormData(host).get('notes')).toBe('Draft');
  control.destroy();
  expect(input).toHaveValue('Draft');
  const again = hydrateControl(host, mountTextInput, {
    ...options,
    value: 'App'
  });
  expect(input).toHaveValue('App');
  again.destroy();
  host.reset();
  expect(input).toHaveValue(options.defaultValue);
});

it('keeps the submitted native picker values until the form resets', () => {
  const form = setup();
  const number = { name: 'copies', defaultValue: 3 };
  const color = { name: 'ink', defaultValue: '#112233' };
  const range = { name: 'size', defaultValue: 25 };
  const paper = {
    name: 'paper',
    defaultValue: 'a',
    options: [{ value: 'a' }, { value: 'b' }]
  };
  function add(html: string) {
    const host = form.appendChild(document.createElement('div'));
    host.innerHTML = html;
    return host;
  }
  const copies = add(renderControl(document, mountNumberInput, number));
  const ink = add(renderControl(document, mountColorInput, color));
  const size = add(renderControl(document, mountSlider, range));
  const sheets = add(renderControl(document, mountSelectNative, paper));
  const fields = [
    ...form.querySelectorAll<HTMLInputElement | HTMLSelectElement>(
      'input,select'
    )
  ];
  expect(form.querySelectorAll('[data-kit95-native-preview]')).toHaveLength(2);
  expect(copies.querySelectorAll('button:disabled')).toHaveLength(2);
  const values = () => [...new FormData(form).values()];
  const initial = ['3', '#112233', '25', 'a'];
  expect(values()).toEqual(initial);
  const edits = ['7', '#ff0022', '45', 'b'];
  for (const [index, field] of fields.entries())
    field.value = edits[index] ?? '';
  const controls = [
    hydrateControl(copies, mountNumberInput, number),
    hydrateControl(ink, mountColorInput, color),
    hydrateControl(size, mountSlider, range),
    hydrateControl(sheets, mountSelectNative, paper)
  ];
  expect(values()).toEqual(edits);
  expect(fields.every(field => field.isConnected)).toBe(true);
  expect(form.querySelector('[data-kit95-native-preview]')).toBeNull();
  expect(copies.querySelectorAll('button:disabled')).toHaveLength(0);
  form.reset();
  expect(values()).toEqual(initial);
  controls.forEach(binding => binding.destroy());
  expect(form.querySelectorAll('[data-kit95-native-preview]')).toHaveLength(2);
  expect(copies.querySelectorAll('button:disabled')).toHaveLength(2);
});

it('attaches once, transfers tab focus and returns the original markup on destroy', () => {
  const host = setup();
  const options = {
    ariaLabel: 'Printer',
    items: [
      { value: 'a', label: 'Paper', panel: 'Letter' },
      { value: 'b', label: 'Quality', panel: 'Fine' }
    ]
  };
  host.innerHTML = renderControl(document, mountTabs, options);
  const root = host.firstElementChild;
  host.querySelector('button')?.focus();
  const control = hydrateControl(host, mountTabs, options);
  expect(host.querySelector('button')).toHaveFocus();
  expect(host.querySelectorAll('[role=tab]')).toHaveLength(2);
  expect(() => hydrateControl(host, mountTabs, options)).toThrow(/dedicated/);
  host.querySelectorAll('button')[1]?.click();
  expect(host.querySelector('[role=tabpanel]:not([hidden])')).toHaveTextContent(
    'Fine'
  );
  control.destroy();
  control.destroy();
  expect(host.firstElementChild).toBe(root);
  expect(host.querySelector('[role=tabpanel]:not([hidden])')).toHaveTextContent(
    'Letter'
  );
});

it('does not send focus to a different tab when the client reorders the items', () => {
  const host = setup();
  const options = {
    ariaLabel: 'Printer',
    items: [
      { value: 'a', label: 'Paper', panel: 'Letter' },
      { value: 'b', label: 'Quality', panel: 'Fine' }
    ]
  };
  host.innerHTML = renderControl(document, mountTabs, options);
  host.querySelector('button')?.focus();
  const control = hydrateControl(host, mountTabs, {
    ...options,
    items: options.items.toReversed()
  });
  expect(host.querySelector('button')).not.toHaveFocus();
  control.destroy();
});

it('can try again after a failing mount and preserves framework boundary comments', () => {
  const host = setup();
  const start = document.createComment('start');
  const end = document.createComment('end');
  host.innerHTML = renderControl(document, mountFrame, {
    children: 'Original'
  });
  host.prepend(start);
  host.append(end);
  const root = host.firstElementChild;
  expect(() =>
    hydrateControl(
      host,
      (element: HTMLElement, _: object) => {
        element.append(document.createElement('span'));
        throw new Error('Stopped');
      },
      {}
    )
  ).toThrow('Stopped');
  expect(host.childElementCount).toBe(1);
  const control = hydrateControl(host, mountFrame, { children: 'Current' });
  expect(host.firstChild).toBe(start);
  expect(host.lastChild).toBe(end);
  expect(host).toHaveTextContent('Current');
  control.destroy();
  expect(host.firstChild).toBe(start);
  expect(host.lastChild).toBe(end);
  expect(host.firstElementChild).toBe(root);
});

it('restores a backward selection when the app accepts a TokenField draft', () => {
  const host = setup();
  const options = {
    query: '',
    suggestions: [],
    value: [],
    onQueryChange: vi.fn(),
    onChange: vi.fn()
  };
  host.innerHTML = renderControl(document, mountTokenField, options);
  const old = host.querySelector('input');
  if (!old) throw new Error('Missing TokenField query.');
  old.value = 'Draft';
  old.focus();
  old.setSelectionRange(1, 4, 'backward');
  const control = hydrateControl(host, mountTokenField, {
    ...options,
    query: old.value
  });
  const input = host.querySelector('input');
  expect(input).toHaveFocus();
  expect(input).toHaveValue('Draft');
  expect(input?.selectionStart).toBe(1);
  expect(input?.selectionEnd).toBe(4);
  expect(input?.selectionDirection).toBe('backward');
  expect(options.onQueryChange).not.toHaveBeenCalled();
  control.destroy();
});

it.each([true, false])(
  'keeps an early year edit with focus set to %s',
  focused => {
    const host = setup();
    const options = { date: '2024-02-29', onAccept: vi.fn() };
    host.innerHTML = renderControl(document, mountDatePicker, options);
    const old = host.querySelector<HTMLInputElement>('input[type=number]');
    if (!old) throw new Error('Missing calendar year.');
    old.value = '2025';
    if (focused) old.focus();
    const control = hydrateControl(host, mountDatePicker, options);
    const input = host.querySelector<HTMLInputElement>('input[type=number]');
    expect(input).toHaveValue(2025);
    const grid = host.querySelector('[role=grid]');
    expect(input?.matches(':focus')).toBe(focused);
    expect(grid).toHaveAccessibleName(
      focused ? 'February 2024' : 'February 2025'
    );
    input?.blur();
    expect(grid).toHaveAccessibleName('February 2025');
    control.update(options);
    host
      .querySelector<HTMLButtonElement>(
        '.kit95-toolbar:last-child button:last-child'
      )
      ?.click();
    expect(options.onAccept).toHaveBeenCalledWith('2025-02-28');
    control.destroy();
  }
);

it.each(['', '0', '2000.5', '10000'])(
  'rejects a pending year of "%s" when the user leaves the field',
  draft => {
    const host = setup();
    const options = { date: '2024-02-29' };
    host.innerHTML = renderControl(document, mountDatePicker, options);
    const old = host.querySelector<HTMLInputElement>('input[type=number]');
    if (!old) throw new Error('Missing calendar year.');
    old.value = draft;
    old.focus();
    const control = hydrateControl(host, mountDatePicker, options);
    const year = host.querySelector<HTMLInputElement>('input[type=number]');
    expect(year?.value).toBe(draft);
    year?.blur();
    expect(year).toHaveValue(2024);
    expect(host.querySelector('[role=grid]')).toHaveAccessibleName(
      'February 2024'
    );
    control.destroy();
  }
);

it.each([false, true])(
  're-enables a server radio with explicit readOnly set to %s',
  readOnly => {
    const host = setup();
    const options = { disabled: true, ...(readOnly && { readOnly }) };
    host.innerHTML = renderControl(document, mountRadio, options);
    const control = hydrateControl(host, mountRadio, options);
    const onChange = vi.fn();
    control.update({ disabled: false, onChange });
    const input = host.querySelector('input');
    expect(input?.readOnly).toBe(readOnly);
    input?.click();
    expect(onChange).toHaveBeenCalledTimes(readOnly ? 0 : 1);
    control.destroy();
  }
);

it('keeps edited field hosts across nested Tabs, panel reordering and teardown', () => {
  const form = setup();
  const notes = { name: 'notes', defaultValue: 'Saved' };
  const slot = document.createElement('div');
  slot.dataset['kit95Slot'] = 'notes';
  slot.innerHTML = renderControl(document, mountTextInput, notes);
  const items = (panel: HTMLElement) => [
    { value: 'paper', label: 'Paper', panel: 'A4' },
    { value: 'notes', label: 'Notes', panel }
  ];
  const options = { ariaLabel: 'Settings', value: 'notes', items: items(slot) };
  form.innerHTML = renderControl(document, mountTabs, options);
  const original = form.innerHTML;
  const live = form.querySelector<HTMLElement>('[data-kit95-slot]');
  const input = live?.querySelector('input');
  if (!live || !input) throw new Error('Missing notes');
  input.value = 'Early draft';
  input.focus();
  input.setSelectionRange(1, 5, 'backward');
  const field = hydrateControl(live, mountTextInput, notes);
  const reordered = { ...options, items: items(live).reverse() };
  const check = () => {
    expect(form.querySelector('input')).toBe(input);
    expect(input).toHaveFocus();
    expect([
      input.selectionStart,
      input.selectionEnd,
      input.selectionDirection
    ]).toEqual([1, 5, 'backward']);
    expect(new FormData(form).getAll('notes')).toEqual(['Early draft']);
  };
  const tabs = hydrateControl(form, mountTabs, reordered);
  check();
  tabs.update({ ...options, items: items(live) });
  check();
  tabs.destroy();
  check();
  field.destroy();
  expect(form.innerHTML).toBe(original);
  form.reset();
  expect(input).toHaveValue('Saved');
});

it('puts adjacent slots back when a parent fails to mount', () => {
  const host = setup();
  host.innerHTML =
    '<div><div data-kit95-slot="a">One</div><div data-kit95-slot="b">Two</div>End</div>';
  const before = host.innerHTML;
  const slots = [...host.querySelectorAll('[data-kit95-slot]')];
  expect(() =>
    hydrateControl(
      host,
      (target: HTMLElement, _: object) => {
        target.appendChild(document.createElement('div')).append(...slots);
        throw new Error('Failed');
      },
      {}
    )
  ).toThrow('Failed');
  expect(host.innerHTML).toBe(before);
  expect([...host.querySelectorAll('[data-kit95-slot]')]).toEqual(slots);
});

it('keeps a controlled native select in a table cell through sort, rejection and reset', () => {
  const form = setup();
  const slot = document.createElement('div');
  slot.dataset['kit95Slot'] = 'size';
  const options = {
    name: 'size',
    value: 'a4',
    options: [{ value: 'a4' }, { value: 'letter' }]
  };
  slot.innerHTML = renderControl(document, mountSelectNative, options);
  const data = (size: HTMLElement) => ({
    columns: [{ key: 'size', label: 'Size' }],
    rows: [{ size }, { size: 'Other' }]
  });
  form.innerHTML = renderControl(document, mountTable, data(slot));
  const live = form.querySelector<HTMLElement>('[data-kit95-slot]');
  const select = live?.querySelector('select');
  if (!live || !select) throw new Error('Missing size');
  select.value = 'letter';
  const table = hydrateControl(form, mountTable, data(live));
  const choice = hydrateControl(live, mountSelectNative, options);
  const read = () => new FormData(form).getAll('size');
  expect(read()).toEqual(['a4']);
  select.focus();
  table.update({ ...data(live), rows: data(live).rows.toReversed() });
  expect(select).toHaveFocus();
  select.value = 'letter';
  select.dispatchEvent(new Event('change'));
  expect(read()).toEqual(['a4']);
  choice.update({ ...options, value: 'letter' });
  form.reset();
  expect(read()).toEqual(['letter']);
  choice.destroy();
  table.destroy();
  expect(form.querySelector('select')).toBe(select);
  expect(read()).toEqual(['letter']);
  form.reset();
  expect(read()).toEqual(['a4']);
});

it.each(['month', 'year'])(
  'keeps both early edits with focus on the %s',
  focused => {
    const host = setup();
    const options = { date: '2023-01-31', onAccept: vi.fn() };
    const mount = mountDatePickerWithNativeMonth;
    host.innerHTML = renderControl(document, mount, options);
    const old = host.firstElementChild;
    const month = host.querySelector('select');
    const year = host.querySelector<HTMLInputElement>('input[type=number]');
    if (!month || !year) throw new Error('Missing calendar fields.');
    month.value = '2';
    year.value = '2024';
    (focused === 'month' ? month : year).focus();
    const control = hydrateControl(host, mount, options);
    expect(
      host.querySelector(focused === 'month' ? 'select' : 'input[type=number]')
    ).toHaveFocus();
    expect(host.querySelector('[role=grid]')).toHaveAccessibleName(
      'February 2024'
    );
    host
      .querySelector<HTMLButtonElement>(
        '.kit95-toolbar:last-child button:last-child'
      )
      ?.click();
    expect(options.onAccept).toHaveBeenCalledWith('2024-02-29');
    control.destroy();
    expect(host.firstElementChild).toBe(old);
  }
);
