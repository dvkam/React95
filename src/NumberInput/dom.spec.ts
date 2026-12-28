import { within } from '@testing-library/react';

import { mountNumberInput, type NumberInputOptions } from './dom';

const copies = {
  ariaLabel: 'Copies',
  defaultValue: 2,
  name: 'copies',
  required: true,
  min: 0,
  max: 5,
  step: 2
};

function setup(options: NumberInputOptions = copies) {
  const form = document.createElement('form');
  const host = document.createElement('div');
  form.append(host);
  document.body.append(form);
  const control = mountNumberInput(host, options);
  onTestFinished(() => {
    control.destroy();
    form.remove();
  });
  const input = within(host).getByRole<HTMLInputElement>('spinbutton');
  const up = within(host).getByRole<HTMLButtonElement>('button', {
    name: options.incrementLabel ?? 'Increment'
  });
  const down = within(host).getByRole<HTMLButtonElement>('button', {
    name: options.decrementLabel ?? 'Decrement'
  });
  function type(value: string) {
    input.value = value;
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }
  function arrow(key: string) {
    const event = new KeyboardEvent('keydown', { key, cancelable: true });
    input.dispatchEvent(event);
    return event;
  }
  return { host, form, input, up, down, control, type, arrow };
}

describe('mountNumberInput', () => {
  it('honors canceled clicks on both step buttons', () => {
    const onChange = vi.fn();
    const { form, input, up, down } = setup({ ...copies, onChange });
    form.addEventListener('click', event => event.preventDefault(), true);
    for (const button of [up, down]) {
      button.click();
      expect(input).toHaveValue(2);
    }
    expect(onChange).not.toHaveBeenCalled();
  });

  it('keeps the input and steppers untouched on an unrelated render', () => {
    const { host, control, input, type } = setup();
    type('3');
    const observer = new MutationObserver(() => {});
    observer.observe(host, {
      subtree: true,
      attributes: true,
      childList: true
    });
    control.update({ ...copies, onChange: vi.fn() });
    const mutations = observer.takeRecords();
    observer.disconnect();
    expect(input.value).toBe('3');
    expect(mutations.map(m => m.attributeName ?? m.type)).toEqual([]);
  });

  it('keeps the input, draft, form and ref when the wrapper changes', () => {
    const ref = vi.fn();
    const onChange = vi.fn();
    const { host, form, input, control, type } = setup({
      ...copies,
      as: 'section',
      ref,
      onChange,
      className: 'copies kit95-number-input',
      style: { marginTop: 4, width: '50%' }
    });
    expect(ref).toHaveBeenCalledExactlyOnceWith(input);
    expect(host.querySelector('section')?.className).toBe(
      'kit95-number-input copies'
    );
    expect(host.firstElementChild).toHaveStyle({
      marginTop: '4px',
      width: '50%'
    });
    input.focus();
    type('4');
    control.update({ ...copies, as: 'span', width: 140, ref, onChange });
    expect(host.firstElementChild?.localName).toBe('span');
    expect(host.firstElementChild).toHaveStyle({ width: '140px' });
    expect(host.firstElementChild).not.toHaveClass('copies');
    expect(input).toHaveFocus();
    expect(input).toHaveValue(4);
    expect(new FormData(form).get('copies')).toBe('4');
    expect(ref).toHaveBeenCalledTimes(1);
    expect(onChange).not.toHaveBeenCalled();
    const next = { current: null as HTMLInputElement | null };
    control.update({ ...copies, as: 'span', ref: next, onChange });
    expect(ref).toHaveBeenLastCalledWith(null);
    expect(next.current).toBe(input);
    form.reset();
    expect(input).toHaveValue(2);
    control.destroy();
    expect(next.current).toBeNull();
  });

  it('renders a labeled native field and buttons and respects keyboard bounds', () => {
    const onInput = vi.fn();
    const onChange = vi.fn();
    const { host, input, up, down, arrow, form } = setup({
      ...copies,
      onInput,
      onChange,
      incrementLabel: 'More copies',
      decrementLabel: 'Fewer copies',
      width: 140,
      dir: 'rtl'
    });
    const root = host.firstElementChild;
    expect(root).toHaveClass('kit95-number-input');
    expect(root).toHaveAttribute('dir', 'rtl');
    expect(root).toHaveStyle({ width: '140px' });
    expect(input).toHaveAccessibleName('Copies');
    expect(input.parentElement).toHaveClass('kit95-number-input__field');
    expect(up.firstElementChild).toHaveAttribute('aria-hidden', 'true');
    expect(down.firstElementChild).toHaveClass(
      'kit95-number-input__icon--down'
    );
    const onSubmit = vi.fn((event: Event) => event.preventDefault());
    form.addEventListener('submit', onSubmit);
    input.focus();
    const event = arrow('ArrowUp');
    expect(event.defaultPrevented).toBe(true);
    expect(input).toHaveFocus();
    expect(input).toHaveValue(4);
    expect(onInput).toHaveBeenCalledWith(4, expect.any(Event));
    expect(onChange).toHaveBeenCalledWith(4, event);
    up.click();
    expect(input).toHaveValue(4);
    down.click();
    expect(input).toHaveValue(2);
    arrow('ArrowDown');
    expect(input).toHaveValue(0);
    expect(arrow('Enter').defaultPrevented).toBe(false);
    expect(onSubmit).not.toHaveBeenCalled();
    form.requestSubmit();
    expect(onSubmit).toHaveBeenCalledOnce();
    expect(new FormData(form).get('copies')).toBe('0');
  });

  it('preserves validation, immediate form reads, canceled resets and edits after reset', async () => {
    const { form, input, type, control, up } = setup();
    type('');
    expect(input.validity.valueMissing).toBe(true);
    type('3');
    expect(input.validity.stepMismatch).toBe(true);
    type('6');
    expect(input.validity.rangeOverflow).toBe(true);
    const onSubmit = vi.fn((event: Event) => event.preventDefault());
    form.addEventListener('submit', onSubmit);
    form.requestSubmit();
    expect(onSubmit).not.toHaveBeenCalled();
    form.addEventListener('reset', event => event.preventDefault(), {
      once: true
    });
    form.reset();
    expect(new FormData(form).get('copies')).toBe('6');
    form.reset();
    expect(form.checkValidity()).toBe(true);
    expect(new FormData(form).get('copies')).toBe('2');
    up.click();
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(input).toHaveValue(4);
    control.update({ ...copies, defaultValue: 0 });
    expect(input).toHaveValue(4);
    form.reset();
    expect(input).toHaveValue(0);
  });

  it('updates in place, keeps drafts and commits only once across the spinner buttons', () => {
    const previous = vi.fn();
    const onChange = vi.fn();
    const { control, input, up, down, type } = setup({
      ...copies,
      onChange: previous
    });
    input.focus();
    type('2.00');
    control.update({
      step: 0.001,
      id: 'metres',
      placeholder: 'Length',
      ariaLabelledBy: 'units',
      ariaDescribedBy: 'help',
      variant: 'flat',
      incrementLabel: 'Longer',
      onChange
    });
    expect(input).toHaveFocus();
    expect(input.value).toBe('2.00');
    expect(input).not.toHaveAttribute('min');
    expect(input).not.toHaveAttribute('max');
    expect(input).not.toHaveAttribute('required');
    expect(input).not.toHaveAttribute('aria-label');
    expect(input).toHaveAttribute('aria-labelledby', 'units');
    expect(input).toHaveAttribute('aria-describedby', 'help');
    expect(input).toHaveAttribute('placeholder', 'Length');
    expect(input).toHaveAttribute('id', 'metres');
    expect(up).toHaveAccessibleName('Longer');
    up.focus();
    down.focus();
    expect(onChange).not.toHaveBeenCalled();
    down.click();
    down.blur();
    expect(previous).not.toHaveBeenCalled();
    expect(onChange).toHaveBeenCalledOnce();
    expect(input).toHaveValue(1.999);
    input.focus();
    type('');
    up.focus();
    up.blur();
    expect(onChange).toHaveBeenLastCalledWith(NaN, expect.any(FocusEvent));
  });

  it('keeps controlled drafts through echoes and replaces them on parent changes or reset', () => {
    const onInput = vi.fn();
    const options = { ...copies, value: 4, onInput };
    const { control, form, type, input, up } = setup(options);
    input.focus();
    type('2.00');
    control.update({ ...options, value: 2 });
    expect(input.value).toBe('2.00');
    expect(onInput).toHaveBeenCalledWith(2, expect.any(Event));
    control.update(options);
    expect(input).toHaveValue(4);
    type('0');
    control.update({ ...options, variant: 'flat' });
    expect(input).toHaveValue(0);
    form.reset();
    expect(new FormData(form).get('copies')).toBe('4');
    const invalid = vi
      .spyOn(input.validity, 'badInput', 'get')
      .mockReturnValue(true);
    type('');
    control.update({ ...options, width: 100 });
    expect(input.value).toBe('');
    expect(onInput).toHaveBeenCalledTimes(2);
    control.update({ ...options, value: 2 });
    invalid.mockRestore();
    expect(input).toHaveValue(2);
    up.click();
    expect(input).toHaveValue(2);
    control.update({
      ...options,
      value: 2,
      onChange: value => control.update({ ...options, value })
    });
    up.click();
    expect(input).toHaveValue(4);
  });

  it('disables unavailable steps without dropping a pending controlled edit', () => {
    const onChange = vi.fn();
    const { input, up, down, type, form, control, arrow } = setup({
      name: 'copies',
      value: 2,
      step: 'any',
      onChange
    });
    input.focus();
    type('3');
    expect(arrow('ArrowUp').defaultPrevented).toBe(true);
    expect(arrow('ArrowDown').defaultPrevented).toBe(true);
    expect(input).toHaveValue(3);
    expect(up).toBeDisabled();
    expect(down).toBeDisabled();
    up.click();
    input.blur();
    expect(onChange).toHaveBeenCalledWith(3, expect.any(FocusEvent));
    expect(new FormData(form).get('copies')).toBe('2');
    control.update(copies);
    expect(up).toBeEnabled();
  });

  it('discards pending controlled edits when the field becomes unavailable', () => {
    const onChange = vi.fn();
    const options = { value: 2, name: 'copies', onChange };
    const { input, type, form, control } = setup(options);
    input.focus();
    type('7');
    control.update({ ...options, readOnly: true });
    input.blur();
    expect(new FormData(form).get('copies')).toBe('2');
    control.update(options);
    input.focus();
    type('8');
    control.update({ ...options, disabled: true });
    expect(new FormData(form).has('copies')).toBe(false);
    control.update(options);
    expect(new FormData(form).get('copies')).toBe('2');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('guards disabled and read-only state and rebinds to an external form', () => {
    const { host, form, control, input, up, down, arrow } = setup();
    const root = host.firstElementChild;
    const other = document.createElement('form');
    other.id = 'external';
    document.body.append(other);
    onTestFinished(() => other.remove());
    control.update({ ...copies, disabled: true });
    expect(root).toHaveAttribute('data-disabled');
    expect(input).toBeDisabled();
    expect(up).toBeDisabled();
    expect(new FormData(form).has('copies')).toBe(false);
    control.update({ ...copies, readOnly: true, styled: false });
    expect(root).not.toHaveAttribute('data-disabled');
    expect(root).toHaveAttribute('data-readonly');
    expect(input.readOnly).toBe(true);
    expect(down).toBeDisabled();
    expect(input).not.toHaveClass('kit95-number-input__input');
    expect(up).toHaveTextContent('▲');
    arrow('ArrowUp');
    expect(new FormData(form).get('copies')).toBe('2');
    control.update({ ...copies, form: 'external' });
    expect(root).not.toHaveAttribute('data-readonly');
    expect(input.form).toBe(other);
    expect(up).toBeEnabled();
    up.click();
    form.reset();
    expect(new FormData(other).get('copies')).toBe('4');
    other.reset();
    expect(input).toHaveValue(2);
  });

  it.each(['detached', 'external', 'shadow'])(
    'does not commit a reset on blur after a %s field gains its form',
    location => {
      const parent = document.body.appendChild(document.createElement('div'));
      const tree =
        location === 'shadow' ? parent.attachShadow({ mode: 'open' }) : parent;
      const host = document.createElement('div');
      const form = document.createElement('form');
      form.id = 'copies-form';
      const onChange = vi.fn();
      if (location !== 'detached') tree.append(host);
      const control = mountNumberInput(host, {
        ...copies,
        ...(location === 'detached' ? {} : { form: form.id }),
        onChange
      });
      onTestFinished(() => {
        control.destroy();
        parent.remove();
      });
      tree.append(form);
      if (location === 'detached') form.append(host);
      const input = within(host).getByRole<HTMLInputElement>('spinbutton');
      expect(input.form).toBe(form);
      input.focus();
      input.value = '4';
      input.dispatchEvent(new Event('input'));
      form.reset();
      input.blur();
      expect(input).toHaveValue(2);
      expect(onChange).not.toHaveBeenCalled();
    }
  );

  it('cleans up pending reset work, detached listeners and only its own nodes on destroy', async () => {
    const onChange = vi.fn();
    const onInput = vi.fn();
    const { host, form, control, up, type, input, arrow } = setup({
      ...copies,
      onChange,
      onInput
    });
    const sibling = document.createElement('span');
    host.append(sibling);
    input.focus();
    form.addEventListener('reset', event => {
      input.blur();
      event.preventDefault();
    });
    form.reset();
    control.destroy();
    control.destroy();
    control.update(copies);
    up.click();
    type('4');
    arrow('ArrowDown');
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(input).toHaveValue(4);
    expect(onInput).not.toHaveBeenCalled();
    expect(onChange).not.toHaveBeenCalled();
    expect(Array.from(host.children)).toEqual([sibling]);
    const next = mountNumberInput(host, copies);
    expect(new FormData(form).getAll('copies')).toEqual(['2']);
    next.destroy();
  });
});
