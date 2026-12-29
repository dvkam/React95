import { computed, signal } from '@angular/core';

import { NUMBER_INPUT_CLASS_NAMES, createAngularNumberInput } from './angular';

describe('NumberInput Angular adapter', () => {
  it('uses Kit95 classes by default', () => {
    const input = createAngularNumberInput({ defaultValue: 3 });
    expect(input.rootAttrs().class).toBe(NUMBER_INPUT_CLASS_NAMES.root);
    expect(input.inputAttrs().class).toBe(NUMBER_INPUT_CLASS_NAMES.input);
  });

  it('updates Kit95 classes when the styled signal changes', () => {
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
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(adapter.value()).toBe(5);
    expect(adapter.inputValue()).toBe('5');

    // Move focus to a spin button (deferred blur commit), then run a successful reset.
    adapter.onBlur(
      { target: input, relatedTarget: inc } as unknown as FocusEvent,
      buttons
    );
    const acceptedReset = new Event('reset', { cancelable: true });
    adapter.onReset(acceptedReset);
    await new Promise(resolve => setTimeout(resolve, 0));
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

  it('keeps controlled read-only and writable signals in sync with parent model on form reset', async () => {
    // 1. Controlled read-only signal 4 without defaultValue: reset must keep DOM & FormData at 4.
    const backingNoDefault = signal<number | undefined>(4);
    const onRoNoDefaultChange = vi.fn();
    const roNoDefault = createAngularNumberInput({
      value: backingNoDefault.asReadonly(),
      name: 'roNoDefault',
      onChange: onRoNoDefaultChange
    });

    // 2. Controlled read-only signal 6 with defaultValue 4: reset must keep DOM & FormData at 6
    // unless the parent updates its model.
    const backingWithDefault = signal<number | undefined>(6);
    const roWithDefault = createAngularNumberInput({
      value: backingWithDefault.asReadonly(),
      defaultValue: 4,
      name: 'roWithDefault'
    });

    // 3. Controlled writable signal stepped 4 -> 2 without defaultValue: reset must NOT wipe to undefined.
    const writable = signal<number | undefined>(4);
    const onWritableChange = vi.fn();
    const writableAdapter = createAngularNumberInput({
      value: writable,
      min: 0,
      max: 10,
      step: 2,
      name: 'writableCount',
      onChange: onWritableChange
    });

    const form = document.createElement('form');
    const roInput1 = document.createElement('input');
    roInput1.type = 'number';
    roInput1.name = 'roNoDefault';
    roInput1.setAttribute('value', roNoDefault.defaultValue);
    roInput1.value = roNoDefault.inputValue();

    const roInput2 = document.createElement('input');
    roInput2.type = 'number';
    roInput2.name = 'roWithDefault';
    roInput2.setAttribute('value', roWithDefault.defaultValue);
    roInput2.value = roWithDefault.inputValue();

    const writableInput = document.createElement('input');
    writableInput.type = 'number';
    writableInput.name = 'writableCount';
    writableInput.min = '0';
    writableInput.max = '10';
    writableInput.step = '2';
    writableInput.setAttribute('value', writableAdapter.defaultValue);
    writableInput.value = writableAdapter.inputValue();

    form.append(roInput1, roInput2, writableInput);
    document.body.appendChild(form);

    try {
      // Step writable signal from 4 -> 2.
      expect(writableAdapter.stepDown(1, writableInput)).toBe(2);
      writableInput.value = writableAdapter.inputValue();
      expect(writable()).toBe(2);
      onWritableChange.mockClear();

      form.addEventListener('reset', event => {
        roNoDefault.onReset(event);
        roWithDefault.onReset(event);
        writableAdapter.onReset(event);
      });

      // Trigger native form.reset() (clobbers roInput1 -> '', roInput2 -> '4', writableInput -> '').
      form.reset();
      await new Promise(resolve => setTimeout(resolve, 0));

      expect(roNoDefault.value()).toBe(4);
      expect(roInput1.value).toBe('4');
      expect(new FormData(form).get('roNoDefault')).toBe('4');
      expect(onRoNoDefaultChange).not.toHaveBeenCalled();

      expect(roWithDefault.value()).toBe(6);
      expect(roInput2.value).toBe('6');
      expect(new FormData(form).get('roWithDefault')).toBe('6');

      expect(writable()).toBe(2);
      expect(writableAdapter.value()).toBe(2);
      expect(writableInput.value).toBe('2');
      expect(new FormData(form).get('writableCount')).toBe('2');
      expect(onWritableChange).not.toHaveBeenCalled();

      // When parent handles reset by updating its own signal, DOM & FormData follow the parent model.
      form.addEventListener('reset', () => {
        backingWithDefault.set(4);
      });
      form.reset();
      await new Promise(resolve => setTimeout(resolve, 0));
      expect(roWithDefault.value()).toBe(4);
      expect(roInput2.value).toBe('4');
      expect(new FormData(form).get('roWithDefault')).toBe('4');
    } finally {
      form.remove();
    }
  });

  it('handles synchronous form.reset() followed immediately by outside.focus() without stale onChange or value flash', async () => {
    const onChange = vi.fn();
    const adapter = createAngularNumberInput({
      name: 'emptyField',
      onChange
    });

    const form = document.createElement('form');
    const input = document.createElement('input');
    input.type = 'number';
    input.name = 'emptyField';
    const buttons = document.createElement('div');
    const inc = document.createElement('button');
    inc.type = 'button';
    inc.setAttribute('data-number-input-action', 'increment');
    buttons.append(inc);
    const outside = document.createElement('button');
    outside.type = 'button';

    form.append(input, buttons);
    document.body.append(form, outside);

    form.addEventListener('reset', event => {
      adapter.onReset(event, input);
    });
    input.addEventListener('input', event => adapter.onInput(event));
    input.addEventListener('blur', event => adapter.onBlur(event, buttons));
    inc.addEventListener('blur', event =>
      adapter.onButtonBlur(event, input, buttons)
    );

    try {
      // Type 5 into initially empty field, then move focus to Increment.
      input.focus();
      input.value = '5';
      input.dispatchEvent(new Event('input', { bubbles: true }));
      expect(adapter.value()).toBe(5);

      inc.focus();
      // Synchronously run form.reset() followed by outside.focus() before microtasks flush.
      form.reset();
      outside.focus();

      // Immediately after outside.focus() (before microtasks), input must NOT flash '5' or fire onChange(NaN).
      expect(input.value).toBe('');
      expect(adapter.value()).toBeUndefined();
      expect(onChange).not.toHaveBeenCalled();

      await new Promise(resolve => setTimeout(resolve, 0));
      expect(input.value).toBe('');
      expect(adapter.value()).toBeUndefined();
      expect(onChange).not.toHaveBeenCalled();
    } finally {
      form.remove();
      outside.remove();
    }
  });

  it('does not overwrite a sibling number input when the target field is absent from the resetting form', async () => {
    const qtyBacking = signal<number | undefined>(99);
    const qtyAdapter = createAngularNumberInput({
      value: qtyBacking.asReadonly(),
      id: 'qty',
      name: 'quantity'
    });
    const unnamedBacking = signal<number | undefined>(77);
    const unnamedAdapter = createAngularNumberInput({
      value: unnamedBacking.asReadonly()
    });

    const form = document.createElement('form');
    const qtyInput = document.createElement('input');
    qtyInput.type = 'number';
    qtyInput.id = 'qty';
    qtyInput.name = 'quantity';
    qtyInput.value = '99';

    const priceInput = document.createElement('input');
    priceInput.type = 'number';
    priceInput.id = 'price';
    priceInput.name = 'price';
    priceInput.setAttribute('value', '10');
    priceInput.value = '10';

    form.append(qtyInput, priceInput);
    document.body.appendChild(form);

    try {
      // Interact with quantity once so lastInput is populated, then remove the conditional field.
      qtyAdapter.onInput({ target: qtyInput } as unknown as Event);
      qtyInput.remove();

      form.addEventListener('reset', event => {
        qtyAdapter.onReset(event);
        unnamedAdapter.onReset(event);
      });

      form.reset();
      await new Promise(resolve => setTimeout(resolve, 0));

      expect(priceInput.value).toBe('10');
      expect(new FormData(form).get('price')).toBe('10');
    } finally {
      form.remove();
    }
  });

  it('preserves uncontrolled edit on a later canceling reset listener and cancels stale reset on newer edits', async () => {
    const adapter = createAngularNumberInput({
      defaultValue: 2,
      name: 'count'
    });

    const form = document.createElement('form');
    const input = document.createElement('input');
    input.type = 'number';
    input.name = 'count';
    input.setAttribute('value', adapter.defaultValue);
    input.value = adapter.inputValue();
    form.append(input);
    document.body.appendChild(form);

    try {
      // Edit default 2 -> 7.
      input.value = '7';
      adapter.onInput({ target: input } as unknown as Event);
      expect(adapter.value()).toBe(7);

      // Simulate Blink's trusted Reset click where a microtask drains between listener 1 and listener 2.
      const cancelableReset = new Event('reset', { cancelable: true });
      adapter.onReset(cancelableReset, input);
      await Promise.resolve();
      cancelableReset.preventDefault();
      await new Promise(resolve => setTimeout(resolve, 0));
      expect(adapter.value()).toBe(7);
      expect(adapter.inputValue()).toBe('7');
      expect(input.value).toBe('7');

      // Newer edits right after form.reset() (setValue, stepDown, direct onInput) cancel the stale reset.
      const uEmpty = createAngularNumberInput({ name: 'uEmpty' });
      const uInit4 = createAngularNumberInput({
        defaultValue: 4,
        min: 0,
        max: 10,
        step: 2,
        name: 'uInit4'
      });
      const uEmptyInput = document.createElement('input');
      uEmptyInput.type = 'number';
      uEmptyInput.name = 'uEmpty';
      const uInit4Input = document.createElement('input');
      uInit4Input.type = 'number';
      uInit4Input.name = 'uInit4';
      uInit4Input.min = '0';
      uInit4Input.max = '10';
      uInit4Input.step = '2';
      uInit4Input.setAttribute('value', uInit4.defaultValue);
      uInit4Input.value = uInit4.inputValue();
      form.append(uEmptyInput, uInit4Input);

      form.addEventListener('reset', event => {
        adapter.onReset(event, input);
        uEmpty.onReset(event, uEmptyInput);
        uInit4.onReset(event, uInit4Input);
      });

      form.reset();
      uEmpty.setValue(9);
      expect(uInit4.stepDown(1, uInit4Input)).toBe(2);
      input.value = '9';
      adapter.onInput({ target: input } as unknown as Event);

      await new Promise(resolve => setTimeout(resolve, 0));
      expect(uEmpty.value()).toBe(9);
      expect(uEmpty.inputValue()).toBe('9');
      expect(uInit4.value()).toBe(2);
      expect(uInit4.inputValue()).toBe('2');
      expect(adapter.value()).toBe(9);
      expect(adapter.inputValue()).toBe('9');
      expect(input.value).toBe('9');
    } finally {
      form.remove();
    }
  });

  it('suppresses nested blur commit during active reset dispatch when a later reset listener focuses outside', async () => {
    const backing = signal<number | undefined>(2);
    const onChange = vi.fn((next: number) => {
      if (Number.isFinite(next)) {
        backing.set(next);
      }
    });
    const adapter = createAngularNumberInput({
      value: backing.asReadonly(),
      name: 'roNested',
      onChange
    });

    const form = document.createElement('form');
    const input = document.createElement('input');
    input.type = 'number';
    input.name = 'roNested';
    input.setAttribute('value', adapter.defaultValue);
    input.value = adapter.inputValue();
    const outside = document.createElement('button');
    outside.type = 'button';

    form.append(input);
    document.body.append(form, outside);

    input.addEventListener('input', event => adapter.onInput(event));
    input.addEventListener('blur', event => adapter.onBlur(event));
    form.addEventListener('reset', event => {
      adapter.onReset(event, input);
    });
    form.addEventListener('reset', () => {
      outside.focus();
    });

    try {
      input.focus();
      input.value = '7';
      input.dispatchEvent(new Event('input', { bubbles: true }));
      expect(backing()).toBe(2);
      expect(adapter.inputValue()).toBe('7');

      form.reset();
      expect(onChange).not.toHaveBeenCalled();
      expect(backing()).toBe(2);

      await new Promise(resolve => setTimeout(resolve, 0));
      expect(onChange).not.toHaveBeenCalled();
      expect(backing()).toBe(2);
      expect(adapter.value()).toBe(2);
      expect(adapter.inputValue()).toBe('2');
      expect(input.value).toBe('2');
      expect(new FormData(form).get('roNested')).toBe('2');
    } finally {
      form.remove();
      outside.remove();
    }
  });

  it('supersedes stale draft when parent updates controlled read-only or writable signal without breaking subsequent edits or canceled resets', async () => {
    for (const mode of ['readonly', 'writable'] as const) {
      const backing = signal<number | undefined>(2);
      const onChange = vi.fn((next: number) => {
        if (Number.isFinite(next)) {
          backing.set(next);
        }
      });
      const adapter = createAngularNumberInput({
        value: mode === 'readonly' ? backing.asReadonly() : backing,
        name: `ctrl-${mode}`,
        onChange
      });

      const form = document.createElement('form');
      const input = document.createElement('input');
      input.type = 'number';
      input.name = `ctrl-${mode}`;
      input.value = adapter.inputValue();
      const buttons = document.createElement('div');
      const inc = document.createElement('button');
      inc.type = 'button';
      inc.setAttribute('data-number-input-action', 'increment');
      buttons.append(inc);
      const outside = document.createElement('button');
      outside.type = 'button';

      form.append(input, buttons);
      document.body.append(form, outside);

      input.addEventListener('input', event => adapter.onInput(event));
      input.addEventListener('blur', event => adapter.onBlur(event, buttons));
      inc.addEventListener('blur', event =>
        adapter.onButtonBlur(event, input, buttons)
      );
      form.addEventListener('reset', event => adapter.onReset(event, input));

      try {
        // 1. Ordinary blur: draft 9 -> parent updates to 5 -> must submit 5 and emit 5 (not 9).
        input.focus();
        input.value = '9';
        input.dispatchEvent(new Event('input', { bubbles: true }));
        expect(adapter.inputValue()).toBe('9');

        backing.set(5);
        expect(adapter.inputValue()).toBe('5');
        expect(adapter.inputAttrs().value).toBe('5');

        // Even if DOM still held '9' before framework re-render, ordinary blur emits 5 and syncs DOM to '5'.
        outside.focus();
        expect(onChange).toHaveBeenCalledTimes(1);
        expect(onChange).toHaveBeenLastCalledWith(5, expect.any(FocusEvent));
        expect(backing()).toBe(5);
        expect(input.value).toBe('5');
        expect(new FormData(form).get(`ctrl-${mode}`)).toBe('5');

        // 2. Via-spinner exit after draft 9 -> parent updates to 4 -> emits 4, not 9.
        onChange.mockClear();
        input.focus();
        input.value = '9';
        input.dispatchEvent(new Event('input', { bubbles: true }));
        inc.focus();
        backing.set(4);
        outside.focus();
        expect(onChange).toHaveBeenCalledTimes(1);
        expect(onChange).toHaveBeenLastCalledWith(4, expect.any(FocusEvent));
        expect(backing()).toBe(4);
        expect(input.value).toBe('4');

        // 3. Subsequent user edit after parent 5 works normally.
        onChange.mockClear();
        input.focus();
        input.value = '8';
        input.dispatchEvent(new Event('input', { bubbles: true }));
        expect(adapter.inputValue()).toBe('8');
        outside.focus();
        expect(onChange).toHaveBeenCalledTimes(1);
        expect(onChange).toHaveBeenLastCalledWith(8, expect.any(FocusEvent));
        expect(backing()).toBe(8);

        // 4. After canceled reset with draft 9 and unchanged parent, draft 9 is preserved.
        onChange.mockClear();
        const cancelReset = (e: Event) => e.preventDefault();
        form.addEventListener('reset', cancelReset);
        input.focus();
        input.value = '9';
        input.dispatchEvent(new Event('input', { bubbles: true }));
        form.reset();
        await new Promise(resolve => setTimeout(resolve, 0));
        form.removeEventListener('reset', cancelReset);
        expect(adapter.inputValue()).toBe('9');
        outside.focus();
        expect(onChange).toHaveBeenLastCalledWith(9, expect.any(FocusEvent));
        expect(backing()).toBe(9);

        // 5. Permanently invalidates superseded draft across round-trip: 2 -> draft 9 -> parent 5 (render) -> parent 2 before blur.
        onChange.mockClear();
        backing.set(2);
        input.value = adapter.inputValue();
        input.focus();
        input.value = '9';
        input.dispatchEvent(new Event('input', { bubbles: true }));
        expect(adapter.inputAttrs().value).toBe('9');

        backing.set(5);
        expect(adapter.inputAttrs().value).toBe('5');
        input.value = adapter.inputAttrs().value;

        backing.set(2);
        expect(adapter.inputValue()).toBe('2');
        expect(adapter.inputAttrs().value).toBe('2');
        input.value = adapter.inputAttrs().value;
        expect(new FormData(form).get(`ctrl-${mode}`)).toBe('2');

        outside.focus();
        expect(onChange).toHaveBeenCalledTimes(1);
        expect(onChange).toHaveBeenLastCalledWith(2, expect.any(FocusEvent));
        expect(backing()).toBe(2);
        expect(input.value).toBe('2');
        expect(new FormData(form).get(`ctrl-${mode}`)).toBe('2');
      } finally {
        form.remove();
        outside.remove();
      }
    }
  });

  it('resolves completed pending reset before immediate Increment on controlled signals', async () => {
    for (const mode of ['readonly', 'writable'] as const) {
      const backing = signal<number | undefined>(9);
      const onChange = vi.fn((next: number) => {
        if (Number.isFinite(next)) {
          backing.set(next);
        }
      });
      const adapter = createAngularNumberInput({
        value: mode === 'readonly' ? backing.asReadonly() : backing,
        step: 1,
        name: `step-${mode}`,
        onChange
      });

      const form = document.createElement('form');
      const input = document.createElement('input');
      input.type = 'number';
      input.step = '1';
      input.name = `step-${mode}`;
      input.value = adapter.inputValue();
      const inc = document.createElement('button');
      inc.type = 'button';

      form.append(input, inc);
      document.body.appendChild(form);
      form.addEventListener('reset', event => adapter.onReset(event, input));
      inc.addEventListener('click', event =>
        adapter.onIncrementClick(event, input)
      );

      try {
        // Same JS stack: form.reset() then inc.click() must step from authoritative parent 9 -> 10 (not 1).
        form.reset();
        inc.click();
        expect(onChange).toHaveBeenLastCalledWith(10, expect.any(Event));
        expect(backing()).toBe(10);
        expect(adapter.inputValue()).toBe('10');

        await new Promise(resolve => setTimeout(resolve, 0));
        expect(backing()).toBe(10);
        expect(adapter.inputValue()).toBe('10');
      } finally {
        form.remove();
      }
    }

    // Read-only signal at 2 with unaccepted draft 9: accepted reset + immediate Increment yields 3; canceled yields 10.
    const roBacking = signal<number | undefined>(2);
    const onRoChange = vi.fn();
    const roAdapter = createAngularNumberInput({
      value: roBacking.asReadonly(),
      step: 1,
      name: 'roDraftStep',
      onChange: onRoChange
    });
    const form = document.createElement('form');
    const input = document.createElement('input');
    input.type = 'number';
    input.step = '1';
    input.name = 'roDraftStep';
    input.value = '2';
    form.append(input);
    document.body.appendChild(form);
    form.addEventListener('reset', event => roAdapter.onReset(event, input));

    try {
      input.value = '9';
      roAdapter.onInput({ target: input } as unknown as Event);
      form.reset();
      expect(roAdapter.stepUp(1, input)).toBe(3);

      input.value = '9';
      roAdapter.onInput({ target: input } as unknown as Event);
      const cancel = (e: Event) => e.preventDefault();
      form.addEventListener('reset', cancel);
      form.reset();
      expect(roAdapter.stepUp(1, input)).toBe(10);
      form.removeEventListener('reset', cancel);
    } finally {
      form.remove();
    }
  });

  it('delivers deferred blur once on late-canceled reset, discards on accepted reset, never replays on spinner revisit, and never overwrites newer edits', async () => {
    for (const origin of ['input', 'spinner'] as const) {
      const onChange = vi.fn();
      const adapter = createAngularNumberInput({
        defaultValue: 2,
        name: `late-${origin}`,
        onChange
      });

      const form = document.createElement('form');
      const input = document.createElement('input');
      input.type = 'number';
      input.name = `late-${origin}`;
      input.setAttribute('value', adapter.defaultValue);
      input.value = adapter.inputValue();
      const buttons = document.createElement('div');
      const inc = document.createElement('button');
      inc.type = 'button';
      inc.setAttribute('data-number-input-action', 'increment');
      buttons.append(inc);
      const outside = document.createElement('button');
      outside.type = 'button';

      form.append(input, buttons);
      document.body.append(form, outside);

      input.addEventListener('input', event => adapter.onInput(event));
      input.addEventListener('blur', event => adapter.onBlur(event, buttons));
      inc.addEventListener('blur', event =>
        adapter.onButtonBlur(event, input, buttons)
      );

      let shouldCancel = true;
      form.addEventListener('reset', event => adapter.onReset(event, input));
      form.addEventListener('reset', () => {
        outside.focus();
      });
      form.addEventListener('reset', event => {
        if (shouldCancel) {
          event.preventDefault();
        }
      });

      try {
        // 1. Late cancellation: exit during dispatch does NOT commit early, then commits 9 exactly once after dispatch.
        input.focus();
        input.value = '9';
        input.dispatchEvent(new Event('input', { bubbles: true }));
        if (origin === 'spinner') {
          inc.focus();
        }
        onChange.mockClear();

        form.reset();
        expect(onChange).not.toHaveBeenCalled();

        await new Promise(resolve => setTimeout(resolve, 0));
        expect(onChange).toHaveBeenCalledTimes(1);
        expect(onChange).toHaveBeenLastCalledWith(9, expect.any(FocusEvent));
        expect(input.value).toBe('9');

        // Revisiting the spinner without editing must NOT replay a stale change.
        onChange.mockClear();
        inc.focus();
        outside.focus();
        expect(onChange).not.toHaveBeenCalled();

        // 2. Accepted reset: exit during dispatch discards stale 9, and revisiting spinner emits nothing.
        shouldCancel = false;
        input.focus();
        input.value = '9';
        input.dispatchEvent(new Event('input', { bubbles: true }));
        if (origin === 'spinner') {
          inc.focus();
        }
        onChange.mockClear();

        form.reset();
        await new Promise(resolve => setTimeout(resolve, 0));
        expect(onChange).not.toHaveBeenCalled();
        expect(adapter.value()).toBe(2);
        expect(input.value).toBe('2');

        inc.focus();
        outside.focus();
        expect(onChange).not.toHaveBeenCalled();

        // 3. Newer edit before settlement cancels deferred blur and is not overwritten.
        shouldCancel = true;
        input.focus();
        input.value = '9';
        input.dispatchEvent(new Event('input', { bubbles: true }));
        if (origin === 'spinner') {
          inc.focus();
        }
        onChange.mockClear();

        form.reset();
        adapter.setValue(6);
        await new Promise(resolve => setTimeout(resolve, 0));
        expect(onChange).not.toHaveBeenCalled();
        expect(adapter.value()).toBe(6);
      } finally {
        form.remove();
        outside.remove();
      }
    }
  });

  it('defers blur without early callbacks when a form capture reset listener registered after mount moves focus from input or spinner in light DOM and Shadow DOM', async () => {
    for (const domMode of ['light', 'shadow'] as const) {
      for (const origin of ['input', 'spinner'] as const) {
        const backing = signal<number | undefined>(2);
        const onChange = vi.fn((next: number) => {
          if (Number.isFinite(next)) {
            backing.set(next);
          }
        });
        const adapter = createAngularNumberInput({
          value: backing.asReadonly(),
          name: `cap-${domMode}-${origin}`,
          onChange
        });

        const host = document.createElement('div');
        const container: HTMLElement | ShadowRoot =
          domMode === 'shadow' ? host.attachShadow({ mode: 'open' }) : host;
        const form = document.createElement('form');
        const input = document.createElement('input');
        input.type = 'number';
        input.name = `cap-${domMode}-${origin}`;
        input.setAttribute('value', adapter.defaultValue);
        input.value = adapter.inputValue();
        const buttons = document.createElement('div');
        const inc = document.createElement('button');
        inc.type = 'button';
        inc.setAttribute('data-number-input-action', 'increment');
        buttons.append(inc);
        const outside = document.createElement('button');
        outside.type = 'button';

        form.append(input, buttons);
        container.append(form);
        document.body.append(host, outside);

        input.addEventListener('input', event => adapter.onInput(event));
        input.addEventListener('blur', event => adapter.onBlur(event, buttons));
        inc.addEventListener('blur', event =>
          adapter.onButtonBlur(event, input, buttons)
        );
        let shouldCancel = false;
        form.addEventListener('reset', event => {
          adapter.onReset(event, input);
          if (shouldCancel) {
            event.preventDefault();
          }
        });

        // Registered AFTER mount in capture phase — runs before bubble adapter.onReset.
        form.addEventListener(
          'reset',
          () => {
            outside.focus();
          },
          true
        );

        try {
          // 1. Accepted reset: zero callbacks during or after dispatch, parent stays 2.
          shouldCancel = false;
          input.focus();
          input.value = '9';
          input.dispatchEvent(new Event('input', { bubbles: true }));
          if (origin === 'spinner') {
            inc.focus();
          }
          onChange.mockClear();

          form.reset();
          expect(onChange).not.toHaveBeenCalled();
          expect(backing()).toBe(2);

          await new Promise(resolve => setTimeout(resolve, 0));
          expect(onChange).not.toHaveBeenCalled();
          expect(backing()).toBe(2);
          expect(input.value).toBe('2');
          expect(new FormData(form).get(`cap-${domMode}-${origin}`)).toBe('2');

          // Revisiting spinner emits nothing.
          inc.focus();
          outside.focus();
          expect(onChange).not.toHaveBeenCalled();

          // 2. Canceled reset: no early callback during dispatch, commits 9 once after dispatch.
          shouldCancel = true;
          input.focus();
          input.value = '9';
          input.dispatchEvent(new Event('input', { bubbles: true }));
          if (origin === 'spinner') {
            inc.focus();
          }
          onChange.mockClear();

          form.reset();
          expect(onChange).not.toHaveBeenCalled();

          await new Promise(resolve => setTimeout(resolve, 0));
          expect(onChange).toHaveBeenCalledTimes(1);
          expect(onChange).toHaveBeenLastCalledWith(9, expect.any(FocusEvent));
          expect(backing()).toBe(9);

          inc.focus();
          outside.focus();
          expect(onChange).toHaveBeenCalledTimes(1);

          // 3. Parent substitution + canceled reset with capture focus move: emits 5, not stale 9.
          backing.set(2);
          input.value = adapter.inputValue();
          onChange.mockClear();
          input.focus();
          input.value = '9';
          input.dispatchEvent(new Event('input', { bubbles: true }));
          if (origin === 'spinner') {
            inc.focus();
          }
          backing.set(5);
          form.reset();
          expect(onChange).not.toHaveBeenCalled();
          await new Promise(resolve => setTimeout(resolve, 0));
          expect(onChange).toHaveBeenCalledTimes(1);
          expect(onChange).toHaveBeenLastCalledWith(5, expect.any(FocusEvent));
          expect(backing()).toBe(5);
          expect(input.value).toBe('5');

          // 4. Ordinary exit (no active reset) still notifies synchronously.
          onChange.mockClear();
          input.focus();
          input.value = '7';
          input.dispatchEvent(new Event('input', { bubbles: true }));
          if (origin === 'spinner') {
            inc.focus();
          }
          outside.focus();
          expect(onChange).toHaveBeenCalledTimes(1);
          expect(onChange).toHaveBeenLastCalledWith(7, expect.any(FocusEvent));
          expect(backing()).toBe(7);
        } finally {
          host.remove();
          outside.remove();
        }
      }
    }
  });

  it('registers a fresh ShadowRoot on focus before the first reset when the field is untouched', async () => {
    for (const shouldCancel of [false, true]) {
      const backing = signal<number | undefined>(2);
      const onChange = vi.fn<(value: number, event?: Event) => void>(next => {
        if (Number.isFinite(next)) {
          backing.set(next);
        }
      });
      const adapter = createAngularNumberInput({
        value: backing.asReadonly(),
        name: `fresh-shadow-${shouldCancel ? 'cancel' : 'accept'}`,
        onChange
      });

      const host = document.createElement('div');
      const shadow = host.attachShadow({ mode: 'open' });
      const form = document.createElement('form');
      const input = document.createElement('input');
      input.type = 'number';
      input.name = `fresh-shadow-${shouldCancel ? 'cancel' : 'accept'}`;
      input.setAttribute('value', adapter.defaultValue);
      input.value = adapter.inputValue();
      const buttons = document.createElement('div');
      const inc = document.createElement('button');
      inc.type = 'button';
      inc.setAttribute('data-number-input-action', 'increment');
      buttons.append(inc);
      const outside = document.createElement('button');
      outside.type = 'button';

      form.append(input, buttons);
      shadow.append(form);
      document.body.append(host, outside);

      input.addEventListener('focus', event => adapter.onFocus(event));
      input.addEventListener('blur', event => adapter.onBlur(event, buttons));
      inc.addEventListener('focus', event => adapter.onFocus(event, input));
      inc.addEventListener('blur', event =>
        adapter.onButtonBlur(event, input, buttons)
      );
      form.addEventListener('reset', event => {
        adapter.onReset(event, input);
        if (shouldCancel) {
          event.preventDefault();
        }
      });
      form.addEventListener(
        'reset',
        () => {
          outside.focus();
        },
        true
      );

      try {
        // Fresh shadow root: focus untouched input at 2 with NO prior input, blur, or reset.
        input.focus();
        form.reset();

        expect(onChange).not.toHaveBeenCalled();
        expect(backing()).toBe(2);

        await new Promise(resolve => setTimeout(resolve, 0));

        expect(onChange.mock.calls.map(([next]) => next)).toEqual(
          shouldCancel ? [2] : []
        );
        expect(
          onChange.mock.calls.every(([, event]) => event instanceof FocusEvent)
        ).toBe(true);
        expect(backing()).toBe(2);
        expect(input.value).toBe('2');
        expect(
          new FormData(form).get(
            `fresh-shadow-${shouldCancel ? 'cancel' : 'accept'}`
          )
        ).toBe('2');

        // Revisiting spinner does not emit a stale change.
        inc.focus();
        outside.focus();
        expect(onChange).toHaveBeenCalledTimes(shouldCancel ? 1 : 0);
      } finally {
        host.remove();
        outside.remove();
      }
    }
  });

  it.each([false, true])(
    'submits the new signal on the first read after reset, canceled = %s',
    async canceled => {
      const form = document.createElement('form');
      const onChange = vi.fn();
      const host = document.createElement('div');
      host.attachShadow({ mode: 'open' }).append(form);
      document.body.append(host);
      try {
        const quantity = signal<number | undefined>(9);
        const adapter = createAngularNumberInput({
          name: 'qty',
          value: quantity,
          defaultValue: 2,
          onChange
        });
        const input = document.createElement('input');
        input.type = 'number';
        input.name = 'qty';
        input.defaultValue = adapter.defaultValue;
        input.value = adapter.inputValue();
        form.append(input);
        form.addEventListener('reset', event => adapter.onReset(event));
        form.addEventListener('reset', event => {
          quantity.set(5);
          if (canceled) event.preventDefault();
        });

        // The input has never received focus. The adapter only knows its name.
        form.reset();
        const data = new FormData(form);
        form.dispatchEvent(
          Object.assign(new Event('formdata'), { formData: data })
        );
        expect(data.get('qty')).toBe('5');
        expect(input.value).toBe('5');
        await new Promise(resolve => setTimeout(resolve, 0));
        expect(onChange).not.toHaveBeenCalled();
        input.value = '7';
        form.dispatchEvent(new Event('submit'));
        expect(input.value).toBe('7');
      } finally {
        host.remove();
      }
    }
  );

  it.each([false, true])(
    'keeps the previous signal when a second reset is canceled, first canceled = %s',
    async canceled => {
      const shadow = document
        .createElement('div')
        .attachShadow({ mode: 'open' });
      const form = document.createElement('form');
      const input = document.createElement('input');
      input.type = 'number';
      input.name = 'qty';
      input.defaultValue = '2';
      input.value = '9';
      form.append(input);
      shadow.append(form);
      const quantity = signal<number | undefined>(9);
      const adapter = createAngularNumberInput({
        name: 'qty',
        value: quantity
      });
      form.addEventListener('reset', event => adapter.onReset(event));
      form.addEventListener(
        'reset',
        event => {
          quantity.set(5);
          if (canceled) event.preventDefault();
        },
        { once: true }
      );
      form.reset();
      form.addEventListener('reset', event => event.preventDefault(), {
        once: true
      });
      form.reset();
      const data = new FormData(form);
      form.dispatchEvent(
        Object.assign(new Event('formdata'), { formData: data })
      );
      expect(data.get('qty')).toBe('5');
      await new Promise(resolve => setTimeout(resolve, 0));
      expect(input.value).toBe('5');
    }
  );

  it('restores an unfocused controlled field after the shadow root clears the reset target', async () => {
    const shadow = document.createElement('div').attachShadow({ mode: 'open' });
    const form = document.createElement('form');
    const input = document.createElement('input');
    input.type = 'number';
    input.name = 'qty';
    input.defaultValue = '2';
    input.value = '9';
    form.append(input);
    shadow.append(form);
    const adapter = createAngularNumberInput({ name: 'qty', value: signal(9) });
    form.addEventListener('reset', event => adapter.onReset(event));
    form.reset();
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(input.value).toBe('9');
  });
});
