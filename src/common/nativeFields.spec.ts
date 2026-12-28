import { afterEach, describe, expect, it, vi } from 'vitest';

import { mountAnchor } from '../Anchor/dom';
import { mountButton } from '../Button/dom';
import { mountCheckbox } from '../Checkbox/dom';
import { mountRadio } from '../Radio/dom';
import { mountTextInput } from '../TextInput/dom';

function formHost() {
  const form = document.createElement('form');
  document.body.append(form);
  return form;
}

afterEach(() => document.body.replaceChildren());

describe('native field mounts', () => {
  it('updates links, preserves a supplied child, and releases handlers', () => {
    const host = formHost();
    const onClick = vi.fn();
    const child = document.createElement('span');
    const control = mountAnchor(host, {
      href: '#docs',
      children: child,
      onClick,
      underline: false
    });
    const anchor = host.querySelector('a');
    expect(anchor).toHaveClass('kit95-anchor');
    expect(anchor).toHaveAttribute('data-underline', 'false');
    expect(anchor?.firstChild).toBe(child);
    control.update({ children: 'Help', onClick });
    expect(anchor).not.toHaveAttribute('href');
    expect(anchor).not.toHaveAttribute('data-underline');
    anchor?.click();
    control.destroy();
    anchor?.click();
    expect(onClick).toHaveBeenCalledOnce();
    expect(host).toBeEmptyDOMElement();
  });

  it('handles button defaults, polymorphic disabled links and teardown', () => {
    const host = formHost();
    const onClick = vi.fn();
    const control = mountButton(host, {
      active: true,
      variant: 'raised',
      children: 'Save',
      onClick
    });
    const button = host.querySelector('button');
    expect(button).toHaveAttribute('type', 'button');
    expect(button).toHaveAttribute('data-active', '');
    button?.click();
    control.update({ as: 'a', href: '#docs', onClick, disabled: true });
    const link = host.querySelector('a');
    expect(link).toHaveAttribute('aria-disabled', 'true');
    expect(link).not.toHaveAttribute('href');
    link?.click();
    button?.click();
    expect(onClick).toHaveBeenCalledOnce();
    control.destroy();
    control.update({ children: 'Ignored' });
    expect(host).toBeEmptyDOMElement();
  });

  it('preserves the live text and selection and resets to the latest default', () => {
    const host = formHost();
    const onInput = vi.fn();
    const onChange = vi.fn();
    const options = { defaultValue: 'First', name: 'note', onInput, onChange };
    const control = mountTextInput(host, options);
    const input = host.querySelector('input');
    if (!input) throw new Error('Missing input');
    input.focus();
    input.value = 'Draft';
    input.setSelectionRange(1, 3);
    input.dispatchEvent(new Event('input'));
    control.update({
      ...options,
      defaultValue: 'Second',
      variant: 'flat',
      ariaLabel: 'Note'
    });
    expect(input.selectionStart).toBe(1);
    expect(input.selectionEnd).toBe(3);
    expect(input).toHaveAccessibleName('Note');
    expect(input).toHaveFocus();
    expect(input.parentElement).not.toHaveClass('kit95-scrollview');
    expect(onInput).toHaveBeenCalledWith('Draft', expect.any(Event));
    control.update({ ...options, multiline: true, rows: 3 });
    const area = host.querySelector('textarea');
    expect(area).toHaveFocus();
    expect(area).toHaveValue('Draft');
    expect(area).toHaveAttribute('rows', '3');
    input.dispatchEvent(new Event('change'));
    area?.dispatchEvent(new Event('change'));
    expect(onChange).toHaveBeenCalledOnce();
    host.reset();
    expect(new FormData(host).get('note')).toBe('First');
    control.destroy();
    area?.dispatchEvent(new Event('input'));
    expect(onInput).toHaveBeenCalledOnce();
  });

  it('restores a declined controlled text edit and suppresses disabled callbacks', () => {
    const host = formHost();
    const onChange = vi.fn();
    const control = mountTextInput(host, { value: 'Saved', onChange });
    const input = host.querySelector('input');
    if (!input) throw new Error('Missing input');
    input.value = 'Draft';
    input.dispatchEvent(new Event('change'));
    expect(input).toHaveValue('Saved');
    control.update({ disabled: true, onChange });
    input.dispatchEvent(new Event('change'));
    expect(onChange).toHaveBeenCalledOnce();
    control.destroy();
  });

  it('keeps mixed state, read-only behavior, and form resets in sync', async () => {
    const host = formHost();
    const onChange = vi.fn();
    const options = {
      name: 'accept',
      value: 'yes',
      label: 0,
      onChange,
      defaultChecked: true
    };
    const control = mountCheckbox(host, { ...options, indeterminate: true });
    const input = host.querySelector('input');
    expect(input).toHaveAccessibleName('0');
    expect(input).toBePartiallyChecked();
    input?.click();
    expect(input?.indeterminate).toBe(true);
    expect(onChange).toHaveBeenCalledWith(false, expect.any(Event));
    control.update({ ...options, readOnly: true });
    input?.click();
    expect(input).not.toBeChecked();
    expect(onChange).toHaveBeenCalledOnce();
    host.reset();
    expect(new FormData(host).get('accept')).toBe('yes');
    await Promise.resolve();
    expect(host.querySelector('.kit95-checkbox__checkmark')).toBeTruthy();
    control.update({ ...options, checked: false });
    input?.click();
    expect(input).not.toBeChecked();
    control.destroy();
    input?.dispatchEvent(new Event('change'));
    expect(onChange).toHaveBeenCalledTimes(2);
  });

  it('leaves uncontrolled radio selection to the native group', () => {
    const host = formHost();
    const options = { name: 'mode', value: false, defaultChecked: true };
    const first = mountRadio(host, options);
    const second = mountRadio(host, { name: 'mode', value: true });
    const [a, b] = host.querySelectorAll('input');
    expect(a).toBeChecked();
    b?.click();
    first.update({ ...options, label: 'Off' });
    expect(b).toBeChecked();
    expect(new FormData(host).get('mode')).toBe('true');
    host.reset();
    expect(new FormData(host).get('mode')).toBe('false');
    first.destroy();
    second.destroy();
    expect(host).toBeEmptyDOMElement();
  });
});
