import { act, fireEvent } from '@testing-library/react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';

import { NumberInput } from '../NumberInput/NumberInput';
import { TextInput } from '../TextInput/TextInput';

function setup() {
  const host = document.body.appendChild(document.createElement('main'));
  const report = vi.fn();
  const formView = (revision = 0) => (
    <form data-revision={revision}>
      <NumberInput
        name='copies'
        defaultValue={2}
        step={0.5}
        onChange={report}
      />
      <NumberInput name='fixed' value={4} onChange={report} />
      <TextInput name='title' value='Before' onChange={report} />
    </form>
  );
  host.innerHTML = renderToString(formView());
  const form = host.querySelector('form');
  const [copies, fixed, title] = host.querySelectorAll('input');
  if (!form || !copies || !fixed || !title) throw new Error('Missing fields');
  async function hydrate() {
    const root = await act(() => hydrateRoot(host, formView()));
    onTestFinished(() => {
      act(() => root.unmount());
      host.remove();
    });
    return () => act(() => root.render(formView(1)));
  }
  return { host, form, report, copies, fixed, title, hydrate };
}

it('restores controlled values on attachment without reporting a user change', async () => {
  const { form, report, fixed, title, hydrate } = setup();
  fixed.value = '9';
  title.value = 'Later';
  await hydrate();
  expect(Object.fromEntries(new FormData(form))).toEqual({
    copies: '2',
    fixed: '4',
    title: 'Before'
  });
  expect(report).not.toHaveBeenCalled();
});

it.each(['3.50', ''])(
  'keeps an early number draft %j through a parent render and reports it on blur',
  async draft => {
    const { copies, report, form, hydrate } = setup();
    copies.value = draft;
    copies.focus();
    const update = await hydrate();
    update();
    expect(copies).toHaveFocus();
    expect(copies.value).toBe(draft);
    expect(new FormData(form).get('copies')).toBe(draft);
    expect(report).not.toHaveBeenCalled();
    fireEvent.blur(copies);
    expect(report).toHaveBeenCalledExactlyOnceWith(draft ? 3.5 : Number.NaN);
    form.reset();
    expect(new FormData(form).get('copies')).toBe('2');
  }
);

it('disables the custom step buttons until hydration and starts from the edited value', async () => {
  const { host, copies, hydrate } = setup();
  const button = host.querySelector('button');
  if (!button) throw new Error('Missing stepper');
  copies.value = '3.50';
  expect(button).toBeDisabled();
  await hydrate();
  expect(button).toBeEnabled();
  fireEvent.click(button);
  expect(copies).toHaveValue(4);
});
