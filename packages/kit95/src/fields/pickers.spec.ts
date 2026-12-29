import { mountColorInput } from '../ColorInput/dom';
import { enhanceDatePicker } from '../DatePicker/dom';
import { mountSelectNative } from '../Select/domNative';
import { mountSlider } from '../Slider/dom';
import {
  renderColorInput,
  renderDatePicker,
  renderSelectNative,
  renderSlider
} from './server';

function formWith(...controls: string[]) {
  const form = document.createElement('form');
  form.innerHTML = controls.join('');
  document.body.append(form);
  onTestFinished(() => form.remove());
  return form;
}

it('submits native values before activation and resets to the first duplicate default', () => {
  const form = formWith(
    renderSelectNative({
      name: 'page',
      width: 230,
      options: [
        null,
        { value: '' },
        { value: 'ii', label: 'Two' },
        undefined,
        { value: 'ii', label: 'Duplicate' }
      ],
      defaultValue: 'ii',
      required: true,
      ariaLabel: 'Start page'
    }),
    renderColorInput({
      name: 'title',
      value: '#AA0022',
      defaultValue: '#226600'
    }),
    renderSlider({
      name: 'light',
      min: -1,
      max: 1,
      defaultValue: 0.25,
      step: 0.25
    }),
    renderSlider({ name: 'ignored', disabled: true })
  );
  expect(Object.fromEntries(new FormData(form))).toEqual({
    page: 'ii',
    title: '#aa0022',
    light: '0.25'
  });
  const select = form.querySelector('select');
  if (!select) throw new Error('Missing select');
  expect(select.getAttribute('aria-label')).toBe('Start page');
  expect(select.required).toBe(true);
  expect(select.selectedIndex).toBe(1);
  expect(select.options).toHaveLength(3);
  expect(select.options[2]?.defaultSelected).toBe(false);
  expect(form.querySelector<HTMLElement>('.kit95-select')?.style.width).toBe(
    '230px'
  );
  const color = form.querySelector<HTMLInputElement>('[type=color]');
  const range = form.querySelector<HTMLInputElement>('[type=range]');
  if (!color || !range) throw new Error('Missing native picker');
  select.selectedIndex = 0;
  color.value = '#123456';
  range.value = '-0.25';
  expect(form.checkValidity()).toBe(false);
  form.reset();
  expect(select.selectedIndex).toBe(1);
  expect(color.value).toBe('#aa0022');
  expect(range.value).toBe('0.25');
});

it('keeps option labels, values, names and marks as plain text', () => {
  const label = '</option></select></span><img src=x alt="Unexpected"> &';
  const value = '"><svg onload="x">';
  const form = formWith(
    renderSelectNative({
      name: value,
      options: [{ value, label }],
      readOnly: true
    }),
    renderSlider({ marks: [{ value: 3, label }], ariaLabel: value }),
    renderColorInput({ id: value, variant: 'flat' })
  );
  expect(form.querySelector('svg,img,.kit95-separator')).toBeNull();
  expect(form.querySelector('option')?.textContent).toBe(label);
  expect(new FormData(form).get(value)).toBe(value);
  expect(form.querySelector('select')?.getAttribute('aria-readonly')).toBe(
    'true'
  );
  expect(form.querySelector('.kit95-slider-mark')?.textContent).toBe(label);
  expect(form.querySelector('input')?.getAttribute('aria-label')).toBe(value);
  expect(form.querySelector('input[type=color]')?.id).toBe(value);
});

it('accepts only six-digit colors and numeric dimensions in generated styles', () => {
  for (const value of [
    '#00808',
    'red',
    '#ffffff;background:url(example)',
    '#ffffff" bad="'
  ]) {
    expect(() => renderColorInput({ value })).toThrow(TypeError);
  }
  const css = '1px;background:url(example)' as unknown as number;
  const form = formWith(
    renderColorInput(),
    renderSelectNative({ width: css }),
    renderSlider({ size: css })
  );
  expect(form.innerHTML).not.toContain('url(');
  expect(
    form.querySelector<HTMLElement>('.kit95-color-input__preview')?.style
      .backgroundColor
  ).toBe('rgb(0, 128, 128)');
  expect(form.querySelector('.kit95-separator')).not.toBeNull();
});

it('uses the bounded slider scale and preserves the exact positions of marks', () => {
  const form = formWith(
    renderSlider({
      min: -5,
      max: 5,
      defaultValue: 20,
      size: 128,
      orientation: 'vertical',
      step: null,
      marks: [
        { value: 0, label: 'Center' },
        { value: 9 },
        { value: -5, label: 'Low' }
      ]
    })
  );
  const root = form.querySelector<HTMLElement>('.kit95-slider');
  const input = form.querySelector('input');
  if (!input || !root) throw new Error('Missing slider');
  expect(input.value).toBe('5');
  expect(input).not.toHaveAttribute('aria-valuenow');
  expect(input.getAttribute('aria-orientation')).toBe('vertical');
  expect(root.style.getPropertyValue('--kit95-slider-position')).toBe('100%');
  expect(root.style.getPropertyValue('--kit95-slider-size')).toBe('128px');
  expect(root.dataset['step']).toBe('null');
  const ticks = Array.from(
    root.querySelectorAll<HTMLElement>('.kit95-slider-tick')
  );
  expect(
    ticks.map(tick => [
      tick.dataset['value'],
      tick.textContent,
      tick.style.bottom
    ])
  ).toEqual([
    ['-5', 'Low', '0%'],
    ['0', 'Center', '50%']
  ]);
});

it('activates the three native controls in place with callbacks alone', () => {
  const form = formWith(
    renderSelectNative({
      name: 'paper',
      options: [{ value: 'A4' }, { value: 'Letter' }]
    }),
    renderColorInput({ name: 'ink', defaultValue: '#008080', variant: 'flat' }),
    renderSlider({
      id: 'density',
      name: 'density',
      defaultValue: 40,
      step: 10,
      size: 220
    })
  );
  const select = form.querySelector('select');
  const color = form.querySelector<HTMLInputElement>('input[type=color]');
  const range = form.querySelector<HTMLInputElement>('input[type=range]');
  if (!select || !color || !range) throw new Error('Missing native picker');
  select.value = 'Letter';
  color.value = '#123456';
  range.value = '60';
  range.focus();
  const original = [...form.children];
  const change = vi.fn();
  const options = { hydrate: true, onChange: change };
  const controls = [
    mountSelectNative(form, options),
    mountColorInput(form, options),
    mountSlider(form, options)
  ];
  expect(form.children).toHaveLength(3);
  original.forEach((root, index) => expect(form.children[index]).toBe(root));
  expect(form.querySelector('select')).toBe(select);
  expect(form.querySelector('input[type=color]')).toBe(color);
  expect(form.querySelector('#density')).toBe(range);
  expect(range).toHaveFocus();
  expect(range).toHaveAttribute('aria-valuenow', '60');
  expect(form.querySelector('[data-kit95-native-preview]')).toBeNull();
  expect(change).not.toHaveBeenCalled();
  range.dispatchEvent(
    new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true })
  );
  expect(change).toHaveBeenCalledWith(70);
  expect(Object.fromEntries(new FormData(form))).toEqual({
    paper: 'Letter',
    ink: '#123456',
    density: '70'
  });
  controls.forEach(control => control.destroy());
  expect(range).toHaveFocus();
  expect(range.value).toBe('70');
  expect(range).not.toHaveAttribute('aria-valuenow');
  expect(range).toHaveAttribute('data-kit95-native-preview');
  expect(color).toHaveAttribute('data-kit95-native-preview');
  form.reset();
  expect(Object.fromEntries(new FormData(form))).toEqual({
    paper: 'A4',
    ink: '#008080',
    density: '40'
  });
});

it('escapes group names and chooses the first enabled option for a missing dropdown value', () => {
  const label = '"><option selected value="injected">';
  const options = [
    { label, disabled: true, options: [{ value: 'A4' }] },
    { value: 'Roll', disabled: true },
    { value: 'A5' }
  ];
  const form = formWith(
    renderSelectNative({ name: 'paper', options, defaultValue: 'missing' }),
    renderSelectNative({ name: 'list', size: 3, options, required: true }),
    renderSelectNative({ name: 'many', multiple: true, options })
  );
  expect(form.querySelector('optgroup')?.label).toBe(label);
  expect(form.querySelectorAll('option')).toHaveLength(9);
  expect(form.querySelector('option')?.parentElement).toHaveAttribute(
    'disabled'
  );
  expect([...new FormData(form)]).toEqual([['paper', 'A5']]);
  expect(form.checkValidity()).toBe(false);
  const control = mountSelectNative(form, { name: 'paper', hydrate: true });
  const field = form.querySelector('select');
  if (!field) throw new Error('Missing dropdown');
  field.value = 'A4';
  form.reset();
  expect(field.value).toBe('A5');
  control.destroy();
});

it('keeps the native date field through activation, reset and teardown', () => {
  const form = formWith(
    renderDatePicker({
      name: 'page"date',
      label: 'Print <date>',
      required: true,
      min: '2024-02-27',
      max: '2024-03-02',
      step: 2,
      defaultValue: '2024-02-29'
    })
  );
  const root = form.querySelector<HTMLElement>('.kit95-date-field');
  const input = form.querySelector('input');
  if (!root || !input) throw new Error('Missing date field.');
  expect(input).toHaveAccessibleName('Print <date>');
  expect(new FormData(form).get('page"date')).toBe('2024-02-29');
  expect(input.validity.valid).toBe(true);
  input.value = '2024-03-01';
  expect(input.validity.stepMismatch).toBe(true);
  input.value = '2024-03-02';
  const binding = enhanceDatePicker(root);
  expect(() => enhanceDatePicker(root)).toThrow(/already active/);
  expect(form.querySelector('input')).toBe(input);
  expect(input.value).toBe('2024-03-02');
  form.reset();
  expect(input.value).toBe('2024-02-29');
  binding.destroy();
  binding.destroy();
  expect(form.querySelector('button')).toBeNull();
  input.disabled = true;
  const again = enhanceDatePicker(root);
  expect(form.querySelector('button')).toBeDisabled();
  expect(new FormData(form).has('page"date')).toBe(false);
  again.destroy();
});
