import { act, fireEvent, render, within } from '@testing-library/react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';

import { Checkbox } from '../Checkbox/Checkbox';
import { Radio } from '../Radio/Radio';

function Choices({ selected = true }: { selected?: boolean }) {
  return (
    <form>
      <Checkbox defaultChecked label='Loose' name='loose' />
      <Checkbox checked={selected} label='Flag' name='fixed' readOnly />
      <Radio name='size' checked={selected} label='A4' value='a4' readOnly />
      <Radio
        name='size'
        checked={!selected}
        label='Letter'
        value='letter'
        readOnly
      />
      <Radio name='copies' defaultChecked label='Once' value='1' />
      <Radio name='copies' label='Twice' value='2' />
    </form>
  );
}

it('keeps early edits to uncontrolled choices and restores controlled choices without replacing inputs', async () => {
  const host = document.body.appendChild(document.createElement('main'));
  host.innerHTML = renderToString(<Choices />);
  const form = host.querySelector('form');
  if (!form) throw new Error('Missing form');
  const fields = Array.from(host.querySelectorAll('input'));
  for (const field of fields)
    if (
      ['loose', 'fixed'].includes(field.name) ||
      ['letter', '2'].includes(field.value)
    )
      field.click();
  expect(Object.fromEntries(new FormData(form))).toEqual({
    size: 'letter',
    copies: '2'
  });
  const root = await act(() => hydrateRoot(host, <Choices />));
  onTestFinished(() => {
    act(() => root.unmount());
    host.remove();
  });
  expect(Object.fromEntries(new FormData(form))).toEqual({
    fixed: 'on',
    size: 'a4',
    copies: '2'
  });
  fields.forEach((field, index) =>
    expect(host.querySelectorAll('input')[index]).toBe(field)
  );
  form.reset();
  expect(Object.fromEntries(new FormData(form))).toEqual({
    loose: 'on',
    fixed: 'on',
    size: 'a4',
    copies: '1'
  });
});

it('uses the latest controlled choice for immediate reset and submission', () => {
  const view = render(<Choices />);
  view.rerender(<Choices selected={false} />);
  const form = view.container.querySelector('form');
  if (!form) throw new Error('Missing form');
  form.reset();
  expect(Object.fromEntries(new FormData(form))).toEqual({
    loose: 'on',
    size: 'letter',
    copies: '1'
  });
});

it('blocks changes to read-only choices and still reports the click', () => {
  const onChange = vi.fn();
  const onClick = vi.fn();
  const { container } = render(
    <form>
      <Checkbox
        name='flag'
        label='Checked'
        readOnly
        defaultChecked
        onChange={onChange}
        onClick={onClick}
      />
      <Radio
        name='size'
        label='Letter'
        value='letter'
        readOnly
        onChange={onChange}
        onClick={onClick}
      />
    </form>
  );
  const ui = within(container);
  fireEvent.click(ui.getByRole('checkbox'));
  fireEvent.click(ui.getByRole('radio'));
  expect(onChange).not.toHaveBeenCalled();
  expect(onClick).toHaveBeenCalledTimes(2);
  expect(ui.getByRole('checkbox')).toBeChecked();
  expect(ui.getByRole('radio')).not.toBeChecked();
});
