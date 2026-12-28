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

  it('shares download and privacy settings between anchors and link buttons', () => {
    const host = formHost();
    const options = {
      as: 'a',
      href: '/notes',
      hrefLang: 'en',
      type: 'text/plain',
      download: 'notes.txt',
      referrerPolicy: 'no-referrer'
    } as const;
    const anchor = mountAnchor(host, options);
    const button = mountButton(host, { ...options, disabled: true });
    const [link, action] = host.querySelectorAll('a');
    expect(action).not.toHaveAttribute('href');
    button.update(options);
    for (const element of [link, action]) {
      expect(element).toHaveAttribute('href', '/notes');
      expect(element).toHaveAttribute('hreflang', 'en');
      expect(element).toHaveAttribute('type', 'text/plain');
      expect(element).toHaveAttribute('download', 'notes.txt');
      expect(element).toHaveAttribute('referrerpolicy', 'no-referrer');
    }
    anchor.update({ download: true });
    expect(link).toHaveAttribute('download', '');
    expect(link).not.toHaveAttribute('referrerpolicy');
    anchor.destroy();
    button.destroy();
  });

  it('updates submit overrides and removes listeners on destroy', () => {
    const form = formHost();
    form.id = 'report';
    const onKeyUp = vi.fn();
    const onTouchStart = vi.fn();
    const button = mountButton(document.body, {
      type: 'submit',
      name: 'action',
      value: 'draft',
      form: form.id,
      formAction: '/draft',
      formMethod: 'post',
      formEncType: 'multipart/form-data',
      formTarget: '_blank',
      formNoValidate: true,
      accessKey: 's',
      autoFocus: true,
      onKeyUp,
      onTouchStart
    });
    const submit = document.querySelector('button');
    if (!submit) throw new Error('Missing button');
    expect(submit.form).toBe(form);
    expect(new FormData(form, submit).get('action')).toBe('draft');
    expect(submit.formNoValidate).toBe(true);
    expect(submit).toHaveAttribute('formaction', '/draft');
    expect(submit).toHaveAttribute('formmethod', 'post');
    expect(submit).toHaveAttribute('formenctype', 'multipart/form-data');
    expect(submit).toHaveAttribute('formtarget', '_blank');
    expect(submit).toHaveAttribute('accesskey', 's');
    expect(submit).toHaveAttribute('autofocus');
    button.update({ onKeyUp, onTouchStart });
    expect(submit.form).toBeNull();
    expect(submit.formNoValidate).toBe(false);
    expect(submit).not.toHaveAttribute('formaction');
    expect(submit).not.toHaveAttribute('accesskey');
    expect(submit).not.toHaveAttribute('autofocus');
    submit.dispatchEvent(new KeyboardEvent('keyup'));
    submit.dispatchEvent(new Event('touchstart'));
    button.destroy();
    submit.dispatchEvent(new KeyboardEvent('keyup'));
    submit.dispatchEvent(new Event('touchstart'));
    expect(onKeyUp).toHaveBeenCalledOnce();
    expect(onTouchStart).toHaveBeenCalledOnce();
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
    expect(area?.selectionStart).toBe(1);
    expect(area?.selectionEnd).toBe(3);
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

  it('binds refs to native fields and releases them on replacement or teardown', () => {
    const form = formHost();
    const ref = vi.fn((node: HTMLInputElement | HTMLTextAreaElement | null) => {
      expect(node ? node.form : form).toBe(form);
    });
    const text = mountTextInput(form, { ref });
    const input = form.querySelector('input');
    text.update({ ref, required: true });
    text.update({ ref, multiline: true });
    const area = form.querySelector('textarea');
    text.destroy();
    expect(ref.mock.calls).toEqual([[input], [null], [area], [null]]);

    const root = { current: null as HTMLInputElement | null };
    const checkbox = mountCheckbox(form, { ref: root });
    expect(root.current).toBe(form.querySelector('input'));
    checkbox.update({});
    expect(root.current).toBeNull();
    checkbox.destroy();
    const radio = mountRadio(form, { ref: root });
    expect(root.current).toBe(form.querySelector('input'));
    radio.destroy();
    expect(root.current).toBeNull();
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

  it('restores a declined controlled radio selection in the same form', () => {
    const form = formHost();
    const name = 'print "mode"';
    const onChange = vi.fn();
    const draft = mountRadio(form, { name, value: 'draft', checked: true });
    const final = mountRadio(form, {
      name,
      value: 'final',
      checked: false,
      onChange
    });
    const [a, b] = form.querySelectorAll('input');
    b?.click();
    expect(onChange).toHaveBeenCalledWith(true, expect.any(Event));
    expect(a).toBeChecked();
    expect(b).not.toBeChecked();
    expect(new FormData(form).get(name)).toBe('draft');

    final.update({
      name,
      value: 'final',
      checked: false,
      onChange(checked) {
        draft.update({ name, value: 'draft', checked: !checked });
        final.update({ name, value: 'final', checked });
      }
    });
    b?.click();
    expect(new FormData(form).get(name)).toBe('final');
    draft.destroy();
    final.destroy();
  });

  it('updates native validation and clears old handlers on a field replacement', () => {
    const form = formHost();
    const onInvalid = vi.fn();
    const onKeyUp = vi.fn();
    const control = mountTextInput(form, {
      type: 'number',
      name: 'copies',
      defaultValue: 4,
      min: 1,
      max: 5,
      step: 2,
      onInvalid,
      onKeyUp
    });
    const input = form.querySelector('input');
    if (!input) throw new Error('Missing input');
    expect(input.validity.stepMismatch).toBe(true);
    expect(form.checkValidity()).toBe(false);
    expect(onInvalid).toHaveBeenCalledOnce();
    input.dispatchEvent(new KeyboardEvent('keyup'));
    expect(onKeyUp).toHaveBeenCalledOnce();
    control.update({ type: 'number', name: 'copies', defaultValue: 4, max: 3 });
    expect(input.validity.rangeOverflow).toBe(true);
    expect(input).not.toHaveAttribute('min');
    expect(form.checkValidity()).toBe(false);
    expect(onInvalid).toHaveBeenCalledOnce();
    control.update({ multiline: true, wrap: 'hard', name: 'copies' });
    expect(form.querySelector('textarea')).toHaveAttribute('wrap', 'hard');
    input.dispatchEvent(new KeyboardEvent('keyup'));
    expect(onKeyUp).toHaveBeenCalledOnce();
    control.destroy();
  });
});
