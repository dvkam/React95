import { createRoot, createSignal, flush } from 'solid-js';
import { describe, expect, it, vi } from 'vitest';

import {
  NUMBER_INPUT_CLASS_NAME,
  NUMBER_INPUT_CLASS_NAMES,
  createNumberInput,
  type NumberInputVariant
} from './solid';

function mountInRoot<T>(setup: () => T): {
  readonly result: T;
  readonly dispose: () => void;
} {
  let dispose = () => {};
  const result = createRoot(cleanup => {
    dispose = cleanup;
    return setup();
  });
  return { result, dispose };
}

function mountNumberInputDom(
  adapter: ReturnType<typeof createNumberInput>,
  parent: HTMLElement
): {
  readonly root: HTMLDivElement;
  readonly field: HTMLDivElement;
  readonly input: HTMLInputElement;
  readonly buttons: HTMLDivElement;
  readonly increment: HTMLButtonElement;
  readonly decrement: HTMLButtonElement;
  readonly syncDom: () => void;
} {
  const root = document.createElement('div');
  const field = document.createElement('div');
  const input = document.createElement('input');
  const buttons = document.createElement('div');
  const increment = document.createElement('button');
  const decrement = document.createElement('button');

  field.appendChild(input);
  buttons.appendChild(increment);
  buttons.appendChild(decrement);
  root.appendChild(field);
  root.appendChild(buttons);
  parent.appendChild(root);

  const syncDom = () => {
    const rootProps = adapter.getRootProps();
    root.setAttribute('data-variant', rootProps['data-variant']);
    if (rootProps['data-disabled'] !== undefined) {
      root.setAttribute('data-disabled', '');
    } else {
      root.removeAttribute('data-disabled');
    }
    if (rootProps['data-readonly'] !== undefined) {
      root.setAttribute('data-readonly', '');
    } else {
      root.removeAttribute('data-readonly');
    }
    root.className = rootProps.class ?? '';

    const fieldProps = adapter.getFieldProps();
    field.className = fieldProps.class ?? '';

    const inputProps = adapter.getInputProps();
    input.type = inputProps.type;
    if (inputProps.min !== undefined) {
      input.min = String(inputProps.min);
    } else {
      input.removeAttribute('min');
    }
    if (inputProps.max !== undefined) {
      input.max = String(inputProps.max);
    } else {
      input.removeAttribute('max');
    }
    input.step = String(inputProps.step);
    input.disabled = Boolean(inputProps.disabled);
    input.readOnly = Boolean(inputProps.readonly);
    if (inputProps.id !== undefined) {
      input.id = inputProps.id;
    }
    if (inputProps.name !== undefined) {
      input.name = inputProps.name;
    }
    if (inputProps['aria-label'] !== undefined) {
      input.setAttribute('aria-label', inputProps['aria-label']);
    }
    input.className = inputProps.class ?? '';
    input.value = inputProps.value;
    inputProps.ref(input);

    const buttonsProps = adapter.getButtonsProps();
    buttons.className = buttonsProps.class ?? '';
    buttonsProps.ref(buttons);

    const incProps = adapter.getIncrementButtonProps();
    increment.type = incProps.type;
    increment.setAttribute('aria-label', incProps['aria-label']);
    increment.setAttribute(
      'data-number-input-action',
      incProps['data-number-input-action']
    );
    increment.disabled = Boolean(incProps.disabled);
    increment.className = incProps.class ?? '';
    incProps.ref(increment);

    const decProps = adapter.getDecrementButtonProps();
    decrement.type = decProps.type;
    decrement.setAttribute('aria-label', decProps['aria-label']);
    decrement.setAttribute(
      'data-number-input-action',
      decProps['data-number-input-action']
    );
    decrement.disabled = Boolean(decProps.disabled);
    decrement.className = decProps.class ?? '';
    decProps.ref(decrement);
  };

  syncDom();

  input.addEventListener('input', event => {
    adapter.getInputProps().onInput(event);
    flush();
    syncDom();
  });
  input.addEventListener('keydown', event => {
    adapter.getInputProps().onKeyDown(event);
    flush();
    syncDom();
  });
  input.addEventListener('blur', event => {
    adapter.getInputProps().onBlur(event);
    flush();
    syncDom();
  });
  increment.addEventListener('click', event => {
    adapter.getIncrementButtonProps().onClick(event);
    flush();
    syncDom();
  });
  decrement.addEventListener('click', event => {
    adapter.getDecrementButtonProps().onClick(event);
    flush();
    syncDom();
  });

  return { root, field, input, buttons, increment, decrement, syncDom };
}

describe('NumberInput Solid adapter (kit95/number-input/solid)', () => {
  it('stops at 4 when min is 0, max is 5, and step is 2 (headless and DOM)', () => {
    const onChange = vi.fn();
    const { result: headless, dispose: disposeHeadless } = mountInRoot(() =>
      createNumberInput({
        defaultValue: 4,
        min: 0,
        max: 5,
        step: 2,
        onChange
      })
    );

    try {
      expect(headless.value()).toBe(4);
      expect(headless.stepUp()).toBe(4);
      flush();
      expect(headless.value()).toBe(4);
      expect(onChange).toHaveBeenLastCalledWith(4, undefined);

      expect(headless.stepDown()).toBe(2);
      flush();
      expect(headless.value()).toBe(2);

      expect(headless.stepUp()).toBe(4);
      flush();
      expect(headless.value()).toBe(4);

      expect(headless.stepUp()).toBe(4);
      flush();
      expect(headless.value()).toBe(4);
    } finally {
      disposeHeadless();
    }

    const container = document.createElement('div');
    document.body.appendChild(container);
    const domChange = vi.fn();
    const { result: domAdapter, dispose: disposeDom } = mountInRoot(() =>
      createNumberInput({
        defaultValue: 4,
        min: 0,
        max: 5,
        step: 2,
        ariaLabel: 'Even count',
        onChange: domChange
      })
    );

    try {
      const dom = mountNumberInputDom(domAdapter, container);
      dom.increment.click();
      expect(dom.input.value).toBe('4');
      expect(dom.input.validity.valid).toBe(true);
      expect(dom.input.validity.stepMismatch).toBe(false);
      expect(domAdapter.value()).toBe(4);
      expect(domChange).toHaveBeenLastCalledWith(4, expect.any(Event));

      dom.decrement.click();
      expect(dom.input.value).toBe('2');
      expect(dom.input.validity.valid).toBe(true);
      expect(domAdapter.value()).toBe(2);

      dom.increment.click();
      expect(dom.input.value).toBe('4');
      dom.increment.click();
      expect(dom.input.value).toBe('4');
      expect(dom.input.validity.valid).toBe(true);
    } finally {
      container.remove();
      disposeDom();
    }
  });

  it('steps accurately with step 0.001 without floating-point drift', () => {
    const container = document.createElement('div');
    document.body.appendChild(container);
    const onChange = vi.fn();
    const { result: adapter, dispose } = mountInRoot(() =>
      createNumberInput({
        defaultValue: 0,
        step: 0.001,
        ariaLabel: 'Precision',
        onChange
      })
    );

    try {
      const dom = mountNumberInputDom(adapter, container);
      dom.increment.click();
      expect(dom.input.value).toBe('0.001');
      expect(adapter.value()).toBe(0.001);

      dom.increment.click();
      expect(dom.input.value).toBe('0.002');
      expect(adapter.value()).toBe(0.002);

      dom.decrement.click();
      expect(dom.input.value).toBe('0.001');
      expect(adapter.value()).toBe(0.001);

      dom.decrement.click();
      expect(dom.input.value).toBe('0');
      expect(adapter.value()).toBe(0);
      expect(onChange).toHaveBeenLastCalledWith(0, expect.any(Event));
    } finally {
      container.remove();
      dispose();
    }
  });

  it('supports controlled reactive signals for value, constraints, disabled, readOnly, and variant', () => {
    const { result, dispose } = mountInRoot(() => {
      const [val, setVal] = createSignal<number | undefined>(2);
      const [max, setMax] = createSignal(5);
      const [readOnly, setReadOnly] = createSignal(false);
      const [disabled, setDisabled] = createSignal(false);
      const [variant, setVariant] = createSignal<NumberInputVariant>('default');

      const adapter = createNumberInput({
        value: val,
        min: 0,
        max,
        step: 2,
        readOnly,
        disabled,
        variant,
        onChange: next => setVal(next)
      });

      return {
        adapter,
        val,
        setVal,
        setMax,
        setReadOnly,
        setDisabled,
        setVariant
      };
    });

    try {
      const { adapter, val, setMax, setReadOnly, setDisabled, setVariant } =
        result;
      expect(adapter.value()).toBe(2);
      expect(adapter.inputValue()).toBe('2');
      expect(adapter.stepUp()).toBe(4);
      flush();
      expect(val()).toBe(4);
      expect(adapter.stepUp()).toBe(4);
      flush();
      expect(val()).toBe(4);

      setMax(10);
      flush();
      expect(adapter.stepUp()).toBe(6);
      flush();
      expect(val()).toBe(6);

      setReadOnly(true);
      setVariant('flat');
      flush();
      expect(adapter.readOnly()).toBe(true);
      expect(adapter.buttonsDisabled()).toBe(true);
      expect(adapter.variant()).toBe('flat');
      expect(adapter.getRootProps()['data-readonly']).toBe('');
      expect(adapter.getRootProps()['data-variant']).toBe('flat');
      expect(adapter.getInputProps().readonly).toBe(true);
      expect(adapter.getIncrementButtonProps().disabled).toBe(true);
      expect(adapter.getDecrementButtonProps().disabled).toBe(true);
      expect(adapter.stepUp()).toBeUndefined();
      expect(val()).toBe(6);

      setReadOnly(false);
      setDisabled(true);
      flush();
      expect(adapter.disabled()).toBe(true);
      expect(adapter.buttonsDisabled()).toBe(true);
      expect(adapter.getRootProps()['data-disabled']).toBe('');
      expect(adapter.getInputProps().disabled).toBe(true);
      expect(adapter.stepDown()).toBeUndefined();
    } finally {
      dispose();
    }
  });

  it('uses Kit95 classes by default and honors styled: false', () => {
    const { result, dispose } = mountInRoot(() => ({
      headless: createNumberInput({
        styled: false,
        defaultValue: 3,
        incrementLabel: 'Add one',
        decrementLabel: 'Subtract one'
      }),
      styled: createNumberInput({
        defaultValue: 3
      })
    }));

    try {
      const { headless, styled } = result;
      expect(headless.getRootProps().class).toBeUndefined();
      expect(headless.getFieldProps().class).toBeUndefined();
      expect(headless.getInputProps().class).toBeUndefined();
      expect(headless.getButtonsProps().class).toBeUndefined();
      expect(headless.getIncrementButtonProps().class).toBeUndefined();
      expect(headless.getDecrementButtonProps().class).toBeUndefined();
      expect(headless.getIconProps('up').class).toBeUndefined();
      expect(headless.getIconProps('down')['aria-hidden']).toBe('true');
      expect(headless.getIncrementButtonProps()['aria-label']).toBe('Add one');
      expect(headless.getDecrementButtonProps()['aria-label']).toBe(
        'Subtract one'
      );

      expect(headless.getRootProps({ className: 'custom-root' }).class).toBe(
        'custom-root'
      );

      expect(styled.getRootProps().class).toBe(NUMBER_INPUT_CLASS_NAME);
      expect(styled.getFieldProps().class).toBe(NUMBER_INPUT_CLASS_NAMES.field);
      expect(styled.getInputProps().class).toBe(NUMBER_INPUT_CLASS_NAMES.input);
      expect(styled.getButtonsProps().class).toBe(
        NUMBER_INPUT_CLASS_NAMES.buttons
      );
      expect(styled.getIncrementButtonProps().class).toBe(
        NUMBER_INPUT_CLASS_NAMES.button
      );
      expect(styled.getDecrementButtonProps().class).toBe(
        NUMBER_INPUT_CLASS_NAMES.button
      );
      expect(styled.getIconProps('up').class).toBe(
        `${NUMBER_INPUT_CLASS_NAMES.icon} ${NUMBER_INPUT_CLASS_NAMES.iconUp}`
      );
      expect(styled.getIconProps('down').class).toBe(
        `${NUMBER_INPUT_CLASS_NAMES.icon} ${NUMBER_INPUT_CLASS_NAMES.iconDown}`
      );
      expect(styled.getRootProps({ className: 'extra' }).class).toBe(
        `${NUMBER_INPUT_CLASS_NAME} extra`
      );
    } finally {
      dispose();
    }
  });

  it('preserves native form submission, FormData, form reset, and skips duplicate blur when moving to spin buttons', async () => {
    const form = document.createElement('form');
    document.body.appendChild(form);
    const onSubmit = vi.fn((event: Event) => event.preventDefault());
    form.addEventListener('submit', onSubmit);

    const onChange = vi.fn();
    const { result: adapter, dispose } = mountInRoot(() =>
      createNumberInput({
        defaultValue: 2,
        min: 0,
        max: 10,
        step: 2,
        name: 'qty',
        ariaLabel: 'Quantity',
        onChange
      })
    );

    try {
      const dom = mountNumberInputDom(adapter, form);
      expect(dom.increment.type).toBe('button');
      expect(dom.decrement.type).toBe('button');

      dom.input.focus();
      dom.input.dispatchEvent(
        new FocusEvent('blur', { relatedTarget: dom.increment })
      );
      expect(onChange).not.toHaveBeenCalled();

      dom.increment.click();
      expect(onSubmit).not.toHaveBeenCalled();
      expect(adapter.value()).toBe(4);
      expect(new FormData(form).get('qty')).toBe('4');
      expect(form.checkValidity()).toBe(true);
      expect(onChange).toHaveBeenCalledTimes(1);
      expect(onChange).toHaveBeenLastCalledWith(4, expect.any(Event));

      dom.input.dispatchEvent(
        new FocusEvent('blur', { relatedTarget: document.body })
      );
      expect(onChange).toHaveBeenCalledTimes(2);
      expect(onChange).toHaveBeenLastCalledWith(4, expect.any(FocusEvent));

      form.reset();
      await new Promise(resolve => setTimeout(resolve, 0));
      flush();
      dom.syncDom();
      expect(adapter.value()).toBe(2);
      expect(dom.input.value).toBe('2');
      expect(new FormData(form).get('qty')).toBe('2');
    } finally {
      form.remove();
      dispose();
    }
  });

  it('supports ArrowUp and ArrowDown keyboard stepping in controlled mode', () => {
    const container = document.createElement('div');
    document.body.appendChild(container);
    const onChange = vi.fn();

    const { result, dispose } = mountInRoot(() => {
      const [val, setVal] = createSignal<number | undefined>(4);
      const [isReadOnly, setIsReadOnly] = createSignal(false);
      const adapter = createNumberInput({
        value: val,
        min: 0,
        max: 5,
        step: 2,
        readOnly: isReadOnly,
        ariaLabel: 'Even count',
        onChange: next => {
          onChange(next);
          setVal(next);
        }
      });
      return { adapter, setIsReadOnly };
    });

    try {
      const dom = mountNumberInputDom(result.adapter, container);

      const upEvent = new KeyboardEvent('keydown', {
        key: 'ArrowUp',
        cancelable: true
      });
      dom.input.dispatchEvent(upEvent);
      expect(upEvent.defaultPrevented).toBe(true);
      expect(onChange).toHaveBeenLastCalledWith(4);
      expect(result.adapter.value()).toBe(4);

      const downEvent = new KeyboardEvent('keydown', {
        key: 'ArrowDown',
        cancelable: true
      });
      dom.input.dispatchEvent(downEvent);
      expect(downEvent.defaultPrevented).toBe(true);
      expect(onChange).toHaveBeenLastCalledWith(2);
      expect(result.adapter.value()).toBe(2);

      result.setIsReadOnly(true);
      flush();
      dom.syncDom();
      const readOnlyEvent = new KeyboardEvent('keydown', {
        key: 'ArrowUp',
        cancelable: true
      });
      dom.input.dispatchEvent(readOnlyEvent);
      expect(readOnlyEvent.defaultPrevented).toBe(false);
      expect(result.adapter.value()).toBe(2);
    } finally {
      container.remove();
      dispose();
    }
  });

  it.each([true, false])(
    'resets a field inserted after the ref microtask, controlled=%s',
    async controlled => {
      const form = document.body.appendChild(document.createElement('form'));
      const other = document.body.appendChild(document.createElement('form'));
      const input = document.createElement('input');
      input.type = 'number';
      input.name = 'qty';
      const { result: adapter, dispose } = mountInRoot(() =>
        createNumberInput(controlled ? { value: 2 } : { defaultValue: 2 })
      );
      onTestFinished(() => {
        dispose();
        form.remove();
        other.remove();
      });
      const props = adapter.getInputProps();
      input.value = props.value;
      props.ref(input);
      input.addEventListener('input', props.onInput);
      await Promise.resolve();
      form.append(input);
      input.value = '4';
      input.dispatchEvent(new Event('input'));
      flush();
      const settle = async () => {
        await new Promise(resolve => setTimeout(resolve, 0));
        flush();
      };
      other.reset();
      await settle();
      expect(input).toHaveValue(4);
      form.addEventListener('reset', e => e.preventDefault(), { once: true });
      form.reset();
      await settle();
      expect(input).toHaveValue(4);
      form.reset();
      const formData = new FormData(form);
      form.dispatchEvent(Object.assign(new Event('formdata'), { formData }));
      expect(formData.get('qty')).toBe('2');
      await settle();
      expect(input).toHaveValue(2);
      expect(adapter.value()).toBe(2);
    }
  );

  it('detaches form reset listener on owner cleanup', async () => {
    const form = document.createElement('form');
    document.body.appendChild(form);

    const { result: adapter, dispose } = mountInRoot(() =>
      createNumberInput({
        defaultValue: 2,
        min: 0,
        max: 10,
        step: 2,
        name: 'qty',
        ariaLabel: 'Quantity'
      })
    );

    try {
      const dom = mountNumberInputDom(adapter, form);
      dom.increment.click();
      expect(adapter.value()).toBe(4);

      dispose();
      form.reset();
      await Promise.resolve();
      flush();
      expect(adapter.value()).toBe(4);
    } finally {
      form.remove();
    }
  });

  it('restores controlled input DOM value and uncontrolled defaultValue after form.reset()', async () => {
    const form = document.createElement('form');
    document.body.appendChild(form);

    const { result, dispose } = mountInRoot(() => {
      const [even, setEven] = createSignal<number | undefined>(4);
      const controlled = createNumberInput({
        value: even,
        min: 0,
        max: 5,
        step: 2,
        name: 'evenCount',
        ariaLabel: 'Even count',
        onChange: next => setEven(Number.isNaN(next) ? undefined : next)
      });
      const uncontrolled = createNumberInput({
        defaultValue: 0,
        step: 0.001,
        name: 'precision',
        ariaLabel: 'Precision'
      });
      return { controlled, uncontrolled, even };
    });

    try {
      const controlledDom = mountNumberInputDom(result.controlled, form);
      const uncontrolledDom = mountNumberInputDom(result.uncontrolled, form);

      // Edit uncontrolled precision input before resetting the form
      uncontrolledDom.increment.click();
      expect(result.uncontrolled.value()).toBe(0.001);
      expect(uncontrolledDom.input.value).toBe('0.001');

      // Native form.reset() blanks controlled input (no defaultValue attr) while signal stays 4
      form.reset();
      await new Promise(resolve => setTimeout(resolve, 0));
      flush();

      expect(result.even()).toBe(4);
      expect(controlledDom.input.value).toBe('4');
      expect(new FormData(form).get('evenCount')).toBe('4');

      expect(result.uncontrolled.value()).toBe(0);
      expect(uncontrolledDom.input.value).toBe('0');
      expect(new FormData(form).get('precision')).toBe('0');
    } finally {
      form.remove();
      dispose();
    }
  });

  it('propagates deliberate clears as NaN in controlled mode and keeps signal, input, and FormData empty after blur', () => {
    const form = document.createElement('form');
    document.body.appendChild(form);
    const changes: number[] = [];

    const { result, dispose } = mountInRoot(() => {
      const [val, setVal] = createSignal<number | undefined>(4);
      const adapter = createNumberInput({
        value: val,
        min: 0,
        max: 5,
        step: 2,
        name: 'evenCount',
        ariaLabel: 'Even count',
        onChange: next => {
          changes.push(next);
          setVal(Number.isNaN(next) ? undefined : next);
        }
      });
      return { adapter, val };
    });

    try {
      const dom = mountNumberInputDom(result.adapter, form);
      expect(result.val()).toBe(4);
      expect(dom.input.value).toBe('4');
      expect(new FormData(form).get('evenCount')).toBe('4');

      // Incomplete edit (badInput) should NOT emit onChange
      Object.defineProperty(dom.input, 'validity', {
        configurable: true,
        value: { badInput: true, valid: false, stepMismatch: false }
      });
      dom.input.value = '';
      dom.input.dispatchEvent(new Event('input', { bubbles: true }));
      expect(changes).toEqual([]);
      expect(result.val()).toBe(4);

      // Restore normal validity and perform a deliberate clear
      Object.defineProperty(dom.input, 'validity', {
        configurable: true,
        value: { badInput: false, valid: true, stepMismatch: false }
      });
      dom.input.value = '';
      dom.input.dispatchEvent(new Event('input', { bubbles: true }));
      expect(changes.length).toBe(1);
      expect(Number.isNaN(changes[0])).toBe(true);
      expect(result.val()).toBeUndefined();
      expect(dom.input.value).toBe('');
      expect(new FormData(form).get('evenCount')).toBe('');

      // Blur after clearing must not restore the old 4
      dom.input.dispatchEvent(
        new FocusEvent('blur', { relatedTarget: document.body })
      );
      expect(result.val()).toBeUndefined();
      expect(dom.input.value).toBe('');
      expect(new FormData(form).get('evenCount')).toBe('');
      expect(Number.isNaN(changes[changes.length - 1])).toBe(true);

      // Programmatic setValue(undefined) also propagates NaN
      result.adapter.setValue(4);
      flush();
      expect(result.val()).toBe(4);
      result.adapter.setValue(undefined);
      flush();
      expect(result.val()).toBeUndefined();
      expect(Number.isNaN(changes[changes.length - 1])).toBe(true);
    } finally {
      form.remove();
      dispose();
    }
  });

  it('leaves current value unchanged on canceled reset and never commits stale edits on blur after a successful reset', async () => {
    const form = document.createElement('form');
    document.body.appendChild(form);
    const onChange = vi.fn();

    const { result: adapter, dispose } = mountInRoot(() =>
      createNumberInput({
        name: 'qty',
        ariaLabel: 'Quantity',
        onChange
      })
    );

    try {
      const dom = mountNumberInputDom(adapter, form);

      // Edit initially empty input, then reset successfully -> blur must not commit stale edit or NaN
      dom.input.value = '5';
      dom.input.dispatchEvent(new Event('input', { bubbles: true }));
      expect(adapter.value()).toBe(5);
      onChange.mockClear();

      form.reset();
      await new Promise(resolve => setTimeout(resolve, 0));
      flush();
      dom.syncDom();
      expect(adapter.value()).toBeUndefined();
      expect(dom.input.value).toBe('');

      dom.input.dispatchEvent(
        new FocusEvent('blur', { relatedTarget: document.body })
      );
      expect(onChange).not.toHaveBeenCalled();

      // Canceled reset (even registered after adapter's listener) leaves current value unchanged
      const cancelReset = (event: Event) => {
        event.preventDefault();
      };
      form.addEventListener('reset', cancelReset);

      dom.input.value = '7';
      dom.input.dispatchEvent(new Event('input', { bubbles: true }));
      expect(adapter.value()).toBe(7);
      onChange.mockClear();

      form.reset();
      await new Promise(resolve => setTimeout(resolve, 0));
      flush();
      dom.syncDom();
      expect(adapter.value()).toBe(7);
      expect(dom.input.value).toBe('7');
      expect(new FormData(form).get('qty')).toBe('7');

      dom.input.dispatchEvent(
        new FocusEvent('blur', { relatedTarget: document.body })
      );
      expect(onChange).toHaveBeenCalledTimes(1);
      expect(onChange).toHaveBeenCalledWith(7, expect.any(FocusEvent));

      form.removeEventListener('reset', cancelReset);
    } finally {
      form.remove();
      dispose();
    }
  });

  it('re-syncs controlled initial 4 and empty uncontrolled edited to 5 when native reset runs after reset-listener microtasks (real Reset click timing)', async () => {
    const form = document.createElement('form');
    document.body.appendChild(form);
    const emptyOnChange = vi.fn();
    const controlledOnChange = vi.fn();

    const { result, dispose } = mountInRoot(() => {
      const [even, setEven] = createSignal<number | undefined>(4);
      const controlled = createNumberInput({
        value: even,
        min: 0,
        max: 5,
        step: 2,
        name: 'evenCount',
        ariaLabel: 'Even count',
        onChange: next => {
          controlledOnChange(next);
          setEven(Number.isNaN(next) ? undefined : next);
        }
      });
      const emptyUncontrolled = createNumberInput({
        name: 'emptyField',
        ariaLabel: 'Empty field',
        onChange: emptyOnChange
      });
      return { controlled, emptyUncontrolled, even };
    });

    try {
      const controlledDom = mountNumberInputDom(result.controlled, form);
      const emptyDom = mountNumberInputDom(result.emptyUncontrolled, form);

      // Edit initially empty uncontrolled field to 5
      emptyDom.input.value = '5';
      emptyDom.input.dispatchEvent(new Event('input', { bubbles: true }));
      expect(result.emptyUncontrolled.value()).toBe(5);
      expect(emptyDom.input.value).toBe('5');
      emptyOnChange.mockClear();
      controlledOnChange.mockClear();

      // Simulate Chrome real <button type="reset"> click timing:
      // 1) reset event dispatches
      // 2) reset-listener microtasks run BEFORE native control reset
      // 3) native reset restores each input's value to its defaultValue ('')
      form.dispatchEvent(new Event('reset', { cancelable: true }));
      await Promise.resolve();
      controlledDom.input.value = controlledDom.input.defaultValue;
      emptyDom.input.value = emptyDom.input.defaultValue;

      // Wait for post-native-reset macrotask sync
      await new Promise(resolve => setTimeout(resolve, 0));
      flush();

      expect(result.even()).toBe(4);
      expect(controlledDom.input.value).toBe('4');
      expect(new FormData(form).get('evenCount')).toBe('4');

      expect(result.emptyUncontrolled.value()).toBeUndefined();
      expect(emptyDom.input.value).toBe('');
      expect(new FormData(form).get('emptyField')).toBe('');

      // Subsequent blur on the reset empty field must NOT emit stale onChange(5)
      emptyDom.input.dispatchEvent(
        new FocusEvent('blur', { relatedTarget: document.body })
      );
      expect(emptyOnChange).not.toHaveBeenCalled();

      // Subsequent blur on controlled field emits 4 (never empty)
      controlledDom.input.dispatchEvent(
        new FocusEvent('blur', { relatedTarget: document.body })
      );
      expect(controlledOnChange).toHaveBeenCalledTimes(1);
      expect(controlledOnChange).toHaveBeenCalledWith(4);

      // Teardown cancels pending reset timer cleanly
      emptyDom.input.value = '9';
      emptyDom.input.dispatchEvent(new Event('input', { bubbles: true }));
      expect(result.emptyUncontrolled.value()).toBe(9);
      form.dispatchEvent(new Event('reset', { cancelable: true }));
      dispose();
      emptyDom.input.value = '';
      await new Promise(resolve => setTimeout(resolve, 0));
      flush();
      expect(result.emptyUncontrolled.value()).toBe(9);
    } finally {
      form.remove();
      dispose();
    }
  });

  it('does not clobber defaultValue 2 edited to 7 during a microtask before a later canceling reset listener runs', async () => {
    const form = document.createElement('form');
    document.body.appendChild(form);

    const { result: adapter, dispose } = mountInRoot(() =>
      createNumberInput({
        defaultValue: 2,
        name: 'qty',
        ariaLabel: 'Quantity'
      })
    );

    try {
      const dom = mountNumberInputDom(adapter, form);
      dom.input.value = '7';
      dom.input.dispatchEvent(new Event('input', { bubbles: true }));
      expect(adapter.value()).toBe(7);
      expect(dom.input.value).toBe('7');
      expect(new FormData(form).get('qty')).toBe('7');

      // Simulate Chrome running a microtask checkpoint after the adapter's reset
      // listener and BEFORE a later reset listener calls event.preventDefault()
      const resetEvent = new Event('reset', { cancelable: true });
      form.dispatchEvent(resetEvent);
      await Promise.resolve();
      flush();
      expect(adapter.value()).toBe(7);
      expect(dom.input.value).toBe('7');

      resetEvent.preventDefault();
      await new Promise(resolve => setTimeout(resolve, 0));
      flush();

      expect(adapter.value()).toBe(7);
      expect(dom.input.value).toBe('7');
      expect(new FormData(form).get('qty')).toBe('7');
    } finally {
      form.remove();
      dispose();
    }
  });

  it('does not commit stale values when form.reset() is followed synchronously by blur', () => {
    const form = document.createElement('form');
    const outside = document.createElement('button');
    outside.type = 'button';
    document.body.append(form, outside);

    const emptyOnChange = vi.fn();
    const defaultOnChange = vi.fn();
    const controlledOnChange = vi.fn();

    const { result, dispose } = mountInRoot(() => {
      const [ctrl, setCtrl] = createSignal<number | undefined>(2);
      const empty = createNumberInput({
        name: 'emptyField',
        ariaLabel: 'Empty field',
        onChange: emptyOnChange
      });
      const withDefault = createNumberInput({
        defaultValue: 2,
        name: 'defaultField',
        ariaLabel: 'Default field',
        onChange: defaultOnChange
      });
      const controlled = createNumberInput({
        value: ctrl,
        name: 'ctrlField',
        ariaLabel: 'Controlled field',
        onChange: next => {
          controlledOnChange(next);
          setCtrl(Number.isNaN(next) ? undefined : next);
        }
      });
      return { empty, withDefault, controlled, ctrl, setCtrl };
    });

    try {
      const emptyDom = mountNumberInputDom(result.empty, form);
      const defaultDom = mountNumberInputDom(result.withDefault, form);
      const ctrlDom = mountNumberInputDom(result.controlled, form);

      form.addEventListener('reset', () => {
        result.setCtrl(4);
      });

      // 1. Uncontrolled empty typed 5 -> synchronous form.reset(); outside.focus()
      emptyDom.input.focus();
      emptyDom.input.value = '5';
      emptyDom.input.dispatchEvent(new Event('input', { bubbles: true }));
      emptyOnChange.mockClear();

      form.reset();
      outside.focus();

      expect(emptyOnChange).not.toHaveBeenCalled();
      expect(result.empty.value()).toBeUndefined();
      expect(emptyDom.input.value).toBe('');
      expect(new FormData(form).get('emptyField')).toBe('');

      // 2. Uncontrolled defaultValue 2 edited to 7 -> synchronous form.reset(); outside.focus()
      defaultDom.input.focus();
      defaultDom.input.value = '7';
      defaultDom.input.dispatchEvent(new Event('input', { bubbles: true }));
      defaultOnChange.mockClear();

      form.reset();
      outside.focus();

      expect(defaultOnChange).not.toHaveBeenCalled();
      expect(result.withDefault.value()).toBe(2);
      expect(defaultDom.input.value).toBe('2');
      expect(new FormData(form).get('defaultField')).toBe('2');

      // 3. Controlled value 2 with onReset setting signal to 4 -> synchronous form.reset(); outside.focus()
      result.setCtrl(2);
      flush();
      ctrlDom.syncDom();
      ctrlDom.input.focus();
      controlledOnChange.mockClear();

      form.reset();
      outside.focus();

      expect(controlledOnChange).not.toHaveBeenCalled();
      expect(result.ctrl()).toBe(4);
      expect(result.controlled.value()).toBe(4);
      expect(ctrlDom.input.value).toBe('4');
      expect(new FormData(form).get('ctrlField')).toBe('4');
    } finally {
      form.remove();
      outside.remove();
      dispose();
    }
  });

  it('does not emit stale onChange on blur triggered after disposal (with or without form.reset())', () => {
    const runCase = (withReset: boolean) => {
      const form = document.createElement('form');
      document.body.appendChild(form);
      const onChange = vi.fn();

      const { result: adapter, dispose } = mountInRoot(() =>
        createNumberInput({
          name: 'qty',
          ariaLabel: 'Quantity',
          onChange
        })
      );

      try {
        const dom = mountNumberInputDom(adapter, form);
        dom.input.focus();
        dom.input.value = '9';
        dom.input.dispatchEvent(new Event('input', { bubbles: true }));
        flush();
        expect(adapter.value()).toBe(9);
        onChange.mockClear();

        if (withReset) {
          form.reset();
        }
        // Solid <Show> disposes the reactive scope before removing DOM nodes,
        // which triggers blur on a focused input after disposal.
        dispose();
        dom.input.dispatchEvent(
          new FocusEvent('blur', { relatedTarget: document.body })
        );
        dom.root.remove();

        expect(onChange).not.toHaveBeenCalled();
      } finally {
        form.remove();
      }
    };

    runCase(false);
    runCase(true);
  });

  it('keeps reset pending when a later reset listener moves focus during dispatch', async () => {
    const form = document.createElement('form');
    const outside = document.createElement('button');
    outside.type = 'button';
    document.body.append(form, outside);
    const onChange = vi.fn();

    const { result: adapter, dispose } = mountInRoot(() =>
      createNumberInput({
        name: 'emptyField',
        ariaLabel: 'Empty field',
        onChange
      })
    );

    try {
      const dom = mountNumberInputDom(adapter, form);
      form.addEventListener('reset', () => {
        outside.focus();
      });

      dom.input.focus();
      dom.input.value = '5';
      dom.input.dispatchEvent(new Event('input', { bubbles: true }));
      flush();
      expect(adapter.value()).toBe(5);
      onChange.mockClear();

      form.reset();
      await new Promise(resolve => setTimeout(resolve, 0));
      flush();

      expect(onChange).not.toHaveBeenCalled();
      expect(adapter.value()).toBeUndefined();
      expect(dom.input.value).toBe('');
      expect(new FormData(form).get('emptyField')).toBe('');
    } finally {
      form.remove();
      outside.remove();
      dispose();
    }
  });

  it('steps from confirmed controlled value 9 to 10 on immediate Increment after accepted form.reset()', async () => {
    const form = document.createElement('form');
    document.body.appendChild(form);
    const ctrlOnChange = vi.fn();
    const unctrlOnChange = vi.fn();

    const { result, dispose } = mountInRoot(() => {
      const [val, setVal] = createSignal<number | undefined>(9);
      const controlled = createNumberInput({
        value: val,
        step: 1,
        name: 'ctrlCount',
        ariaLabel: 'Controlled count',
        onChange: next => {
          ctrlOnChange(next);
          setVal(Number.isNaN(next) ? undefined : next);
        }
      });
      const uncontrolled = createNumberInput({
        defaultValue: 2,
        step: 1,
        name: 'unctrlCount',
        ariaLabel: 'Uncontrolled count',
        onChange: unctrlOnChange
      });
      return { controlled, uncontrolled, val };
    });

    try {
      const ctrlDom = mountNumberInputDom(result.controlled, form);
      const unctrlDom = mountNumberInputDom(result.uncontrolled, form);

      unctrlDom.input.value = '9';
      unctrlDom.input.dispatchEvent(new Event('input', { bubbles: true }));
      ctrlOnChange.mockClear();
      unctrlOnChange.mockClear();

      // Immediate Increment in the same JS stack after accepted form.reset()
      form.reset();
      ctrlDom.increment.click();
      unctrlDom.increment.click();

      await new Promise(resolve => setTimeout(resolve, 0));
      flush();
      ctrlDom.syncDom();
      unctrlDom.syncDom();

      expect(ctrlOnChange).toHaveBeenCalledTimes(1);
      expect(ctrlOnChange).toHaveBeenCalledWith(10);
      expect(result.val()).toBe(10);
      expect(ctrlDom.input.value).toBe('10');
      expect(new FormData(form).get('ctrlCount')).toBe('10');

      expect(unctrlOnChange).toHaveBeenCalledTimes(1);
      expect(unctrlOnChange).toHaveBeenCalledWith(3, expect.any(MouseEvent));
      expect(result.uncontrolled.value()).toBe(3);
      expect(unctrlDom.input.value).toBe('3');
      expect(new FormData(form).get('unctrlCount')).toBe('3');
    } finally {
      form.remove();
      dispose();
    }
  });

  it('defers input-exit blur while reset cancellation is undecided: discards on accept, emits once on late cancel without replay or overwriting newer edits', async () => {
    const form = document.createElement('form');
    const outside = document.createElement('button');
    outside.type = 'button';
    document.body.append(form, outside);

    const unctrlOnChange = vi.fn();
    const ctrlOnChange = vi.fn();

    const { result, dispose } = mountInRoot(() => {
      const [val, setVal] = createSignal<number | undefined>(9);
      const uncontrolled = createNumberInput({
        defaultValue: 2,
        step: 1,
        name: 'qty',
        ariaLabel: 'Quantity',
        onChange: unctrlOnChange
      });
      const controlled = createNumberInput({
        value: val,
        step: 1,
        name: 'ctrlQty',
        ariaLabel: 'Controlled quantity',
        onChange: next => {
          ctrlOnChange(next);
          setVal(Number.isNaN(next) ? undefined : next);
        }
      });
      return { uncontrolled, controlled, val, setVal };
    });

    try {
      const unctrlDom = mountNumberInputDom(result.uncontrolled, form);
      const ctrlDom = mountNumberInputDom(result.controlled, form);

      let lateCancel = false;
      let moveFocusTarget: HTMLElement | null = null;

      // Listener 1 (after adapter): moves focus while cancellation is still undecided
      form.addEventListener('reset', () => {
        moveFocusTarget?.focus();
      });
      // Listener 2 (after focus moved): late cancellation
      form.addEventListener('reset', event => {
        if (lateCancel) {
          event.preventDefault();
        }
      });

      // 1. Late cancellation on uncontrolled input exit: silent during dispatch, emits 9 once after
      unctrlDom.input.focus();
      unctrlDom.input.value = '9';
      unctrlDom.input.dispatchEvent(new Event('input', { bubbles: true }));
      unctrlOnChange.mockClear();
      lateCancel = true;
      moveFocusTarget = outside;

      form.reset();
      expect(unctrlOnChange).not.toHaveBeenCalled();

      await new Promise(resolve => setTimeout(resolve, 0));
      flush();

      expect(unctrlOnChange).toHaveBeenCalledTimes(1);
      expect(unctrlOnChange).toHaveBeenCalledWith(9, expect.any(FocusEvent));
      expect(result.uncontrolled.value()).toBe(9);
      expect(unctrlDom.input.value).toBe('9');
      expect(new FormData(form).get('qty')).toBe('9');

      // Later spinner visit must not replay any old commit
      unctrlOnChange.mockClear();
      unctrlDom.increment.focus();
      outside.focus();
      expect(unctrlOnChange).not.toHaveBeenCalled();

      // 2. Late cancellation on controlled input exit: emits 9 once after dispatch
      ctrlDom.input.focus();
      ctrlOnChange.mockClear();
      form.reset();
      expect(ctrlOnChange).not.toHaveBeenCalled();

      await new Promise(resolve => setTimeout(resolve, 0));
      flush();

      expect(ctrlOnChange).toHaveBeenCalledTimes(1);
      expect(ctrlOnChange).toHaveBeenCalledWith(9);
      expect(result.val()).toBe(9);

      // 3. Accepted reset with input exit during dispatch: discards stale deferred blur
      unctrlDom.input.focus();
      unctrlOnChange.mockClear();
      lateCancel = false;
      form.reset();
      await new Promise(resolve => setTimeout(resolve, 0));
      flush();

      expect(unctrlOnChange).not.toHaveBeenCalled();
      expect(result.uncontrolled.value()).toBe(2);
      expect(unctrlDom.input.value).toBe('2');
      expect(new FormData(form).get('qty')).toBe('2');

      // 4. Late cancel followed immediately by a newer edit before timer: must not overwrite newer edit
      unctrlDom.input.focus();
      unctrlDom.input.value = '9';
      unctrlDom.input.dispatchEvent(new Event('input', { bubbles: true }));
      unctrlOnChange.mockClear();
      lateCancel = true;

      form.reset();
      unctrlDom.input.value = '12';
      unctrlDom.input.dispatchEvent(new Event('input', { bubbles: true }));
      await new Promise(resolve => setTimeout(resolve, 0));
      flush();

      expect(unctrlOnChange).toHaveBeenCalledTimes(1);
      expect(unctrlOnChange).toHaveBeenCalledWith(12, expect.any(Event));
      expect(result.uncontrolled.value()).toBe(12);
      expect(unctrlDom.input.value).toBe('12');
    } finally {
      form.remove();
      outside.remove();
      dispose();
    }
  });

  it('prevents early onChange when a post-mount form capture reset listener moves focus, preserving cancellation, parent substitution, and ordinary exit', async () => {
    const form = document.createElement('form');
    const outside = document.createElement('button');
    outside.type = 'button';
    document.body.append(form, outside);

    const unctrlOnChange = vi.fn();
    const ctrlOnChange = vi.fn();

    const { result, dispose } = mountInRoot(() => {
      const [val, setVal] = createSignal<number | undefined>(9);
      const uncontrolled = createNumberInput({
        defaultValue: 2,
        step: 1,
        name: 'capQty',
        ariaLabel: 'Capture quantity',
        onChange: unctrlOnChange
      });
      const controlled = createNumberInput({
        value: val,
        step: 1,
        name: 'capCtrlQty',
        ariaLabel: 'Capture controlled quantity',
        onChange: next => {
          ctrlOnChange(next);
          setVal(Number.isNaN(next) ? undefined : next);
        }
      });
      return { uncontrolled, controlled, val, setVal };
    });

    try {
      const unctrlDom = mountNumberInputDom(result.uncontrolled, form);
      const ctrlDom = mountNumberInputDom(result.controlled, form);

      let lateCancel = false;
      let substituteParent: number | null = null;
      let moveFocusInCapture = true;

      // Capture listener registered AFTER mount
      form.addEventListener(
        'reset',
        () => {
          if (moveFocusInCapture) {
            outside.focus();
          }
        },
        true
      );
      // Later bubble listener for late cancellation or parent substitution
      form.addEventListener('reset', event => {
        if (lateCancel) {
          event.preventDefault();
        } else if (substituteParent !== null) {
          result.setVal(substituteParent);
        }
      });

      // 1. Accepted reset (uncontrolled default 2 edited to 9): no early callback, resets to 2
      unctrlDom.input.focus();
      unctrlDom.input.value = '9';
      unctrlDom.input.dispatchEvent(new Event('input', { bubbles: true }));
      unctrlOnChange.mockClear();
      lateCancel = false;
      substituteParent = null;

      form.reset();
      expect(unctrlOnChange).not.toHaveBeenCalled();

      await new Promise(resolve => setTimeout(resolve, 0));
      flush();

      expect(unctrlOnChange).not.toHaveBeenCalled();
      expect(result.uncontrolled.value()).toBe(2);
      expect(unctrlDom.input.value).toBe('2');
      expect(new FormData(form).get('capQty')).toBe('2');

      // 2. Accepted reset with parent substitution (controlled 9 -> 4): no early callback, stays 4
      ctrlDom.input.focus();
      ctrlOnChange.mockClear();
      lateCancel = false;
      substituteParent = 4;

      form.reset();
      expect(ctrlOnChange).not.toHaveBeenCalled();

      await new Promise(resolve => setTimeout(resolve, 0));
      flush();
      ctrlDom.syncDom();

      expect(ctrlOnChange).not.toHaveBeenCalled();
      expect(result.val()).toBe(4);
      expect(ctrlDom.input.value).toBe('4');
      expect(new FormData(form).get('capCtrlQty')).toBe('4');

      // 3. Late cancellation after capture focus move (uncontrolled 9): silent during dispatch, emits 9 once after
      unctrlDom.input.focus();
      unctrlDom.input.value = '9';
      unctrlDom.input.dispatchEvent(new Event('input', { bubbles: true }));
      unctrlOnChange.mockClear();
      lateCancel = true;
      substituteParent = null;

      form.reset();
      expect(unctrlOnChange).not.toHaveBeenCalled();

      await new Promise(resolve => setTimeout(resolve, 0));
      flush();

      expect(unctrlOnChange).toHaveBeenCalledTimes(1);
      expect(unctrlOnChange).toHaveBeenCalledWith(9, expect.any(FocusEvent));
      expect(result.uncontrolled.value()).toBe(9);
      expect(unctrlDom.input.value).toBe('9');
      expect(new FormData(form).get('capQty')).toBe('9');

      // 4. Ordinary input exit (no reset): still notifies immediately
      moveFocusInCapture = false;
      unctrlDom.input.focus();
      unctrlOnChange.mockClear();
      outside.focus();
      expect(unctrlOnChange).toHaveBeenCalledTimes(1);
      expect(unctrlOnChange).toHaveBeenCalledWith(9, expect.any(FocusEvent));
    } finally {
      form.remove();
      outside.remove();
      dispose();
    }
  });

  it('skips root/document reset listeners for ownerless instances and removes all capture listeners on owner disposal', async () => {
    const docAddSpy = vi.spyOn(document, 'addEventListener');
    const docRemoveSpy = vi.spyOn(document, 'removeEventListener');

    const ownerlessForm = document.createElement('form');
    const outside = document.createElement('button');
    outside.type = 'button';
    document.body.append(ownerlessForm, outside);

    try {
      const ownerlessOnChange = vi.fn();
      const ownerless = createNumberInput({
        defaultValue: 2,
        step: 1,
        name: 'ownerlessQty',
        ariaLabel: 'Ownerless quantity',
        onChange: ownerlessOnChange
      });
      const ownerlessDom = mountNumberInputDom(ownerless, ownerlessForm);

      // Ownerless instance must not install any reset listener on document
      expect(
        docAddSpy.mock.calls.filter(([type]) => type === 'reset')
      ).toHaveLength(0);

      // Form-level capture reset still works for post-mount capture listener while mounted
      ownerlessForm.addEventListener(
        'reset',
        () => {
          outside.focus();
        },
        true
      );
      ownerlessDom.input.focus();
      ownerlessDom.input.value = '9';
      ownerlessDom.input.dispatchEvent(new Event('input', { bubbles: true }));
      ownerlessOnChange.mockClear();

      ownerlessForm.reset();
      expect(ownerlessOnChange).not.toHaveBeenCalled();
      await new Promise(resolve => setTimeout(resolve, 0));
      expect(ownerlessOnChange).not.toHaveBeenCalled();
      expect(ownerless.value()).toBe(2);

      // Removing the form leaves zero document reset listeners attached
      ownerlessForm.remove();
      expect(
        docAddSpy.mock.calls.filter(([type]) => type === 'reset')
      ).toHaveLength(0);

      // Owned instance attaches capture listeners on both form and document, and removes all on disposal
      const ownedForm = document.createElement('form');
      document.body.appendChild(ownedForm);
      const formAddSpy = vi.spyOn(ownedForm, 'addEventListener');
      const formRemoveSpy = vi.spyOn(ownedForm, 'removeEventListener');

      docAddSpy.mockClear();
      docRemoveSpy.mockClear();

      const { result: owned, dispose } = mountInRoot(() =>
        createNumberInput({
          defaultValue: 2,
          step: 1,
          name: 'ownedQty',
          ariaLabel: 'Owned quantity'
        })
      );
      mountNumberInputDom(owned, ownedForm);

      const addedDocResets = docAddSpy.mock.calls.filter(
        ([type, , capture]) => type === 'reset' && capture === true
      );
      const addedFormResets = formAddSpy.mock.calls.filter(
        ([type, , capture]) => type === 'reset' && capture === true
      );
      expect(addedDocResets).toHaveLength(1);
      expect(addedFormResets).toHaveLength(1);

      dispose();

      const removedDocResets = docRemoveSpy.mock.calls.filter(
        ([type, , capture]) => type === 'reset' && capture === true
      );
      const removedFormResets = formRemoveSpy.mock.calls.filter(
        ([type, , capture]) => type === 'reset' && capture === true
      );
      expect(removedDocResets).toHaveLength(1);
      expect(removedDocResets[0]?.[1]).toBe(addedDocResets[0]?.[1]);
      expect(removedFormResets).toHaveLength(1);
      expect(removedFormResets[0]?.[1]).toBe(addedFormResets[0]?.[1]);

      ownedForm.remove();
      formAddSpy.mockRestore();
      formRemoveSpy.mockRestore();
    } finally {
      ownerlessForm.remove();
      outside.remove();
      docAddSpy.mockRestore();
      docRemoveSpy.mockRestore();
    }
  });

  it('binds live document capture reset listener when mounted from a disconnected template clone', async () => {
    const template = document.createElement('template');
    template.innerHTML =
      '<div><form><input name="tplCtrl" /><input name="tplUnctrl" /></form></div>';
    const wrapper = template.content.firstElementChild?.cloneNode(
      true
    ) as HTMLDivElement;
    const form = wrapper.querySelector('form') as HTMLFormElement;
    const [ctrlInput, unctrlInput] = Array.from(
      form.querySelectorAll('input')
    ) as [HTMLInputElement, HTMLInputElement];

    // Confirm disconnected inert-template-document preconditions (like Solid JSX template())
    expect(form.isConnected).toBe(false);
    expect(ctrlInput.form).toBe(form);
    expect(form.ownerDocument).not.toBe(document);

    const outside = document.createElement('button');
    outside.type = 'button';
    document.body.appendChild(outside);

    const ctrlOnChange = vi.fn();
    const unctrlOnChange = vi.fn();

    const { result, dispose } = mountInRoot(() => {
      const [val, setVal] = createSignal<number | undefined>(9);
      const controlled = createNumberInput({
        value: val,
        step: 1,
        name: 'tplCtrl',
        ariaLabel: 'Template controlled',
        onChange: next => {
          ctrlOnChange(next);
          setVal(Number.isNaN(next) ? undefined : next);
        }
      });
      const uncontrolled = createNumberInput({
        defaultValue: 2,
        step: 1,
        name: 'tplUnctrl',
        ariaLabel: 'Template uncontrolled',
        onChange: unctrlOnChange
      });
      return { controlled, uncontrolled, val };
    });

    const onDocCapture = () => {
      outside.focus();
    };
    let cancelReset = false;
    const onFormBubble = (event: Event) => {
      if (cancelReset) {
        event.preventDefault();
      }
    };

    try {
      // Bind refs BEFORE inserting into live document (matches Solid JSX template() mount)
      const ctrlProps = result.controlled.getInputProps();
      ctrlInput.value = ctrlProps.value;
      ctrlProps.ref(ctrlInput);
      ctrlInput.addEventListener('blur', event => ctrlProps.onBlur(event));

      const unctrlProps = result.uncontrolled.getInputProps();
      unctrlInput.value = unctrlProps.value;
      unctrlProps.ref(unctrlInput);
      unctrlInput.addEventListener('blur', event => unctrlProps.onBlur(event));

      // Now connect to live document and register a LATER document capture listener
      document.body.appendChild(wrapper);
      document.addEventListener('reset', onDocCapture, true);
      form.addEventListener('reset', onFormBubble);

      // Accepted reset with no prior edit (controlled 9): must stay silent
      ctrlInput.focus();
      ctrlOnChange.mockClear();
      cancelReset = false;
      form.reset();
      expect(ctrlOnChange).not.toHaveBeenCalled();
      await new Promise(resolve => setTimeout(resolve, 0));
      flush();
      expect(ctrlOnChange).not.toHaveBeenCalled();
      expect(result.val()).toBe(9);
      expect(new FormData(form).get('tplCtrl')).toBe('9');

      // Accepted reset with no prior edit (uncontrolled default 2): must stay silent
      unctrlInput.focus();
      unctrlOnChange.mockClear();
      cancelReset = false;
      form.reset();
      expect(unctrlOnChange).not.toHaveBeenCalled();
      await new Promise(resolve => setTimeout(resolve, 0));
      flush();
      expect(unctrlOnChange).not.toHaveBeenCalled();
      expect(result.uncontrolled.value()).toBe(2);
      expect(new FormData(form).get('tplUnctrl')).toBe('2');

      // Late cancellation (uncontrolled default 2): silent during dispatch, emits 2 once after
      unctrlInput.focus();
      unctrlOnChange.mockClear();
      cancelReset = true;
      form.reset();
      expect(unctrlOnChange).not.toHaveBeenCalled();
      await new Promise(resolve => setTimeout(resolve, 0));
      flush();
      expect(unctrlOnChange).toHaveBeenCalledTimes(1);
      expect(unctrlOnChange).toHaveBeenCalledWith(2, expect.any(FocusEvent));
    } finally {
      document.removeEventListener('reset', onDocCapture, true);
      form.removeEventListener('reset', onFormBubble);
      wrapper.remove();
      outside.remove();
      dispose();
    }
  });

  it.each([false, true])(
    'reads the new signal before the reset timer, canceled = %s',
    async canceled => {
      const form = document.createElement('form');
      const onChange = vi.fn();
      const { result, dispose } = mountInRoot(() => {
        const [value, setValue] = createSignal(9);
        return {
          adapter: createNumberInput({ name: 'qty', value, onChange }),
          setValue
        };
      });
      try {
        const { input } = mountNumberInputDom(result.adapter, form);
        input.defaultValue = '2';
        form.addEventListener('reset', event => {
          result.setValue(5);
          if (canceled) event.preventDefault();
        });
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
        dispose();
      }
    }
  );

  it('keeps an unchanged controlled value when the second reset is canceled', async () => {
    const form = document.createElement('form');
    const { result, dispose } = mountInRoot(() =>
      createNumberInput({ name: 'qty', value: () => 9 })
    );
    try {
      const { input } = mountNumberInputDom(result, form);
      input.defaultValue = '2';
      form.reset();
      form.addEventListener('reset', e => e.preventDefault(), { once: true });
      form.reset();
      expect(new FormData(form).get('qty')).toBe('9');
      await new Promise(resolve => setTimeout(resolve, 0));
      expect(input.value).toBe('9');
    } finally {
      dispose();
    }
  });

  it('stops restoring the field when the Solid owner is disposed', () => {
    const form = document.createElement('form');
    const { result, dispose } = mountInRoot(() =>
      createNumberInput({ name: 'qty', value: () => 9 })
    );
    const { input } = mountNumberInputDom(result, form);
    input.defaultValue = '2';
    form.reset();
    dispose();
    form.dispatchEvent(new Event('submit'));
    expect(input.value).toBe('2');
  });
});
