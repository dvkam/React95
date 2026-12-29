import {
  NUMBER_INPUT_CLASS_NAMES,
  attachSvelteNumberInput,
  createSvelteNumberInput,
  svelteNumberInput
} from './svelte';

function requireEl(parent: ParentNode, selector: string): HTMLElement {
  const el = parent.querySelector<HTMLElement>(selector);
  if (!el) {
    throw new Error(`Expected element matching ${selector}`);
  }
  return el;
}

function requireInput(parent: ParentNode, selector: string): HTMLInputElement {
  const el = requireEl(parent, selector);
  if (!(el instanceof HTMLInputElement)) {
    throw new Error(`Expected input element matching ${selector}`);
  }
  return el;
}

function requireButton(
  parent: ParentNode,
  selector: string
): HTMLButtonElement {
  const el = requireEl(parent, selector);
  if (!(el instanceof HTMLButtonElement)) {
    throw new Error(`Expected button element matching ${selector}`);
  }
  return el;
}

function requireForm(parent: ParentNode, selector: string): HTMLFormElement {
  const el = requireEl(parent, selector);
  if (!(el instanceof HTMLFormElement)) {
    throw new Error(`Expected form element matching ${selector}`);
  }
  return el;
}

describe('NumberInput Svelte adapter', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  describe('createSvelteNumberInput', () => {
    it('builds headless and styled attributes for root, field, input, buttons, and icons', () => {
      const headless = createSvelteNumberInput({
        styled: false,
        value: 4,
        min: 0,
        max: 5,
        step: 2,
        id: 'qty',
        name: 'quantity',
        ariaLabel: 'Quantity',
        ariaDescribedBy: 'qty-help',
        variant: 'flat'
      });

      expect(headless.value).toBe(4);
      expect(headless.inputValue).toBe('4');
      expect(headless.rootProps).toEqual({ 'data-variant': 'flat' });
      expect(headless.fieldProps).toEqual({});
      expect(headless.buttonsProps).toEqual({});
      expect(headless.inputProps).toMatchObject({
        type: 'number',
        value: '4',
        min: 0,
        max: 5,
        step: 2,
        id: 'qty',
        name: 'quantity',
        'aria-label': 'Quantity',
        'aria-describedby': 'qty-help'
      });
      expect(headless.inputProps.class).toBeUndefined();
      expect(headless.incrementButtonProps).toMatchObject({
        type: 'button',
        'aria-label': 'Increment',
        'data-number-input-action': 'increment'
      });
      expect(headless.decrementButtonProps).toMatchObject({
        type: 'button',
        'aria-label': 'Decrement',
        'data-number-input-action': 'decrement'
      });
      expect(headless.getIconProps('up')).toEqual({ 'aria-hidden': 'true' });
      expect(headless.getIconProps('down')).toEqual({ 'aria-hidden': 'true' });

      const styled = createSvelteNumberInput({
        value: 4,
        className: 'custom-root'
      });
      expect(styled.rootProps.class).toBe(
        `${NUMBER_INPUT_CLASS_NAMES.root} custom-root`
      );
      expect(styled.fieldProps.class).toBe(NUMBER_INPUT_CLASS_NAMES.field);
      expect(styled.inputProps.class).toBe(NUMBER_INPUT_CLASS_NAMES.input);
      expect(styled.buttonsProps.class).toBe(NUMBER_INPUT_CLASS_NAMES.buttons);
      expect(styled.incrementButtonProps.class).toBe(
        NUMBER_INPUT_CLASS_NAMES.button
      );
      expect(styled.decrementButtonProps.class).toBe(
        NUMBER_INPUT_CLASS_NAMES.button
      );
      expect(styled.getIconProps('up')).toEqual({
        'aria-hidden': 'true',
        class: `${NUMBER_INPUT_CLASS_NAMES.icon} ${NUMBER_INPUT_CLASS_NAMES.iconUp}`
      });
      expect(styled.getIconProps('down')).toEqual({
        'aria-hidden': 'true',
        class: `${NUMBER_INPUT_CLASS_NAMES.icon} ${NUMBER_INPUT_CLASS_NAMES.iconDown}`
      });
    });

    it('stops at 4 for min=0, max=5, step=2 and steps 0.001 without floating-point drift', () => {
      const onChange = vi.fn();
      const bounded = createSvelteNumberInput({
        value: 4,
        min: 0,
        max: 5,
        step: 2,
        onChange
      });

      expect(bounded.stepValue('up')).toBe(4);
      expect(bounded.stepUp()).toBe(4);
      expect(onChange).toHaveBeenLastCalledWith(4, undefined);

      expect(bounded.stepDown()).toBe(2);
      expect(onChange).toHaveBeenLastCalledWith(2, undefined);

      const fineChanges: number[] = [];
      let fineValue = 0;
      for (let i = 0; i < 3; i += 1) {
        const fine = createSvelteNumberInput({
          value: fineValue,
          step: 0.001,
          onChange: next => {
            fineValue = next;
            fineChanges.push(next);
          }
        });
        fine.stepUp();
      }
      expect(fineChanges).toEqual([0.001, 0.002, 0.003]);
    });

    it('handles DOM button clicks, input typing, and skips duplicate blur onChange when moving focus to spin buttons', () => {
      document.body.innerHTML = `
        <div id="root" data-variant="default">
          <div>
            <input id="num" type="number" min="0" max="5" step="2" value="4" />
          </div>
          <div>
            <button id="inc" type="button" data-number-input-action="increment">Up</button>
            <button id="dec" type="button" data-number-input-action="decrement">Down</button>
          </div>
        </div>
        <button id="outside" type="button">Outside</button>
      `;

      const input = requireInput(document, '#num');
      const inc = requireButton(document, '#inc');
      const dec = requireButton(document, '#dec');
      const outside = requireButton(document, '#outside');

      const onChange = vi.fn();
      const onInput = vi.fn();
      const onBlur = vi.fn();
      const onButtonClick = vi.fn();

      const ni = createSvelteNumberInput({
        value: 4,
        min: 0,
        max: 5,
        step: 2,
        onChange,
        onInput,
        onBlur
      });

      const incProps = ni.getButtonProps('up', { onClick: onButtonClick });
      const decProps = ni.getButtonProps('down', { onClick: onButtonClick });

      // Blur moving to spin button skips duplicate onChange.
      const blurToInc = new FocusEvent('blur', { relatedTarget: inc });
      Object.defineProperty(blurToInc, 'currentTarget', { value: input });
      ni.inputProps.onblur(blurToInc);
      expect(onBlur).toHaveBeenCalledTimes(1);
      expect(onChange).not.toHaveBeenCalled();

      // Clicking increment at 4 (min 0, max 5, step 2) stays at 4 without mutating input.value.
      const incClick = new MouseEvent('click', { cancelable: true });
      Object.defineProperty(incClick, 'currentTarget', { value: inc });
      incProps.onclick(incClick);
      expect(onButtonClick).toHaveBeenLastCalledWith(4, incClick);
      expect(onChange).toHaveBeenLastCalledWith(4, incClick);
      expect(input.value).toBe('4');

      // Clicking decrement steps to 2.
      const decClick = new MouseEvent('click', { cancelable: true });
      Object.defineProperty(decClick, 'currentTarget', { value: dec });
      decProps.onclick(decClick);
      expect(onButtonClick).toHaveBeenLastCalledWith(2, decClick);
      expect(onChange).toHaveBeenLastCalledWith(2, decClick);

      // Typing fires onInput and onChange.
      input.value = '2';
      const inputEvent = new Event('input', { bubbles: true });
      Object.defineProperty(inputEvent, 'currentTarget', { value: input });
      ni.inputProps.oninput(inputEvent);
      expect(onInput).toHaveBeenCalledWith(2, inputEvent);
      expect(onChange).toHaveBeenLastCalledWith(2, inputEvent);

      // Blur moving outside commits current value.
      onChange.mockClear();
      const blurOutside = new FocusEvent('blur', { relatedTarget: outside });
      Object.defineProperty(blurOutside, 'currentTarget', { value: input });
      ni.inputProps.onblur(blurOutside);
      expect(onChange).toHaveBeenCalledWith(2, blurOutside);
    });

    it('guards disabled and readOnly interactions', () => {
      const onChange = vi.fn();
      const readOnly = createSvelteNumberInput({
        value: 4,
        readOnly: true,
        onChange
      });

      expect(readOnly.buttonsDisabled).toBe(true);
      expect(readOnly.rootProps['data-readonly']).toBe('');
      expect(readOnly.inputProps.readonly).toBe(true);
      expect(readOnly.incrementButtonProps.disabled).toBe(true);
      expect(readOnly.decrementButtonProps.disabled).toBe(true);
      expect(readOnly.stepUp()).toBeUndefined();
      expect(readOnly.stepDown()).toBeUndefined();

      const clickEvent = new MouseEvent('click', { cancelable: true });
      readOnly.incrementButtonProps.onclick(clickEvent);
      expect(clickEvent.defaultPrevented).toBe(true);
      expect(onChange).not.toHaveBeenCalled();
    });
  });

  describe('attachSvelteNumberInput and svelteNumberInput action', () => {
    function mountMarkup(): {
      root: HTMLElement;
      field: HTMLElement;
      input: HTMLInputElement;
      buttons: HTMLElement;
      inc: HTMLButtonElement;
      dec: HTMLButtonElement;
      incIcon: HTMLElement;
      decIcon: HTMLElement;
    } {
      document.body.innerHTML = `
        <form id="demo-form">
          <div id="ni-root" class="author-root">
            <div id="ni-field" class="author-field">
              <input id="ni-input" class="author-input" name="count" type="number" min="0" max="5" step="2" value="4" />
            </div>
            <div id="ni-buttons" class="author-buttons">
              <button id="ni-inc" class="author-btn"><span id="ni-inc-icon" aria-hidden="true"></span></button>
              <button id="ni-dec" class="author-btn kit95-number-input__button"><span id="ni-dec-icon" aria-hidden="true"></span></button>
            </div>
          </div>
        </form>
      `;

      return {
        root: requireEl(document, '#ni-root'),
        field: requireEl(document, '#ni-field'),
        input: requireInput(document, '#ni-input'),
        buttons: requireEl(document, '#ni-buttons'),
        inc: requireButton(document, '#ni-inc'),
        dec: requireButton(document, '#ni-dec'),
        incIcon: requireEl(document, '#ni-inc-icon'),
        decIcon: requireEl(document, '#ni-dec-icon')
      };
    }

    const afterBlur = () =>
      new Promise<void>(resolve => {
        setTimeout(resolve, 0);
      });

    it.each(['props', 'action', 'attachment'])(
      'keeps the parent value when focus leaves before a Svelte %s update',
      async api => {
        for (const origin of ['input', 'increment', 'decrement']) {
          for (const scenario of ['ordinary', 'canceled', 'blur first']) {
            const { root, input, inc, dec } = mountMarkup();
            inc.setAttribute('data-number-input-action', 'increment');
            dec.setAttribute('data-number-input-action', 'decrement');
            const form = requireForm(document, '#demo-form');
            const outside = document.createElement('button');
            document.body.append(outside);
            const changes: number[] = [];
            let parent = 9;
            const onChange = (next: number) => {
              changes.push(next);
              parent = next;
            };

            let detach = () => {};
            const action =
              api === 'action'
                ? svelteNumberInput(root, { value: parent, onChange })
                : undefined;
            const renderParent = () => {
              const options = { value: parent, onChange };
              if (action) {
                action.update(options);
                return;
              }
              detach();
              if (api === 'props') {
                const props = createSvelteNumberInput(options).inputProps;
                input.value = props.value ?? '';
                input.onblur = props.onblur;
                detach = mountInputAttachment(props, input);
              } else {
                detach = attachSvelteNumberInput(options)(root);
              }
            };
            renderParent();
            input.focus();
            if (origin === 'increment') inc.focus();
            if (origin === 'decrement') dec.focus();

            const update = () => {
              parent = 5;
              queueMicrotask(renderParent);
            };
            if (scenario === 'blur first') outside.focus();
            if (scenario === 'canceled') {
              form.addEventListener('reset', update);
              form.addEventListener('reset', event => event.preventDefault());
              form.reset();
            } else update();
            expect(input.value).toBe('9');
            outside.focus();
            expect(changes).toEqual([]);

            await afterBlur();
            expect(parent).toBe(5);
            expect(input.value).toBe('5');
            expect(new FormData(form).get('count')).toBe('5');
            expect(changes).toEqual(
              api === 'props' && origin !== 'input' ? [] : [5]
            );
            detach();
            action?.destroy();
          }
        }
      }
    );

    it('drops queued controlled blur on fresh input, a step, reset or disposal', async () => {
      for (const next of ['edit', 'step', 'reset', 'dispose']) {
        const { root, input, dec } = mountMarkup();
        const onChange = vi.fn();
        const detach = attachSvelteNumberInput({ value: 4, onChange })(root);
        input.focus();
        input.blur();
        if (next === 'edit') {
          input.value = '2';
          input.dispatchEvent(new Event('input'));
        } else if (next === 'step') dec.click();
        else if (next === 'reset') input.form?.reset();
        else detach();
        await afterBlur();
        const stepCall = [2, expect.any(MouseEvent)];
        expect(onChange.mock.calls).toEqual(next === 'step' ? [stepCall] : []);
        if (next !== 'dispose') detach();
      }
    });

    it.each(['props', 'action', 'attachment'])(
      'restores the rendered %s value on the first read or submit after reset',
      api => {
        const { root, input } = mountMarkup();
        const form = requireForm(document, '#demo-form');
        const options = { value: 2, onChange: vi.fn() };
        const props = createSvelteNumberInput(options).inputProps;
        input.value = props.value ?? '';
        const detach =
          api === 'props'
            ? mountInputAttachment(props, input)
            : api === 'action'
              ? svelteNumberInput(root, options).destroy
              : attachSvelteNumberInput(options)(root);
        form.reset();
        const formData = new FormData(form);
        // jsdom does not dispatch the browser's formdata event.
        form.dispatchEvent(Object.assign(new Event('formdata'), { formData }));
        expect(formData.get('count')).toBe('2');

        const submitted: FormDataEntryValue[] = [];
        form.addEventListener('submit', event => {
          event.preventDefault();
          submitted.push(...new FormData(form).getAll('count'));
        });
        form.reset();
        form.requestSubmit();
        expect(submitted).toEqual(['2']);
        expect(options.onChange).not.toHaveBeenCalled();
        detach();
        form.reset();
        form.requestSubmit();
        expect(submitted).toEqual(['2', '4']);
      }
    );

    it.each(['props', 'action', 'attachment'])(
      'keeps the controlled %s value when a detached host joins a form',
      async api => {
        const { root, input } = mountMarkup();
        const form = requireForm(document, '#demo-form');
        const other = document.body.appendChild(document.createElement('form'));
        root.remove();
        const options = { value: 2, onChange: vi.fn() };
        const props = createSvelteNumberInput(options).inputProps;
        input.value = props.value ?? '';
        if (api === 'props') input.onblur = props.onblur;
        const detach =
          api === 'props'
            ? mountInputAttachment(props, input)
            : api === 'action'
              ? svelteNumberInput(root, options).destroy
              : attachSvelteNumberInput(options)(root);
        await afterBlur();
        form.append(root);
        input.focus();
        input.value = '6';
        other.reset();
        await afterBlur();
        expect(input).toHaveValue(6);
        form.addEventListener('reset', e => e.preventDefault(), { once: true });
        form.reset();
        await afterBlur();
        expect(input).toHaveValue(6);
        form.reset();
        const formData = new FormData(form);
        form.dispatchEvent(Object.assign(new Event('formdata'), { formData }));
        expect(formData.get('count')).toBe('2');
        input.blur();
        await afterBlur();
        expect(input).toHaveValue(2);
        expect(options.onChange).not.toHaveBeenCalled();
        detach();
        form.reset();
        await afterBlur();
        expect(input).toHaveValue(4);
      }
    );

    it('keeps Kit95 styles off the parents of external controls', () => {
      const root = document.createElement('div');
      const form = document.createElement('form');
      const input = document.createElement('input');
      input.type = 'number';
      const incrementButton = document.createElement('button');
      const decrementButton = document.createElement('button');
      form.append(root, input);
      document.body.append(form, incrementButton, decrementButton);
      const action = svelteNumberInput(root, {
        input,
        incrementButton,
        decrementButton
      });
      try {
        expect(input).toHaveClass(NUMBER_INPUT_CLASS_NAMES.input);
        expect(incrementButton).toHaveClass(NUMBER_INPUT_CLASS_NAMES.button);
        expect(form).not.toHaveClass(NUMBER_INPUT_CLASS_NAMES.field);
        expect(document.body).not.toHaveClass(NUMBER_INPUT_CLASS_NAMES.buttons);
      } finally {
        action.destroy();
      }
      expect(input).not.toHaveClass(NUMBER_INPUT_CLASS_NAMES.input);
    });

    it('wires stepping, form safety, controlled updates, and removes only generated classes on mode toggle and destroy', () => {
      const els = mountMarkup();
      const onChange = vi.fn();

      const action = svelteNumberInput(els.root, {
        value: 4,
        onChange
      });

      expect(els.root.classList.contains(NUMBER_INPUT_CLASS_NAMES.root)).toBe(
        true
      );
      expect(els.field.classList.contains(NUMBER_INPUT_CLASS_NAMES.field)).toBe(
        true
      );
      expect(els.input.classList.contains(NUMBER_INPUT_CLASS_NAMES.input)).toBe(
        true
      );
      expect(
        els.buttons.classList.contains(NUMBER_INPUT_CLASS_NAMES.buttons)
      ).toBe(true);
      expect(els.inc.classList.contains(NUMBER_INPUT_CLASS_NAMES.button)).toBe(
        true
      );
      expect(
        els.incIcon.classList.contains(NUMBER_INPUT_CLASS_NAMES.icon)
      ).toBe(true);
      expect(
        els.incIcon.classList.contains(NUMBER_INPUT_CLASS_NAMES.iconUp)
      ).toBe(true);
      expect(
        els.decIcon.classList.contains(NUMBER_INPUT_CLASS_NAMES.iconDown)
      ).toBe(true);
      expect(els.inc.getAttribute('type')).toBe('button');
      expect(els.inc.getAttribute('aria-label')).toBe('Increment');
      expect(els.dec.getAttribute('aria-label')).toBe('Decrement');

      const form = requireForm(document, '#demo-form');
      const onSubmit = vi.fn((event: Event) => event.preventDefault());
      form.addEventListener('submit', onSubmit);

      // Increment at 4 with max 5 step 2 stays at 4 and does not submit the form.
      els.inc.click();
      expect(onSubmit).not.toHaveBeenCalled();
      expect(els.input.value).toBe('4');
      expect(els.input.validity.valid).toBe(true);
      expect(els.input.validity.stepMismatch).toBe(false);
      expect(onChange).toHaveBeenLastCalledWith(4, expect.any(MouseEvent));

      // Decrement goes to 2.
      els.dec.click();
      expect(els.input.value).toBe('2');
      expect(onChange).toHaveBeenLastCalledWith(2, expect.any(MouseEvent));

      // Controlled update does not echo onChange.
      onChange.mockClear();
      action.update({ value: 4, styled: true, onChange });
      expect(els.input.value).toBe('4');
      expect(onChange).not.toHaveBeenCalled();

      // Toggling styled off removes only generated classes and preserves author classes.
      action.update({ value: 4, styled: false, onChange });
      expect(els.root.classList.contains(NUMBER_INPUT_CLASS_NAMES.root)).toBe(
        false
      );
      expect(els.root.classList.contains('author-root')).toBe(true);
      expect(els.field.classList.contains(NUMBER_INPUT_CLASS_NAMES.field)).toBe(
        false
      );
      expect(els.inc.classList.contains(NUMBER_INPUT_CLASS_NAMES.button)).toBe(
        false
      );
      // Author-provided kit95 class on decrement button is preserved.
      expect(els.dec.classList.contains(NUMBER_INPUT_CLASS_NAMES.button)).toBe(
        true
      );
      expect(
        els.incIcon.classList.contains(NUMBER_INPUT_CLASS_NAMES.icon)
      ).toBe(false);

      action.destroy();
      onChange.mockClear();
      els.dec.type = 'button';
      els.dec.click();
      expect(onChange).not.toHaveBeenCalled();
    });

    it('supports Svelte 5 {@attach} via attachSvelteNumberInput and cleans up completely', () => {
      const els = mountMarkup();
      const onChange = vi.fn();

      const cleanup = attachSvelteNumberInput({
        value: 0,
        min: 0,
        max: 1,
        step: 0.001,
        readOnly: false,
        onChange
      })(els.root);

      els.inc.click();
      expect(els.input.value).toBe('0.001');
      els.inc.click();
      expect(els.input.value).toBe('0.002');
      expect(onChange).toHaveBeenLastCalledWith(0.002, expect.any(MouseEvent));

      cleanup();
      expect(els.root.classList.contains(NUMBER_INPUT_CLASS_NAMES.root)).toBe(
        false
      );
      expect(els.root.classList.contains('author-root')).toBe(true);
      expect(els.dec.classList.contains(NUMBER_INPUT_CLASS_NAMES.button)).toBe(
        true
      );

      onChange.mockClear();
      els.inc.type = 'button';
      els.inc.click();
      expect(onChange).not.toHaveBeenCalled();
    });

    it('supports controlled ArrowUp/ArrowDown keyboard stepping and empty-input blur parity', () => {
      const onChange = vi.fn();
      const controlled = createSvelteNumberInput({
        value: 4,
        min: 0,
        max: 5,
        step: 2,
        onChange
      });

      const input = document.createElement('input');
      input.type = 'number';
      input.min = '0';
      input.max = '5';
      input.step = '2';
      input.value = '4';
      document.body.appendChild(input);

      const upEvent = new KeyboardEvent('keydown', {
        key: 'ArrowUp',
        cancelable: true
      });
      Object.defineProperty(upEvent, 'currentTarget', { value: input });
      controlled.inputProps.onkeydown(upEvent);
      expect(upEvent.defaultPrevented).toBe(true);
      expect(onChange).toHaveBeenLastCalledWith(4, upEvent);

      const downEvent = new KeyboardEvent('keydown', {
        key: 'ArrowDown',
        cancelable: true
      });
      Object.defineProperty(downEvent, 'currentTarget', { value: input });
      controlled.inputProps.onkeydown(downEvent);
      expect(downEvent.defaultPrevented).toBe(true);
      expect(onChange).toHaveBeenLastCalledWith(2, downEvent);

      // Clearing a numeric value and blurring emits NaN.
      onChange.mockClear();
      input.value = '';
      const clearedBlur = new FocusEvent('blur');
      Object.defineProperty(clearedBlur, 'currentTarget', { value: input });
      controlled.inputProps.onblur(clearedBlur);
      expect(onChange).toHaveBeenCalledTimes(1);
      expect(Number.isNaN(onChange.mock.calls[0]?.[0])).toBe(true);

      // Untouched empty input stays silent on blur.
      const emptyChange = vi.fn();
      const emptyControl = createSvelteNumberInput({ onChange: emptyChange });
      const emptyBlur = new FocusEvent('blur');
      Object.defineProperty(emptyBlur, 'currentTarget', { value: input });
      emptyControl.inputProps.onblur(emptyBlur);
      expect(emptyChange).not.toHaveBeenCalled();
    });

    it('keeps a cleared attached input empty across style toggles and ignores form.reset() microtasks after destroy', async () => {
      const els = mountMarkup();
      const form = requireForm(document, '#demo-form');
      let currentValue: number | undefined = 4;

      const cleanup1 = attachSvelteNumberInput({
        value: currentValue,
        min: 0,
        max: 5,
        step: 2,
        styled: true,
        onChange: next => {
          currentValue = Number.isNaN(next) ? undefined : next;
        }
      })(els.root);

      // Clear the field and blur; core emits NaN so currentValue becomes undefined.
      els.input.value = '';
      els.input.dispatchEvent(new Event('input', { bubbles: true }));
      els.input.dispatchEvent(new FocusEvent('blur'));
      await afterBlur();
      expect(currentValue).toBeUndefined();

      // Re-attaching with styled: false must not restore the old number.
      cleanup1();
      const cleanup2 = attachSvelteNumberInput({
        value: currentValue,
        min: 0,
        max: 5,
        step: 2,
        styled: false,
        onChange: next => {
          currentValue = Number.isNaN(next) ? undefined : next;
        }
      })(els.root);
      expect(els.input.value).toBe('');

      // Queued form.reset() microtask after synchronous destroy must not re-apply managed attributes.
      form.reset();
      cleanup2();
      await new Promise(resolve => {
        setTimeout(resolve, 0);
      });
      expect(els.root.hasAttribute('data-variant')).toBe(false);
    });

    it('guards badInput intermediate typing in oninput while preserving intentional clears', () => {
      let model: number | undefined = 4;
      const onChange = vi.fn((next: number) => {
        model = Number.isNaN(next) ? undefined : next;
      });
      const control = createSvelteNumberInput({
        value: model,
        onChange
      });

      const input = document.createElement('input');
      input.type = 'number';
      input.value = '';
      document.body.appendChild(input);

      // Simulate typing '-' where the browser reports value === '' and validity.badInput === true.
      Object.defineProperty(input, 'validity', {
        configurable: true,
        value: { badInput: true }
      });
      const partialEvent = new Event('input', { bubbles: true });
      Object.defineProperty(partialEvent, 'currentTarget', { value: input });
      control.inputProps.oninput(partialEvent);
      expect(onChange).not.toHaveBeenCalled();
      expect(model).toBe(4);

      // Completing '-2' with badInput === false emits -2.
      Object.defineProperty(input, 'validity', {
        configurable: true,
        value: { badInput: false }
      });
      input.value = '-2';
      const completeEvent = new Event('input', { bubbles: true });
      Object.defineProperty(completeEvent, 'currentTarget', { value: input });
      control.inputProps.oninput(completeEvent);
      expect(onChange).toHaveBeenLastCalledWith(-2, completeEvent);
      expect(model).toBe(-2);

      // Intentionally clearing the field (value === '', badInput === false) still emits NaN.
      onChange.mockClear();
      input.value = '';
      const clearEvent = new Event('input', { bubbles: true });
      Object.defineProperty(clearEvent, 'currentTarget', { value: input });
      control.inputProps.oninput(clearEvent);
      expect(onChange).toHaveBeenCalledTimes(1);
      expect(Number.isNaN(onChange.mock.calls[0]?.[0])).toBe(true);
      expect(model).toBeUndefined();
    });

    it('preserves edited value on canceled form.reset() and never commits stale edits on blur after successful reset', async () => {
      document.body.innerHTML = `
        <form id="reset-form">
          <div id="reset-root">
            <input id="reset-input" name="qty" type="number" />
            <button id="reset-inc" data-number-input-action="increment">+</button>
            <button id="reset-dec" data-number-input-action="decrement">-</button>
          </div>
          <button id="outside-btn" type="button">Outside</button>
        </form>
      `;

      const form = requireForm(document, '#reset-form');
      const root = requireEl(document, '#reset-root');
      const input = requireInput(document, '#reset-input');
      const inc = requireButton(document, '#reset-inc');
      const outside = requireButton(document, '#outside-btn');
      const onChange = vi.fn();

      const cleanup = attachSvelteNumberInput({ onChange })(root);

      // Edit empty input, blur to spin button, succeed reset, then blur outside -> no stale edit/NaN commit.
      input.value = '5';
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new FocusEvent('blur', { relatedTarget: inc }));
      form.reset();
      await new Promise(resolve => {
        setTimeout(resolve, 0);
      });
      expect(input.value).toBe('');
      inc.dispatchEvent(new FocusEvent('blur', { relatedTarget: outside }));
      input.dispatchEvent(new FocusEvent('blur', { relatedTarget: outside }));
      expect(onChange).not.toHaveBeenCalled();

      // Canceled reset leaves current value unchanged and preserves pending blur commit.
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
      cleanup();
    });

    it('commits DOM and FormData on uncontrolled createSvelteNumberInput clicks and preserves defaultValue on form reset', async () => {
      const emitted: number[] = [];
      const uncontrolledEmpty = createSvelteNumberInput({
        name: 'qty',
        min: 0,
        max: 5,
        step: 2,
        onChange: next => {
          emitted.push(next);
        }
      });

      expect('value' in uncontrolledEmpty.inputProps).toBe(false);
      expect(uncontrolledEmpty.inputProps.defaultValue).toBeUndefined();

      document.body.innerHTML = `
        <form id="uncontrolled-form">
          <div id="u-root" data-variant="default">
            <input id="u-input" name="qty" type="number" min="0" max="5" step="2" />
            <button id="u-inc" type="button" data-number-input-action="increment">+</button>
            <button id="u-dec" type="button" data-number-input-action="decrement">-</button>
          </div>
        </form>
      `;
      const form = requireForm(document, '#uncontrolled-form');
      const input = requireInput(document, '#u-input');
      const inc = requireButton(document, '#u-inc');

      const clickInc = () => {
        const event = new MouseEvent('click', { bubbles: true });
        Object.defineProperty(event, 'currentTarget', { value: inc });
        uncontrolledEmpty.incrementButtonProps.onclick(event);
      };

      clickInc();
      clickInc();
      expect(emitted).toEqual([2, 4]);
      expect(input.value).toBe('4');
      expect(new FormData(form).get('qty')).toBe('4');

      // Uncontrolled createSvelteNumberInput with defaultValue exposes defaultValue (not value) so form.reset() restores 4.
      const uncontrolledDefault = createSvelteNumberInput({
        name: 'qty',
        defaultValue: 4,
        min: 0,
        max: 5,
        step: 2
      });
      expect('value' in uncontrolledDefault.inputProps).toBe(false);
      expect(uncontrolledDefault.inputProps.defaultValue).toBe('4');

      input.defaultValue = uncontrolledDefault.inputProps.defaultValue ?? '';
      input.value = '5';
      form.reset();
      await new Promise(resolve => {
        setTimeout(resolve, 0);
      });
      expect(input.value).toBe('4');
      expect(new FormData(form).get('qty')).toBe('4');
    });

    it('clears DOM when controlled attachSvelteNumberInput transitions 4 -> undefined and restores controlled value across form resets', async () => {
      document.body.innerHTML = `
        <form id="ctrl-attach-form">
          <div id="ca-root">
            <input id="ca-input" name="count" type="number" min="0" max="5" step="2" value="4" />
            <button id="ca-inc" type="button" data-number-input-action="increment">+</button>
            <button id="ca-dec" type="button" data-number-input-action="decrement">-</button>
          </div>
          <button id="ca-outside" type="button">Outside</button>
        </form>
      `;

      const form = requireForm(document, '#ctrl-attach-form');
      const root = requireEl(document, '#ca-root');
      const input = requireInput(document, '#ca-input');
      const outside = requireButton(document, '#ca-outside');
      const onChange = vi.fn();

      // Mount controlled at 4, then parent changes controlled value to undefined -> DOM must clear.
      const cleanup1 = attachSvelteNumberInput({
        value: 4,
        min: 0,
        max: 5,
        step: 2,
        onChange
      })(root);
      expect(input.value).toBe('4');
      cleanup1();

      const cleanup2 = attachSvelteNumberInput({
        value: undefined,
        min: 0,
        max: 5,
        step: 2,
        onChange
      })(root);
      expect(input.value).toBe('');
      expect(new FormData(form).get('count')).toBe('');
      cleanup2();

      // Controlled at 5: programmatic form.reset() restores 5 (not defaultValue 4), canceled reset keeps 5.
      onChange.mockClear();
      const cleanup3 = attachSvelteNumberInput({
        value: 5,
        min: 0,
        max: 5,
        step: 2,
        onChange
      })(root);
      expect(input.value).toBe('5');

      form.reset();
      await new Promise(resolve => {
        setTimeout(resolve, 0);
      });
      expect(input.value).toBe('5');
      expect(new FormData(form).get('count')).toBe('5');

      const cancelReset = (event: Event) => {
        event.preventDefault();
      };
      form.addEventListener('reset', cancelReset);
      form.reset();
      await new Promise(resolve => {
        setTimeout(resolve, 0);
      });
      expect(input.value).toBe('5');
      form.removeEventListener('reset', cancelReset);

      input.dispatchEvent(new FocusEvent('blur', { relatedTarget: outside }));
      await afterBlur();
      expect(onChange).toHaveBeenCalledWith(5, expect.any(FocusEvent));
      cleanup3();
    });

    function mountInputAttachment(
      inputProps: ReturnType<typeof createSvelteNumberInput>['inputProps'],
      input: HTMLInputElement
    ): () => void {
      const attachSymbol = Object.getOwnPropertySymbols(inputProps).find(
        sym => sym.description === '@attach'
      );
      expect(attachSymbol).toBeDefined();
      const attach = attachSymbol ? inputProps[attachSymbol] : undefined;
      expect(typeof attach).toBe('function');
      return attach?.(input) ?? (() => {});
    }

    it.each(['props', 'action', 'attach'] as const)(
      'restores the controlled value before a second canceled reset with %s',
      async api => {
        document.body.innerHTML =
          '<form><div><input name="qty" type="number" value="2" /></div></form>';
        const form = requireForm(document, 'form');
        const root = requireEl(form, 'div');
        const input = requireInput(root, 'input');
        input.value = '9';
        const options = { value: 9, onChange: vi.fn() };
        const dispose =
          api === 'props'
            ? mountInputAttachment(
                createSvelteNumberInput(options).inputProps,
                input
              )
            : api === 'attach'
              ? attachSvelteNumberInput(options)(root)
              : svelteNumberInput(root, options).destroy;
        try {
          form.reset();
          form.addEventListener('reset', e => e.preventDefault(), {
            once: true
          });
          form.reset();
          expect(new FormData(form).get('qty')).toBe('9');
          await new Promise(resolve => setTimeout(resolve, 0));
          expect(input.value).toBe('9');
          expect(options.onChange).not.toHaveBeenCalled();
        } finally {
          dispose();
        }
      }
    );

    it('keeps controlled svelteNumberInput action and createSvelteNumberInput synced across form.reset() and canceled reset', async () => {
      document.body.innerHTML = `
        <form id="ctrl-action-form">
          <div id="act-root">
            <input id="act-input" name="actCount" type="number" value="4" />
            <button id="act-inc" type="button" data-number-input-action="increment">+</button>
            <button id="act-dec" type="button" data-number-input-action="decrement">-</button>
          </div>
          <div id="cr-root" data-variant="default">
            <input id="cr-input" name="crCount" type="number" value="4" />
            <button id="cr-inc" type="button" data-number-input-action="increment">+</button>
            <button id="cr-dec" type="button" data-number-input-action="decrement">-</button>
          </div>
        </form>
      `;

      const form = requireForm(document, '#ctrl-action-form');
      const actRoot = requireEl(document, '#act-root');
      const actInput = requireInput(document, '#act-input');
      const crInput = requireInput(document, '#cr-input');

      const action = svelteNumberInput(actRoot, { value: 4 });
      action.update({ value: undefined });
      expect(actInput.value).toBe('');

      action.update({ value: 5 });
      expect(actInput.value).toBe('5');

      const crOnChange = vi.fn();
      const cr = createSvelteNumberInput({ value: 5, onChange: crOnChange });
      crInput.value = '5';
      const detachCr = mountInputAttachment(cr.inputProps, crInput);

      // Programmatic reset must keep both controlled inputs at 5.
      form.reset();
      await new Promise(resolve => {
        setTimeout(resolve, 0);
      });
      expect(actInput.value).toBe('5');
      expect(crInput.value).toBe('5');
      expect(new FormData(form).get('actCount')).toBe('5');
      expect(new FormData(form).get('crCount')).toBe('5');

      // Canceled reset also keeps both at 5.
      const cancelReset = (event: Event) => {
        event.preventDefault();
      };
      form.addEventListener('reset', cancelReset);
      form.reset();
      await new Promise(resolve => {
        setTimeout(resolve, 0);
      });
      expect(actInput.value).toBe('5');
      expect(crInput.value).toBe('5');

      form.removeEventListener('reset', cancelReset);
      detachCr();
      action.destroy();
    });

    it('handles reset before first focus, parent update during reset, newer edits, synchronous reset+blur, and unmount cleanup on controlled createSvelteNumberInput', async () => {
      document.body.innerHTML = `
        <form id="ctrl-lifecycle-form">
          <div id="lc-root" data-variant="default">
            <input id="lc-input" name="lcCount" type="number" />
          </div>
          <button id="lc-outside" type="button">Outside</button>
        </form>
      `;

      const form = requireForm(document, '#ctrl-lifecycle-form');
      const input = requireInput(document, '#lc-input');
      const outside = requireButton(document, '#lc-outside');
      const onChange = vi.fn();

      // 1. Reset before first focus: initial model 4, defaultValue is empty.
      const initial = createSvelteNumberInput({ value: 4, onChange });
      input.value = initial.inputProps.value ?? '';
      let detach = mountInputAttachment(initial.inputProps, input);

      form.reset();
      await new Promise(resolve => {
        setTimeout(resolve, 0);
      });
      expect(input.value).toBe('4');
      expect(new FormData(form).get('lcCount')).toBe('4');

      // 2. Parent update during reset (5 -> 9 before timer runs): must stay 9, not revert to 5.
      detach();
      const at5 = createSvelteNumberInput({ value: 5, onChange });
      input.value = '5';
      detach = mountInputAttachment(at5.inputProps, input);

      form.reset();
      // Parent updates bound value to 9 before setTimeout(0) fires (Svelte runs old cleanup + new attach).
      detach();
      const at9 = createSvelteNumberInput({ value: 9, onChange });
      input.value = '9';
      detach = mountInputAttachment(at9.inputProps, input);

      await new Promise(resolve => {
        setTimeout(resolve, 0);
      });
      expect(input.value).toBe('9');
      expect(new FormData(form).get('lcCount')).toBe('9');

      // 3. Newer input edit during reset invalidates the pending reset write.
      form.reset();
      input.value = '7';
      const editEvent = new Event('input', { bubbles: true });
      Object.defineProperty(editEvent, 'currentTarget', { value: input });
      at9.inputProps.oninput(editEvent);
      await new Promise(resolve => {
        setTimeout(resolve, 0);
      });
      expect(input.value).toBe('7');

      // 4a. Focus movement inside a later reset listener (during dispatch) must keep the timer pending until native reset completes.
      detach();
      onChange.mockClear();
      const at5DuringDispatch = createSvelteNumberInput({ value: 5, onChange });
      input.value = '5';
      detach = mountInputAttachment(at5DuringDispatch.inputProps, input);
      input.focus();

      const blurDuringReset = () => {
        const nestedBlur = new FocusEvent('blur', { relatedTarget: outside });
        Object.defineProperty(nestedBlur, 'currentTarget', { value: input });
        at5DuringDispatch.inputProps.onblur(nestedBlur);
      };
      form.addEventListener('reset', blurDuringReset);
      form.reset();
      form.removeEventListener('reset', blurDuringReset);
      await new Promise(resolve => {
        setTimeout(resolve, 0);
      });
      expect(onChange).not.toHaveBeenCalled();
      expect(input.value).toBe('5');
      expect(new FormData(form).get('lcCount')).toBe('5');

      // 4b. Synchronous form.reset(); outside.focus() after form.reset() returns must NOT emit NaN on blur.
      detach();
      onChange.mockClear();
      const at5Again = createSvelteNumberInput({ value: 5, onChange });
      input.value = '5';
      detach = mountInputAttachment(at5Again.inputProps, input);
      input.focus();

      form.reset();
      const blurEvent = new FocusEvent('blur', { relatedTarget: outside });
      Object.defineProperty(blurEvent, 'currentTarget', { value: input });
      at5Again.inputProps.onblur(blurEvent);
      await new Promise(resolve => {
        setTimeout(resolve, 0);
      });
      expect(onChange).not.toHaveBeenCalled();
      expect(input.value).toBe('5');
      expect(new FormData(form).get('lcCount')).toBe('5');

      // 5. Removal while form remains mounted cleans up the form listener.
      const removeSpy = vi.spyOn(form, 'removeEventListener');
      detach();
      input.remove();
      expect(removeSpy).toHaveBeenCalledWith(
        'reset',
        expect.any(Function),
        true
      );
      form.reset();
      await new Promise(resolve => {
        setTimeout(resolve, 0);
      });
      expect(input.isConnected).toBe(false);
    });

    it('defers undecided blur commit during reset dispatch on uncontrolled createSvelteNumberInput: discards on accept, delivers once on late cancel, and never overwrites newer edits', async () => {
      document.body.innerHTML = `
        <form id="unc-reset-blur-form">
          <div id="urb-root" data-variant="default">
            <input id="urb-input" name="urbCount" type="number" value="2" />
          </div>
          <button id="urb-outside" type="button">Outside</button>
        </form>
      `;

      const form = requireForm(document, '#unc-reset-blur-form');
      const input = requireInput(document, '#urb-input');
      const outside = requireButton(document, '#urb-outside');
      const onChange = vi.fn();

      const control = createSvelteNumberInput({
        defaultValue: 2,
        onChange
      });
      const detach = mountInputAttachment(control.inputProps, input);

      // Accepted reset: type 7, reset listener moves focus out -> no premature 7, FormData is 2, next blur emits 2.
      input.focus();
      input.value = '7';
      onChange.mockClear();

      const moveFocusDuringReset = () => {
        const nestedBlur = new FocusEvent('blur', { relatedTarget: outside });
        Object.defineProperty(nestedBlur, 'currentTarget', { value: input });
        control.inputProps.onblur(nestedBlur);
      };
      form.addEventListener('reset', moveFocusDuringReset);
      form.reset();
      form.removeEventListener('reset', moveFocusDuringReset);

      expect(onChange).not.toHaveBeenCalled();
      await new Promise(resolve => {
        setTimeout(resolve, 0);
      });
      expect(onChange).not.toHaveBeenCalled();
      expect(input.value).toBe('2');
      expect(new FormData(form).get('urbCount')).toBe('2');

      const nextAcceptedBlur = new FocusEvent('blur', {
        relatedTarget: outside
      });
      Object.defineProperty(nextAcceptedBlur, 'currentTarget', {
        value: input
      });
      control.inputProps.onblur(nextAcceptedBlur);
      expect(onChange).toHaveBeenCalledTimes(1);
      expect(onChange).toHaveBeenCalledWith(2, nextAcceptedBlur);

      // Late-canceled reset: type 7, first listener moves focus out, second cancels reset -> silent during dispatch, emits 7 once after settlement, FormData stays 7.
      input.focus();
      input.value = '7';
      onChange.mockClear();

      const cancelReset = (event: Event) => {
        event.preventDefault();
      };
      form.addEventListener('reset', moveFocusDuringReset);
      form.addEventListener('reset', cancelReset);
      form.reset();
      form.removeEventListener('reset', moveFocusDuringReset);
      form.removeEventListener('reset', cancelReset);

      expect(onChange).not.toHaveBeenCalled();
      await new Promise(resolve => {
        setTimeout(resolve, 0);
      });
      expect(onChange).toHaveBeenCalledTimes(1);
      expect(onChange).toHaveBeenCalledWith(7, expect.any(FocusEvent));
      expect(input.value).toBe('7');
      expect(new FormData(form).get('urbCount')).toBe('7');

      // Newer edit before settlement cancels the deferred blur so it cannot overwrite the newer value.
      input.focus();
      input.value = '7';
      onChange.mockClear();
      form.addEventListener('reset', moveFocusDuringReset);
      form.addEventListener('reset', cancelReset);
      form.reset();
      form.removeEventListener('reset', moveFocusDuringReset);
      form.removeEventListener('reset', cancelReset);
      expect(onChange).not.toHaveBeenCalled();

      input.value = '8';
      const inputEvent = new Event('input', { bubbles: true });
      Object.defineProperty(inputEvent, 'currentTarget', { value: input });
      control.inputProps.oninput(inputEvent);
      await new Promise(resolve => {
        setTimeout(resolve, 0);
      });
      expect(onChange).toHaveBeenCalledTimes(1);
      expect(onChange).toHaveBeenCalledWith(8, inputEvent);
      expect(input.value).toBe('8');

      detach();
    });

    it('delivers controlled createSvelteNumberInput late-cancellation blur once after dispatch without overwriting newer parent updates', async () => {
      document.body.innerHTML = `
        <form id="ctrl-late-cancel-form">
          <div id="clc-root" data-variant="default">
            <input id="clc-input" name="clcCount" type="number" />
          </div>
          <button id="clc-outside" type="button">Outside</button>
        </form>
      `;

      const form = requireForm(document, '#ctrl-late-cancel-form');
      const input = requireInput(document, '#clc-input');
      const outside = requireButton(document, '#clc-outside');
      const onChange = vi.fn();

      const at9 = createSvelteNumberInput({ value: 9, onChange });
      input.value = '9';
      let detach = mountInputAttachment(at9.inputProps, input);

      const moveFocusDuringReset = () => {
        const nestedBlur = new FocusEvent('blur', { relatedTarget: outside });
        Object.defineProperty(nestedBlur, 'currentTarget', { value: input });
        at9.inputProps.onblur(nestedBlur);
      };
      const cancelReset = (event: Event) => {
        event.preventDefault();
      };

      // Late cancel: silent during dispatch, delivers 9 once after settlement.
      input.focus();
      form.addEventListener('reset', moveFocusDuringReset);
      form.addEventListener('reset', cancelReset);
      form.reset();
      form.removeEventListener('reset', moveFocusDuringReset);
      form.removeEventListener('reset', cancelReset);

      expect(onChange).not.toHaveBeenCalled();
      await new Promise(resolve => {
        setTimeout(resolve, 0);
      });
      expect(onChange).toHaveBeenCalledTimes(1);
      expect(onChange).toHaveBeenCalledWith(9, expect.any(FocusEvent));
      expect(input.value).toBe('9');
      expect(new FormData(form).get('clcCount')).toBe('9');

      // Late cancel + newer parent update before settlement: deferred blur for 9 is discarded and never overwrites parent 5.
      onChange.mockClear();
      input.focus();
      form.addEventListener('reset', moveFocusDuringReset);
      form.addEventListener('reset', cancelReset);
      form.reset();
      form.removeEventListener('reset', moveFocusDuringReset);
      form.removeEventListener('reset', cancelReset);
      expect(onChange).not.toHaveBeenCalled();

      detach();
      const at5 = createSvelteNumberInput({ value: 5, onChange });
      input.value = '5';
      detach = mountInputAttachment(at5.inputProps, input);
      await new Promise(resolve => {
        setTimeout(resolve, 0);
      });
      expect(onChange).not.toHaveBeenCalled();
      expect(input.value).toBe('5');
      expect(new FormData(form).get('clcCount')).toBe('5');

      detach();
    });

    it('resolves completed controlled reset before immediate Increment on both createSvelteNumberInput props and attachSvelteNumberInput / svelteNumberInput', async () => {
      document.body.innerHTML = `
        <form id="imm-step-props-form">
          <div id="isp-root" data-variant="default">
            <input id="isp-input" name="ispCount" type="number" step="1" />
            <button id="isp-inc" type="button" data-number-input-action="increment">+</button>
          </div>
        </form>
        <form id="imm-step-attach-form">
          <div id="isa-root" data-variant="default">
            <input id="isa-input" name="isaCount" type="number" value="2" step="1" />
            <button id="isa-inc" type="button" data-number-input-action="increment">+</button>
            <button id="isa-dec" type="button" data-number-input-action="decrement">-</button>
          </div>
        </form>
        <form id="imm-step-action-form">
          <div id="isact-root" data-variant="default">
            <input id="isact-input" name="isactCount" type="number" value="2" step="1" />
            <button id="isact-inc" type="button" data-number-input-action="increment">+</button>
            <button id="isact-dec" type="button" data-number-input-action="decrement">-</button>
          </div>
        </form>
      `;

      // 1. Controlled createSvelteNumberInput props: parent 9, form.reset() then immediate Increment -> 10 (not 1).
      const propsForm = requireForm(document, '#imm-step-props-form');
      const propsInput = requireInput(document, '#isp-input');
      const propsInc = requireButton(document, '#isp-inc');
      const propsChanges: number[] = [];
      const propsControl = createSvelteNumberInput({
        value: 9,
        step: 1,
        onChange: next => {
          propsChanges.push(next);
          propsInput.value = String(next);
        }
      });
      propsInput.value = '9';
      const detachProps = mountInputAttachment(
        propsControl.inputProps,
        propsInput
      );

      propsForm.reset();
      const propsClick = new MouseEvent('click', { bubbles: true });
      Object.defineProperty(propsClick, 'currentTarget', { value: propsInc });
      propsControl.incrementButtonProps.onclick(propsClick);

      await new Promise(resolve => {
        setTimeout(resolve, 0);
      });
      expect(propsChanges).toEqual([10]);
      expect(propsInput.value).toBe('10');
      expect(new FormData(propsForm).get('ispCount')).toBe('10');
      detachProps();

      // 2. Controlled attachSvelteNumberInput: markup value="2", parent 9, form.reset() then immediate Increment.click() -> 10 (not 3).
      const attachForm = requireForm(document, '#imm-step-attach-form');
      const attachRoot = requireEl(document, '#isa-root');
      const attachInput = requireInput(document, '#isa-input');
      const attachInc = requireButton(document, '#isa-inc');
      const attachChanges: number[] = [];
      const detachAttach = attachSvelteNumberInput({
        value: 9,
        step: 1,
        onChange: next => {
          attachChanges.push(next);
        }
      })(attachRoot);

      attachForm.reset();
      attachInc.click();
      await new Promise(resolve => {
        setTimeout(resolve, 0);
      });
      expect(attachChanges).toEqual([10]);
      expect(attachInput.value).toBe('10');
      expect(new FormData(attachForm).get('isaCount')).toBe('10');
      detachAttach();

      // 3. Controlled svelteNumberInput action: markup value="2", parent 9, form.reset() then immediate Increment.click() -> 10 (not 3).
      const actionForm = requireForm(document, '#imm-step-action-form');
      const actionRoot = requireEl(document, '#isact-root');
      const actionInput = requireInput(document, '#isact-input');
      const actionInc = requireButton(document, '#isact-inc');
      const actionChanges: number[] = [];
      const action = svelteNumberInput(actionRoot, {
        value: 2,
        step: 1,
        onChange: next => {
          actionChanges.push(next);
          action.update({ value: next, step: 1, onChange: () => {} });
        }
      });
      action.update({
        value: 9,
        step: 1,
        onChange: next => {
          actionChanges.push(next);
          action.update({ value: next, step: 1 });
        }
      });

      actionForm.reset();
      actionInc.click();
      await new Promise(resolve => {
        setTimeout(resolve, 0);
      });
      expect(actionChanges).toEqual([10]);
      expect(actionInput.value).toBe('10');
      expect(new FormData(actionForm).get('isactCount')).toBe('10');
      action.destroy();
    });

    it.each(['props', 'attachment'])(
      'keeps a focused input silent when Svelte replaces its %s after an accepted reset',
      async api => {
        const { root, input } = mountMarkup();
        const form = requireForm(document, '#demo-form');
        const onChange = vi.fn();
        const mount = (value: number) => {
          if (api === 'attachment') {
            return attachSvelteNumberInput({ value, onChange })(root);
          }
          const props = createSvelteNumberInput({ value, onChange }).inputProps;
          input.value = props.value ?? '';
          input.onblur = props.onblur;
          return mountInputAttachment(props, input);
        };
        const detach = mount(9);
        input.focus();
        form.reset();
        detach();
        const cleanup = mount(5);
        input.blur();
        await afterBlur();
        expect(onChange).not.toHaveBeenCalled();
        expect(new FormData(form).get('count')).toBe('5');
        input.focus();
        input.blur();
        await afterBlur();
        expect(onChange).toHaveBeenCalledTimes(1);
        expect(onChange).toHaveBeenCalledWith(5, expect.any(FocusEvent));
        cleanup();
      }
    );

    it('keeps the active spinner across reattachment inside a shadow root', async () => {
      for (const reset of ['none', 'canceled', 'accepted']) {
        const { root, input, inc } = mountMarkup();
        const form = requireForm(document, '#demo-form');
        const host = document.createElement('div');
        document.body.append(host);
        const shadow = host.attachShadow({ mode: 'open' });
        const outside = document.createElement('button');
        shadow.append(form, outside);

        const changes: number[] = [];
        const onChange = (next: number) => changes.push(next);
        const detach = attachSvelteNumberInput({ value: 9, onChange })(root);
        input.focus();
        inc.focus();
        expect(document.activeElement).toBe(host);
        expect(shadow.activeElement).toBe(inc);
        if (reset === 'canceled') {
          form.addEventListener('reset', event => event.preventDefault());
        }
        if (reset !== 'none') form.reset();
        detach();
        const cleanup = attachSvelteNumberInput({ value: 5, onChange })(root);
        outside.focus();
        await afterBlur();
        expect(changes).toEqual(reset === 'accepted' ? [] : [5]);
        expect(new FormData(form).get('count')).toBe('5');
        cleanup();
      }
    });

    it('preserves pending spinner exit across reactive attachSvelteNumberInput parent updates without changing real disposal semantics', async () => {
      document.body.innerHTML = `
        <form id="attach-spinner-update-form">
          <div id="asu-root" data-variant="default">
            <input id="asu-input" name="asuCount" type="number" value="2" />
            <button id="asu-inc" type="button" data-number-input-action="increment">+</button>
            <button id="asu-dec" type="button" data-number-input-action="decrement">-</button>
          </div>
          <button id="asu-outside" type="button">Outside</button>
        </form>
      `;

      const form = requireForm(document, '#attach-spinner-update-form');
      const root = requireEl(document, '#asu-root');
      const input = requireInput(document, '#asu-input');
      const inc = requireButton(document, '#asu-inc');
      const outside = requireButton(document, '#asu-outside');
      const onChange = vi.fn();

      // 1. Clean parent update (2 -> 5) while spinner is focused after input -> spinner exit notifies 5 once.
      let detach = attachSvelteNumberInput({ value: 2, onChange })(root);
      input.focus();
      input.dispatchEvent(new FocusEvent('blur', { relatedTarget: inc }));
      inc.focus();

      // Simulate Svelte 5 reactive {@attach} teardown + synchronous re-attach on the same node.
      detach();
      detach = attachSvelteNumberInput({ value: 5, onChange })(root);

      expect(input.value).toBe('5');
      expect(new FormData(form).get('asuCount')).toBe('5');
      expect(onChange).not.toHaveBeenCalled();

      inc.dispatchEvent(new FocusEvent('blur', { relatedTarget: outside }));
      outside.focus();
      await afterBlur();
      expect(onChange).toHaveBeenCalledTimes(1);
      expect(onChange).toHaveBeenCalledWith(5, expect.any(FocusEvent));

      // Revisit spinner without editing -> no replay.
      onChange.mockClear();
      inc.focus();
      inc.dispatchEvent(new FocusEvent('blur', { relatedTarget: outside }));
      outside.focus();
      await afterBlur();
      expect(onChange).not.toHaveBeenCalled();

      // 2. Draft 9 -> parent update to 5 while spinner is focused -> spinner exit notifies 5 once (not stale 9).
      input.focus();
      input.value = '9';
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new FocusEvent('blur', { relatedTarget: inc }));
      inc.focus();

      detach();
      detach = attachSvelteNumberInput({ value: 5, onChange })(root);
      expect(input.value).toBe('5');
      expect(new FormData(form).get('asuCount')).toBe('5');

      inc.dispatchEvent(new FocusEvent('blur', { relatedTarget: outside }));
      outside.focus();
      await afterBlur();
      expect(onChange).toHaveBeenCalledTimes(1);
      expect(onChange).toHaveBeenCalledWith(5, expect.any(FocusEvent));

      // 3. Real disposal: detaching removes listeners immediately and expires the handoff after the microtask.
      onChange.mockClear();
      input.focus();
      input.dispatchEvent(new FocusEvent('blur', { relatedTarget: inc }));
      inc.focus();

      detach();
      inc.dispatchEvent(new FocusEvent('blur', { relatedTarget: outside }));
      expect(onChange).not.toHaveBeenCalled();

      await Promise.resolve();
      const freshDetach = attachSvelteNumberInput({ value: 5, onChange })(root);
      inc.focus();
      inc.dispatchEvent(new FocusEvent('blur', { relatedTarget: outside }));
      outside.focus();
      expect(onChange).not.toHaveBeenCalled();

      freshDetach();
    });

    it('preserves uncontrolled clear across attachSvelteNumberInput reattachment while keeping an untouched empty field silent', () => {
      document.body.innerHTML = `
        <form id="unc-clear-reattach-form">
          <div id="ucr-root" data-variant="default">
            <input id="ucr-input" name="ucrCount" type="number" value="2" />
            <button id="ucr-inc" type="button" data-number-input-action="increment">+</button>
            <button id="ucr-dec" type="button" data-number-input-action="decrement">-</button>
          </div>
          <button id="ucr-outside" type="button">Outside</button>
        </form>
        <form id="unc-empty-reattach-form">
          <div id="uer-root" data-variant="default">
            <input id="uer-input" name="uerCount" type="number" />
            <button id="uer-inc" type="button" data-number-input-action="increment">+</button>
            <button id="uer-dec" type="button" data-number-input-action="decrement">-</button>
          </div>
          <button id="uer-outside" type="button">Outside</button>
        </form>
      `;

      // 1. Uncontrolled value="2" -> clear -> Tab to Increment -> toggle styled (re-attach) -> Tab outside -> emits NaN once.
      const clearForm = requireForm(document, '#unc-clear-reattach-form');
      const clearRoot = requireEl(document, '#ucr-root');
      const clearInput = requireInput(document, '#ucr-input');
      const clearInc = requireButton(document, '#ucr-inc');
      const clearOutside = requireButton(document, '#ucr-outside');
      const onClearChange = vi.fn();

      let detachClear = attachSvelteNumberInput({
        styled: true,
        onChange: onClearChange
      })(clearRoot);
      clearInput.focus();
      clearInput.value = '';
      clearInput.dispatchEvent(new Event('input', { bubbles: true }));
      clearInput.dispatchEvent(
        new FocusEvent('blur', { relatedTarget: clearInc })
      );
      clearInc.focus();

      detachClear();
      detachClear = attachSvelteNumberInput({
        styled: false,
        onChange: onClearChange
      })(clearRoot);

      expect(clearInput.value).toBe('');
      expect(new FormData(clearForm).get('ucrCount')).toBe('');
      expect(onClearChange).not.toHaveBeenCalled();

      clearInc.dispatchEvent(
        new FocusEvent('blur', { relatedTarget: clearOutside })
      );
      clearOutside.focus();
      expect(onClearChange).toHaveBeenCalledTimes(1);
      expect(Number.isNaN(onClearChange.mock.calls[0]?.[0])).toBe(true);
      detachClear();

      // 2. Untouched empty uncontrolled field -> Tab to Increment -> toggle styled (re-attach) -> Tab outside -> stays silent.
      const emptyForm = requireForm(document, '#unc-empty-reattach-form');
      const emptyRoot = requireEl(document, '#uer-root');
      const emptyInput = requireInput(document, '#uer-input');
      const emptyInc = requireButton(document, '#uer-inc');
      const emptyOutside = requireButton(document, '#uer-outside');
      const onEmptyChange = vi.fn();

      let detachEmpty = attachSvelteNumberInput({
        styled: true,
        onChange: onEmptyChange
      })(emptyRoot);
      emptyInput.focus();
      emptyInput.dispatchEvent(
        new FocusEvent('blur', { relatedTarget: emptyInc })
      );
      emptyInc.focus();

      detachEmpty();
      detachEmpty = attachSvelteNumberInput({
        styled: false,
        onChange: onEmptyChange
      })(emptyRoot);

      expect(emptyInput.value).toBe('');
      expect(new FormData(emptyForm).get('uerCount')).toBe('');

      emptyInc.dispatchEvent(
        new FocusEvent('blur', { relatedTarget: emptyOutside })
      );
      emptyOutside.focus();
      expect(onEmptyChange).not.toHaveBeenCalled();
      detachEmpty();
    });

    it('restores parent value when controlled props, attachment, or action re-attaches/updates during reset dispatch before native reset applies', async () => {
      document.body.innerHTML = `
        <form id="inflight-props-form">
          <div id="ifp-root" data-variant="default">
            <input id="ifp-input" name="ifpCount" type="number" value="9" />
            <button id="ifp-inc" type="button" data-number-input-action="increment">+</button>
          </div>
          <button id="ifp-out" type="button">Outside</button>
        </form>
        <form id="inflight-attach-form">
          <div id="ifa-root" data-variant="default">
            <input id="ifa-input" name="ifaCount" type="number" value="2" />
            <button id="ifa-inc" type="button" data-number-input-action="increment">+</button>
          </div>
          <button id="ifa-out" type="button">Outside</button>
        </form>
        <form id="inflight-action-form">
          <div id="ifact-root" data-variant="default">
            <input id="ifact-input" name="ifactCount" type="number" value="2" />
            <button id="ifact-inc" type="button" data-number-input-action="increment">+</button>
          </div>
          <button id="ifact-out" type="button">Outside</button>
        </form>
      `;

      // 1. Controlled createSvelteNumberInput props: parent updates 9 -> 5 (re-attaching) inside reset dispatch before native reset restores defaultValue="9".
      const propsForm = requireForm(document, '#inflight-props-form');
      const propsInput = requireInput(document, '#ifp-input');
      const propsOut = requireButton(document, '#ifp-out');
      const propsChanges: number[] = [];
      const propsAt9 = createSvelteNumberInput({
        value: 9,
        onChange: v => propsChanges.push(v)
      });
      propsInput.value = '9';
      let detachProps = mountInputAttachment(propsAt9.inputProps, propsInput);
      propsInput.focus();

      const propsResetListener = () => {
        const nestedBlur = new FocusEvent('blur', { relatedTarget: propsOut });
        Object.defineProperty(nestedBlur, 'currentTarget', {
          value: propsInput
        });
        propsAt9.inputProps.onblur(nestedBlur);
        // Simulate Svelte flushing parent update (9 -> 5) before native reset runs.
        detachProps();
        const propsAt5 = createSvelteNumberInput({
          value: 5,
          onChange: v => propsChanges.push(v)
        });
        propsInput.value = '5';
        detachProps = mountInputAttachment(propsAt5.inputProps, propsInput);
      };
      propsForm.addEventListener('reset', propsResetListener);
      propsForm.reset();
      propsForm.removeEventListener('reset', propsResetListener);

      await new Promise(resolve => {
        setTimeout(resolve, 0);
      });
      expect(propsChanges).toEqual([]);
      expect(propsInput.value).toBe('5');
      expect(new FormData(propsForm).get('ifpCount')).toBe('5');
      detachProps();

      // 2. Controlled attachSvelteNumberInput: focus input -> spinner, parent updates 9 -> 5 (re-attaching) during reset dispatch before native reset restores value="2".
      const attachForm = requireForm(document, '#inflight-attach-form');
      const attachRoot = requireEl(document, '#ifa-root');
      const attachInput = requireInput(document, '#ifa-input');
      const attachInc = requireButton(document, '#ifa-inc');
      const attachOut = requireButton(document, '#ifa-out');
      const attachChanges: number[] = [];
      let detachAttach = attachSvelteNumberInput({
        value: 9,
        onChange: v => attachChanges.push(v)
      })(attachRoot);
      attachInput.focus();
      attachInput.dispatchEvent(
        new FocusEvent('blur', { relatedTarget: attachInc })
      );
      attachInc.focus();

      const attachResetListener = () => {
        attachInc.dispatchEvent(
          new FocusEvent('blur', { relatedTarget: attachOut })
        );
        attachOut.focus();
        detachAttach();
        detachAttach = attachSvelteNumberInput({
          value: 5,
          onChange: v => attachChanges.push(v)
        })(attachRoot);
      };
      attachForm.addEventListener('reset', attachResetListener);
      attachForm.reset();
      attachForm.removeEventListener('reset', attachResetListener);

      await new Promise(resolve => {
        setTimeout(resolve, 0);
      });
      expect(attachChanges).toEqual([]);
      expect(attachInput.value).toBe('5');
      expect(new FormData(attachForm).get('ifaCount')).toBe('5');

      // Spinner revisit afterward must stay silent.
      attachInc.focus();
      attachInc.dispatchEvent(
        new FocusEvent('blur', { relatedTarget: attachOut })
      );
      attachOut.focus();
      expect(attachChanges).toEqual([]);
      detachAttach();

      // 3. Controlled svelteNumberInput action: parent updates 9 -> 5 during reset dispatch before native reset restores value="2".
      const actionForm = requireForm(document, '#inflight-action-form');
      const actionRoot = requireEl(document, '#ifact-root');
      const actionInput = requireInput(document, '#ifact-input');
      const actionInc = requireButton(document, '#ifact-inc');
      const actionOut = requireButton(document, '#ifact-out');
      const actionChanges: number[] = [];
      const action = svelteNumberInput(actionRoot, {
        value: 9,
        onChange: v => actionChanges.push(v)
      });
      actionInput.focus();
      actionInput.dispatchEvent(
        new FocusEvent('blur', { relatedTarget: actionInc })
      );
      actionInc.focus();

      const actionResetListener = () => {
        actionInc.dispatchEvent(
          new FocusEvent('blur', { relatedTarget: actionOut })
        );
        actionOut.focus();
        action.update({ value: 5, onChange: v => actionChanges.push(v) });
      };
      actionForm.addEventListener('reset', actionResetListener);
      actionForm.reset();
      actionForm.removeEventListener('reset', actionResetListener);

      await new Promise(resolve => {
        setTimeout(resolve, 0);
      });
      expect(actionChanges).toEqual([]);
      expect(actionInput.value).toBe('5');
      expect(new FormData(actionForm).get('ifactCount')).toBe('5');

      actionInc.focus();
      actionInc.dispatchEvent(
        new FocusEvent('blur', { relatedTarget: actionOut })
      );
      actionOut.focus();
      expect(actionChanges).toEqual([]);
      action.destroy();
    });

    it('suppresses pending core spinner exit on accepted reset while spinner stays focused, but still notifies once on canceled reset or ordinary parent update', async () => {
      document.body.innerHTML = `
        <form id="stay-accepted-form">
          <div id="sa-root" data-variant="default">
            <input id="sa-input" name="saCount" type="number" value="2" />
            <button id="sa-inc" type="button" data-number-input-action="increment">+</button>
          </div>
          <button id="sa-out" type="button">Outside</button>
        </form>
        <form id="stay-canceled-form">
          <div id="sc-root" data-variant="default">
            <input id="sc-input" name="scCount" type="number" value="2" />
            <button id="sc-inc" type="button" data-number-input-action="increment">+</button>
          </div>
          <button id="sc-out" type="button">Outside</button>
        </form>
        <form id="stay-ordinary-form">
          <div id="so-root" data-variant="default">
            <input id="so-input" name="soCount" type="number" value="2" />
            <button id="so-inc" type="button" data-number-input-action="increment">+</button>
          </div>
          <button id="so-out" type="button">Outside</button>
        </form>
      `;

      // 1. Accepted reset with parent update while Increment stays focused -> exit stays silent.
      const acceptedForm = requireForm(document, '#stay-accepted-form');
      const acceptedRoot = requireEl(document, '#sa-root');
      const acceptedInput = requireInput(document, '#sa-input');
      const acceptedInc = requireButton(document, '#sa-inc');
      const acceptedOut = requireButton(document, '#sa-out');
      const acceptedChanges: number[] = [];
      const acceptedAction = svelteNumberInput(acceptedRoot, {
        value: 9,
        onChange: v => acceptedChanges.push(v)
      });
      acceptedInput.focus();
      acceptedInput.dispatchEvent(
        new FocusEvent('blur', { relatedTarget: acceptedInc })
      );
      acceptedInc.focus();

      const acceptedListener = () => {
        acceptedAction.update({
          value: 5,
          onChange: v => acceptedChanges.push(v)
        });
      };
      acceptedForm.addEventListener('reset', acceptedListener);
      acceptedForm.reset();
      acceptedForm.removeEventListener('reset', acceptedListener);

      await new Promise(resolve => {
        setTimeout(resolve, 0);
      });
      expect(acceptedInput.value).toBe('5');
      expect(new FormData(acceptedForm).get('saCount')).toBe('5');

      acceptedInc.dispatchEvent(
        new FocusEvent('blur', { relatedTarget: acceptedOut })
      );
      acceptedOut.focus();
      expect(acceptedChanges).toEqual([]);
      acceptedAction.destroy();

      // 2. Canceled reset with parent update while Increment stays focused -> exit emits 5 once.
      const canceledForm = requireForm(document, '#stay-canceled-form');
      const canceledRoot = requireEl(document, '#sc-root');
      const canceledInput = requireInput(document, '#sc-input');
      const canceledInc = requireButton(document, '#sc-inc');
      const canceledOut = requireButton(document, '#sc-out');
      const canceledChanges: number[] = [];
      const canceledAction = svelteNumberInput(canceledRoot, {
        value: 9,
        onChange: v => canceledChanges.push(v)
      });
      canceledInput.focus();
      canceledInput.dispatchEvent(
        new FocusEvent('blur', { relatedTarget: canceledInc })
      );
      canceledInc.focus();

      const canceledListener = (event: Event) => {
        event.preventDefault();
        canceledAction.update({
          value: 5,
          onChange: v => canceledChanges.push(v)
        });
      };
      canceledForm.addEventListener('reset', canceledListener);
      canceledForm.reset();
      canceledForm.removeEventListener('reset', canceledListener);

      await new Promise(resolve => {
        setTimeout(resolve, 0);
      });
      expect(canceledChanges).toEqual([]);
      expect(canceledInput.value).toBe('5');

      canceledInc.dispatchEvent(
        new FocusEvent('blur', { relatedTarget: canceledOut })
      );
      canceledOut.focus();
      await afterBlur();
      expect(canceledChanges).toEqual([5]);

      canceledInc.focus();
      canceledInc.dispatchEvent(
        new FocusEvent('blur', { relatedTarget: canceledOut })
      );
      canceledOut.focus();
      await afterBlur();
      expect(canceledChanges).toEqual([5]);
      canceledAction.destroy();

      // 3. Ordinary parent update while Increment stays focused -> exit emits 5 once.
      const ordinaryRoot = requireEl(document, '#so-root');
      const ordinaryInput = requireInput(document, '#so-input');
      const ordinaryInc = requireButton(document, '#so-inc');
      const ordinaryOut = requireButton(document, '#so-out');
      const ordinaryChanges: number[] = [];
      const ordinaryAction = svelteNumberInput(ordinaryRoot, {
        value: 9,
        onChange: v => ordinaryChanges.push(v)
      });
      ordinaryInput.focus();
      ordinaryInput.dispatchEvent(
        new FocusEvent('blur', { relatedTarget: ordinaryInc })
      );
      ordinaryInc.focus();

      ordinaryAction.update({
        value: 5,
        onChange: v => ordinaryChanges.push(v)
      });
      expect(ordinaryInput.value).toBe('5');

      ordinaryInc.dispatchEvent(
        new FocusEvent('blur', { relatedTarget: ordinaryOut })
      );
      ordinaryOut.focus();
      await afterBlur();
      expect(ordinaryChanges).toEqual([5]);

      ordinaryInc.focus();
      ordinaryInc.dispatchEvent(
        new FocusEvent('blur', { relatedTarget: ordinaryOut })
      );
      ordinaryOut.focus();
      await afterBlur();
      expect(ordinaryChanges).toEqual([5]);
      ordinaryAction.destroy();
    });

    it('settles completed accepted resets before microtask action.update or attachSvelteNumberInput rerun while preserving canceled-reset exit callbacks', async () => {
      document.body.innerHTML = `
        <form id="mt-act-acc-form">
          <div id="mtaa-root" data-variant="default">
            <input id="mtaa-input" name="mtaaCount" type="number" value="2" />
            <button id="mtaa-inc" type="button" data-number-input-action="increment">+</button>
          </div>
          <button id="mtaa-out" type="button">Outside</button>
        </form>
        <form id="mt-act-can-form">
          <div id="mtac-root" data-variant="default">
            <input id="mtac-input" name="mtacCount" type="number" value="2" />
            <button id="mtac-inc" type="button" data-number-input-action="increment">+</button>
          </div>
          <button id="mtac-out" type="button">Outside</button>
        </form>
        <form id="mt-att-acc-form">
          <div id="mtata-root" data-variant="default">
            <input id="mtata-input" name="mtataCount" type="number" value="2" />
            <button id="mtata-inc" type="button" data-number-input-action="increment">+</button>
          </div>
          <button id="mtata-out" type="button">Outside</button>
        </form>
        <form id="mt-att-can-form">
          <div id="mtatc-root" data-variant="default">
            <input id="mtatc-input" name="mtatcCount" type="number" value="2" />
            <button id="mtatc-inc" type="button" data-number-input-action="increment">+</button>
          </div>
          <button id="mtatc-out" type="button">Outside</button>
        </form>
      `;

      // 1. Action + accepted reset -> microtask action.update(5) -> outside.focus() -> silent.
      const actAccForm = requireForm(document, '#mt-act-acc-form');
      const actAccRoot = requireEl(document, '#mtaa-root');
      const actAccInput = requireInput(document, '#mtaa-input');
      const actAccInc = requireButton(document, '#mtaa-inc');
      const actAccOut = requireButton(document, '#mtaa-out');
      const actAccChanges: number[] = [];
      const actAcc = svelteNumberInput(actAccRoot, {
        value: 9,
        onChange: v => actAccChanges.push(v)
      });
      actAccInput.focus();
      actAccInput.dispatchEvent(
        new FocusEvent('blur', { relatedTarget: actAccInc })
      );
      actAccInc.focus();

      actAccForm.reset();
      await Promise.resolve();
      actAcc.update({ value: 5, onChange: v => actAccChanges.push(v) });
      actAccInc.dispatchEvent(
        new FocusEvent('blur', { relatedTarget: actAccOut })
      );
      actAccOut.focus();
      await new Promise(resolve => {
        setTimeout(resolve, 0);
      });
      expect(actAccChanges).toEqual([]);
      expect(actAccInput.value).toBe('5');
      expect(new FormData(actAccForm).get('mtaaCount')).toBe('5');
      actAcc.destroy();

      // 2. Action + canceled reset -> microtask action.update(5) -> outside.focus() -> emits 5 once.
      const actCanForm = requireForm(document, '#mt-act-can-form');
      const actCanRoot = requireEl(document, '#mtac-root');
      const actCanInput = requireInput(document, '#mtac-input');
      const actCanInc = requireButton(document, '#mtac-inc');
      const actCanOut = requireButton(document, '#mtac-out');
      const actCanChanges: number[] = [];
      const actCan = svelteNumberInput(actCanRoot, {
        value: 9,
        onChange: v => actCanChanges.push(v)
      });
      actCanInput.focus();
      actCanInput.dispatchEvent(
        new FocusEvent('blur', { relatedTarget: actCanInc })
      );
      actCanInc.focus();

      const cancelActReset = (event: Event) => event.preventDefault();
      actCanForm.addEventListener('reset', cancelActReset);
      actCanForm.reset();
      actCanForm.removeEventListener('reset', cancelActReset);
      await Promise.resolve();
      actCan.update({ value: 5, onChange: v => actCanChanges.push(v) });
      actCanInc.dispatchEvent(
        new FocusEvent('blur', { relatedTarget: actCanOut })
      );
      actCanOut.focus();
      await new Promise(resolve => {
        setTimeout(resolve, 0);
      });
      expect(actCanChanges).toEqual([5]);
      expect(actCanInput.value).toBe('5');
      actCan.destroy();

      // 3. Attachment + accepted reset -> microtask re-attach(5) -> outside.focus() -> silent.
      const attAccForm = requireForm(document, '#mt-att-acc-form');
      const attAccRoot = requireEl(document, '#mtata-root');
      const attAccInput = requireInput(document, '#mtata-input');
      const attAccInc = requireButton(document, '#mtata-inc');
      const attAccOut = requireButton(document, '#mtata-out');
      const attAccChanges: number[] = [];
      let detachAttAcc = attachSvelteNumberInput({
        value: 9,
        onChange: v => attAccChanges.push(v)
      })(attAccRoot);
      attAccInput.focus();
      attAccInput.dispatchEvent(
        new FocusEvent('blur', { relatedTarget: attAccInc })
      );
      attAccInc.focus();

      attAccForm.reset();
      await Promise.resolve();
      detachAttAcc();
      detachAttAcc = attachSvelteNumberInput({
        value: 5,
        onChange: v => attAccChanges.push(v)
      })(attAccRoot);
      attAccInc.dispatchEvent(
        new FocusEvent('blur', { relatedTarget: attAccOut })
      );
      attAccOut.focus();
      await new Promise(resolve => {
        setTimeout(resolve, 0);
      });
      expect(attAccChanges).toEqual([]);
      expect(attAccInput.value).toBe('5');
      expect(new FormData(attAccForm).get('mtataCount')).toBe('5');
      detachAttAcc();

      // 4. Attachment + canceled reset -> microtask re-attach(5) -> outside.focus() -> emits 5 once.
      const attCanForm = requireForm(document, '#mt-att-can-form');
      const attCanRoot = requireEl(document, '#mtatc-root');
      const attCanInput = requireInput(document, '#mtatc-input');
      const attCanInc = requireButton(document, '#mtatc-inc');
      const attCanOut = requireButton(document, '#mtatc-out');
      const attCanChanges: number[] = [];
      let detachAttCan = attachSvelteNumberInput({
        value: 9,
        onChange: v => attCanChanges.push(v)
      })(attCanRoot);
      attCanInput.focus();
      attCanInput.dispatchEvent(
        new FocusEvent('blur', { relatedTarget: attCanInc })
      );
      attCanInc.focus();

      const cancelAttReset = (event: Event) => event.preventDefault();
      attCanForm.addEventListener('reset', cancelAttReset);
      attCanForm.reset();
      attCanForm.removeEventListener('reset', cancelAttReset);
      await Promise.resolve();
      detachAttCan();
      detachAttCan = attachSvelteNumberInput({
        value: 5,
        onChange: v => attCanChanges.push(v)
      })(attCanRoot);
      attCanInc.dispatchEvent(
        new FocusEvent('blur', { relatedTarget: attCanOut })
      );
      attCanOut.focus();
      await new Promise(resolve => {
        setTimeout(resolve, 0);
      });
      expect(attCanChanges).toEqual([5]);
      expect(attCanInput.value).toBe('5');
      detachAttCan();
    });

    it('does not replay on first untouched Increment revisit after late-canceled reset where reset listener moved focus out and updated action value to 5', async () => {
      document.body.innerHTML = `
        <form id="late-cancel-revisit-form">
          <div id="lcr-root" data-variant="default">
            <input id="lcr-input" name="lcrCount" type="number" value="2" />
            <button id="lcr-inc" type="button" data-number-input-action="increment">+</button>
          </div>
          <button id="lcr-out" type="button">Outside</button>
        </form>
      `;

      const form = requireForm(document, '#late-cancel-revisit-form');
      const root = requireEl(document, '#lcr-root');
      const input = requireInput(document, '#lcr-input');
      const inc = requireButton(document, '#lcr-inc');
      const out = requireButton(document, '#lcr-out');
      const changes: number[] = [];
      const action = svelteNumberInput(root, {
        value: 9,
        onChange: v => changes.push(v)
      });

      input.focus();
      input.dispatchEvent(new FocusEvent('blur', { relatedTarget: inc }));
      inc.focus();

      const moveAndUpdateListener = () => {
        inc.dispatchEvent(new FocusEvent('blur', { relatedTarget: out }));
        out.focus();
        action.update({ value: 5, onChange: v => changes.push(v) });
      };
      const lateCancelListener = (event: Event) => {
        event.preventDefault();
      };
      form.addEventListener('reset', moveAndUpdateListener);
      form.addEventListener('reset', lateCancelListener);
      form.reset();
      form.removeEventListener('reset', moveAndUpdateListener);
      form.removeEventListener('reset', lateCancelListener);

      await new Promise(resolve => {
        setTimeout(resolve, 0);
      });
      expect(changes).toEqual([]);
      expect(input.value).toBe('5');
      expect(new FormData(form).get('lcrCount')).toBe('5');

      // First untouched Increment revisit and exit must stay silent.
      inc.focus();
      inc.dispatchEvent(new FocusEvent('blur', { relatedTarget: out }));
      out.focus();
      await afterBlur();
      expect(changes).toEqual([]);
      expect(new FormData(form).get('lcrCount')).toBe('5');

      // Subsequent ordinary input -> Increment -> exit still notifies once.
      input.focus();
      input.dispatchEvent(new FocusEvent('blur', { relatedTarget: inc }));
      inc.focus();
      inc.dispatchEvent(new FocusEvent('blur', { relatedTarget: out }));
      out.focus();
      await afterBlur();
      expect(changes).toEqual([5]);
      action.destroy();
    });

    it('restores parent 5 without emitting native default 2 when attachSvelteNumberInput re-attaches during accepted reset and a queued setTimeout(0) blur runs before the re-attached reset timer', async () => {
      document.body.innerHTML = `
        <form id="queued-blur-attach-form">
          <div id="qba-root" data-variant="default">
            <input id="qba-input" name="qbaCount" type="number" value="2" />
            <button id="qba-inc" type="button" data-number-input-action="increment">+</button>
          </div>
          <button id="qba-out" type="button">Outside</button>
        </form>
      `;

      const form = requireForm(document, '#queued-blur-attach-form');
      const root = requireEl(document, '#qba-root');
      const input = requireInput(document, '#qba-input');
      const out = requireButton(document, '#qba-out');
      const changes: number[] = [];
      let parentValue = 9;

      const onChange = (next: number) => {
        changes.push(next);
        parentValue = next;
      };

      let detach = attachSvelteNumberInput({
        value: parentValue,
        onChange
      })(root);
      input.focus();

      // Queue outside focus BEFORE the reset listener re-attaches and schedules its reset timer.
      setTimeout(() => {
        out.focus();
      }, 0);

      const resetListener = () => {
        parentValue = 5;
        detach();
        detach = attachSvelteNumberInput({
          value: parentValue,
          onChange
        })(root);
      };
      form.addEventListener('reset', resetListener);
      form.reset();
      form.removeEventListener('reset', resetListener);

      await new Promise(resolve => {
        setTimeout(resolve, 10);
      });

      expect(changes).toEqual([]);
      expect(parentValue).toBe(5);
      expect(input.value).toBe('5');
      expect(new FormData(form).get('qbaCount')).toBe('5');
      detach();
    });

    it('handles queued input -> Increment -> outside blur after attachSvelteNumberInput re-attaches during reset: silent and keeps 5 on accepted reset, emits 5 once on canceled reset', async () => {
      document.body.innerHTML = `
        <form id="queued-spinner-blur-attach-form">
          <div id="qsba-root" data-variant="default">
            <input id="qsba-input" name="qsbaCount" type="number" value="2" />
            <button id="qsba-inc" type="button" data-number-input-action="increment">+</button>
          </div>
          <button id="qsba-out" type="button">Outside</button>
        </form>
      `;

      const form = requireForm(document, '#queued-spinner-blur-attach-form');
      const root = requireEl(document, '#qsba-root');
      const input = requireInput(document, '#qsba-input');
      const inc = requireButton(document, '#qsba-inc');
      const out = requireButton(document, '#qsba-out');

      // 1. Accepted reset: queued input -> Increment -> outside blur emits nothing and keeps parent/DOM/FormData at 5.
      const acceptedChanges: number[] = [];
      let acceptedParent = 9;
      const onAcceptedChange = (next: number) => {
        acceptedChanges.push(next);
        acceptedParent = next;
      };
      let detach = attachSvelteNumberInput({
        value: acceptedParent,
        onChange: onAcceptedChange
      })(root);
      input.focus();

      setTimeout(() => {
        inc.focus();
        out.focus();
      }, 0);

      const acceptedResetListener = () => {
        acceptedParent = 5;
        detach();
        detach = attachSvelteNumberInput({
          value: acceptedParent,
          onChange: onAcceptedChange
        })(root);
      };
      form.addEventListener('reset', acceptedResetListener);
      form.reset();
      form.removeEventListener('reset', acceptedResetListener);

      await new Promise(resolve => {
        setTimeout(resolve, 10);
      });

      expect(acceptedChanges).toEqual([]);
      expect(acceptedParent).toBe(5);
      expect(input.value).toBe('5');
      expect(new FormData(form).get('qsbaCount')).toBe('5');
      detach();

      // 2. Canceled reset: queued input -> Increment -> outside blur emits 5 once and keeps parent/DOM/FormData at 5.
      const canceledChanges: number[] = [];
      let canceledParent = 9;
      const onCanceledChange = (next: number) => {
        canceledChanges.push(next);
        canceledParent = next;
      };
      detach = attachSvelteNumberInput({
        value: canceledParent,
        onChange: onCanceledChange
      })(root);
      input.focus();

      setTimeout(() => {
        inc.focus();
        out.focus();
      }, 0);

      const canceledResetListener = () => {
        canceledParent = 5;
        detach();
        detach = attachSvelteNumberInput({
          value: canceledParent,
          onChange: onCanceledChange
        })(root);
      };
      const cancelListener = (event: Event) => {
        event.preventDefault();
      };
      form.addEventListener('reset', canceledResetListener);
      form.addEventListener('reset', cancelListener);
      form.reset();
      form.removeEventListener('reset', canceledResetListener);
      form.removeEventListener('reset', cancelListener);

      await new Promise(resolve => {
        setTimeout(resolve, 10);
      });

      expect(canceledChanges).toEqual([5]);
      expect(canceledParent).toBe(5);
      expect(input.value).toBe('5');
      expect(new FormData(form).get('qsbaCount')).toBe('5');
      detach();
    });

    it('suppresses early blur callbacks on createSvelteNumberInput props when a post-mount capture reset listener moves focus out of the input', async () => {
      document.body.innerHTML = `
        <form id="capture-reset-props-form">
          <div id="crp-root" data-variant="default">
            <input id="crp-input" name="crpCount" type="number" value="2" />
            <button id="crp-inc" type="button" data-number-input-action="increment">+</button>
          </div>
          <button id="crp-out" type="button">Outside</button>
        </form>
      `;

      const form = requireForm(document, '#capture-reset-props-form');
      const input = requireInput(document, '#crp-input');
      const out = requireButton(document, '#crp-out');
      const changes: number[] = [];

      const props = createSvelteNumberInput({
        value: 9,
        onChange: v => changes.push(v)
      });
      input.value = '9';
      const detach = mountInputAttachment(props.inputProps, input);
      input.focus();

      // Post-mount capture listener moves focus out before cancellation is known.
      const captureResetListener = () => {
        const nestedBlur = new FocusEvent('blur', { relatedTarget: out });
        Object.defineProperty(nestedBlur, 'currentTarget', { value: input });
        props.inputProps.onblur(nestedBlur);
        out.focus();
      };
      form.addEventListener('reset', captureResetListener, true);
      form.reset();
      form.removeEventListener('reset', captureResetListener, true);

      expect(changes).toEqual([]);
      await new Promise(resolve => {
        setTimeout(resolve, 0);
      });
      expect(changes).toEqual([]);
      expect(input.value).toBe('9');
      expect(new FormData(form).get('crpCount')).toBe('9');
      detach();
    });

    it('preserves parent 5 without flushing stale 9 on microtask action.update or synchronous FormData/submit after late-canceled reset (both input and Increment origins)', async () => {
      document.body.innerHTML = `
        <form id="late-cancel-microtask-form">
          <div id="lcm-root" data-variant="default">
            <input id="lcm-input" name="lcmCount" type="number" value="2" />
            <button id="lcm-inc" type="button" data-number-input-action="increment">+</button>
          </div>
          <button id="lcm-out" type="button">Outside</button>
        </form>
      `;

      const form = requireForm(document, '#late-cancel-microtask-form');
      const root = requireEl(document, '#lcm-root');
      const input = requireInput(document, '#lcm-input');
      const inc = requireButton(document, '#lcm-inc');
      const out = requireButton(document, '#lcm-out');

      for (const origin of ['input', 'increment'] as const) {
        // 1. Action: microtask update after late-canceled reset does not flush stale 9 via getValue().
        const actionChanges: number[] = [];
        let actionParent = 9;
        const onActionChange = (v: number) => {
          actionChanges.push(v);
          actionParent = v;
        };
        const action = svelteNumberInput(root, {
          value: actionParent,
          onChange: onActionChange
        });
        input.focus();
        if (origin === 'increment') {
          inc.focus();
        }
        const moveOutAndSchedule = () => {
          out.focus();
          actionParent = 5;
          queueMicrotask(() => {
            action.update({ value: actionParent, onChange: onActionChange });
          });
        };
        const cancelReset = (e: Event) => {
          e.preventDefault();
        };
        form.addEventListener('reset', moveOutAndSchedule);
        form.addEventListener('reset', cancelReset);
        form.reset();
        form.removeEventListener('reset', moveOutAndSchedule);
        form.removeEventListener('reset', cancelReset);

        // Synchronous FormData read right after canceled reset must not overwrite parent 5 with stale 9.
        new FormData(form);

        await new Promise(resolve => {
          setTimeout(resolve, 10);
        });
        expect(actionChanges).toEqual([]);
        expect(actionParent).toBe(5);
        expect(input.value).toBe('5');
        expect(new FormData(form).get('lcmCount')).toBe('5');
        action.destroy();

        // 2. Attachment: synchronous FormData read before microtask re-attach does not overwrite parent 5 with stale 9.
        const attachChanges: number[] = [];
        let attachParent = 9;
        const onAttachChange = (v: number) => {
          attachChanges.push(v);
          attachParent = v;
        };
        let detach = attachSvelteNumberInput({
          value: attachParent,
          onChange: onAttachChange
        })(root);
        input.focus();
        if (origin === 'increment') {
          inc.focus();
        }
        const moveOutAndReattach = () => {
          out.focus();
          attachParent = 5;
          queueMicrotask(() => {
            detach();
            detach = attachSvelteNumberInput({
              value: attachParent,
              onChange: onAttachChange
            })(root);
          });
        };
        form.addEventListener('reset', moveOutAndReattach);
        form.addEventListener('reset', cancelReset);
        form.reset();
        form.removeEventListener('reset', moveOutAndReattach);
        form.removeEventListener('reset', cancelReset);

        new FormData(form);

        await new Promise(resolve => {
          setTimeout(resolve, 10);
        });
        expect(attachChanges).toEqual([]);
        expect(attachParent).toBe(5);
        expect(input.value).toBe('5');
        expect(new FormData(form).get('lcmCount')).toBe('5');
        detach();
      }

      // 3. Accepted reset with synchronous FormData read + outside.focus() before microtask update keeps parent 5 (never commits native default 2).
      for (const api of ['action', 'attach'] as const) {
        const changes: number[] = [];
        let parent = 9;
        const onChange = (v: number) => {
          changes.push(v);
          parent = v;
        };
        let actionHandle: ReturnType<typeof svelteNumberInput> | undefined;
        let detachAttach: (() => void) | undefined;
        if (api === 'action') {
          actionHandle = svelteNumberInput(root, { value: parent, onChange });
        } else {
          detachAttach = attachSvelteNumberInput({ value: parent, onChange })(
            root
          );
        }
        input.focus();

        const setParentFive = () => {
          parent = 5;
          queueMicrotask(() => {
            if (api === 'action') {
              actionHandle?.update({ value: parent, onChange });
            } else {
              detachAttach?.();
              detachAttach = attachSvelteNumberInput({
                value: parent,
                onChange
              })(root);
            }
          });
        };
        form.addEventListener('reset', setParentFive);
        form.reset();
        form.removeEventListener('reset', setParentFive);

        new FormData(form);
        out.focus();

        await new Promise(resolve => {
          setTimeout(resolve, 10);
        });
        expect(changes).toEqual([]);
        expect(parent).toBe(5);
        expect(input.value).toBe('5');
        expect(new FormData(form).get('lcmCount')).toBe('5');
        actionHandle?.destroy();
        detachAttach?.();
      }
    });
  });
});
