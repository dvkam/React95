import { fireEvent, within } from '@testing-library/react';

import { renderNumberInput, renderTextInput } from '../fields/server';
import { mountNumberInput } from '../NumberInput/dom';
import { mountRadio } from '../Radio/dom';
import { mountTextInput } from '../TextInput/dom';

// A second bundle evaluates its own copy of every Kit95 module.
vi.resetModules();
const text = await import('../TextInput/dom');
const number = await import('../NumberInput/dom');

it('keeps callbacks on the first field when a second bundle hydrates the host', () => {
  expect(text.mountTextInput).not.toBe(mountTextInput);
  const host = document.createElement('form');
  host.innerHTML = renderTextInput({ name: 'title', defaultValue: 'Saved' });
  const ui = within(host);
  const field = ui.getByRole('textbox');
  const original = vi.fn();
  field.oninput = original;
  const onInput = vi.fn();
  const first = mountTextInput(host, { hydrate: true, onInput });
  const secondInput = vi.fn();
  const second = text.mountTextInput(host, {
    hydrate: true,
    onInput: secondInput
  });
  expect(ui.getAllByRole('textbox')).toHaveLength(2);
  fireEvent.input(field);
  expect(onInput).toHaveBeenCalledOnce();
  expect(secondInput).not.toHaveBeenCalled();
  first.destroy();
  fireEvent.input(field);
  second.destroy();
  fireEvent.input(field);
  expect(original).toHaveBeenCalledTimes(2);
  expect(onInput).toHaveBeenCalledOnce();
  const again = text.mountTextInput(host, { hydrate: true });
  expect(ui.getByRole('textbox')).toBe(field);
  again.destroy();
});

it('allows a second bundle to hydrate a clone of a live field', () => {
  const host = document.createElement('div');
  const first = mountTextInput(host);
  const clone = host.cloneNode(true) as HTMLElement;
  const field = within(clone).getByRole('textbox');
  const second = text.mountTextInput(clone, { hydrate: true });
  expect(within(clone).getByRole('textbox')).toBe(field);
  second.destroy();
  first.destroy();
});

it('keeps a number field under one owner when its root changes', () => {
  expect(number.mountNumberInput).not.toBe(mountNumberInput);
  const host = document.createElement('div');
  host.innerHTML = renderNumberInput({ defaultValue: 1 });
  const ui = within(host);
  const field = ui.getByRole('spinbutton');
  const increment = ui.getByRole('button', { name: 'Increment' });
  const first = mountNumberInput(host, { hydrate: true });
  first.update({ as: 'section' });
  const second = number.mountNumberInput(host, {
    hydrate: true,
    as: 'section'
  });
  expect(ui.getAllByRole('spinbutton')).toHaveLength(2);
  increment.click();
  expect(field).toHaveValue(2);
  second.destroy();
  first.destroy();
  const again = number.mountNumberInput(host, { hydrate: true });
  expect(ui.getByRole('spinbutton')).toBe(field);
  again.destroy();
});

it('keeps local ownership when the root cannot accept new properties', () => {
  const host = document.createElement('div');
  host.innerHTML = renderTextInput({});
  const ui = within(host);
  const field = ui.getByRole('textbox');
  // Access classList before jsdom loses the ability to cache it.
  expect(field.parentElement?.classList).toContain('kit95-text-input');
  Object.preventExtensions(field.parentElement);
  const first = mountTextInput(host, { hydrate: true });
  const second = mountTextInput(host, { hydrate: true });
  expect(ui.getAllByRole('textbox')).toHaveLength(2);
  first.destroy();
  second.destroy();
  const again = mountTextInput(host, { hydrate: true });
  expect(ui.getByRole('textbox')).toBe(field);
  again.destroy();
});

it('releases a claim when the host freezes a live root', () => {
  const host = document.createElement('div');
  host.innerHTML = renderTextInput({});
  const ui = within(host);
  const field = ui.getByRole('textbox');
  const first = mountTextInput(host, { hydrate: true });
  Object.freeze(field.parentElement);
  first.destroy();
  const next = text.mountTextInput(host, { hydrate: true });
  expect(ui.getByRole('textbox')).toBe(field);
  const third = mountTextInput(host, { hydrate: true });
  expect(ui.getAllByRole('textbox')).toHaveLength(2);
  third.destroy();
  next.destroy();
});

it('restores a controlled radio from a separate bundle after a declined change', async () => {
  const other = await import('../Radio/dom');
  expect(other.mountRadio).not.toBe(mountRadio);
  const form = document.body.appendChild(document.createElement('form'));
  onTestFinished(() => form.remove());
  const name = 'mode';
  const first = mountRadio(form, { name, value: 'draft', checked: true });
  const second = other.mountRadio(form, {
    name,
    value: 'final',
    checked: false
  });
  const [a, b] = form.querySelectorAll('input');
  b?.click();
  expect(new FormData(form).getAll(name)).toEqual(['draft']);
  expect(a).toBeChecked();
  first.update({ name, value: 'draft', checked: false });
  b?.click();
  expect(new FormData(form).has(name)).toBe(false);
  first.destroy();
  second.destroy();
});
