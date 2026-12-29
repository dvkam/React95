import { act, fireEvent, render, within } from '@testing-library/react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';

import { renderSelectNative } from '../fields/server';
import { mountSelectNative } from './dom';
import { SelectNative, type SelectNativeOption } from './SelectStandalone';

const letter = { value: 'letter', label: 'Letter' };
const a4 = { value: 'a4', label: 'A4' };
const a4Copy = { value: 'a4', label: 'A4 copy' };
const a5 = { value: 'a5', label: 'A5' };
const sizes = [letter, { label: 'ISO', options: [a4, null, a4Copy, a5] }];
const paper = {
  multiple: true,
  name: 'paper',
  size: 4,
  required: true,
  options: sizes,
  defaultValue: ['a5', 'letter']
} as const;

function setup() {
  const form = document.body.appendChild(document.createElement('form'));
  const host = form.appendChild(document.createElement('div'));
  onTestFinished(() => form.remove());
  return {
    form,
    host,
    read: () => new FormData(form).getAll('paper'),
    ui: within(form)
  };
}

function select(field: HTMLSelectElement, ...indices: number[]) {
  let index = 0;
  for (const option of field.options)
    option.selected = indices.includes(index++);
  fireEvent.input(field);
  fireEvent.change(field);
}

type Selection = {
  options?: typeof sizes;
  defaultValue?: readonly string[];
  value?: readonly string[];
  disabled?: boolean;
  readOnly?: boolean;
};

function mount(renderer: 'React' | 'DOM', overrides: Selection = {}) {
  const { host, form, read, ui } = setup();
  const events: string[] = [];
  const onChange = vi.fn((options: SelectNativeOption[]) => {
    events.push('change ' + options.map(option => option.value).join(','));
  });
  const props = { ...paper, ...overrides, onChange };
  function react(next: Selection) {
    return (
      <SelectNative
        {...props}
        {...next}
        onInput={event => {
          const values = Array.from(
            event.currentTarget.selectedOptions,
            row => row.value
          );
          events.push('input ' + values.join(','));
        }}
      />
    );
  }
  function dom(next: Selection) {
    return {
      ...props,
      ...next,
      onInput(options: SelectNativeOption[]) {
        events.push('input ' + options.map(option => option.value).join(','));
      }
    };
  }
  let update: (next: Selection) => void;
  if (renderer === 'React') {
    const view = render(react({}), { container: host });
    update = next => view.rerender(react(next));
  } else {
    const control = mountSelectNative(host, dom({}));
    update = next => control.update(dom(next));
    onTestFinished(() => control.destroy());
  }
  return {
    events,
    field: ui.getByRole<HTMLSelectElement>('listbox'),
    form,
    onChange,
    read,
    update
  };
}

describe.each(['React', 'DOM'] as const)(
  '%s native multiple selection',
  renderer => {
    it('submits options in document order and reports a clear as an empty list', () => {
      const { field, events, form, onChange, read } = mount(renderer);
      expect(field.multiple).toBe(true);
      expect(field.size).toBe(4);
      expect(read()).toEqual(['letter', 'a5']);
      select(field, 3, 2);
      expect(onChange.mock.calls[0]?.[0]).toEqual([a4Copy, a5]);
      expect(read()).toEqual(['a4', 'a5']);
      select(field);
      expect(onChange.mock.calls[1]?.[0]).toEqual([]);
      expect(events).toEqual([
        'input a4,a5',
        'change a4,a5',
        'input ',
        'change '
      ]);
      expect(form.checkValidity()).toBe(false);
      expect(read()).toEqual([]);
      form.reset();
      expect(read()).toEqual(['letter', 'a5']);
      expect(onChange).toHaveBeenCalledTimes(2);
    });

    it('retains the edited duplicate when options move and resets all matching rows', () => {
      const { field, form, read, update } = mount(renderer);
      field.focus();
      select(field, 2);
      const chosen = field.selectedOptions.item(0);
      update({
        options: [{ label: 'ISO', options: [a5, a4, a4Copy] }, letter],
        defaultValue: ['a4', 'missing']
      });
      expect(field).toHaveFocus();
      expect(field.selectedOptions.item(0)).toBe(chosen);
      expect(field.selectedIndex).toBe(2);
      expect(read()).toEqual(['a4']);
      form.reset();
      expect(read()).toEqual(['a4', 'a4']);
    });

    it('retains the edited duplicate across group moves and renames', () => {
      const { field, form, read, update } = mount(renderer);
      select(field, 2);
      update({
        options: [letter, { label: 'Renamed', options: [a4, a4Copy, a5] }]
      });
      expect(field.selectedIndex).toBe(2);
      update({
        options: [a4, { label: 'Moved', options: [a4Copy] }, letter, a5]
      });
      expect(read()).toEqual(['a4']);
      expect(field.selectedIndex).toBe(1);
      expect(field.selectedOptions[0]?.textContent).toBe(a4Copy.label);
      form.reset();
      expect(read()).toEqual(['letter', 'a5']);
    });

    it('restores declined controlled choices and resets to the latest accepted list', () => {
      const { field, form, read, update, events } = mount(renderer, {
        value: ['a4']
      });
      select(field, 0, 3);
      expect(events).toEqual(['input letter,a5', 'change letter,a5']);
      expect(read()).toEqual(['a4', 'a4']);
      update({ value: [] });
      expect(read()).toEqual([]);
      update({ value: ['a5'] });
      form.reset();
      expect(read()).toEqual(['a5']);
    });

    it('blocks input and change after canceled and accepted resets', () => {
      const { field, form, update, read, events } = mount(renderer);
      select(field, 2);
      events.length = 0;
      update({ readOnly: true });
      form.addEventListener('reset', event => event.preventDefault(), {
        once: true
      });
      form.reset();
      select(field, 3);
      expect(field.selectedIndex).toBe(2);
      expect(read()).toEqual(['a4']);
      form.reset();
      select(field, 2);
      expect(read()).toEqual(['letter', 'a5']);
      update({ disabled: true });
      select(field, 2);
      expect(read()).toEqual([]);
      expect(events).toEqual([]);
      expect(Array.from(field.selectedOptions, option => option.value)).toEqual(
        ['letter', 'a5']
      );
    });
  }
);

it.each(['React', 'DOM'] as const)(
  'hydrates %s without replacing an edited list or resetting its selection',
  async renderer => {
    const { form, host, read, ui } = setup();
    const onChange = vi.fn();
    const view = <SelectNative {...paper} onChange={onChange} />;
    host.innerHTML =
      renderer === 'React' ? renderToString(view) : renderSelectNative(paper);
    const field = ui.getByRole<HTMLSelectElement>('listbox');
    const original = Array.from(field.options);
    expect(read()).toEqual(['letter', 'a5']);
    field.focus();
    select(field, 2);
    if (renderer === 'React') {
      const root = await act(() => hydrateRoot(host, view));
      onTestFinished(() => act(() => root.unmount()));
    } else {
      const control = mountSelectNative(host, {
        multiple: true,
        hydrate: true,
        onChange
      });
      onTestFinished(() => control.destroy());
    }
    expect(field).toHaveFocus();
    original.forEach((option, index) =>
      expect(field.options[index]).toBe(option)
    );
    expect(field.selectedIndex).toBe(2);
    expect(read()).toEqual(['a4']);
    form.reset();
    expect(read()).toEqual(['letter', 'a5']);
    expect(onChange).not.toHaveBeenCalled();
  }
);

it('restores the original groups and event handlers on teardown with the current draft', () => {
  const { form, host, read, ui } = setup();
  host.innerHTML = renderSelectNative(paper);
  const field = ui.getByRole<HTMLSelectElement>('listbox');
  const original = host.innerHTML;
  const input = vi.fn();
  field.oninput = input;
  const control = mountSelectNative(host, { multiple: true, hydrate: true });
  control.update({
    multiple: true,
    options: [{ label: 'All', options: [a4, a4Copy, a5, letter] }],
    defaultValue: ['a4']
  });
  select(field, 1, 3);
  control.destroy();
  expect(host.innerHTML).toBe(original);
  expect(read()).toEqual(['letter', 'a4']);
  expect(field.selectedOptions[1]?.textContent).toBe(a4Copy.label);
  form.reset();
  expect(read()).toEqual(['letter', 'a5']);
  fireEvent.input(field);
  expect(input).toHaveBeenCalledOnce();
});

it('accepts a controlled edit in an external form before reading the other fields', () => {
  const { host, form, read, ui } = setup();
  form.id = 'print';
  const after = form.appendChild(document.createElement('input'));
  after.name = 'paper';
  after.defaultValue = 'after';
  document.body.append(host);
  onTestFinished(() => host.remove());
  const props = { ...paper, form: form.id, value: ['a4'] };
  const control = mountSelectNative(host, {
    ...props,
    multiple: true,
    onChange(options) {
      control.update({ ...props, value: options.map(option => option.value) });
    }
  });
  const field = within(host).getByRole<HTMLSelectElement>('listbox');
  expect(ui.queryByRole('listbox')).toBeNull();
  select(field, 3, 0);
  expect(read()).toEqual(['after', 'letter', 'a5']);
  form.reset();
  expect(read()).toEqual(['after', 'letter', 'a5']);
  control.destroy();
  expect(read()).toEqual(['after']);
});

it('switches modes without replacing the select or keeping stale array callbacks', () => {
  const { host, form, read, ui } = setup();
  const control = mountSelectNative(host, paper);
  const field = ui.getByRole<HTMLSelectElement>('listbox');
  const seen: string[] = [];
  field.focus();
  control.update({
    name: paper.name,
    options: sizes,
    defaultValue: 'a5',
    onInput(option) {
      seen.push(option.value);
    },
    onChange(option) {
      seen.push(option.value);
    }
  });
  expect(ui.getByRole('combobox')).toBe(field);
  expect(field).toHaveFocus();
  expect(read()).toEqual(['a5']);
  select(field, 1);
  expect(seen).toEqual(['a4', 'a4']);
  form.reset();
  expect(read()).toEqual(['a5']);
  control.update({ ...paper, value: [] });
  expect(field).toHaveFocus();
  expect(read()).toEqual([]);
  control.destroy();
});
