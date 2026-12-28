import { mountNumberInput } from '../NumberInput/dom';
import { renderNumberInput } from './server';

function setup(...fields: string[]) {
  const form = document.createElement('form');
  form.innerHTML = fields.join('');
  document.body.append(form);
  onTestFinished(() => form.remove());
  return form;
}

it('keeps form constraints and plain text labels in a native number field', () => {
  const text = 'Copies"><img alt="copies" src=x>';
  const form = setup(
    renderNumberInput({
      id: 'copies',
      name: 'copies',
      ariaLabel: text,
      incrementLabel: 'Add "one"',
      decrementLabel: text,
      required: true,
      defaultValue: 2.5,
      min: 0.5,
      max: 10,
      step: 0.5,
      width: 140,
      variant: 'flat',
      className: 'count'
    })
  );
  expect(form.querySelector('img')).toBeNull();
  const field = form.querySelector('input');
  if (!field) throw new Error('Missing number field');
  expect(field).toHaveAccessibleName(text);
  expect(field).toBeRequired();
  expect(field.min).toBe('0.5');
  expect(field.max).toBe('10');
  expect(field.step).toBe('0.5');
  expect(form.firstElementChild).toHaveStyle({ width: '140px' });
  expect(form.firstElementChild).toHaveClass('kit95-number-input', 'count');
  expect(form.firstElementChild).toHaveAttribute('data-variant', 'flat');
  expect(new FormData(form).get('copies')).toBe('2.5');
  const buttons = form.querySelectorAll('button');
  expect(buttons).toHaveLength(2);
  expect(buttons[0]).toHaveAccessibleName('Add "one"');
  expect(buttons[1]).toHaveAccessibleName(text);
  for (const button of buttons) {
    expect(button.type).toBe('button');
    expect(button).toBeDisabled();
  }
  field.value = '10.5';
  expect(field.validity.rangeOverflow).toBe(true);
  form.reset();
  expect(field.value).toBe('2.5');
});

it('shares the step, finite number and disabled-button rules with the controller', () => {
  const form = setup(
    renderNumberInput({
      name: 'zero',
      value: -0,
      defaultValue: 2,
      readOnly: true
    }),
    renderNumberInput({ name: 'any', step: 'any', defaultValue: 1.75 }),
    renderNumberInput({ name: 'off', disabled: true, defaultValue: 12 }),
    renderNumberInput({ name: 'empty', value: NaN, min: Infinity, step: 0 })
  );
  expect(Object.fromEntries(new FormData(form))).toEqual({
    zero: '0',
    any: '1.75',
    empty: ''
  });
  expect(form.querySelector('[name=zero]')).toHaveAttribute('readonly');
  expect(form.querySelector('[name=any]')).toHaveAttribute('step', 'any');
  expect(form.querySelector('[name=empty]')).not.toHaveAttribute('min');
  expect(form.querySelector('[name=empty]')).toHaveAttribute('step', '1');
  expect(form.querySelectorAll('button:disabled')).toHaveLength(8);
  const controls = ['zero', 'any', 'off', 'empty'].map(name =>
    mountNumberInput(form, { name, hydrate: true })
  );
  expect(form.querySelectorAll('button:disabled')).toHaveLength(6);
  expect(form.querySelectorAll('button:enabled')).toHaveLength(2);
  expect(
    form
      .querySelector('button:enabled')
      ?.closest('.kit95-number-input')
      ?.querySelector('input')
  ).toHaveAttribute('name', 'empty');
  for (const control of controls) control.destroy();
  expect(form.querySelectorAll('button:disabled')).toHaveLength(8);
});

it('activates the existing quantity and buttons, then restores the native form', () => {
  const form = setup(
    renderNumberInput({
      name: 'copies',
      defaultValue: 1.5,
      min: 0.5,
      step: 0.5,
      incrementLabel: 'Add half'
    })
  );
  const field = form.querySelector('input');
  const up = form.querySelector('button');
  if (!field || !up) throw new Error('Missing number control');
  const html = form.innerHTML;
  field.focus();
  field.value = '3.50';
  const ref = { current: null as HTMLInputElement | null };
  const onChange = vi.fn();
  const control = mountNumberInput(form, { hydrate: true, ref, onChange });
  expect(form.childElementCount).toBe(1);
  expect(ref.current).toBe(field);
  expect(field).toHaveFocus();
  expect(field.value).toBe('3.50');
  expect(up).toHaveAccessibleName('Add half');
  expect(form.querySelectorAll('button:enabled')).toHaveLength(2);
  expect(onChange).not.toHaveBeenCalled();
  up.click();
  expect(onChange).toHaveBeenCalledOnce();
  expect(new FormData(form).get('copies')).toBe('4');
  control.destroy();
  expect(ref.current).toBeNull();
  expect(form.innerHTML).toBe(html);
  expect(form.querySelectorAll('button:disabled')).toHaveLength(2);
  up.click();
  expect(field.value).toBe('4');
  form.reset();
  expect(field.value).toBe('1.5');
});
