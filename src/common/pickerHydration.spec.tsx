import { fireEvent, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { renderToString } from 'react-dom/server';

import { ColorInput } from '../ColorInput/ColorInput';
import { mountColorInput } from '../ColorInput/dom';
import { mountSelectNative } from '../Select/dom';
import { SelectNative } from '../Select/SelectStandalone';
import { mountSlider } from '../Slider/dom';
import { Slider } from '../Slider/Slider';

function setup(children: ReactNode) {
  const form = document.createElement('form');
  form.innerHTML = renderToString(<>{children}</>);
  document.body.append(form);
  onTestFinished(() => form.remove());
  return { form, ui: within(form) };
}

const choices = [
  { value: 's', label: 'Small' },
  { value: 'm', label: 'Medium' },
  { value: 'm', label: 'Another medium' }
];

it('reuses edited native options, including the selected duplicate, through reset and teardown', () => {
  const { form, ui } = setup(
    <SelectNative
      aria-label='Size'
      name='size'
      required
      options={choices}
      defaultValue='s'
      width={120}
    />
  );
  const field = ui.getByRole<HTMLSelectElement>('combobox');
  field.selectedIndex = 2;
  const edited = field.options[2];
  field.focus();
  const onChange = vi.fn();
  const ref = { current: null as HTMLSelectElement | null };
  const options = { hydrate: true, onChange, ref };
  const view = mountSelectNative(form, options);
  expect(ref.current).toBe(field);
  expect(field).toHaveFocus();
  expect(field).toBeRequired();
  expect(field.selectedOptions[0]).toBe(edited);
  expect(new FormData(form).getAll('size')).toEqual(['m']);
  view.update({ ...options, options: [{ value: 'xs' }, ...choices] });
  expect(field.selectedIndex).toBe(3);
  expect(field.selectedOptions[0]).toBe(edited);
  expect(onChange).not.toHaveBeenCalled();
  form.reset();
  expect(field.value).toBe('s');
  fireEvent.change(field, { target: { selectedIndex: 3 } });
  expect(onChange).toHaveBeenCalledWith(choices[2], expect.any(Event));
  view.destroy();
  expect(ref.current).toBeNull();
  expect(field.options).toHaveLength(3);
  expect(field.selectedOptions[0]).toBe(edited);
  expect(field).toHaveFocus();
  form.reset();
  expect(field.selectedIndex).toBe(0);
});

it('keeps a native read-only selection and releases it on override', () => {
  const { form, ui } = setup(
    <SelectNative readOnly name='size' defaultValue='m' options={choices} />
  );
  const field = ui.getByRole<HTMLSelectElement>('combobox');
  const onChange = vi.fn();
  const view = mountSelectNative(form, { hydrate: true, onChange });
  expect(field).toHaveAttribute('aria-readonly', 'true');
  fireEvent.change(field, { target: { selectedIndex: 0 } });
  expect(field.value).toBe('m');
  expect(onChange).not.toHaveBeenCalled();
  view.update({ readOnly: false, onChange });
  expect(field).not.toHaveAttribute('aria-readonly');
  fireEvent.change(field, { target: { selectedIndex: 0 } });
  expect(onChange).toHaveBeenCalledOnce();
  view.destroy();
});

it('keeps a pre-load color edit, preview, flat variant and reset value', () => {
  vi.useFakeTimers();
  onTestFinished(() => {
    vi.useRealTimers();
  });
  const { form, ui } = setup(
    <ColorInput
      aria-label='Ink'
      variant='flat'
      name='ink'
      className='pen'
      defaultValue='#112233'
    />
  );
  const input = ui.getByLabelText<HTMLInputElement>('Ink');
  input.value = '#445566';
  input.focus();
  const onInput = vi.fn();
  const view = mountColorInput(form, { hydrate: true, onInput });
  expect(ui.getByLabelText('Ink')).toBe(input);
  expect(input).toHaveFocus();
  expect(input).toHaveClass('pen');
  expect(input.parentElement).toHaveAttribute('data-variant', 'flat');
  expect(form.querySelector('.kit95-separator')).toBeNull();
  const preview = form.querySelector('.kit95-color-input__preview');
  expect(preview).toHaveStyle({ backgroundColor: 'rgb(68, 85, 102)' });
  expect(new FormData(form).getAll('ink')).toEqual(['#445566']);
  expect(onInput).not.toHaveBeenCalled();
  form.reset();
  vi.runAllTimers();
  expect(input).toHaveValue('#112233');
  expect(preview).toHaveStyle({ backgroundColor: 'rgb(17, 34, 51)' });
  fireEvent.input(input, { target: { value: '#112244' } });
  expect(onInput).toHaveBeenCalledOnce();
  view.destroy();
  expect(input).toHaveFocus();
  expect(input).toHaveValue('#112244');
  fireEvent.input(input);
  expect(onInput).toHaveBeenCalledOnce();
});

it('keeps the active range, original mark-only scale and external form association', async () => {
  const { form, ui } = setup(
    <>
      <Slider
        name='gain'
        defaultValue={10}
        orientation='vertical'
        min={10}
        max={90}
        marks={[{ value: 10 }, { value: 35, label: 'Low' }, { value: 90 }]}
        step={null}
        aria-label='Level'
      />
    </>
  );
  const other = document.createElement('form');
  other.id = 'external';
  form.after(other);
  onTestFinished(() => other.remove());
  const field = ui.getByRole<HTMLInputElement>('slider');
  field.setAttribute('form', other.id);
  field.value = '35';
  field.focus();
  const onChange = vi.fn();
  const view = mountSlider(form, { hydrate: true, onChange });
  expect(field).toHaveFocus();
  expect(field.value).toBe('35');
  expect(field).toHaveAttribute('aria-orientation', 'vertical');
  expect(field).toHaveAttribute('aria-valuenow', '35');
  fireEvent.keyDown(field, { key: 'ArrowUp', isComposing: true });
  expect(onChange).not.toHaveBeenCalled();
  fireEvent.keyDown(field, { key: 'ArrowUp' });
  expect(onChange).toHaveBeenCalledWith(90);
  expect(new FormData(other).getAll('gain')).toEqual(['90']);
  other.reset();
  await Promise.resolve();
  expect(field.value).toBe('10');
  view.update({ as: 'section', ariaLabel: 'Gain', step: 5, onChange });
  expect(ui.getByRole('slider', { name: 'Gain' })).toBe(field);
  fireEvent.keyDown(field, { key: 'ArrowUp' });
  expect(field.value).toBe('15');
  view.destroy();
  expect(field).toHaveFocus();
  expect(field.value).toBe('15');
  expect(field.parentElement?.localName).toBe('div');
  expect(field).toHaveAccessibleName('Level');
});

it('leaves malformed, mismatched and unrelated host children untouched', () => {
  const { form } = setup(
    <>
      <div className='kit95-select' data-native=''>
        <select aria-label='Mismatched' />
      </div>
      <div className='kit95-slider' />
      <ColorInput name='other' />
    </>
  );
  const before = form.innerHTML;
  const controls = [
    mountColorInput(form, { hydrate: true, name: 'ink' }),
    mountSlider(form, { hydrate: true }),
    mountSelectNative(form, { hydrate: true })
  ];
  expect(form.childElementCount).toBe(6);
  controls.forEach(control => control.destroy());
  expect(form.innerHTML).toBe(before);
});
