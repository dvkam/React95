import { act, fireEvent, within } from '@testing-library/react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';

import { ColorInput } from '../ColorInput/ColorInput';
import { SelectNative } from '../Select/SelectStandalone';

const choices = [
  { value: 's', label: 'Small' },
  { value: 'm', label: 'Medium' },
  { value: 'm', label: 'Another medium' }
];

function setup(controlled = false) {
  const controls = document.createElement('div');
  const onChange = vi.fn();
  const onInput = vi.fn();
  const markup = (
    <form>
      <ColorInput
        name='ink'
        aria-label='Ink'
        {...(controlled ? { value: '#112233' } : { defaultValue: '#112233' })}
        readOnly
        onInput={onInput}
        onChange={onChange}
      />
      <SelectNative
        name='paper'
        {...(controlled ? { value: 's' } : { defaultValue: 's' })}
        aria-label='Paper'
        options={choices}
        readOnly
        onChange={onChange}
      />
    </form>
  );
  controls.innerHTML = renderToString(markup);
  document.body.append(controls);
  const ui = within(controls);
  const ink = ui.getByLabelText<HTMLInputElement>('Ink');
  const select = ui.getByLabelText<HTMLSelectElement>('Paper');
  const form = ink.form;
  if (!form) throw new Error('Missing form');
  ink.value = '#445566';
  select.selectedIndex = 2;
  ink.focus();
  let view: ReturnType<typeof hydrateRoot>;
  act(() => {
    view = hydrateRoot(controls, markup);
  });
  onTestFinished(() => {
    act(() => view.unmount());
    controls.remove();
  });
  const preview = ui.getByRole('presentation');
  const attempt = () => {
    fireEvent.input(ink, { target: { value: '#112244' } });
    fireEvent.change(ink, { target: { value: '#333344' } });
    fireEvent.change(select, { target: { selectedIndex: 1 } });
  };
  return { form, ink, select, onChange, onInput, preview, attempt };
}

it('uses the live color on hydration and locks the edited values without firing callbacks', () => {
  const { form, ink, select, onChange, onInput, preview, attempt } = setup();
  expect(ink).toHaveFocus();
  expect(preview).toHaveStyle({ backgroundColor: 'rgb(68, 85, 102)' });
  expect(select.selectedIndex).toBe(2);
  attempt();
  expect(select.selectedIndex).toBe(2);
  expect(ink).toHaveValue('#445566');
  expect(onInput).not.toHaveBeenCalled();
  expect(onChange).not.toHaveBeenCalled();
  expect(Object.fromEntries(new FormData(form))).toEqual({
    ink: '#445566',
    paper: 'm'
  });
});

it('keeps read-only edits on canceled resets and locks in an accepted reset immediately', () => {
  const { form, ink, select, preview, attempt } = setup();
  form.addEventListener('reset', e => e.preventDefault(), { once: true });
  form.reset();
  attempt();
  expect(ink).toHaveValue('#445566');
  expect(select.selectedIndex).toBe(2);
  form.reset();
  attempt();
  expect(select.selectedIndex).toBe(0);
  expect(ink).toHaveValue('#112233');
  expect(preview).toHaveStyle({ backgroundColor: 'rgb(17, 34, 51)' });
});

it('applies controlled values on the first commit and subsequent resets', () => {
  const { form, ink, select, attempt } = setup(true);
  expect(ink).toHaveValue('#112233');
  expect(select.selectedIndex).toBe(0);
  attempt();
  form.reset();
  expect(ink).toHaveValue('#112233');
  expect(select.selectedIndex).toBe(0);
});
