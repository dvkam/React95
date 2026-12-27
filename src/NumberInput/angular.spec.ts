import { computed, signal } from '@angular/core';

import { NUMBER_INPUT_CLASS_NAMES, createAngularNumberInput } from './angular';

describe('NumberInput Angular adapter', () => {
  it('computes headless attributes by default and applies optional Kit95 classes when styled is enabled', () => {
    const styled = signal(false);
    const numberInput = createAngularNumberInput({
      defaultValue: 3,
      min: 0,
      max: 6,
      step: 1.5,
      id: 'qty',
      name: 'quantity',
      ariaLabel: 'Quantity',
      ariaDescribedBy: 'qty-help',
      variant: 'flat',
      styled
    });

    expect(numberInput.value()).toBe(3);
    expect(numberInput.inputValue()).toBe('3');
    expect(numberInput.buttonsClass()).toBeUndefined();
    expect(numberInput.rootAttrs()).toEqual({ 'data-variant': 'flat' });
    expect(numberInput.fieldAttrs()).toEqual({});
    expect(numberInput.inputAttrs()).toEqual({
      type: 'number',
      value: '3',
      step: 1.5,
      min: 0,
      max: 6,
      id: 'qty',
      name: 'quantity',
      'aria-label': 'Quantity',
      'aria-describedby': 'qty-help'
    });
    expect(numberInput.incrementButtonAttrs()).toEqual({
      type: 'button',
      'aria-label': 'Increment',
      'data-number-input-action': 'increment'
    });
    expect(numberInput.decrementButtonAttrs()).toEqual({
      type: 'button',
      'aria-label': 'Decrement',
      'data-number-input-action': 'decrement'
    });

    styled.set(true);
    expect(numberInput.rootAttrs().class).toBe(NUMBER_INPUT_CLASS_NAMES.root);
    expect(
      numberInput.getRootAttributes({ className: 'custom-root' }).class
    ).toBe(`${NUMBER_INPUT_CLASS_NAMES.root} custom-root`);
    expect(numberInput.fieldAttrs().class).toBe(NUMBER_INPUT_CLASS_NAMES.field);
    expect(numberInput.inputAttrs().class).toBe(NUMBER_INPUT_CLASS_NAMES.input);
    expect(numberInput.buttonsClass()).toBe(NUMBER_INPUT_CLASS_NAMES.buttons);
    expect(numberInput.incrementButtonAttrs().class).toBe(
      NUMBER_INPUT_CLASS_NAMES.button
    );
    expect(numberInput.decrementButtonAttrs().class).toBe(
      NUMBER_INPUT_CLASS_NAMES.button
    );
    expect(
      numberInput.getButtonAttributes('up', { styled: false }).class
    ).toBeUndefined();
  });

  it('stops at 4 when min is 0, max is 5, and step is 2 and keeps step 0.001 exact', () => {
    const onOffGridChange = vi.fn();
    const offGrid = createAngularNumberInput({
      defaultValue: 4,
      min: 0,
      max: 5,
      step: 2,
      onChange: onOffGridChange
    });

    expect(offGrid.stepUp()).toBe(4);
    expect(offGrid.value()).toBe(4);
    expect(offGrid.inputValue()).toBe('4');
    expect(onOffGridChange).toHaveBeenLastCalledWith(4, undefined);

    expect(offGrid.stepDown()).toBe(2);
    expect(offGrid.value()).toBe(2);
    expect(offGrid.stepUp()).toBe(4);
    expect(offGrid.stepUp()).toBe(4);

    const onPrecisionChange = vi.fn();
    const precision = createAngularNumberInput({
      defaultValue: 0,
      step: 0.001,
      onChange: onPrecisionChange
    });

    expect(precision.stepUp()).toBe(0.001);
    expect(precision.stepUp()).toBe(0.002);
    expect(precision.inputValue()).toBe('0.002');
    expect(precision.stepDown()).toBe(0.001);
    expect(precision.stepDown()).toBe(0);
    expect(onPrecisionChange).toHaveBeenLastCalledWith(0, undefined);

    // Typing a negative fraction (-0.001) preserves the intermediate '-0' sign.
    const precisionInput = document.createElement('input');
    precisionInput.type = 'number';
    precisionInput.step = '0.001';
    precision.setValue(0.002);
    precisionInput.value = '-0';
    precision.onInput({ target: precisionInput } as unknown as Event);
    expect(precision.inputValue()).toBe('-0');
    expect(precision.inputAttrs().value).toBe('-0');
    precisionInput.value = '-0.001';
    precision.onInput({ target: precisionInput } as unknown as Event);
    expect(precision.value()).toBe(-0.001);
    expect(precision.inputValue()).toBe('-0.001');
  });

  it('supports reactive signal inputs for constraints, disabled, readOnly, and labels', () => {
    const min = signal<number | undefined>(0);
    const max = signal<number | undefined>(10);
    const step = signal<number | 'any' | undefined>(2);
    const disabled = signal(false);
    const readOnly = signal(false);
    const incrementLabel = signal('Increase');

    const numberInput = createAngularNumberInput({
      defaultValue: 4,
      min,
      max,
      step,
      disabled,
      readOnly,
      incrementLabel
    });

    expect(numberInput.incrementButtonAttrs()['aria-label']).toBe('Increase');
    expect(numberInput.state().buttonsDisabled).toBe(false);

    readOnly.set(true);
    expect(numberInput.state().buttonsDisabled).toBe(true);
    expect(numberInput.rootAttrs()['data-readonly']).toBe('');
    expect(numberInput.inputAttrs().readonly).toBe(true);
    expect(numberInput.inputAttrs().disabled).toBeUndefined();
    expect(numberInput.incrementButtonAttrs().disabled).toBe(true);
    expect(numberInput.decrementButtonAttrs().disabled).toBe(true);
    expect(numberInput.stepUp()).toBeUndefined();
    expect(numberInput.value()).toBe(4);

    readOnly.set(false);
    disabled.set(true);
    expect(numberInput.rootAttrs()['data-disabled']).toBe('');
    expect(numberInput.inputAttrs().disabled).toBe(true);
    expect(numberInput.incrementButtonAttrs().disabled).toBe(true);
    expect(numberInput.stepDown()).toBeUndefined();

    disabled.set(false);
    max.set(5);
    incrementLabel.set('Step up');
    expect(numberInput.incrementButtonAttrs()['aria-label']).toBe('Step up');
    expect(numberInput.stepUp()).toBe(4);
  });

  it('supports controlled WritableSignal and read-only Signal without mutating rejected controlled DOM inputs', () => {
    const writable = signal<number | undefined>(2);
    const onWritableChange = vi.fn();
    const writableAdapter = createAngularNumberInput({
      value: writable,
      min: 0,
      max: 6,
      step: 2,
      onChange: onWritableChange
    });

    expect(writableAdapter.stepUp()).toBe(4);
    expect(writable()).toBe(4);
    expect(onWritableChange).toHaveBeenCalledWith(4, undefined);

    // Read-only Signal input does not throw and leaves DOM input unchanged if parent ignores onChange.
    const backing = signal<number | undefined>(2);
    const readOnlyValue = computed(() => backing());
    const onReadOnlyChange = vi.fn();
    const readOnlyAdapter = createAngularNumberInput({
      value: readOnlyValue,
      min: 0,
      max: 6,
      step: 2,
      onChange: onReadOnlyChange
    });

    const input = document.createElement('input');
    input.type = 'number';
    input.min = '0';
    input.max = '6';
    input.step = '2';
    input.value = '2';

    expect(readOnlyAdapter.stepUp(1, input)).toBe(4);
    expect(onReadOnlyChange).toHaveBeenCalledWith(4, undefined);
    expect(readOnlyAdapter.value()).toBe(2);
    expect(input.value).toBe('2');

    backing.set(4);
    expect(readOnlyAdapter.value()).toBe(4);
    expect(readOnlyAdapter.inputValue()).toBe('4');

    const upEvent = new KeyboardEvent('keydown', {
      key: 'ArrowUp',
      cancelable: true
    });
    input.value = '4';
    readOnlyAdapter.onKeyDown(upEvent, input);
    expect(upEvent.defaultPrevented).toBe(true);
    expect(onReadOnlyChange).toHaveBeenLastCalledWith(6, upEvent);

    // Clearing the value and blurring emits NaN just like core.ts, and restores
    // the controlled DOM value when the parent leaves the backing signal unchanged.
    input.value = '';
    readOnlyAdapter.onInput({ target: input } as unknown as Event);
    readOnlyAdapter.onBlur({
      target: input,
      relatedTarget: null
    } as unknown as FocusEvent);
    const lastCall = onReadOnlyChange.mock.calls.at(-1);
    expect(Number.isNaN(lastCall?.[0])).toBe(true);
    expect(input.value).toBe('4');

    // Rejected numeric text edit also snaps back to the controlled value on blur.
    input.value = '99';
    readOnlyAdapter.onInput({ target: input } as unknown as Event);
    readOnlyAdapter.onBlur({
      target: input,
      relatedTarget: null
    } as unknown as FocusEvent);
    expect(onReadOnlyChange).toHaveBeenLastCalledWith(99, expect.any(Object));
    expect(input.value).toBe('4');

    // Type 3 -> Tab through both spin buttons without stepping -> Tab outside flushes onChange(3) once.
    const buttons = document.createElement('div');
    const inc = document.createElement('button');
    const dec = document.createElement('button');
    inc.setAttribute('data-number-input-action', 'increment');
    dec.setAttribute('data-number-input-action', 'decrement');
    buttons.append(inc, dec);
    const outside = document.createElement('button');

    onReadOnlyChange.mockClear();
    input.value = '3';
    readOnlyAdapter.onInput({ target: input } as unknown as Event);
    readOnlyAdapter.onBlur(
      { target: input, relatedTarget: inc } as unknown as FocusEvent,
      buttons
    );
    expect(onReadOnlyChange).not.toHaveBeenCalled();

    readOnlyAdapter.onButtonBlur(
      { target: inc, relatedTarget: dec } as unknown as FocusEvent,
      input,
      buttons
    );
    expect(onReadOnlyChange).not.toHaveBeenCalled();

    readOnlyAdapter.onButtonBlur(
      { target: dec, relatedTarget: outside } as unknown as FocusEvent,
      input,
      buttons
    );
    expect(onReadOnlyChange).toHaveBeenCalledTimes(1);
    expect(onReadOnlyChange).toHaveBeenCalledWith(3, expect.any(Object));
    expect(input.value).toBe('4');

    // Returning focus from a spin button back to the input cancels the pending commit.
    onReadOnlyChange.mockClear();
    input.value = '3';
    readOnlyAdapter.onInput({ target: input } as unknown as Event);
    readOnlyAdapter.onBlur(
      { target: input, relatedTarget: inc } as unknown as FocusEvent,
      buttons
    );
    readOnlyAdapter.onButtonBlur(
      { target: inc, relatedTarget: input } as unknown as FocusEvent,
      input,
      buttons
    );
    readOnlyAdapter.onButtonBlur(
      { target: inc, relatedTarget: outside } as unknown as FocusEvent,
      input,
      buttons
    );
    expect(onReadOnlyChange).not.toHaveBeenCalled();
  });

  it('preserves native form submission, FormData, reset, and skips duplicate blur on spin button focus', () => {
    const onChange = vi.fn();
    const adapter = createAngularNumberInput({
      defaultValue: 4,
      min: 0,
      max: 5,
      step: 2,
      name: 'evenCount',
      ariaLabel: 'Even count',
      styled: true,
      onChange
    });

    const form = document.createElement('form');
    const root = document.createElement('div');
    const field = document.createElement('div');
    const input = document.createElement('input');
    const buttons = document.createElement('div');
    const inc = document.createElement('button');
    const dec = document.createElement('button');

    const syncDom = () => {
      const rootAttrs = adapter.rootAttrs();
      root.setAttribute('data-variant', rootAttrs['data-variant']);
      if (rootAttrs.class) root.className = rootAttrs.class;

      const fieldAttrs = adapter.fieldAttrs();
      if (fieldAttrs.class) field.className = fieldAttrs.class;

      const inputAttrs = adapter.inputAttrs();
      input.type = inputAttrs.type;
      input.value = inputAttrs.value;
      input.step = String(inputAttrs.step);
      if (inputAttrs.min !== undefined) input.min = String(inputAttrs.min);
      if (inputAttrs.max !== undefined) input.max = String(inputAttrs.max);
      if (inputAttrs.name) input.name = inputAttrs.name;
      if (inputAttrs['aria-label']) {
        input.setAttribute('aria-label', inputAttrs['aria-label']);
      }
      if (inputAttrs.class) input.className = inputAttrs.class;

      const btnClass = adapter.buttonsClass();
      if (btnClass) buttons.className = btnClass;

      const incAttrs = adapter.incrementButtonAttrs();
      inc.type = incAttrs.type;
      inc.setAttribute('aria-label', incAttrs['aria-label']);
      inc.setAttribute(
        'data-number-input-action',
        incAttrs['data-number-input-action']
      );
      inc.disabled = Boolean(incAttrs.disabled);
      if (incAttrs.class) inc.className = incAttrs.class;

      const decAttrs = adapter.decrementButtonAttrs();
      dec.type = decAttrs.type;
      dec.setAttribute('aria-label', decAttrs['aria-label']);
      dec.setAttribute(
        'data-number-input-action',
        decAttrs['data-number-input-action']
      );
      dec.disabled = Boolean(decAttrs.disabled);
      if (decAttrs.class) dec.className = decAttrs.class;
    };

    input.addEventListener('input', event => {
      adapter.onInput(event);
      syncDom();
    });
    input.addEventListener('blur', event => {
      adapter.onBlur(event);
    });
    inc.addEventListener('click', event => {
      adapter.onIncrementClick(event, input);
      syncDom();
    });
    dec.addEventListener('click', event => {
      adapter.onDecrementClick(event, input);
      syncDom();
    });

    const onSubmit = vi.fn((event: Event) => event.preventDefault());
    form.addEventListener('submit', onSubmit);

    field.appendChild(input);
    buttons.append(inc, dec);
    root.append(field, buttons);
    form.appendChild(root);
    document.body.appendChild(form);

    try {
      syncDom();
      input.setAttribute('value', adapter.defaultValue);
      expect(adapter.defaultValue).toBe('4');

      // Moving focus from input to spin button must not fire duplicate blur onChange.
      input.focus();
      input.dispatchEvent(new FocusEvent('blur', { relatedTarget: inc }));
      expect(onChange).not.toHaveBeenCalled();

      // Increment from 4 with max=5 step=2 stays at 4 and remains valid.
      inc.click();
      expect(onSubmit).not.toHaveBeenCalled();
      expect(input.value).toBe('4');
      expect(input.validity.valid).toBe(true);
      expect(input.validity.stepMismatch).toBe(false);
      expect(onChange).toHaveBeenCalledTimes(1);
      expect(onChange).toHaveBeenLastCalledWith(4, expect.any(Event));

      // Decrement to 2 updates FormData and stays valid.
      dec.click();
      expect(input.value).toBe('2');
      expect(new FormData(form).get('evenCount')).toBe('2');
      expect(form.checkValidity()).toBe(true);
      expect(onChange).toHaveBeenCalledTimes(2);
      expect(onChange).toHaveBeenLastCalledWith(2, expect.any(Event));

      // Typing and blurring outside fires onChange once with typed value.
      input.value = '0';
      input.dispatchEvent(new Event('input', { bubbles: true }));
      expect(adapter.value()).toBe(0);
      expect(onChange).toHaveBeenCalledTimes(2);

      input.dispatchEvent(new FocusEvent('blur', { relatedTarget: null }));
      expect(onChange).toHaveBeenCalledTimes(3);
      expect(onChange).toHaveBeenLastCalledWith(0, expect.any(Event));

      // Form reset restores defaultValue.
      form.reset();
      adapter.onReset();
      syncDom();
      expect(adapter.value()).toBe(4);
      expect(input.value).toBe('4');
      expect(new FormData(form).get('evenCount')).toBe('4');
    } finally {
      form.remove();
    }
  });

  it('respects canceled reset events and clears edit and pending blur state on successful reset', async () => {
    const onChange = vi.fn();
    const adapter = createAngularNumberInput({
      onChange
    });

    const input = document.createElement('input');
    input.type = 'number';
    const buttons = document.createElement('div');
    const inc = document.createElement('button');
    inc.setAttribute('data-number-input-action', 'increment');
    buttons.append(inc);
    const outside = document.createElement('button');

    // Type into an initially empty field.
    input.value = '5';
    adapter.onInput({ target: input } as unknown as Event);
    expect(adapter.value()).toBe(5);

    // A canceled reset event leaves the current value unchanged.
    const canceledReset = new Event('reset', { cancelable: true });
    adapter.onReset(canceledReset);
    canceledReset.preventDefault();
    await Promise.resolve();
    expect(adapter.value()).toBe(5);
    expect(adapter.inputValue()).toBe('5');

    // Move focus to a spin button (deferred blur commit), then run a successful reset.
    adapter.onBlur(
      { target: input, relatedTarget: inc } as unknown as FocusEvent,
      buttons
    );
    const acceptedReset = new Event('reset', { cancelable: true });
    adapter.onReset(acceptedReset);
    await Promise.resolve();
    expect(adapter.value()).toBeUndefined();
    expect(adapter.inputValue()).toBe('');

    // Leaving the spin button after a successful reset must not flush a stale commit.
    input.value = '';
    adapter.onButtonBlur(
      { target: inc, relatedTarget: outside } as unknown as FocusEvent,
      input,
      buttons
    );
    expect(onChange).not.toHaveBeenCalled();

    // Focusing and blurring the restored initially-empty field must not emit stale onChange(NaN).
    adapter.onBlur(
      { target: input, relatedTarget: outside } as unknown as FocusEvent,
      buttons
    );
    expect(onChange).not.toHaveBeenCalled();
  });
});
