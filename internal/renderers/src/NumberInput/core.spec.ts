import {
  NUMBER_INPUT_CLASS_NAME,
  NUMBER_INPUT_CLASS_NAMES,
  createNumberInputController,
  createNumberInputState,
  formatNumberInputValue,
  getNumberInputButtonAttributes,
  getNumberInputFieldAttributes,
  getNumberInputInputAttributes,
  getNumberInputRootAttributes,
  parseNumberInputValue,
  stepNumberInputElement,
  stepNumberValue
} from './core';

function requireEl(parent: ParentNode, selector: string): HTMLElement {
  const el = parent.querySelector<HTMLElement>(selector);
  if (!el) {
    throw new Error(`Expected element matching ${selector}`);
  }
  return el;
}

function requireInput(parent: ParentNode, selector: string): HTMLInputElement {
  const el = parent.querySelector<HTMLInputElement>(selector);
  if (!el) {
    throw new Error(`Expected input matching ${selector}`);
  }
  return el;
}

function requireButton(
  parent: ParentNode,
  selector: string
): HTMLButtonElement {
  const el = parent.querySelector<HTMLButtonElement>(selector);
  if (!el) {
    throw new Error(`Expected button matching ${selector}`);
  }
  return el;
}

describe('NumberInput headless core', () => {
  describe('parseNumberInputValue and formatNumberInputValue', () => {
    it('parses finite numeric strings and normalizes -0', () => {
      expect(parseNumberInputValue('42')).toBe(42);
      expect(parseNumberInputValue(' 0.001 ')).toBe(0.001);
      expect(parseNumberInputValue('-0')).toBe(0);
      expect(Object.is(parseNumberInputValue('-0'), -0)).toBe(false);
      expect(Number.isNaN(parseNumberInputValue(''))).toBe(true);
      expect(Number.isNaN(parseNumberInputValue('   '))).toBe(true);
      expect(Number.isNaN(parseNumberInputValue('abc'))).toBe(true);
    });

    it('formats finite numbers and returns empty string for undefined or NaN', () => {
      expect(formatNumberInputValue(0)).toBe('0');
      expect(formatNumberInputValue(-0)).toBe('0');
      expect(formatNumberInputValue(0.001)).toBe('0.001');
      expect(formatNumberInputValue(undefined)).toBe('');
      expect(formatNumberInputValue(Number.NaN)).toBe('');
      expect(formatNumberInputValue(Number.POSITIVE_INFINITY)).toBe('');
    });
  });

  describe('stepNumberValue', () => {
    it('stops at 4 when min is 0, max is 5, and step is 2', () => {
      const constraints = { min: 0, max: 5, step: 2 };
      expect(stepNumberValue(0, 'up', constraints)).toBe(2);
      expect(stepNumberValue(2, 'up', constraints)).toBe(4);
      expect(stepNumberValue(4, 'up', constraints)).toBe(4);
      expect(stepNumberValue(4, 'down', constraints)).toBe(2);
      expect(stepNumberValue(0, 'down', constraints)).toBe(0);
      // Off-grid values snap to the step grid without exceeding max.
      expect(stepNumberValue(3, 'up', constraints)).toBe(4);
      expect(stepNumberValue(3, 'down', constraints)).toBe(2);
    });

    it('advances accurately with step 0.001 without floating-point drift', () => {
      const constraints = { step: 0.001 };
      let current: number | undefined = 0;
      const upSequence: Array<number | undefined> = [];
      for (let i = 0; i < 5; i += 1) {
        current = stepNumberValue(current, 'up', constraints);
        upSequence.push(current);
      }
      expect(upSequence).toEqual([0.001, 0.002, 0.003, 0.004, 0.005]);

      current = stepNumberValue(0.002, 'down', constraints);
      expect(current).toBe(0.001);
      current = stepNumberValue(current, 'down', constraints);
      expect(current).toBe(0);
    });

    it('handles negative bounds, multi-step counts, empty values, and step="any"', () => {
      expect(stepNumberValue(8, 'up', { min: -10, max: 10, step: 3 })).toBe(8);
      expect(stepNumberValue(2, 'up', { min: 0, max: 10, step: 2 }, 3)).toBe(8);
      expect(stepNumberValue(6, 'up', { min: 0, max: 10, step: 2 }, -1)).toBe(
        4
      );
      expect(stepNumberValue(4, 'up', { min: 0, max: 10, step: 2 }, 0)).toBe(4);
      expect(stepNumberValue(undefined, 'up', { min: 10, step: 5 })).toBe(10);
      expect(stepNumberValue(undefined, 'down', { max: -5, step: 2 })).toBe(-6);
      expect(stepNumberValue(1, 'up', { step: 'any' })).toBeUndefined();
    });
  });

  describe('createNumberInputState and attribute builders', () => {
    it('omits styling classes by default and adds them when styled is true', () => {
      const state = createNumberInputState({
        value: 3,
        min: 0,
        max: 6,
        step: 1.5,
        id: 'qty',
        name: 'quantity',
        ariaLabel: 'Quantity',
        ariaDescribedBy: 'qty-help',
        variant: 'flat'
      });

      expect(getNumberInputRootAttributes(state)).toEqual({
        'data-variant': 'flat'
      });
      expect(
        getNumberInputRootAttributes(state, {
          styled: true,
          className: 'custom-root'
        })
      ).toEqual({
        'data-variant': 'flat',
        class: `${NUMBER_INPUT_CLASS_NAME} custom-root`
      });

      expect(getNumberInputFieldAttributes()).toEqual({});
      expect(getNumberInputFieldAttributes({ styled: true })).toEqual({
        class: NUMBER_INPUT_CLASS_NAMES.field
      });

      expect(getNumberInputInputAttributes(state)).toEqual({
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
      expect(getNumberInputInputAttributes(state, { styled: true }).class).toBe(
        NUMBER_INPUT_CLASS_NAMES.input
      );

      expect(getNumberInputButtonAttributes(state, 'up')).toEqual({
        type: 'button',
        'aria-label': 'Increment',
        'data-number-input-action': 'increment'
      });
      expect(
        getNumberInputButtonAttributes(state, 'down', { styled: true })
      ).toEqual({
        type: 'button',
        'aria-label': 'Decrement',
        'data-number-input-action': 'decrement',
        class: NUMBER_INPUT_CLASS_NAMES.button
      });
    });

    it('disables buttons when readOnly or disabled is set', () => {
      const readOnlyState = createNumberInputState({
        value: 10,
        readOnly: true
      });
      expect(readOnlyState.buttonsDisabled).toBe(true);
      expect(getNumberInputRootAttributes(readOnlyState)).toEqual({
        'data-variant': 'default',
        'data-readonly': ''
      });
      expect(getNumberInputInputAttributes(readOnlyState).readonly).toBe(true);
      expect(
        getNumberInputInputAttributes(readOnlyState).disabled
      ).toBeUndefined();
      expect(getNumberInputButtonAttributes(readOnlyState, 'up').disabled).toBe(
        true
      );
      expect(
        getNumberInputButtonAttributes(readOnlyState, 'down').disabled
      ).toBe(true);
    });
  });

  describe('stepNumberInputElement', () => {
    it('computes native step non-destructively by default and commits when requested', () => {
      const input = document.createElement('input');
      input.type = 'number';
      input.min = '0';
      input.max = '5';
      input.step = '2';
      input.value = '2';

      expect(stepNumberInputElement(input, 'up')).toBe(4);
      expect(input.value).toBe('2');

      expect(stepNumberInputElement(input, 'up', 1, { commit: true })).toBe(4);
      expect(input.value).toBe('4');
      expect(stepNumberInputElement(input, 'up', 1, { commit: true })).toBe(4);
      expect(input.value).toBe('4');
      expect(input.validity.valid).toBe(true);
      expect(input.validity.stepMismatch).toBe(false);

      input.readOnly = true;
      expect(stepNumberInputElement(input, 'down', 1, { commit: true })).toBe(
        undefined
      );
      expect(input.value).toBe('4');

      input.readOnly = false;
      input.step = 'any';
      expect(stepNumberInputElement(input, 'up')).toBeUndefined();
    });
  });

  describe('createNumberInputController (plain HTML)', () => {
    it('handles David stepping cases (max 5 step 2 stops at 4, step 0.001 precision) in unstyled plain HTML', () => {
      const container = document.createElement('div');
      container.innerHTML = `
        <div id="off-grid">
          <input type="number" min="0" max="5" step="2" value="4" aria-label="Even count" />
          <button type="button" data-number-input-action="increment"></button>
          <button type="button" data-number-input-action="decrement"></button>
        </div>
        <div id="precision">
          <input type="number" step="0.001" value="0" aria-label="Precision" />
          <button data-number-input-action="increment"></button>
          <button data-number-input-action="decrement"></button>
        </div>
      `;
      document.body.appendChild(container);
      try {
        const offGridRoot = requireEl(container, '#off-grid');
        const offGridInput = requireInput(offGridRoot, 'input');
        const offGridInc = requireButton(
          offGridRoot,
          '[data-number-input-action="increment"]'
        );
        const offGridDec = requireButton(
          offGridRoot,
          '[data-number-input-action="decrement"]'
        );
        const offGridChange = vi.fn();
        const offGridCtrl = createNumberInputController(offGridRoot, {
          onChange: offGridChange
        });

        // Unstyled by default: no Kit95 CSS classes added.
        expect(offGridRoot.classList.contains(NUMBER_INPUT_CLASS_NAME)).toBe(
          false
        );
        // Accessible names applied to empty icon-only buttons.
        expect(offGridInc).toHaveAttribute('aria-label', 'Increment');
        expect(offGridDec).toHaveAttribute('aria-label', 'Decrement');

        offGridInc.click();
        expect(offGridInput.value).toBe('4');
        expect(offGridInput.validity.valid).toBe(true);
        expect(offGridInput.validity.stepMismatch).toBe(false);
        expect(offGridCtrl.getValue()).toBe(4);
        expect(offGridChange).toHaveBeenLastCalledWith(4, expect.any(Event));

        offGridDec.click();
        expect(offGridInput.value).toBe('2');
        expect(offGridInput.validity.valid).toBe(true);
        expect(offGridCtrl.getValue()).toBe(2);
        expect(offGridChange).toHaveBeenLastCalledWith(2, expect.any(Event));
        offGridCtrl.destroy();

        const precisionRoot = requireEl(container, '#precision');
        const precisionInput = requireInput(precisionRoot, 'input');
        const precisionInc = requireButton(
          precisionRoot,
          '[data-number-input-action="increment"]'
        );
        const precisionDec = requireButton(
          precisionRoot,
          '[data-number-input-action="decrement"]'
        );
        const precisionChange = vi.fn();
        const precisionCtrl = createNumberInputController(precisionRoot, {
          onChange: precisionChange
        });

        precisionInc.click();
        expect(precisionInput.value).toBe('0.001');
        expect(precisionInput.validity.valid).toBe(true);
        expect(precisionChange).toHaveBeenLastCalledWith(
          0.001,
          expect.any(Event)
        );

        precisionInc.click();
        expect(precisionInput.value).toBe('0.002');
        expect(precisionInput.validity.valid).toBe(true);
        expect(precisionChange).toHaveBeenLastCalledWith(
          0.002,
          expect.any(Event)
        );

        precisionDec.click();
        expect(precisionInput.value).toBe('0.001');
        expect(precisionInput.validity.valid).toBe(true);
        expect(precisionChange).toHaveBeenLastCalledWith(
          0.001,
          expect.any(Event)
        );
        precisionCtrl.destroy();
      } finally {
        container.remove();
      }
    });

    it('preserves native form submission, FormData, reset, and avoids duplicate blur on spin click', async () => {
      const form = document.createElement('form');
      form.innerHTML = `
        <div id="form-qty">
          <input name="qty" type="number" min="0" max="10" step="2" value="2" aria-label="Quantity" />
          <button>+</button>
          <button>-</button>
        </div>
      `;
      document.body.appendChild(form);
      try {
        const root = requireEl(form, '#form-qty');
        const input = requireInput(root, 'input');
        const buttons = root.querySelectorAll<HTMLButtonElement>('button');
        const inc = buttons[0];
        const dec = buttons[1];
        if (!inc || !dec) {
          throw new Error('Expected two buttons');
        }

        const onSubmit = vi.fn((event: Event) => {
          event.preventDefault();
        });
        form.addEventListener('submit', onSubmit);

        const onChange = vi.fn();
        const inputEvents: string[] = [];
        input.addEventListener('input', () => inputEvents.push('input'));
        input.addEventListener('change', () => inputEvents.push('change'));

        const ctrl = createNumberInputController(root, { onChange });

        // Buttons get type="button" so clicking does not submit the form.
        expect(inc.getAttribute('type')).toBe('button');
        expect(dec.getAttribute('type')).toBe('button');
        // Visible text buttons keep their own accessible name without overriding aria-label.
        expect(inc.hasAttribute('aria-label')).toBe(false);

        input.focus();
        input.dispatchEvent(
          new FocusEvent('blur', { relatedTarget: inc, bubbles: false })
        );
        expect(onChange).not.toHaveBeenCalled();

        inc.click();
        expect(onSubmit).not.toHaveBeenCalled();
        expect(input.value).toBe('4');
        expect(inputEvents).toEqual(['input', 'change']);
        expect(onChange).toHaveBeenCalledTimes(1);
        expect(onChange).toHaveBeenLastCalledWith(4, expect.any(Event));
        expect(new FormData(form).get('qty')).toBe('4');
        expect(form.checkValidity()).toBe(true);

        // Typing and blurring to outside fires onChange once.
        input.value = '6';
        input.dispatchEvent(new FocusEvent('blur', { relatedTarget: null }));
        expect(onChange).toHaveBeenCalledTimes(2);
        expect(onChange).toHaveBeenLastCalledWith(6, expect.any(Event));

        // Form reset restores defaultValue and syncs controller state.
        form.reset();
        await Promise.resolve();
        expect(input.value).toBe('2');
        expect(ctrl.getValue()).toBe(2);

        ctrl.destroy();
      } finally {
        form.remove();
      }
    });

    it('syncs disabled/readOnly state, supports optional styling, and cleans up on destroy', () => {
      const root = document.createElement('div');
      root.innerHTML = `
        <input type="number" value="5" aria-label="Amount" />
        <button></button>
        <button></button>
      `;
      document.body.appendChild(root);
      try {
        const input = requireInput(root, 'input');
        const buttons = root.querySelectorAll<HTMLButtonElement>('button');
        const inc = buttons[0];
        const dec = buttons[1];
        if (!inc || !dec) {
          throw new Error('Expected two buttons');
        }

        const ctrl = createNumberInputController(root, {
          styled: true,
          variant: 'flat'
        });

        expect(root).toHaveClass(NUMBER_INPUT_CLASS_NAME);
        expect(root).toHaveAttribute('data-variant', 'flat');
        expect(input).toHaveClass(NUMBER_INPUT_CLASS_NAMES.input);
        expect(inc).toHaveClass(NUMBER_INPUT_CLASS_NAMES.button);
        expect(dec).toHaveClass(NUMBER_INPUT_CLASS_NAMES.button);

        input.readOnly = true;
        ctrl.sync();
        expect(root).toHaveAttribute('data-readonly', '');
        expect(inc.disabled).toBe(true);
        expect(dec.disabled).toBe(true);
        expect(ctrl.stepUp()).toBeUndefined();

        input.readOnly = false;
        input.disabled = true;
        ctrl.sync();
        expect(root).not.toHaveAttribute('data-readonly');
        expect(root).toHaveAttribute('data-disabled', '');
        expect(inc.disabled).toBe(true);
        expect(dec.disabled).toBe(true);

        input.disabled = false;
        ctrl.sync();
        expect(root).not.toHaveAttribute('data-disabled');
        expect(inc.disabled).toBe(false);
        expect(ctrl.stepUp()).toBe(6);
        expect(input.value).toBe('6');

        ctrl.destroy();
        expect(root.hasAttribute('data-variant')).toBe(false);
        expect(inc.hasAttribute('aria-label')).toBe(false);
        inc.click();
        expect(input.value).toBe('6');
      } finally {
        root.remove();
      }
    });

    it('preserves stepBase in createNumberInputState', () => {
      const state = createNumberInputState({
        value: 1,
        step: 2,
        stepBase: 1
      });
      expect(state.stepBase).toBe(1);
      expect(
        stepNumberValue(state.value, 'up', {
          min: state.min,
          max: state.max,
          step: state.step,
          stepBase: state.stepBase
        })
      ).toBe(3);
    });

    it('does not hijack submit buttons or non-number inputs, commits deferred blur on tab-out, and restores disabled on destroy', () => {
      const form = document.createElement('form');
      form.innerHTML = `
        <div id="mixed">
          <input id="label-text" type="text" value="hello" />
          <input id="qty" type="number" name="qty" value="2" />
          <button id="inc" data-number-input-action="increment">+</button>
          <button id="save" type="submit">Save</button>
        </div>
        <button id="next" type="button">Next</button>
      `;
      document.body.appendChild(form);
      try {
        const root = requireEl(form, '#mixed');
        const textInput = requireInput(root, '#label-text');
        const numInput = requireInput(root, '#qty');
        const inc = requireButton(root, '#inc');
        const save = requireButton(root, '#save');
        const next = requireButton(form, '#next');
        const onChange = vi.fn();

        const ctrl = createNumberInputController(root, { onChange });
        expect(textInput.type).toBe('text');
        expect(textInput.value).toBe('hello');
        expect(save.getAttribute('type')).toBe('submit');
        expect(save.hasAttribute('data-number-input-action')).toBe(false);

        inc.click();
        expect(numInput.value).toBe('3');
        expect(onChange).toHaveBeenCalledWith(3, expect.any(MouseEvent));
        onChange.mockClear();

        // Tabbing from edited input to spin button and then away commits the typed value
        numInput.value = '42';
        numInput.dispatchEvent(new FocusEvent('blur', { relatedTarget: inc }));
        expect(onChange).not.toHaveBeenCalled();
        inc.dispatchEvent(new FocusEvent('blur', { relatedTarget: next }));
        expect(onChange).toHaveBeenCalledTimes(1);
        expect(onChange).toHaveBeenCalledWith(42, expect.any(FocusEvent));

        ctrl.destroy();

        // Setting disabled: true via options is restored on destroy
        const disabledCtrl = createNumberInputController(root, {
          disabled: true
        });
        expect(numInput.disabled).toBe(true);
        expect(inc.disabled).toBe(true);
        disabledCtrl.destroy();
        expect(numInput.disabled).toBe(false);
        expect(inc.disabled).toBe(false);
      } finally {
        form.remove();
      }
    });

    it('cleans up controller-added styling classes and ignores queued reset microtasks after destroy', async () => {
      const form = document.createElement('form');
      form.innerHTML = `
        <div id="teardown" class="custom-root">
          <input class="custom-input" name="qty" type="number" value="5" />
          <button class="custom-btn"></button>
          <button class="custom-btn ${NUMBER_INPUT_CLASS_NAMES.button}"></button>
        </div>
      `;
      document.body.appendChild(form);
      try {
        const root = requireEl(form, '#teardown');
        const input = requireInput(root, 'input');
        const buttons = root.querySelectorAll<HTMLButtonElement>('button');
        const inc = buttons[0];
        const dec = buttons[1];
        if (!inc || !dec) {
          throw new Error('Expected two buttons');
        }

        const ctrl = createNumberInputController(root, {
          styled: true,
          variant: 'flat'
        });

        expect(root).toHaveClass('custom-root', NUMBER_INPUT_CLASS_NAME);
        expect(input).toHaveClass(
          'custom-input',
          NUMBER_INPUT_CLASS_NAMES.input
        );
        expect(inc).toHaveClass('custom-btn', NUMBER_INPUT_CLASS_NAMES.button);
        expect(dec).toHaveClass('custom-btn', NUMBER_INPUT_CLASS_NAMES.button);

        // Reset immediately followed by synchronous destroy
        form.reset();
        ctrl.destroy();
        await new Promise(resolve => {
          setTimeout(resolve, 0);
        });

        // Pre-existing classes survive; controller-added classes and attributes are removed
        expect(root).toHaveClass('custom-root');
        expect(root).not.toHaveClass(NUMBER_INPUT_CLASS_NAME);
        expect(root.hasAttribute('data-variant')).toBe(false);
        expect(input).toHaveClass('custom-input');
        expect(input).not.toHaveClass(NUMBER_INPUT_CLASS_NAMES.input);
        expect(inc).toHaveClass('custom-btn');
        expect(inc).not.toHaveClass(NUMBER_INPUT_CLASS_NAMES.button);
        expect(inc.hasAttribute('type')).toBe(false);
        expect(inc.hasAttribute('aria-label')).toBe(false);
        expect(inc.hasAttribute('data-number-input-action')).toBe(false);
        // Pre-existing kit95 button class on dec survives teardown
        expect(dec).toHaveClass('custom-btn', NUMBER_INPUT_CLASS_NAMES.button);
      } finally {
        form.remove();
      }
    });

    it('matches React empty-input blur contract (silent when untouched empty, emits NaN when cleared)', () => {
      const root = document.createElement('div');
      root.innerHTML = `<input type="number" /><button>+</button><button>-</button>`;
      document.body.appendChild(root);
      try {
        const input = requireInput(root, 'input');
        const onChange = vi.fn();
        const ctrl = createNumberInputController(root, { onChange });

        input.dispatchEvent(new FocusEvent('blur'));
        expect(onChange).not.toHaveBeenCalled();

        input.value = '5';
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.value = '';
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new FocusEvent('blur'));

        expect(onChange).toHaveBeenCalledTimes(1);
        expect(Number.isNaN(onChange.mock.calls[0]?.[0])).toBe(true);
        ctrl.destroy();
      } finally {
        root.remove();
      }
    });

    it('clears pending blur commit and recomputes edited state on successful form.reset() only', async () => {
      const form = document.createElement('form');
      form.innerHTML = `
        <div id="reset-empty">
          <input name="qty" type="number" />
          <button data-number-input-action="increment">+</button>
          <button data-number-input-action="decrement">-</button>
        </div>
        <button id="outside" type="button">Outside</button>
      `;
      document.body.appendChild(form);
      try {
        const root = requireEl(form, '#reset-empty');
        const input = requireInput(root, 'input');
        const inc = requireButton(
          root,
          '[data-number-input-action="increment"]'
        );
        const outside = requireButton(form, '#outside');
        const onChange = vi.fn();

        const ctrl = createNumberInputController(root, { onChange });

        // Type into initially empty input, tab to spin button, reset, then tab outside -> no stale NaN
        input.value = '5';
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new FocusEvent('blur', { relatedTarget: inc }));
        form.reset();
        await new Promise(resolve => {
          setTimeout(resolve, 0);
        });
        expect(input.value).toBe('');
        inc.dispatchEvent(new FocusEvent('blur', { relatedTarget: outside }));
        expect(onChange).not.toHaveBeenCalled();

        // Subsequent blur on the restored empty input stays silent
        input.dispatchEvent(new FocusEvent('blur', { relatedTarget: outside }));
        expect(onChange).not.toHaveBeenCalled();

        // Rapid edit right after reset before macrotask fires preserves edited state
        form.reset();
        input.value = '9';
        input.dispatchEvent(new Event('input', { bubbles: true }));
        await new Promise(resolve => {
          setTimeout(resolve, 0);
        });
        expect(input.value).toBe('9');
        expect(ctrl.getValue()).toBe(9);

        // Canceled reset preserves pending blur commit and edited value
        const cancelReset = (event: Event) => {
          event.preventDefault();
        };
        form.addEventListener('reset', cancelReset);
        input.value = '7';
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new FocusEvent('blur', { relatedTarget: inc }));
        form.reset();
        await new Promise(resolve => {
          setTimeout(resolve, 0);
        });
        expect(input.value).toBe('7');
        inc.dispatchEvent(new FocusEvent('blur', { relatedTarget: outside }));
        expect(onChange).toHaveBeenCalledTimes(1);
        expect(onChange).toHaveBeenCalledWith(7, expect.any(FocusEvent));

        form.removeEventListener('reset', cancelReset);
        ctrl.destroy();
      } finally {
        form.remove();
      }
    });

    it('defers blur during reset dispatch and handles synchronous post-reset blur for accepted and canceled resets', async () => {
      const form = document.createElement('form');
      form.innerHTML = `
        <div id="dispatch-reset">
          <input name="qty" type="number" value="2" />
          <button data-number-input-action="increment">+</button>
          <button data-number-input-action="decrement">-</button>
        </div>
        <button id="outside" type="button">Outside</button>
      `;
      document.body.appendChild(form);
      try {
        const root = requireEl(form, '#dispatch-reset');
        const input = requireInput(root, 'input');
        const inc = requireButton(
          root,
          '[data-number-input-action="increment"]'
        );
        const outside = requireButton(form, '#outside');
        const onChange = vi.fn();
        const ctrl = createNumberInputController(root, { onChange });

        // 1. Focus moved outside DURING accepted reset dispatch (input focused) -> no stale 7
        const blurInputOnReset = () => {
          outside.focus();
        };
        form.addEventListener('reset', blurInputOnReset);
        input.focus();
        input.value = '7';
        input.dispatchEvent(new Event('input', { bubbles: true }));
        form.reset();
        await new Promise(resolve => {
          setTimeout(resolve, 0);
        });
        expect(input.value).toBe('2');
        expect(new FormData(form).get('qty')).toBe('2');
        expect(onChange).not.toHaveBeenCalled();

        // 2. Focus moved outside DURING later-canceled reset dispatch (spinner focused) -> keeps 7 and commits once
        const cancelLater = (event: Event) => {
          event.preventDefault();
        };
        form.addEventListener('reset', cancelLater);
        input.focus();
        input.value = '7';
        input.dispatchEvent(new Event('input', { bubbles: true }));
        inc.focus();
        form.reset();
        await new Promise(resolve => {
          setTimeout(resolve, 0);
        });
        expect(input.value).toBe('7');
        expect(new FormData(form).get('qty')).toBe('7');
        expect(onChange).toHaveBeenCalledTimes(1);
        expect(onChange).toHaveBeenCalledWith(7, expect.any(FocusEvent));

        // Revisiting spinner and leaving without editing must not replay the old commit
        inc.focus();
        outside.focus();
        expect(onChange).toHaveBeenCalledTimes(1);

        // 3. Synchronous form.reset(); outside.focus() immediately after return (accepted) -> no stale callback
        form.removeEventListener('reset', blurInputOnReset);
        form.removeEventListener('reset', cancelLater);
        onChange.mockClear();
        input.focus();
        input.value = '7';
        input.dispatchEvent(new Event('input', { bubbles: true }));
        inc.focus();
        form.reset();
        outside.focus();
        await new Promise(resolve => {
          setTimeout(resolve, 0);
        });
        expect(input.value).toBe('2');
        expect(new FormData(form).get('qty')).toBe('2');
        expect(onChange).not.toHaveBeenCalled();

        ctrl.destroy();
      } finally {
        form.remove();
      }
    });

    it('preserves setValue across reset timing without spinner replay while keeping canceled and non-reset exits intact', async () => {
      const form = document.createElement('form');
      form.innerHTML = `
        <div id="set-value-reset">
          <input name="qty" type="number" value="9" />
          <button data-number-input-action="increment">+</button>
          <button data-number-input-action="decrement">-</button>
        </div>
        <button id="outside" type="button">Outside</button>
      `;
      document.body.appendChild(form);
      try {
        const root = requireEl(form, '#set-value-reset');
        const input = requireInput(root, 'input');
        const inc = requireButton(
          root,
          '[data-number-input-action="increment"]'
        );
        const outside = requireButton(form, '#outside');
        const onChange = vi.fn();
        const ctrl = createNumberInputController(root, { onChange });

        // 1. Accepted reset: focus moves outside from spinner during dispatch + setValue(5) before timer
        const moveOutAndSetFive = () => {
          outside.focus();
          ctrl.setValue(5);
        };
        form.addEventListener('reset', moveOutAndSetFive);
        input.focus();
        inc.focus();
        form.reset();
        await new Promise(resolve => {
          setTimeout(resolve, 0);
        });
        expect(input.value).toBe('5');
        expect(new FormData(form).get('qty')).toBe('5');
        expect(onChange).not.toHaveBeenCalled();

        // Untouched revisit must not replay 5
        inc.focus();
        outside.focus();
        expect(onChange).not.toHaveBeenCalled();

        // Next real exit (input -> spinner -> outside) reports 5 once
        input.focus();
        inc.focus();
        outside.focus();
        expect(onChange).toHaveBeenCalledTimes(1);
        expect(onChange).toHaveBeenCalledWith(5, expect.any(FocusEvent));

        // 2. Canceled reset: focus moves outside from spinner during dispatch + setValue(5) before timer
        const cancelLater = (event: Event) => {
          event.preventDefault();
        };
        form.addEventListener('reset', cancelLater);
        onChange.mockClear();
        ctrl.setValue(9);
        input.focus();
        inc.focus();
        form.reset();
        await new Promise(resolve => {
          setTimeout(resolve, 0);
        });
        expect(input.value).toBe('5');
        expect(new FormData(form).get('qty')).toBe('5');
        expect(onChange).not.toHaveBeenCalled();

        inc.focus();
        outside.focus();
        expect(onChange).not.toHaveBeenCalled();

        input.focus();
        inc.focus();
        outside.focus();
        expect(onChange).toHaveBeenCalledTimes(1);
        expect(onChange).toHaveBeenCalledWith(5, expect.any(FocusEvent));
        form.removeEventListener('reset', moveOutAndSetFive);
        form.removeEventListener('reset', cancelLater);

        // 3. Held focus on spinner during accepted reset + setValue(5) -> leaving spinner emits nothing
        onChange.mockClear();
        ctrl.setValue(9);
        const setFiveOnly = () => {
          ctrl.setValue(5);
        };
        form.addEventListener('reset', setFiveOnly);
        input.focus();
        inc.focus();
        form.reset();
        outside.focus();
        await new Promise(resolve => {
          setTimeout(resolve, 0);
        });
        expect(input.value).toBe('5');
        expect(new FormData(form).get('qty')).toBe('5');
        expect(onChange).not.toHaveBeenCalled();

        // 4. Held focus on spinner during canceled reset + setValue(5) -> leaving spinner emits 5 once
        form.addEventListener('reset', cancelLater);
        ctrl.setValue(9);
        input.focus();
        inc.focus();
        form.reset();
        outside.focus();
        await new Promise(resolve => {
          setTimeout(resolve, 0);
        });
        expect(input.value).toBe('5');
        expect(onChange).toHaveBeenCalledTimes(1);
        expect(onChange).toHaveBeenCalledWith(5, expect.any(FocusEvent));
        form.removeEventListener('reset', setFiveOnly);
        form.removeEventListener('reset', cancelLater);

        // 5. Normal non-reset setValue(5) while on spinner -> leaving spinner emits 5 once
        onChange.mockClear();
        ctrl.setValue(9);
        input.focus();
        inc.focus();
        ctrl.setValue(5);
        outside.focus();
        expect(input.value).toBe('5');
        expect(onChange).toHaveBeenCalledTimes(1);
        expect(onChange).toHaveBeenCalledWith(5, expect.any(FocusEvent));

        ctrl.destroy();
      } finally {
        form.remove();
      }
    });

    it.each([true, false])(
      'settles a reset override before a second reset, canceled=%s',
      async canceled => {
        const form = document.createElement('form');
        form.innerHTML =
          '<div><input name="qty" type="number" value="2" /></div>';
        document.body.append(form);
        const ctrl = createNumberInputController(requireEl(form, 'div'));
        try {
          ctrl.setValue(9);
          form.addEventListener('reset', () => ctrl.setValue(5), {
            once: true
          });
          form.reset();
          if (canceled)
            form.addEventListener('reset', event => event.preventDefault(), {
              once: true
            });
          form.reset();
          const expected = canceled ? 5 : 2;
          expect(new FormData(form).get('qty')).toBe(String(expected));
          expect(ctrl.getValue()).toBe(expected);
          await new Promise(resolve => setTimeout(resolve, 0));
          expect(ctrl.getValue()).toBe(expected);
        } finally {
          ctrl.destroy();
          form.remove();
        }
      }
    );

    it('preserves document/form capture reset overrides, stepUp/input during dispatch, and early submit/FormData', async () => {
      const form = document.createElement('form');
      form.innerHTML = `
        <div id="reset-capture-and-step">
          <input name="qty" type="number" value="2" />
          <button data-number-input-action="increment">+</button>
          <button data-number-input-action="decrement">-</button>
        </div>
        <button id="outside" type="button">Outside</button>
      `;
      document.body.appendChild(form);
      let docCaptureHandler: ((event: Event) => void) | undefined;
      let formCaptureHandler: ((event: Event) => void) | undefined;
      try {
        const root = requireEl(form, '#reset-capture-and-step');
        const input = requireInput(root, 'input');
        const inc = requireButton(
          root,
          '[data-number-input-action="increment"]'
        );
        const outside = requireButton(form, '#outside');
        const onChange = vi.fn();

        // Register document and form capture listeners BEFORE creating the controller
        let ctrlRef: ReturnType<typeof createNumberInputController> | undefined;
        docCaptureHandler = (event: Event) => {
          if (event.target !== form) return;
          outside.focus();
          ctrlRef?.setValue(5);
        };
        document.addEventListener('reset', docCaptureHandler, true);

        const ctrl = createNumberInputController(root, { onChange });
        ctrlRef = ctrl;

        // 1. Document capture listener before controller must not emit early or lose 5
        ctrl.setValue(9);
        input.focus();
        inc.focus();
        form.reset();
        expect(ctrl.getValue()).toBe(5);
        expect(new FormData(form).get('qty')).toBe('5');
        await new Promise(resolve => {
          setTimeout(resolve, 0);
        });
        expect(input.value).toBe('5');
        expect(new FormData(form).get('qty')).toBe('5');
        expect(onChange).not.toHaveBeenCalled();

        document.removeEventListener('reset', docCaptureHandler, true);
        docCaptureHandler = undefined;

        // 2. Pre-controller form capture listener must also not emit early or lose 5
        ctrl.destroy();
        formCaptureHandler = () => {
          outside.focus();
          ctrlRef?.setValue(5);
        };
        form.addEventListener('reset', formCaptureHandler, true);
        const ctrl2 = createNumberInputController(root, { onChange });
        ctrlRef = ctrl2;

        ctrl2.setValue(9);
        input.focus();
        inc.focus();
        form.reset();
        await new Promise(resolve => {
          setTimeout(resolve, 0);
        });
        expect(input.value).toBe('5');
        expect(new FormData(form).get('qty')).toBe('5');
        expect(onChange).not.toHaveBeenCalled();

        form.removeEventListener('reset', formCaptureHandler, true);
        formCaptureHandler = undefined;

        // 3. stepUp during reset dispatch preserves stepped value 6 across native reset
        onChange.mockClear();
        const stepDuringReset = () => {
          ctrl2.setValue(5);
          ctrl2.stepUp();
        };
        form.addEventListener('reset', stepDuringReset);
        form.reset();
        // Early FormData/submit read before timer must flush 6, not default 2
        let submittedQty: FormDataEntryValue | null = null;
        const onSubmit = (event: Event) => {
          event.preventDefault();
          submittedQty = new FormData(form).get('qty');
        };
        form.addEventListener('submit', onSubmit);
        form.dispatchEvent(
          new Event('submit', { bubbles: true, cancelable: true })
        );
        expect(submittedQty).toBe('6');
        expect(input.value).toBe('6');
        await new Promise(resolve => {
          setTimeout(resolve, 0);
        });
        expect(input.value).toBe('6');
        expect(new FormData(form).get('qty')).toBe('6');
        expect(onChange).toHaveBeenCalledTimes(1);
        expect(onChange).toHaveBeenCalledWith(6, undefined);
        form.removeEventListener('reset', stepDuringReset);
        form.removeEventListener('submit', onSubmit);

        // 4. Genuine input edit during reset dispatch preserves 7 across native reset
        onChange.mockClear();
        const editDuringReset = () => {
          input.value = '7';
          input.dispatchEvent(new Event('input', { bubbles: true }));
        };
        form.addEventListener('reset', editDuringReset);
        form.reset();
        expect(ctrl2.getValue()).toBe(7);
        expect(new FormData(form).get('qty')).toBe('7');
        await new Promise(resolve => {
          setTimeout(resolve, 0);
        });
        expect(input.value).toBe('7');
        expect(new FormData(form).get('qty')).toBe('7');
        expect(onChange).not.toHaveBeenCalled();
        form.removeEventListener('reset', editDuringReset);

        ctrl2.destroy();
      } finally {
        if (docCaptureHandler) {
          document.removeEventListener('reset', docCaptureHandler, true);
        }
        if (formCaptureHandler) {
          form.removeEventListener('reset', formCaptureHandler, true);
        }
        form.remove();
      }
    });

    it('handles shadow-root and detached forms, disabled fieldset FormData, and canceled-reset early submit/FormData without flushing deferred blur', async () => {
      // 1. Shadow-root form
      const host = document.createElement('div');
      document.body.appendChild(host);
      try {
        const shadow = host.attachShadow({ mode: 'open' });
        const shadowForm = document.createElement('form');
        shadowForm.innerHTML = `
          <div id="shadow-ni">
            <input name="qty" type="number" value="2" />
            <button data-number-input-action="increment">+</button>
            <button data-number-input-action="decrement">-</button>
          </div>
        `;
        shadow.appendChild(shadowForm);
        const shadowRoot = requireEl(shadowForm, '#shadow-ni');
        const shadowInput = requireInput(shadowRoot, 'input');
        const shadowCtrl = createNumberInputController(shadowRoot);
        shadowForm.addEventListener('reset', () => {
          shadowCtrl.setValue(5);
        });
        shadowForm.reset();
        expect(shadowCtrl.getValue()).toBe(5);
        await new Promise(resolve => {
          setTimeout(resolve, 0);
        });
        expect(shadowInput.value).toBe('5');
        expect(shadowCtrl.getValue()).toBe(5);
        shadowCtrl.destroy();
      } finally {
        host.remove();
      }

      // 2. Detached form
      const detachedForm = document.createElement('form');
      detachedForm.innerHTML = `
        <div id="detached-ni">
          <input name="qty" type="number" value="2" />
          <button data-number-input-action="increment">+</button>
          <button data-number-input-action="decrement">-</button>
        </div>
      `;
      const detachedRoot = requireEl(detachedForm, '#detached-ni');
      const detachedInput = requireInput(detachedRoot, 'input');
      const detachedCtrl = createNumberInputController(detachedRoot);
      detachedForm.addEventListener('reset', () => {
        detachedCtrl.setValue(5);
      });
      detachedForm.reset();
      expect(detachedCtrl.getValue()).toBe(5);
      await new Promise(resolve => {
        setTimeout(resolve, 0);
      });
      expect(detachedInput.value).toBe('5');
      expect(detachedCtrl.getValue()).toBe(5);
      detachedCtrl.destroy();

      // 3. Immediate formdata without prior getValue/submit: enabled replaces 2->5, disabled fieldset stays excluded
      const fsForm = document.createElement('form');
      fsForm.innerHTML = `
        <fieldset disabled>
          <div id="disabled-fs-ni">
            <input name="qty" type="number" value="2" />
            <button data-number-input-action="increment">+</button>
            <button data-number-input-action="decrement">-</button>
          </div>
        </fieldset>
      `;
      document.body.appendChild(fsForm);
      try {
        const fsRoot = requireEl(fsForm, '#disabled-fs-ni');
        const fsInput = requireInput(fsRoot, 'input');
        expect(fsInput.disabled).toBe(false);
        expect(fsInput.matches(':disabled')).toBe(true);
        const fsCtrl = createNumberInputController(fsRoot);
        fsForm.addEventListener('reset', () => {
          fsCtrl.setValue(5);
        });
        fsForm.reset();
        const fd = new FormData(fsForm);
        const fdEvent = new Event('formdata', { bubbles: true });
        Object.defineProperty(fdEvent, 'formData', { value: fd });
        fsForm.dispatchEvent(fdEvent);
        expect(fd.has('qty')).toBe(false);
        fsCtrl.destroy();
      } finally {
        fsForm.remove();
      }

      // 4. Late-canceled reset: synchronous FormData/submit/getValue before microtask setValue(5) must NOT flush deferred blur
      const cancelForm = document.createElement('form');
      cancelForm.innerHTML = `
        <div id="cancel-early-read">
          <input name="qty" type="number" value="2" />
          <button data-number-input-action="increment">+</button>
          <button data-number-input-action="decrement">-</button>
        </div>
        <button id="outside" type="button">Outside</button>
      `;
      document.body.appendChild(cancelForm);
      try {
        const root = requireEl(cancelForm, '#cancel-early-read');
        const input = requireInput(root, 'input');
        const inc = requireButton(
          root,
          '[data-number-input-action="increment"]'
        );
        const outside = requireButton(cancelForm, '#outside');
        const onChange = vi.fn();
        const ctrl = createNumberInputController(root, { onChange });

        cancelForm.addEventListener('reset', () => {
          outside.focus();
          queueMicrotask(() => {
            ctrl.setValue(5);
          });
        });
        cancelForm.addEventListener('reset', event => {
          event.preventDefault();
        });

        for (const origin of ['input', 'increment'] as const) {
          onChange.mockClear();
          ctrl.setValue(9);
          input.focus();
          if (origin === 'increment') {
            inc.focus();
          }
          cancelForm.reset();
          // Synchronous reads/submit before microtask setValue(5) must not emit stale onChange(9)
          expect(ctrl.getValue()).toBe(9);
          const fd = new FormData(cancelForm);
          const fdEvent = new Event('formdata', { bubbles: true });
          Object.defineProperty(fdEvent, 'formData', { value: fd });
          cancelForm.dispatchEvent(fdEvent);
          cancelForm.dispatchEvent(
            new Event('submit', { bubbles: true, cancelable: true })
          );
          expect(onChange).not.toHaveBeenCalled();

          await new Promise(resolve => {
            setTimeout(resolve, 0);
          });
          expect(input.value).toBe('5');
          expect(new FormData(cancelForm).get('qty')).toBe('5');
          expect(onChange).not.toHaveBeenCalled();
        }
        ctrl.destroy();
      } finally {
        cancelForm.remove();
      }

      // 5. Accepted reset with microtask setValue(5): synchronous form.reset(); FormData/submit; outside.focus() must not emit 2
      const accForm = document.createElement('form');
      accForm.innerHTML = `
        <div id="accept-early-read">
          <input name="qty" type="number" value="2" />
          <button data-number-input-action="increment">+</button>
          <button data-number-input-action="decrement">-</button>
        </div>
        <button id="outside" type="button">Outside</button>
      `;
      document.body.appendChild(accForm);
      try {
        const root = requireEl(accForm, '#accept-early-read');
        const input = requireInput(root, 'input');
        const outside = requireButton(accForm, '#outside');
        const onChange = vi.fn();
        const ctrl = createNumberInputController(root, { onChange });
        accForm.addEventListener('reset', () => {
          queueMicrotask(() => {
            ctrl.setValue(5);
          });
        });

        ctrl.setValue(9);
        input.focus();
        accForm.reset();
        const fd = new FormData(accForm);
        const fdEvent = new Event('formdata', { bubbles: true });
        Object.defineProperty(fdEvent, 'formData', { value: fd });
        accForm.dispatchEvent(fdEvent);
        accForm.dispatchEvent(
          new Event('submit', { bubbles: true, cancelable: true })
        );
        outside.focus();
        expect(onChange).not.toHaveBeenCalled();

        await new Promise(resolve => {
          setTimeout(resolve, 0);
        });
        expect(input.value).toBe('5');
        expect(new FormData(accForm).get('qty')).toBe('5');
        expect(onChange).not.toHaveBeenCalled();
        ctrl.destroy();
      } finally {
        accForm.remove();
      }

      // 6. Repeated field names (including a disabled sibling): immediate FormData reconciles matching entry in order
      const multiForm = document.createElement('form');
      multiForm.innerHTML = `
        <input name="qty" type="number" value="99" disabled />
        <div id="multi-first">
          <input name="qty" type="number" value="2" />
          <button data-number-input-action="increment">+</button>
          <button data-number-input-action="decrement">-</button>
        </div>
        <input name="sku" value="ABC" />
        <div id="multi-second">
          <input name="qty" type="number" value="3" />
          <button data-number-input-action="increment">+</button>
          <button data-number-input-action="decrement">-</button>
        </div>
      `;
      document.body.appendChild(multiForm);
      try {
        const firstRoot = requireEl(multiForm, '#multi-first');
        const secondRoot = requireEl(multiForm, '#multi-second');
        const firstCtrl = createNumberInputController(firstRoot);
        const secondCtrl = createNumberInputController(secondRoot);
        multiForm.addEventListener('reset', () => {
          firstCtrl.setValue(5);
        });
        multiForm.reset();
        const fd = new FormData(multiForm);
        const fdEvent = new Event('formdata', { bubbles: true });
        Object.defineProperty(fdEvent, 'formData', { value: fd });
        multiForm.dispatchEvent(fdEvent);
        expect(Array.from(fd)).toEqual([
          ['qty', '5'],
          ['sku', 'ABC'],
          ['qty', '3']
        ]);
        firstCtrl.destroy();
        secondCtrl.destroy();
      } finally {
        multiForm.remove();
      }
    });
  });
});
