import {
  createApp,
  defineComponent,
  h,
  nextTick,
  ref,
  type Component
} from 'vue';

import {
  NUMBER_INPUT_CLASS_NAME,
  NUMBER_INPUT_CLASS_NAMES,
  NumberInput,
  useNumberInput
} from './vue';

function mountVue(component: Component): {
  readonly container: HTMLDivElement;
  readonly unmount: () => void;
} {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const app = createApp(component);
  app.mount(container);
  return {
    container,
    unmount: () => {
      app.unmount();
      container.remove();
    }
  };
}

function requireEl(parent: ParentNode, selector: string): HTMLElement {
  const el = parent.querySelector(selector);
  if (!(el instanceof HTMLElement)) {
    throw new Error(`Expected HTMLElement matching ${selector}`);
  }
  return el;
}

function requireInput(parent: ParentNode, selector: string): HTMLInputElement {
  const el = parent.querySelector(selector);
  if (!(el instanceof HTMLInputElement)) {
    throw new Error(`Expected HTMLInputElement matching ${selector}`);
  }
  return el;
}

function requireButton(
  parent: ParentNode,
  selector: string
): HTMLButtonElement {
  const el = parent.querySelector(selector);
  if (!(el instanceof HTMLButtonElement)) {
    throw new Error(`Expected HTMLButtonElement matching ${selector}`);
  }
  return el;
}

function requireForm(parent: ParentNode, selector: string): HTMLFormElement {
  const el = parent.querySelector(selector);
  if (!(el instanceof HTMLFormElement)) {
    throw new Error(`Expected HTMLFormElement matching ${selector}`);
  }
  return el;
}

async function flushMacrotask(): Promise<void> {
  await new Promise<void>(resolve => {
    setTimeout(resolve, 0);
  });
  await nextTick();
}

describe('Vue NumberInput adapter (kit95/number-input/vue)', () => {
  it('routes inputRef to the native field and respects an explicit style width', async () => {
    const first = vi.fn();
    const second = { current: null as HTMLInputElement | null };
    const changed = ref(false);
    const { container, unmount } = mountVue(
      defineComponent({
        render() {
          return h(NumberInput, {
            inputRef: changed.value ? second : first,
            style: { width: '50%' },
            ...(changed.value ? { width: 120 } : {})
          });
        }
      })
    );
    const input = requireInput(container, 'input');
    expect(first).toHaveBeenCalledExactlyOnceWith(input);
    expect(container.firstElementChild).toHaveStyle({ width: '50%' });
    changed.value = true;
    await nextTick();
    expect(first).toHaveBeenLastCalledWith(null);
    expect(second.current).toBe(input);
    expect(container.firstElementChild).toHaveStyle({ width: '120px' });
    unmount();
    expect(second.current).toBeNull();
  });

  it('forwards native validation and external form ownership to the field', async () => {
    const { container, unmount } = mountVue(
      defineComponent({
        render() {
          return h('div', [
            h('form', { id: 'order' }),
            h(NumberInput, {
              form: 'order',
              name: 'copies',
              ariaLabel: 'Copies',
              required: true,
              placeholder: 'Enter copies'
            })
          ]);
        }
      })
    );
    const form = requireForm(container, 'form');
    const input = requireInput(container, 'input');
    expect(input).toHaveAttribute('placeholder', 'Enter copies');
    expect(input).toBeRequired();
    expect(form.checkValidity()).toBe(false);
    requireButton(container, 'button').click();
    await nextTick();
    expect(form.checkValidity()).toBe(true);
    expect(new FormData(form).get('copies')).toBe('1');
    form.reset();
    expect(new FormData(form).get('copies')).toBe('');
    expect(input).toHaveValue(null);
    unmount();
  });

  it('restores a required default before immediate validation or submission', async () => {
    const { container, unmount } = mountVue(
      defineComponent({
        render() {
          return h('div', [
            h('form', { id: 'order' }),
            h(NumberInput, {
              form: 'order',
              name: 'copies',
              required: true,
              defaultValue: 2,
              min: 0,
              max: 5,
              step: 2
            })
          ]);
        }
      })
    );
    const form = requireForm(container, 'form');
    const input = requireInput(container, 'input');
    requireButton(container, 'button').click();
    await nextTick();
    expect(new FormData(form).get('copies')).toBe('4');
    expect(input.defaultValue).toBe('2');
    form.reset();
    expect(new FormData(form).get('copies')).toBe('2');
    input.value = '3';
    input.dispatchEvent(new Event('input'));
    await nextTick();
    expect(form.checkValidity()).toBe(false);
    form.reset();
    expect(form.checkValidity()).toBe(true);
    expect(new FormData(form).get('copies')).toBe('2');
    unmount();
  });

  it('keeps an unrestricted step editable without arrow or button stepping', () => {
    const { container, unmount } = mountVue(
      defineComponent({
        render: () => h(NumberInput, { defaultValue: 2, step: 'any' })
      })
    );
    const input = requireInput(container, 'input');
    expect(input).toBeEnabled();
    expect(requireButton(container, 'button')).toBeDisabled();
    for (const key of ['ArrowUp', 'ArrowDown']) {
      const event = new KeyboardEvent('keydown', { key, cancelable: true });
      input.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(true);
    }
    unmount();
  });

  it('stops at 4 when min is 0, max is 5, and step is 2', async () => {
    const onChange = vi.fn();
    const model = ref(4);

    const { container, unmount } = mountVue(
      defineComponent({
        setup() {
          return () =>
            h(NumberInput, {
              modelValue: model.value,
              'onUpdate:modelValue': (v: number) => {
                model.value = v;
              },
              onChange,
              min: 0,
              max: 5,
              step: 2,
              'aria-label': 'Even count'
            });
        }
      })
    );

    const input = requireInput(container, 'input[type="number"]');
    const inc = requireButton(
      container,
      'button[data-number-input-action="increment"]'
    );
    const dec = requireButton(
      container,
      'button[data-number-input-action="decrement"]'
    );

    expect(input.value).toBe('4');

    inc.click();
    await nextTick();
    expect(model.value).toBe(4);
    expect(input.value).toBe('4');
    expect(input.validity.valid).toBe(true);
    expect(input.validity.stepMismatch).toBe(false);
    expect(onChange).toHaveBeenLastCalledWith(4, expect.any(Event));

    dec.click();
    await nextTick();
    expect(model.value).toBe(2);
    expect(input.value).toBe('2');
    expect(input.validity.valid).toBe(true);
    expect(onChange).toHaveBeenLastCalledWith(2, expect.any(Event));

    inc.click();
    await nextTick();
    expect(model.value).toBe(4);
    expect(input.value).toBe('4');

    inc.click();
    await nextTick();
    expect(model.value).toBe(4);
    expect(input.value).toBe('4');
    expect(input.validity.valid).toBe(true);
    expect(input.validity.stepMismatch).toBe(false);

    unmount();
  });

  it('steps accurately with step 0.001 without floating-point drift', async () => {
    const model = ref(0);
    const onChange = vi.fn();

    const { container, unmount } = mountVue(
      defineComponent({
        setup() {
          return () =>
            h(NumberInput, {
              modelValue: model.value,
              'onUpdate:modelValue': (v: number) => {
                model.value = v;
              },
              onChange,
              step: 0.001,
              'aria-label': 'Precision'
            });
        }
      })
    );

    const input = requireInput(container, 'input[type="number"]');
    const inc = requireButton(
      container,
      'button[data-number-input-action="increment"]'
    );
    const dec = requireButton(
      container,
      'button[data-number-input-action="decrement"]'
    );

    inc.click();
    await nextTick();
    expect(model.value).toBe(0.001);
    expect(input.value).toBe('0.001');

    inc.click();
    await nextTick();
    expect(model.value).toBe(0.002);
    expect(input.value).toBe('0.002');

    dec.click();
    await nextTick();
    expect(model.value).toBe(0.001);
    expect(input.value).toBe('0.001');

    dec.click();
    await nextTick();
    expect(model.value).toBe(0);
    expect(input.value).toBe('0');

    unmount();
  });

  it('emits change on blur after typing and skips duplicate blur change when moving focus to spin buttons', async () => {
    const onChange = vi.fn();
    const { container, unmount } = mountVue(
      defineComponent({
        render() {
          return h(NumberInput, {
            defaultValue: 0,
            onChange,
            'aria-label': 'Quantity'
          });
        }
      })
    );

    const input = requireInput(container, 'input[type="number"]');
    const inc = requireButton(
      container,
      'button[data-number-input-action="increment"]'
    );

    input.focus();
    input.value = '777';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await nextTick();
    expect(onChange).not.toHaveBeenCalled();

    input.dispatchEvent(new FocusEvent('blur', { relatedTarget: inc }));
    expect(onChange).not.toHaveBeenCalled();

    inc.click();
    await nextTick();
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenLastCalledWith(778, expect.any(Event));
    expect(input.value).toBe('778');

    input.focus();
    input.value = '42';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await nextTick();
    input.dispatchEvent(new FocusEvent('blur', { relatedTarget: null }));
    expect(onChange).toHaveBeenCalledTimes(2);
    expect(onChange).toHaveBeenLastCalledWith(42, expect.any(Event));

    unmount();
  });

  it('integrates with native forms: buttons do not submit, FormData updates, validity passes, and reset restores defaultValue', async () => {
    const onSubmit = vi.fn((event: Event) => {
      event.preventDefault();
    });
    const { container, unmount } = mountVue(
      defineComponent({
        render() {
          return h('form', { onSubmit }, [
            h(NumberInput, {
              name: 'qty',
              defaultValue: 2,
              min: 0,
              max: 5,
              step: 2,
              'aria-label': 'Quantity'
            })
          ]);
        }
      })
    );

    const form = requireForm(container, 'form');
    const input = requireInput(container, 'input[type="number"]');
    const inc = requireButton(
      container,
      'button[data-number-input-action="increment"]'
    );
    const dec = requireButton(
      container,
      'button[data-number-input-action="decrement"]'
    );

    expect(inc.type).toBe('button');
    expect(dec.type).toBe('button');

    inc.click();
    expect(onSubmit).not.toHaveBeenCalled();
    expect(new FormData(form).get('qty')).toBe('4');
    expect(form.checkValidity()).toBe(true);

    inc.click();
    expect(new FormData(form).get('qty')).toBe('4');
    expect(form.checkValidity()).toBe(true);

    form.reset();
    await flushMacrotask();
    expect(input.value).toBe('2');
    expect(new FormData(form).get('qty')).toBe('2');

    unmount();
  });

  it('forwards ARIA attributes to input, supports custom labels, variants, width, disabled, and readOnly', async () => {
    const onChange = vi.fn();
    const { container, unmount } = mountVue(
      defineComponent({
        render() {
          return h('div', [
            h(NumberInput, {
              id: 'flat-qty',
              name: 'flatQty',
              defaultValue: 3,
              variant: 'flat',
              width: 130,
              'aria-label': 'Flat quantity',
              'aria-describedby': 'qty-help',
              incrementLabel: 'Add one',
              decrementLabel: 'Subtract one'
            }),
            h(NumberInput, {
              defaultValue: 10,
              readOnly: true,
              onChange,
              'aria-label': 'Read-only value'
            }),
            h(NumberInput, {
              defaultValue: 5,
              disabled: true,
              onChange,
              'aria-label': 'Disabled value'
            })
          ]);
        }
      })
    );

    const roots = container.querySelectorAll<HTMLElement>(
      `.${NUMBER_INPUT_CLASS_NAME}`
    );
    expect(roots).toHaveLength(3);

    const flatRoot = roots[0];
    const readOnlyRoot = roots[1];
    const disabledRoot = roots[2];
    if (!flatRoot || !readOnlyRoot || !disabledRoot) {
      throw new Error('Expected 3 NumberInput roots');
    }

    expect(flatRoot).toHaveAttribute('data-variant', 'flat');
    expect(flatRoot.style.width).toBe('130px');
    expect(flatRoot).not.toHaveAttribute('aria-label');
    const flatInput = requireInput(flatRoot, 'input');
    expect(flatInput).toHaveAttribute('id', 'flat-qty');
    expect(flatInput).toHaveAttribute('name', 'flatQty');
    expect(flatInput).toHaveAttribute('aria-label', 'Flat quantity');
    expect(flatInput).toHaveAttribute('aria-describedby', 'qty-help');
    expect(
      requireButton(flatRoot, '[data-number-input-action="increment"]')
    ).toHaveAttribute('aria-label', 'Add one');
    expect(
      requireButton(flatRoot, '[data-number-input-action="decrement"]')
    ).toHaveAttribute('aria-label', 'Subtract one');

    expect(readOnlyRoot).toHaveAttribute('data-readonly', '');
    const readOnlyInput = requireInput(readOnlyRoot, 'input');
    expect(readOnlyInput.readOnly).toBe(true);
    expect(readOnlyInput.disabled).toBe(false);
    const readOnlyInc = requireButton(
      readOnlyRoot,
      '[data-number-input-action="increment"]'
    );
    const readOnlyDec = requireButton(
      readOnlyRoot,
      '[data-number-input-action="decrement"]'
    );
    expect(readOnlyInc.disabled).toBe(true);
    expect(readOnlyDec.disabled).toBe(true);
    readOnlyInc.click();
    await nextTick();
    expect(readOnlyInput.value).toBe('10');
    expect(onChange).not.toHaveBeenCalled();

    expect(disabledRoot).toHaveAttribute('data-disabled', '');
    const disabledInput = requireInput(disabledRoot, 'input');
    expect(disabledInput.disabled).toBe(true);
    expect(
      requireButton(disabledRoot, '[data-number-input-action="increment"]')
        .disabled
    ).toBe(true);

    unmount();
  });

  it('supports optional styles via styled=false without emitting Kit95 classes', () => {
    const { container, unmount } = mountVue(
      defineComponent({
        render() {
          return h(NumberInput, {
            defaultValue: 4,
            min: 0,
            max: 5,
            step: 2,
            styled: false,
            class: 'my-headless-input',
            'aria-label': 'Headless count'
          });
        }
      })
    );

    const root = requireEl(container, '.my-headless-input');
    expect(root.classList.contains(NUMBER_INPUT_CLASS_NAME)).toBe(false);
    expect(root).toHaveAttribute('data-variant', 'default');
    expect(root.style.width).toBe('');

    for (const className of Object.values(NUMBER_INPUT_CLASS_NAMES)) {
      expect(container.querySelector(`.${className}`)).toBeNull();
    }

    const inc = requireButton(
      root,
      'button[data-number-input-action="increment"]'
    );
    expect(inc).toHaveAttribute('type', 'button');
    expect(inc).toHaveAttribute('aria-label', 'Increment');

    unmount();
  });

  it('provides reactive state, attributes, and exact stepping via useNumberInput', () => {
    const value = ref<number | undefined>(4);
    const styled = ref(false);
    const composable = useNumberInput({
      value,
      min: 0,
      max: 5,
      step: 2,
      styled,
      ariaLabel: 'Composable count'
    });

    expect(composable.state.value.inputValue).toBe('4');
    expect(composable.rootAttrs.value.class).toBeUndefined();
    expect(composable.inputAttrs.value['aria-label']).toBe('Composable count');
    expect(composable.getButtonAttrs('up').class).toBeUndefined();
    expect(composable.stepValue('up')).toBe(4);
    expect(composable.stepValue('down')).toBe(2);

    styled.value = true;
    value.value = 2;
    expect(composable.rootAttrs.value.class).toBe(NUMBER_INPUT_CLASS_NAME);
    expect(composable.fieldAttrs.value.class).toBe(
      NUMBER_INPUT_CLASS_NAMES.field
    );
    expect(composable.inputAttrs.value.class).toBe(
      NUMBER_INPUT_CLASS_NAMES.input
    );
    expect(composable.getButtonAttrs('up').class).toBe(
      NUMBER_INPUT_CLASS_NAMES.button
    );
    expect(composable.stepValue('up')).toBe(4);

    const precision = useNumberInput({ value: 0, step: 0.001 });
    expect(precision.stepValue('up')).toBe(0.001);
    expect(precision.stepValue('up', 2)).toBe(0.002);
  });

  it('preserves uncontrolled edits when a form reset event is canceled', async () => {
    const { container, unmount } = mountVue(
      defineComponent({
        render() {
          return h('form', { onReset: (e: Event) => e.preventDefault() }, [
            h(NumberInput, {
              name: 'qty',
              defaultValue: 2,
              min: 0,
              max: 10,
              step: 2,
              'aria-label': 'Quantity'
            })
          ]);
        }
      })
    );

    const form = requireForm(container, 'form');
    const input = requireInput(container, 'input');
    const inc = requireButton(
      container,
      '[data-number-input-action="increment"]'
    );

    inc.click();
    await nextTick();
    expect(input.value).toBe('4');

    const resetEvent = new Event('reset', { cancelable: true });
    form.dispatchEvent(resetEvent);
    expect(resetEvent.defaultPrevented).toBe(true);
    await flushMacrotask();

    expect(input.value).toBe('4');
    expect(new FormData(form).get('qty')).toBe('4');

    unmount();
  });

  it('commits pending typed change once when tabbing through spin buttons and leaving the control', async () => {
    const model = ref(0);
    const changes: number[] = [];

    const { container, unmount } = mountVue(
      defineComponent({
        render() {
          return h('div', [
            h(NumberInput, {
              modelValue: model.value,
              'onUpdate:modelValue': (v: number) => {
                model.value = v;
              },
              onChange: (v: number) => {
                changes.push(v);
              },
              'aria-label': 'Count'
            }),
            h('button', { type: 'button', id: 'outside-target' }, 'Outside')
          ]);
        }
      })
    );

    const input = requireInput(container, 'input');
    const inc = requireButton(
      container,
      '[data-number-input-action="increment"]'
    );
    const dec = requireButton(
      container,
      '[data-number-input-action="decrement"]'
    );
    const outside = requireButton(container, '#outside-target');

    input.value = '3';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await nextTick();
    expect(model.value).toBe(3);

    input.dispatchEvent(new FocusEvent('blur', { relatedTarget: inc }));
    inc.dispatchEvent(new FocusEvent('blur', { relatedTarget: dec }));
    expect(changes).toEqual([]);

    dec.dispatchEvent(new FocusEvent('blur', { relatedTarget: outside }));
    expect(changes).toEqual([3]);

    // Returning focus to the input clears the pending commit without emitting.
    input.dispatchEvent(new FocusEvent('blur', { relatedTarget: inc }));
    inc.dispatchEvent(new FocusEvent('blur', { relatedTarget: input }));
    inc.dispatchEvent(new FocusEvent('blur', { relatedTarget: outside }));
    expect(changes).toEqual([3]);

    unmount();
  });

  it('preserves negative zero draft while typing negative fractions in controlled mode', async () => {
    const model = ref(0);

    const { container, unmount } = mountVue(
      defineComponent({
        render() {
          return h(NumberInput, {
            modelValue: model.value,
            step: 0.001,
            'onUpdate:modelValue': (v: number) => {
              model.value = v;
            },
            'aria-label': 'Precision'
          });
        }
      })
    );

    const input = requireInput(container, 'input');
    input.focus();

    input.value = '-0';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await nextTick();
    expect(input.value).toBe('-0');

    input.value = '-0.001';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await nextTick();
    expect(input.value).toBe('-0.001');
    expect(model.value).toBe(-0.001);

    unmount();
  });

  it('restores the bound DOM value when a parent rejects a controlled edit', async () => {
    const { container, unmount } = mountVue(
      defineComponent({
        render() {
          return h('form', [
            h(NumberInput, {
              name: 'qty',
              modelValue: 4,
              'aria-label': 'Locked quantity'
            })
          ]);
        }
      })
    );

    const form = requireForm(container, 'form');
    const input = requireInput(container, 'input');
    input.focus();

    input.value = '99';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await nextTick();

    expect(input.value).toBe('4');
    expect(new FormData(form).get('qty')).toBe('4');

    unmount();
  });

  it('steps exact values on ArrowUp and ArrowDown in controlled mode', async () => {
    const model = ref(4);
    const changes: number[] = [];

    const { container, unmount } = mountVue(
      defineComponent({
        render() {
          return h(NumberInput, {
            modelValue: model.value,
            min: 0,
            max: 5,
            step: 2,
            'onUpdate:modelValue': (v: number) => {
              model.value = v;
            },
            onChange: (v: number) => {
              changes.push(v);
            },
            'aria-label': 'Controlled keyboard count'
          });
        }
      })
    );

    const input = requireInput(container, 'input');

    const upEvent = new KeyboardEvent('keydown', {
      key: 'ArrowUp',
      bubbles: true,
      cancelable: true
    });
    input.dispatchEvent(upEvent);
    await nextTick();
    expect(upEvent.defaultPrevented).toBe(true);
    expect(model.value).toBe(4);
    expect(input.value).toBe('4');
    expect(changes).toEqual([4]);

    const downEvent = new KeyboardEvent('keydown', {
      key: 'ArrowDown',
      bubbles: true,
      cancelable: true
    });
    input.dispatchEvent(downEvent);
    await nextTick();
    expect(downEvent.defaultPrevented).toBe(true);
    expect(model.value).toBe(2);
    expect(input.value).toBe('2');
    expect(changes).toEqual([4, 2]);

    unmount();
  });

  it('clears pending blur commit on successful form.reset() and preserves it on canceled reset', async () => {
    const changes: number[] = [];
    const { container, unmount } = mountVue(
      defineComponent({
        render() {
          return h('form', [
            h(NumberInput, {
              name: 'qty',
              onChange: (v: number) => {
                changes.push(v);
              },
              'aria-label': 'Resettable quantity'
            }),
            h('button', { type: 'button', id: 'reset-outside' }, 'Outside')
          ]);
        }
      })
    );

    const form = requireForm(container, 'form');
    const input = requireInput(container, 'input');
    const inc = requireButton(
      container,
      '[data-number-input-action="increment"]'
    );
    const outside = requireButton(container, '#reset-outside');

    // Type into empty input, move focus to spin button, reset form, then leave -> no stale change
    input.value = '5';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await nextTick();
    input.dispatchEvent(new FocusEvent('blur', { relatedTarget: inc }));

    form.reset();
    await flushMacrotask();
    expect(input.value).toBe('');

    inc.dispatchEvent(new FocusEvent('blur', { relatedTarget: outside }));
    expect(changes).toEqual([]);
    input.dispatchEvent(new FocusEvent('blur', { relatedTarget: outside }));
    expect(changes).toEqual([]);

    // Canceled reset preserves both the edited value and pending blur commit
    const cancelReset = (event: Event) => {
      event.preventDefault();
    };
    form.addEventListener('reset', cancelReset);

    input.value = '7';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await nextTick();
    input.dispatchEvent(new FocusEvent('blur', { relatedTarget: inc }));

    form.reset();
    await flushMacrotask();
    expect(input.value).toBe('7');

    inc.dispatchEvent(new FocusEvent('blur', { relatedTarget: outside }));
    expect(changes).toEqual([7]);

    form.removeEventListener('reset', cancelReset);
    unmount();
  });

  it('preserves an immediate edit after form.reset() and does not commit pre-reset value on immediate blur', async () => {
    const changes: number[] = [];
    const { container, unmount } = mountVue(
      defineComponent({
        render() {
          return h('form', [
            h(NumberInput, {
              name: 'qty',
              defaultValue: 2,
              onChange: (v: number) => {
                changes.push(v);
              },
              'aria-label': 'Quantity'
            }),
            h('button', { type: 'button', id: 'immediate-outside' }, 'Outside')
          ]);
        }
      })
    );

    const form = requireForm(container, 'form');
    const input = requireInput(container, 'input');
    const outside = requireButton(container, '#immediate-outside');

    // Immediate edit after form.reset() before yielding invalidates the queued reset
    form.reset();
    input.value = '9';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await flushMacrotask();
    expect(input.value).toBe('9');
    expect(new FormData(form).get('qty')).toBe('9');

    // Immediate blur after a successful form.reset() before yielding must not commit the pre-reset value
    form.reset();
    input.dispatchEvent(new FocusEvent('blur', { relatedTarget: outside }));
    await flushMacrotask();
    expect(changes).toEqual([]);
    expect(input.value).toBe('2');
    expect(new FormData(form).get('qty')).toBe('2');

    unmount();
  });

  it('preserves edited value on a real reset button click canceled by a later listener', async () => {
    const { container, unmount } = mountVue(
      defineComponent({
        render() {
          return h('form', [
            h(NumberInput, {
              name: 'qty',
              defaultValue: 2,
              'aria-label': 'Quantity'
            }),
            h('button', { type: 'reset', id: 'real-reset-btn' }, 'Reset')
          ]);
        }
      })
    );

    const form = requireForm(container, 'form');
    const input = requireInput(container, 'input');
    const resetButton = requireButton(container, '#real-reset-btn');

    // Attach canceling listener AFTER NumberInput has already mounted its reset listener
    const cancelReset = (event: Event) => {
      event.preventDefault();
    };
    form.addEventListener('reset', cancelReset);

    input.value = '8';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await nextTick();
    expect(input.value).toBe('8');

    resetButton.click();
    await flushMacrotask();

    expect(input.value).toBe('8');
    expect(new FormData(form).get('qty')).toBe('8');

    form.removeEventListener('reset', cancelReset);
    unmount();
  });

  it('steps from the reset default when stepUp or Increment runs immediately after form.reset()', async () => {
    const exposed = ref<{ stepUp: () => number | undefined } | null>(null);
    const { container, unmount } = mountVue(
      defineComponent({
        render() {
          return h('form', [
            h(NumberInput, {
              name: 'qty',
              defaultValue: 2,
              ref: instance => {
                exposed.value = instance as {
                  stepUp: () => number | undefined;
                } | null;
              },
              'aria-label': 'Quantity'
            })
          ]);
        }
      })
    );

    const form = requireForm(container, 'form');
    const input = requireInput(container, 'input');
    const inc = requireButton(
      container,
      '[data-number-input-action="increment"]'
    );

    // Edit to 9 and flush Vue render, then reset + immediate stepUp() -> 3 (not 10)
    input.value = '9';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await nextTick();
    expect(input.value).toBe('9');

    form.reset();
    if (!exposed.value) {
      throw new Error('Expected exposed NumberInput instance');
    }
    const stepped = exposed.value.stepUp();
    await flushMacrotask();
    expect(stepped).toBe(3);
    expect(input.value).toBe('3');
    expect(new FormData(form).get('qty')).toBe('3');

    // Edit to 9 and flush Vue render, then reset + immediate Increment click -> 3 (not 10)
    input.value = '9';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await nextTick();
    expect(input.value).toBe('9');

    form.reset();
    inc.click();
    await flushMacrotask();
    expect(input.value).toBe('3');
    expect(new FormData(form).get('qty')).toBe('3');

    unmount();
  });

  it('emits change on immediate blur after a controlled parent updates modelValue following form.reset()', async () => {
    const model = ref(8);
    const changes: number[] = [];

    const { container, unmount } = mountVue(
      defineComponent({
        render() {
          return h('form', [
            h(NumberInput, {
              name: 'qty',
              modelValue: model.value,
              'onUpdate:modelValue': (v: number) => {
                model.value = v;
              },
              onChange: (v: number) => {
                changes.push(v);
              },
              'aria-label': 'Controlled quantity'
            }),
            h('button', { type: 'button', id: 'ctrl-outside' }, 'Outside')
          ]);
        }
      })
    );

    const form = requireForm(container, 'form');
    const input = requireInput(container, 'input');
    const outside = requireButton(container, '#ctrl-outside');

    form.reset();
    model.value = 9;
    await nextTick();
    input.dispatchEvent(new FocusEvent('blur', { relatedTarget: outside }));
    await flushMacrotask();

    expect(input.value).toBe('9');
    expect(changes).toEqual([9]);

    unmount();
  });

  it('reconciles focus leaving during reset dispatch with later cancellation without premature or stale change', async () => {
    const changes: number[] = [];
    const { container, unmount } = mountVue(
      defineComponent({
        render() {
          return h('form', [
            h(NumberInput, {
              name: 'qty',
              defaultValue: 2,
              onChange: (v: number) => {
                changes.push(v);
              },
              'aria-label': 'Quantity'
            }),
            h('button', { type: 'button', id: 'dispatch-outside' }, 'Outside')
          ]);
        }
      })
    );

    const form = requireForm(container, 'form');
    const input = requireInput(container, 'input');
    const outside = requireButton(container, '#dispatch-outside');

    // Case 1: focus moves out during reset, THEN a later listener cancels -> no premature emit during dispatch, emits 8 after dispatch
    input.focus();
    input.value = '8';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await nextTick();

    let emittedDuringDispatch = false;
    const blurDuringReset = () => {
      input.dispatchEvent(new FocusEvent('blur', { relatedTarget: outside }));
      emittedDuringDispatch = changes.length > 0;
    };
    const cancelLater = (event: Event) => {
      event.preventDefault();
    };
    form.addEventListener('reset', blurDuringReset);
    form.addEventListener('reset', cancelLater);

    form.reset();
    expect(emittedDuringDispatch).toBe(false);
    expect(changes).toEqual([]);
    await flushMacrotask();

    expect(input.value).toBe('8');
    expect(changes).toEqual([8]);

    form.removeEventListener('reset', cancelLater);

    // Case 2: focus moves out during reset and NO listener cancels -> never emits stale 8, restores default 2
    changes.length = 0;
    input.focus();
    input.value = '8';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await nextTick();

    form.reset();
    expect(emittedDuringDispatch).toBe(false);
    await flushMacrotask();

    expect(input.value).toBe('2');
    expect(changes).toEqual([]);

    form.removeEventListener('reset', blurDuringReset);

    // Case 3: spinner focus origin (input -> spinner -> outside) during late-canceled reset
    // Must not emit during dispatch, must emit 8 once after dispatch, and revisiting spinner + leaving must not replay
    const inc = requireButton(
      container,
      '[data-number-input-action="increment"]'
    );
    changes.length = 0;
    input.focus();
    input.value = '8';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await nextTick();
    // Move input -> spinner without clicking
    input.dispatchEvent(new FocusEvent('blur', { relatedTarget: inc }));
    inc.focus();

    let spinnerEmittedDuringDispatch = false;
    const blurSpinnerDuringReset = () => {
      inc.dispatchEvent(new FocusEvent('blur', { relatedTarget: outside }));
      spinnerEmittedDuringDispatch = changes.length > 0;
    };
    form.addEventListener('reset', blurSpinnerDuringReset);
    form.addEventListener('reset', cancelLater);

    form.reset();
    expect(spinnerEmittedDuringDispatch).toBe(false);
    expect(changes).toEqual([]);
    await flushMacrotask();

    expect(input.value).toBe('8');
    expect(changes).toEqual([8]);

    // Revisiting spinner and leaving without editing must NOT replay old change
    inc.focus();
    inc.dispatchEvent(new FocusEvent('blur', { relatedTarget: outside }));
    await flushMacrotask();
    expect(changes).toEqual([8]);

    // Case 4: spinner focus origin during accepted reset -> drops stale change, restores 2, revisit emits nothing
    form.removeEventListener('reset', cancelLater);
    changes.length = 0;
    input.focus();
    input.value = '8';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await nextTick();
    input.dispatchEvent(new FocusEvent('blur', { relatedTarget: inc }));
    inc.focus();

    form.reset();
    expect(spinnerEmittedDuringDispatch).toBe(false);
    await flushMacrotask();

    expect(input.value).toBe('2');
    expect(changes).toEqual([]);

    inc.focus();
    inc.dispatchEvent(new FocusEvent('blur', { relatedTarget: outside }));
    await flushMacrotask();
    expect(changes).toEqual([]);

    form.removeEventListener('reset', blurSpinnerDuringReset);
    unmount();
  });

  it('preserves authoritative controlled value across accepted reset + immediate Increment and late-cancel exits from both origins', async () => {
    const model = ref(2);
    const changes: number[] = [];

    const { container, unmount } = mountVue(
      defineComponent({
        render() {
          return h('form', [
            h(NumberInput, {
              name: 'qty',
              modelValue: model.value,
              'onUpdate:modelValue': (v: number) => {
                model.value = v;
              },
              onChange: (v: number) => {
                changes.push(v);
              },
              'aria-label': 'Controlled quantity'
            }),
            h('button', { type: 'button', id: 'ctrl-parity-outside' }, 'Out')
          ]);
        }
      })
    );

    const form = requireForm(container, 'form');
    const input = requireInput(container, 'input');
    const inc = requireButton(
      container,
      '[data-number-input-action="increment"]'
    );
    const outside = requireButton(container, '#ctrl-parity-outside');

    // Parent updates 2 -> 9, then accepted form.reset() + immediate Increment -> 10 (not 3)
    model.value = 9;
    await nextTick();
    expect(input.value).toBe('9');

    form.reset();
    inc.click();
    await flushMacrotask();
    expect(model.value).toBe(10);
    expect(input.value).toBe('10');

    // Controlled late-cancel exit from input origin -> emits 9 once after dispatch
    model.value = 9;
    await nextTick();
    changes.length = 0;
    input.focus();

    let emittedDuringDispatch = false;
    const blurInputDuringReset = () => {
      input.dispatchEvent(new FocusEvent('blur', { relatedTarget: outside }));
      emittedDuringDispatch = changes.length > 0;
    };
    const cancelLater = (event: Event) => {
      event.preventDefault();
    };
    form.addEventListener('reset', blurInputDuringReset);
    form.addEventListener('reset', cancelLater);

    form.reset();
    expect(emittedDuringDispatch).toBe(false);
    await flushMacrotask();
    expect(model.value).toBe(9);
    expect(changes).toEqual([9]);

    form.removeEventListener('reset', blurInputDuringReset);

    // Controlled late-cancel exit from spinner origin -> emits 9 once after dispatch, no replay on revisit
    changes.length = 0;
    input.focus();
    input.dispatchEvent(new FocusEvent('blur', { relatedTarget: inc }));
    inc.focus();

    const blurSpinnerDuringReset = () => {
      inc.dispatchEvent(new FocusEvent('blur', { relatedTarget: outside }));
      emittedDuringDispatch = changes.length > 0;
    };
    form.removeEventListener('reset', cancelLater);
    form.addEventListener('reset', blurSpinnerDuringReset);
    form.addEventListener('reset', cancelLater);

    form.reset();
    expect(emittedDuringDispatch).toBe(false);
    await flushMacrotask();
    expect(model.value).toBe(9);
    expect(changes).toEqual([9]);

    inc.focus();
    inc.dispatchEvent(new FocusEvent('blur', { relatedTarget: outside }));
    await flushMacrotask();
    expect(changes).toEqual([9]);

    form.removeEventListener('reset', blurSpinnerDuringReset);
    form.removeEventListener('reset', cancelLater);
    unmount();
  });

  it('stays silent on spinner exit when an accepted reset listener updates a controlled parent value while preserving canceled exits', async () => {
    const model = ref(9);
    const changes: number[] = [];

    const { container, unmount } = mountVue(
      defineComponent({
        render() {
          return h('form', [
            h(NumberInput, {
              name: 'qty',
              modelValue: model.value,
              'onUpdate:modelValue': (v: number) => {
                model.value = v;
              },
              onChange: (v: number) => {
                changes.push(v);
              },
              'aria-label': 'Controlled quantity'
            }),
            h('button', { type: 'button', id: 'ctrl-rst-out' }, 'Out'),
            h('button', { type: 'reset', id: 'ctrl-rst-btn' }, 'Reset')
          ]);
        }
      })
    );

    const form = requireForm(container, 'form');
    const input = requireInput(container, 'input');
    const inc = requireButton(
      container,
      '[data-number-input-action="increment"]'
    );
    const outside = requireButton(container, '#ctrl-rst-out');
    const resetBtn = requireButton(container, '#ctrl-rst-btn');

    const updateParentTo5 = () => {
      model.value = 5;
    };
    const cancelReset = (event: Event) => {
      event.preventDefault();
    };
    form.addEventListener('reset', updateParentTo5);

    const moveInputToSpinner = async () => {
      model.value = 9;
      await nextTick();
      changes.length = 0;
      input.focus();
      input.dispatchEvent(new FocusEvent('blur', { relatedTarget: inc }));
      inc.focus();
    };

    // 1. Accepted form.reset() -> exit BEFORE timer settles
    await moveInputToSpinner();
    form.reset();
    await nextTick();
    inc.dispatchEvent(new FocusEvent('blur', { relatedTarget: outside }));
    await flushMacrotask();
    expect(changes).toEqual([]);
    expect(new FormData(form).get('qty')).toBe('5');

    // Untouched spinner revisit emits nothing
    inc.focus();
    inc.dispatchEvent(new FocusEvent('blur', { relatedTarget: outside }));
    await flushMacrotask();
    expect(changes).toEqual([]);

    // 2. Accepted form.reset() -> exit AFTER timer settles
    await moveInputToSpinner();
    form.reset();
    await flushMacrotask();
    inc.dispatchEvent(new FocusEvent('blur', { relatedTarget: outside }));
    await flushMacrotask();
    expect(changes).toEqual([]);
    expect(new FormData(form).get('qty')).toBe('5');

    // 3. Accepted Reset button click -> exit BEFORE and AFTER timer settles
    await moveInputToSpinner();
    resetBtn.click();
    await nextTick();
    inc.dispatchEvent(new FocusEvent('blur', { relatedTarget: outside }));
    await flushMacrotask();
    expect(changes).toEqual([]);
    expect(new FormData(form).get('qty')).toBe('5');

    await moveInputToSpinner();
    resetBtn.click();
    await flushMacrotask();
    inc.dispatchEvent(new FocusEvent('blur', { relatedTarget: outside }));
    await flushMacrotask();
    expect(changes).toEqual([]);
    expect(new FormData(form).get('qty')).toBe('5');

    // 4. Canceled reset with same parent update -> preserves ordinary spinner exit notification once
    form.addEventListener('reset', cancelReset);
    await moveInputToSpinner();
    form.reset();
    await flushMacrotask();
    inc.dispatchEvent(new FocusEvent('blur', { relatedTarget: outside }));
    await flushMacrotask();
    expect(changes).toEqual([5]);
    expect(new FormData(form).get('qty')).toBe('5');

    // Revisit after canceled exit emits nothing
    inc.focus();
    inc.dispatchEvent(new FocusEvent('blur', { relatedTarget: outside }));
    await flushMacrotask();
    expect(changes).toEqual([5]);

    form.removeEventListener('reset', cancelReset);
    form.removeEventListener('reset', updateParentTo5);
    unmount();
  });

  it('normalizes partial badInput drafts on spinner exit to match direct blur while keeping intentional clears distinct', async () => {
    // 1. Controlled modelValue=4 + partial '-' (badInput=true, DOM value '') -> Tab to Increment -> Tab outside
    const model = ref(4);
    const changes: number[] = [];

    const { container, unmount } = mountVue(
      defineComponent({
        render() {
          return h('form', [
            h(NumberInput, {
              name: 'qty',
              modelValue: model.value,
              'onUpdate:modelValue': (v: number) => {
                model.value = v;
              },
              onChange: (v: number) => {
                changes.push(v);
              },
              'aria-label': 'Quantity'
            }),
            h('button', { type: 'button', id: 'draft-outside' }, 'Outside')
          ]);
        }
      })
    );

    const form = requireForm(container, 'form');
    const input = requireInput(container, 'input');
    const inc = requireButton(
      container,
      '[data-number-input-action="increment"]'
    );
    const outside = requireButton(container, '#draft-outside');

    input.focus();
    // Simulate a partial '-' draft where browser reports value='' with validity.badInput=true
    input.value = '';
    const originalValidity = Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      'validity'
    );
    let simulatedBadInput = true;
    Object.defineProperty(input, 'validity', {
      configurable: true,
      get: () => ({
        badInput: simulatedBadInput
      })
    });
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await nextTick();
    expect(model.value).toBe(4);
    expect(new FormData(form).get('qty')).toBe('');

    // Tab input -> Increment (without stepping), then Tab Increment -> outside
    input.dispatchEvent(new FocusEvent('blur', { relatedTarget: inc }));
    inc.focus();
    expect(changes).toEqual([]);

    simulatedBadInput = false;
    inc.dispatchEvent(new FocusEvent('blur', { relatedTarget: outside }));
    await nextTick();

    if (originalValidity) {
      Object.defineProperty(input, 'validity', originalValidity);
    }

    expect(model.value).toBe(4);
    expect(input.value).toBe('4');
    expect(new FormData(form).get('qty')).toBe('4');
    expect(changes).toEqual([4]);
    unmount();

    // 2. Intentional clear (value='', badInput=false) -> Tab to Increment -> Tab outside stays empty
    const clearChanges: number[] = [];
    const { container: clearContainer, unmount: unmountClear } = mountVue(
      defineComponent({
        render() {
          return h('form', [
            h(NumberInput, {
              name: 'qty',
              defaultValue: 4,
              onChange: (v: number) => {
                clearChanges.push(v);
              },
              'aria-label': 'Clearable quantity'
            }),
            h('button', { type: 'button', id: 'clear-outside' }, 'Outside')
          ]);
        }
      })
    );

    const clearForm = requireForm(clearContainer, 'form');
    const clearInput = requireInput(clearContainer, 'input');
    const clearInc = requireButton(
      clearContainer,
      '[data-number-input-action="increment"]'
    );
    const clearOutside = requireButton(clearContainer, '#clear-outside');

    clearInput.focus();
    clearInput.value = '';
    clearInput.dispatchEvent(new Event('input', { bubbles: true }));
    await nextTick();

    clearInput.dispatchEvent(
      new FocusEvent('blur', { relatedTarget: clearInc })
    );
    clearInc.focus();
    clearInc.dispatchEvent(
      new FocusEvent('blur', { relatedTarget: clearOutside })
    );
    await nextTick();

    expect(clearInput.value).toBe('');
    expect(new FormData(clearForm).get('qty')).toBe('');
    expect(clearChanges).toHaveLength(1);
    expect(Number.isNaN(clearChanges[0])).toBe(true);
    unmountClear();

    // Initially empty uncontrolled & controlled fields: typing '-' and exiting
    // via Increment clears badInput by writing '' so form submission isn't blocked.
    for (const mode of ['uncontrolled', 'controlled'] as const) {
      const emptyChanges: number[] = [];
      const emptyModel = ref<number | undefined>(undefined);
      const { container: emptyContainer, unmount: unmountEmpty } = mountVue(
        defineComponent({
          render() {
            return h('form', [
              h(NumberInput, {
                name: 'qty',
                ...(mode === 'controlled'
                  ? {
                      modelValue: emptyModel.value,
                      'onUpdate:modelValue': (v: number) => {
                        emptyModel.value = v;
                      }
                    }
                  : {}),
                onChange: (v: number) => {
                  emptyChanges.push(v);
                },
                'aria-label': 'Empty quantity'
              }),
              h('button', { type: 'button', id: 'empty-outside' }, 'Outside')
            ]);
          }
        })
      );

      const emptyForm = requireForm(emptyContainer, 'form');
      const emptyInput = requireInput(emptyContainer, 'input');
      const emptyInc = requireButton(
        emptyContainer,
        '[data-number-input-action="increment"]'
      );
      const emptyOutside = requireButton(emptyContainer, '#empty-outside');

      let emptyBadInput = true;
      let clearedWrites = 0;
      const valueDesc = Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        'value'
      );
      Object.defineProperty(emptyInput, 'validity', {
        configurable: true,
        get: () => ({ badInput: emptyBadInput })
      });
      Object.defineProperty(emptyInput, 'value', {
        configurable: true,
        get: () =>
          (valueDesc?.get?.call(emptyInput) as string | undefined) ?? '',
        set: (next: string) => {
          valueDesc?.set?.call(emptyInput, next);
          if (next === '' && emptyBadInput) {
            emptyBadInput = false;
            clearedWrites += 1;
          }
        }
      });

      emptyInput.focus();
      emptyInput.dispatchEvent(new Event('input', { bubbles: true }));
      await nextTick();
      expect(emptyInput.validity.badInput).toBe(true);

      emptyInput.dispatchEvent(
        new FocusEvent('blur', { relatedTarget: emptyInc })
      );
      emptyInc.focus();
      emptyInc.dispatchEvent(
        new FocusEvent('blur', { relatedTarget: emptyOutside })
      );
      await nextTick();

      expect(clearedWrites).toBe(1);
      expect(emptyInput.validity.badInput).toBe(false);
      expect(emptyInput.value).toBe('');
      expect(new FormData(emptyForm).get('qty')).toBe('');
      expect(emptyChanges).toEqual([]);
      unmountEmpty();
    }
  });

  it('prevents early change callbacks when a post-mount form capture reset listener moves focus from input or spinner', async () => {
    const changes: number[] = [];
    const { container, unmount } = mountVue(
      defineComponent({
        render() {
          return h('form', [
            h(NumberInput, {
              name: 'qty',
              defaultValue: 2,
              onChange: (v: number) => {
                changes.push(v);
              },
              'aria-label': 'Quantity'
            }),
            h('button', { type: 'button', id: 'cap-outside' }, 'Outside')
          ]);
        }
      })
    );

    const form = requireForm(container, 'form');
    const input = requireInput(container, 'input');
    const inc = requireButton(
      container,
      '[data-number-input-action="increment"]'
    );
    const outside = requireButton(container, '#cap-outside');

    const cancelLater = (event: Event) => {
      event.preventDefault();
    };

    for (const origin of ['input', 'spinner'] as const) {
      for (const cancel of [false, true]) {
        changes.length = 0;
        input.focus();
        input.value = '8';
        input.dispatchEvent(new Event('input', { bubbles: true }));
        await nextTick();
        if (origin === 'spinner') {
          input.dispatchEvent(new FocusEvent('blur', { relatedTarget: inc }));
          inc.focus();
        }

        let emittedDuringDispatch = false;
        const captureMoveFocus = () => {
          const active = origin === 'input' ? input : inc;
          active.dispatchEvent(
            new FocusEvent('blur', { relatedTarget: outside })
          );
          emittedDuringDispatch = changes.length > 0;
        };

        // Registered AFTER mount in capture phase
        form.addEventListener('reset', captureMoveFocus, true);
        if (cancel) {
          form.addEventListener('reset', cancelLater);
        }

        form.reset();
        expect(emittedDuringDispatch).toBe(false);
        expect(changes).toEqual([]);
        await flushMacrotask();

        expect(input.value).toBe(cancel ? '8' : '2');
        expect(changes).toEqual(cancel ? [8] : []);

        form.removeEventListener('reset', captureMoveFocus, true);
        if (cancel) {
          form.removeEventListener('reset', cancelLater);
        }
      }
    }

    unmount();
  });
});
