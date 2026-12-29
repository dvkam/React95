import { fireEvent, within } from '@testing-library/react';

import { mountSelect, mountSelectNative, type SelectRef } from './dom';

const a = { value: 'a', label: 'Alpha' };
const b = { value: 'b', label: 'Beta' };
const second = { value: 'b', label: 'Second Beta' };

function setup() {
  const form = document.createElement('form');
  document.body.append(form);
  onTestFinished(() => form.remove());
  return { form, ui: within(form) };
}

describe('SelectNative adapters', () => {
  it('reuses moved options when inserting, trimming and clearing the list', () => {
    const { form, ui } = setup();
    const choices = Array.from({ length: 60 }, (_, i) => ({
      value: String(i)
    }));
    const control = mountSelectNative(form, { options: choices });
    const field = ui.getByRole<HTMLSelectElement>('combobox');
    const before = Array.from(field.options);
    field.focus();
    fireEvent.change(field, { target: { selectedIndex: 25 } });
    const reordered = choices.slice(10, 40).reverse();
    control.update({ options: [a, ...reordered, b], defaultValue: '33' });
    expect(field.options).toHaveLength(32);
    reordered.forEach((choice, index) => {
      expect(field.options[index + 1]).toBe(before[Number(choice.value)]);
    });
    expect(field.selectedOptions[0]).toBe(before[25]);
    expect(field).toHaveFocus();
    form.reset();
    expect(field.selectedOptions[0]).toBe(before[33]);
    control.update({ options: [] });
    expect(field.options).toHaveLength(0);
    expect(field.selectedIndex).toBe(-1);
    control.destroy();
  });

  it('keeps the edited duplicate across inserts and moves, then resets to the first match', () => {
    const { form, ui } = setup();
    const ref = { current: null as HTMLSelectElement | null };
    const onChange = vi.fn();
    const options = {
      ref,
      name: 'letter',
      options: [a, null, b, second],
      onChange
    };
    const control = mountSelectNative(form, options);
    const field = ui.getByRole<HTMLSelectElement>('combobox');
    expect(ref.current).toBe(field);
    expect(field).toHaveClass('kit95-select__native');
    expect(field.closest('.kit95-select')).toHaveAttribute('data-native');
    const chosen = field.options[2];
    field.focus();
    fireEvent.change(field, { target: { selectedIndex: 2 } });
    expect(onChange).toHaveBeenCalledWith(second, expect.any(Event));
    control.update({
      ...options,
      defaultValue: 'b',
      options: [b, a, { value: 'c' }, second]
    });
    expect(field).toHaveFocus();
    expect(field.selectedIndex).toBe(3);
    expect(field.selectedOptions[0]).toBe(chosen);
    expect(new FormData(form).get('letter')).toBe('b');
    form.reset();
    expect(field.selectedIndex).toBe(0);
    expect(onChange).toHaveBeenCalledOnce();
    control.destroy();
    expect(ref.current).toBeNull();
    fireEvent.change(field, { target: { selectedIndex: 1 } });
    expect(onChange).toHaveBeenCalledOnce();
  });

  it('honors validation, fieldset disabling and read-only state after a reset', () => {
    const { form } = setup();
    const group = form.appendChild(document.createElement('fieldset'));
    const onInvalid = vi.fn();
    const onChange = vi.fn();
    const options = {
      options: [{ value: '', label: 'Choose' }, a, b],
      required: true,
      name: 'letter',
      onInvalid,
      onChange
    };
    const control = mountSelectNative(group, options);
    const field = group.querySelector('select');
    if (!field) throw new Error('Missing select');
    expect(form.checkValidity()).toBe(false);
    expect(onInvalid).toHaveBeenCalledOnce();
    fireEvent.change(field, { target: { value: 'b' } });
    control.update({ ...options, defaultValue: 'a', readOnly: true });
    expect(field.value).toBe('b');
    form.addEventListener('reset', event => event.preventDefault(), {
      once: true
    });
    form.reset();
    fireEvent.change(field, { target: { value: '' } });
    expect(field.value).toBe('b');
    form.reset();
    fireEvent.change(field, { target: { value: 'b' } });
    expect(field.value).toBe('a');
    group.disabled = true;
    control.update(options);
    expect(new FormData(form).has('letter')).toBe(false);
    fireEvent.change(field, { target: { value: 'b' } });
    expect(onChange).toHaveBeenCalledOnce();
    control.destroy();
  });

  it('keeps the accepted controlled value and external form association', () => {
    const { form } = setup();
    form.id = 'external';
    const options = {
      options: [a, b],
      form: form.id,
      value: 'a',
      name: 'letter'
    };
    const control = mountSelectNative(document.body, options);
    const field = document.querySelector('select');
    if (!field) throw new Error('Missing select');
    fireEvent.change(field, { target: { value: 'b' } });
    expect(field.value).toBe('a');
    control.update({
      ...options,
      onChange(option) {
        control.update({ ...options, value: option.value });
      }
    });
    fireEvent.change(field, { target: { value: 'b' } });
    form.reset();
    expect(new FormData(form).get('letter')).toBe('b');
    control.destroy();
  });
});

describe('Select adapters', () => {
  it('links only visited combobox options and preserves caller IDs', () => {
    const { form, ui } = setup();
    const onChange = vi.fn();
    const options = {
      id: 'letters',
      name: 'letter',
      options: [a, { value: 'x', label: 'Blocked', disabled: true }, b],
      value: 'a',
      open: true,
      onChange
    };
    const control = mountSelect(form, options);
    onTestFinished(() => control.destroy());
    const menu = ui.getByRole('listbox');
    expect(menu.querySelectorAll('[id]')).toHaveLength(0);
    control.update({ ...options, role: 'combobox' });
    const trigger = ui.getByRole('combobox');
    expect(trigger.id).toBe('letters');
    const active = () =>
      document.getElementById(
        trigger.getAttribute('aria-activedescendant') ?? ''
      );
    const alpha = ui.getByRole('option', { name: 'Alpha' });
    const beta = ui.getByRole('option', { name: 'Beta' });
    const blocked = ui.getByRole('option', { name: 'Blocked' });
    expect(active()).toBe(alpha);
    expect(menu.querySelectorAll('[id]')).toHaveLength(1);
    beta.id = 'last-choice';
    fireEvent.keyDown(trigger, { key: 'ArrowDown' });
    expect(active()).toBe(beta);
    expect(beta.id).toBe('last-choice');
    expect(blocked).not.toHaveAttribute('id');
    fireEvent.keyDown(trigger, { key: 'Enter' });
    expect(onChange).toHaveBeenCalledOnce();
    expect(onChange.mock.calls[0]?.[0]).toBe(b);
    expect(new FormData(form).get('letter')).toBe('a');
    expect(alpha).toHaveAttribute('aria-selected', 'true');
    fireEvent.keyDown(trigger, { key: 'Home' });
    expect(active()).toBe(alpha);
  });

  it('updates one option without disturbing its neighbors or the focused combobox', () => {
    const { form, ui } = setup();
    const options = { options: [a, b], role: 'combobox', open: true };
    const control = mountSelect(form, options);
    const trigger = ui.getByRole('combobox');
    trigger.focus();
    fireEvent.keyDown(trigger, { key: 'End' });
    const beta = ui.getByRole('option', { name: 'Beta' });
    const watch = new MutationObserver(() => {});
    watch.observe(beta, {
      subtree: true,
      attributes: true,
      childList: true,
      characterData: true
    });
    control.update({
      ...options,
      options: [{ ...a, label: 'Revised' }, { ...b }]
    });
    expect(watch.takeRecords()).toHaveLength(0);
    watch.disconnect();
    expect(trigger).toHaveFocus();
    expect(trigger).toHaveAttribute('aria-activedescendant', beta.id);
    expect(ui.getByRole('option', { selected: true })).toHaveTextContent(
      'Revised'
    );
    control.destroy();
  });

  it('ignores composition on the trigger and the open menu', () => {
    const { form, ui } = setup();
    const control = mountSelect(form, { options: [a, b], name: 'letter' });
    const trigger = ui.getByRole('button');
    trigger.focus();
    expect(fireEvent.keyDown(trigger, { key: 'Enter', keyCode: 229 })).toBe(
      true
    );
    expect(
      fireEvent.keyDown(trigger, { key: 'ArrowDown', isComposing: true })
    ).toBe(true);
    expect(ui.queryByRole('listbox')).toBeNull();
    fireEvent.keyDown(trigger, { key: 'ArrowDown' });
    const menu = ui.getByRole('listbox');
    fireEvent.keyDown(menu, { key: 'End' });
    expect(fireEvent.keyDown(menu, { key: 'Enter', keyCode: 229 })).toBe(true);
    expect(menu).toBeVisible();
    expect(new FormData(form).get('letter')).toBe('a');
    control.destroy();
  });

  it('keeps the menu under host control and forwards focus and keyboard callbacks', () => {
    const { form, ui } = setup();
    const onOpen = vi.fn();
    const onClose = vi.fn();
    const onBlur = vi.fn();
    const onFocus = vi.fn();
    const onKeyDown = vi.fn();
    const options = {
      options: [a, null, b],
      name: 'letter',
      onOpen,
      onClose,
      onBlur,
      onFocus,
      onKeyDown,
      open: false
    };
    const control = mountSelect(form, options);
    const trigger = ui.getByRole('button');
    fireEvent.mouseDown(trigger);
    expect(onOpen).toHaveBeenCalledOnce();
    expect(onFocus).toHaveBeenCalledOnce();
    expect(ui.queryByRole('listbox')).toBeNull();
    control.update({ ...options, open: true });
    const menu = ui.getByRole('listbox');
    expect(trigger).toHaveAttribute('aria-owns', menu.id);
    expect(ui.getByRole('option', { selected: true })).toHaveFocus();
    expect(onBlur).not.toHaveBeenCalled();
    fireEvent.keyDown(menu, { key: 'End' });
    fireEvent.keyDown(menu, { key: 'Enter' });
    expect(onClose).toHaveBeenCalledOnce();
    expect(ui.getByRole('option', { selected: true })).toHaveTextContent(
      'Beta'
    );
    expect(new FormData(form).get('letter')).toBe('b');
    control.update(options);
    expect(trigger).toHaveFocus();
    expect(trigger).not.toHaveAttribute('aria-controls');
    fireEvent.keyDown(trigger, { key: 'ArrowDown' });
    expect(onKeyDown).toHaveBeenCalledOnce();
    expect(onOpen).toHaveBeenCalledTimes(2);
    trigger.blur();
    expect(onBlur).toHaveBeenCalledOnce();
    control.destroy();
  });

  it('routes attributes to the trigger and exposes focus and the submitted value through a single ref', () => {
    const { form, ui } = setup();
    const ref = { current: null as SelectRef | null };
    const options = {
      options: [a, b],
      ariaLabel: 'Letter',
      ref,
      name: 'letter',
      inputProps: { 'data-target': 'form' },
      className: 'letters',
      style: { width: 120 },
      tabIndex: 2
    };
    const control = mountSelect(form, options);
    const trigger = ui.getByRole('button');
    ref.current?.focus();
    expect(trigger).toHaveFocus();
    expect(trigger.tabIndex).toBe(2);
    expect(trigger.parentElement).toHaveClass('letters');
    expect(trigger.parentElement).toHaveStyle({ width: '120px' });
    expect(ref.current?.node).toHaveAttribute('data-target', 'form');
    fireEvent.keyDown(trigger, { key: 'b' });
    expect(ref.current?.value).toBe('b');
    control.update({ ...options, as: 'section', width: 150, inputProps: {} });
    const next = ui.getByRole('button', { name: 'Letter' });
    expect(next.localName).toBe('section');
    expect(next).toHaveFocus();
    expect(next.parentElement).toHaveStyle({ width: '150px' });
    expect(ref.current?.node).not.toHaveAttribute('data-target');
    form.reset();
    expect(ref.current?.value).toBe('a');
    control.destroy();
    expect(ref.current).toBeNull();
  });
});
