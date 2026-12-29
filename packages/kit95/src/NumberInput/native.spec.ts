import { within } from '@testing-library/react';
import { expectTypeOf } from 'vitest';

import {
  mountNativeNumberInput,
  mountNumberInput,
  type NativeNumberInputOptions
} from './dom';

const copies = {
  ariaLabel: 'Copies',
  defaultValue: 2,
  name: 'copies',
  required: true,
  min: 0,
  max: 5,
  step: 2
};

function setup() {
  const host = document.createElement('div');
  const onInput = vi.fn();
  const ref = vi.fn();
  const options = { ...copies, onInput, ref };
  const control = mountNativeNumberInput(host, options);
  onTestFinished(control.destroy);
  const input = within(host).getByRole<HTMLInputElement>('spinbutton');
  const up = within(host).getByRole<HTMLButtonElement>('button', {
    name: 'Increment'
  });
  const down = within(host).getByRole<HTMLButtonElement>('button', {
    name: 'Decrement'
  });
  function arrow(key: string) {
    const event = new KeyboardEvent('keydown', { key, cancelable: true });
    input.dispatchEvent(event);
    return event;
  }
  return { host, control, options, input, up, down, arrow };
}

describe('mountNativeNumberInput', () => {
  it('reserves controlled values, commit callbacks and hydration for the other mounts', () => {
    expectTypeOf<
      NativeNumberInputOptions['value' | 'onChange' | 'hydrate']
    >().toEqualTypeOf<undefined>();
  });

  it.each([false, true])(
    'lets a form own a field attached after mount, shadow root %s',
    shadow => {
      const { host, control, options, input, up } = setup();
      const parent = document.body.appendChild(document.createElement('div'));
      onTestFinished(() => parent.remove());
      const root = shadow ? parent.attachShadow({ mode: 'open' }) : parent;
      const form = root.appendChild(document.createElement('form'));
      form.append(host);
      const read = () => new FormData(form).get('copies');
      expect(input.form).toBe(form);
      up.click();
      expect(read()).toBe('4');
      form.addEventListener('reset', e => e.preventDefault(), { once: true });
      form.reset();
      expect(read()).toBe('4');
      input.value = '3';
      control.update({ ...options, defaultValue: 0 });
      expect(input.validity.stepMismatch).toBe(true);
      form.reset();
      expect(read()).toBe('0');
      expect(input.checkValidity()).toBe(true);
      expect(options.onInput).toHaveBeenCalledTimes(1);
    }
  );

  it('sends one input and change per value change and keeps the latest callback', () => {
    const { host, control, options, input, up, down, arrow } = setup();
    const events: string[] = [];
    for (const type of ['input', 'change'])
      host.addEventListener(type, event => {
        expect(event.target).toBe(input);
        events.push(event.type);
      });
    expect(arrow('ArrowUp').defaultPrevented).toBe(true);
    up.click();
    expect(options.onInput).toHaveBeenCalledExactlyOnceWith(
      4,
      expect.any(Event)
    );
    expect(events).toEqual(['input', 'change']);
    const onInput = vi.fn();
    control.update({ ...options, onInput });
    down.click();
    expect(onInput).toHaveBeenCalledExactlyOnceWith(2, expect.any(Event));
    expect(events).toEqual(['input', 'change', 'input', 'change']);
    input.value = '';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    expect(onInput).toHaveBeenLastCalledWith(NaN, expect.any(Event));
    expect(input.validity.valueMissing).toBe(true);
  });

  it('respects disabled fieldsets, canceled clicks, read-only fields and step any', () => {
    const { host, control, options, input, up, arrow } = setup();
    const group = document.createElement('fieldset');
    group.disabled = true;
    group.append(host);
    up.dispatchEvent(new MouseEvent('click'));
    arrow('ArrowUp');
    expect(input).toHaveValue(2);
    group.disabled = false;
    up.addEventListener('click', event => event.preventDefault(), {
      once: true,
      capture: true
    });
    up.click();
    expect(input).toHaveValue(2);
    for (const flags of [
      { readOnly: true },
      { disabled: true },
      { step: 'any' }
    ] as const) {
      control.update({ ...options, ...flags });
      expect(up).toBeDisabled();
      up.dispatchEvent(new MouseEvent('click'));
      arrow('ArrowUp');
      expect(input).toHaveValue(2);
    }
    expect(options.onInput).not.toHaveBeenCalled();
    control.update(options);
    up.click();
    expect(input).toHaveValue(4);
  });

  it('releases the ref, both buttons and keyboard handlers without removing a sibling', () => {
    const { host, control, options, input, up, down, arrow } = setup();
    const sibling = mountNumberInput(host, { ...copies, hydrate: true });
    onTestFinished(sibling.destroy);
    expect(host.querySelectorAll('input')).toHaveLength(2);
    expect(options.ref).toHaveBeenCalledExactlyOnceWith(input);
    control.destroy();
    control.destroy();
    expect(options.ref.mock.calls).toEqual([[input], [null]]);
    up.click();
    expect(input).toHaveValue(2);
    down.click();
    expect(input).toHaveValue(2);
    expect(arrow('ArrowUp').defaultPrevented).toBe(false);
    expect(options.onInput).not.toHaveBeenCalled();
    expect(host.querySelectorAll('input')).toHaveLength(1);
  });
});
