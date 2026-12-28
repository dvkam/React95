import { fireEvent, within } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { createSSRApp, h, nextTick } from 'vue';
import { renderToString as renderVue } from 'vue/server-renderer';

import { renderNumberInput } from '../fields/server';
import { mountClientNumberInput, mountNumberInput } from './dom';
import { NumberInput } from './NumberInput';
import { NumberInput as VueNumberInput } from './vue';

const copies = {
  id: 'copies',
  name: 'amount',
  step: 2,
  min: 0,
  max: 10,
  defaultValue: 2,
  placeholder: 'How many?',
  incrementLabel: 'More',
  decrementLabel: 'Fewer',
  width: 125,
  variant: 'flat' as const,
  required: true
};

function setup(html: string) {
  const form = document.createElement('form');
  const host = document.createElement('fieldset');
  form.append(host);
  host.innerHTML = html;
  document.body.append(form);
  onTestFinished(() => form.remove());
  const ui = within(host);
  const input = ui.getByRole<HTMLInputElement>('spinbutton');
  const up = ui.getByRole<HTMLButtonElement>('button', { name: 'More' });
  const down = ui.getByRole<HTMLButtonElement>('button', { name: 'Fewer' });
  return { form, host, ui, input, up, down };
}

it('keeps an edited React input, validation, labels and reset default without repeating the options', () => {
  const { form, host, ui, input, up, down } = setup(
    renderToString(
      <NumberInput
        {...copies}
        className='stock'
        aria-label='Copies'
        style={{ margin: 4 }}
      />
    )
  );
  const root = host.firstElementChild;
  const before = host.cloneNode(true);
  input.focus();
  input.value = '4.00';
  const ref = vi.fn();
  const onChange = vi.fn();
  const onInput = vi.fn();
  const view = mountNumberInput(host, {
    hydrate: true,
    ref,
    onChange,
    onInput
  });
  expect(ui.getByRole('spinbutton', { name: 'Copies' })).toBe(input);
  expect(input).toHaveFocus();
  expect(input.value).toBe('4.00');
  expect(input).toBeRequired();
  expect(input).toHaveAttribute('placeholder', 'How many?');
  expect(root).toHaveStyle({ width: '125px', margin: '4px' });
  expect(root).toHaveClass('stock');
  expect(root).toHaveAttribute('data-variant', 'flat');
  expect(onInput).not.toHaveBeenCalled();
  expect(onChange).not.toHaveBeenCalled();
  expect(ref).toHaveBeenCalledExactlyOnceWith(input);
  expect(new FormData(form).getAll('amount')).toEqual(['4.00']);
  expect(fireEvent.keyDown(input, { key: 'ArrowUp', keyCode: 229 })).toBe(true);
  fireEvent.keyDown(input, { key: 'ArrowUp', isComposing: true });
  expect(input.value).toBe('4.00');
  up.click();
  expect(input).toHaveValue(6);
  expect(onInput).toHaveBeenCalledWith(6, expect.any(Event));
  expect(onChange).toHaveBeenCalledWith(6, expect.any(Event));
  const options = {
    ref,
    onInput,
    onChange,
    as: 'section' as const,
    width: 150,
    defaultValue: 8
  };
  view.update(options);
  expect(input).toHaveFocus();
  expect(host.firstElementChild).toHaveStyle({ width: '150px' });
  expect(host.firstElementChild?.localName).toBe('section');
  expect(onChange).toHaveBeenCalledTimes(1);
  form.addEventListener('reset', e => e.preventDefault(), { once: true });
  form.reset();
  expect(input).toHaveValue(6);
  form.reset();
  expect(input).toHaveValue(8);
  down.click();
  expect(input).toHaveValue(6);
  view.destroy();
  expect(host.firstElementChild).toBe(root);
  expect(input).toHaveFocus();
  expect(host.isEqualNode(before)).toBe(true);
  expect(ref).toHaveBeenLastCalledWith(null);
  down.click();
  expect(input).toHaveValue(6);
  form.reset();
  expect(input).toHaveValue(2);
  const again = mountNumberInput(host, { hydrate: true, value: 4 });
  expect(input).toHaveValue(4);
  again.destroy();
});

it('retains the external form, read-only state and inherited disabled status', () => {
  const { form, host, input, up } = setup(
    renderToString(<NumberInput {...copies} form='print' readOnly />)
  );
  const owner = document.createElement('form');
  owner.id = 'print';
  form.after(owner);
  onTestFinished(() => owner.remove());
  input.value = '6';
  const onChange = vi.fn();
  const view = mountNumberInput(host, { hydrate: true, onChange });
  expect(up).toBeDisabled();
  expect(input.readOnly).toBe(true);
  expect(new FormData(owner).getAll('amount')).toEqual(['6']);
  form.reset();
  expect(input).toHaveValue(6);
  owner.reset();
  expect(input).toHaveValue(2);
  view.update({ readOnly: false, onChange });
  expect(up).not.toHaveAttribute('data-disabled');
  host.disabled = true;
  fireEvent.click(up);
  fireEvent.keyDown(input, { key: 'ArrowUp' });
  fireEvent.blur(input);
  expect(input).toHaveValue(2);
  expect(onChange).not.toHaveBeenCalled();
  host.disabled = false;
  up.click();
  expect(input).toHaveValue(4);
  expect(onChange).toHaveBeenCalledOnce();
  view.destroy();
  expect(input.readOnly).toBe(true);
});

it('commits clearing a prefilled field once when it first loses focus', () => {
  const { host, input } = setup(renderToString(<NumberInput {...copies} />));
  input.focus();
  input.value = '';
  const onChange = vi.fn();
  const view = mountNumberInput(host, { hydrate: true, onChange });
  expect(input.validity.valueMissing).toBe(true);
  expect(onChange).not.toHaveBeenCalled();
  input.blur();
  expect(onChange).toHaveBeenCalledExactlyOnceWith(NaN, expect.any(Event));
  view.destroy();
});

it('creates an independent client field and leaves server edits untouched', () => {
  const { host, input, form } = setup(renderNumberInput(copies));
  input.value = '8';
  const markup = host.innerHTML;
  const onChange = vi.fn();
  const client = mountClientNumberInput(host, {
    name: 'extra',
    ariaLabel: 'Extra copies',
    defaultValue: 3,
    onChange
  });
  const extra = within(host).getByRole<HTMLInputElement>('spinbutton', {
    name: 'Extra copies'
  });
  within(host).getByRole('button', { name: 'Increment' }).click();
  expect(onChange).toHaveBeenCalledOnce();
  expect(new FormData(form).get('extra')).toBe('4');
  client.update({ name: 'extra', value: 6, readOnly: true });
  expect(extra).toHaveValue(6);
  expect(extra.readOnly).toBe(true);
  client.destroy();
  expect(input).toHaveValue(8);
  expect(new FormData(form).get('amount')).toBe('8');
  expect(host.innerHTML).toBe(markup);
});

it('leaves mismatched and already active controls attached', () => {
  const { host, input, up } = setup(
    renderToString(<NumberInput {...copies} />)
  );
  const original = host.cloneNode(true);
  const first = mountNumberInput(host, { hydrate: true, name: 'other' });
  expect(host.childElementCount).toBe(2);
  first.destroy();
  const current = mountNumberInput(host, { hydrate: true });
  const second = mountNumberInput(host, { hydrate: true });
  expect(host.childElementCount).toBe(2);
  up.click();
  expect(input).toHaveValue(4);
  current.destroy();
  second.destroy();
  expect(host.isEqualNode(original)).toBe(true);
  up.type = 'submit';
  const malformed = mountNumberInput(host, { hydrate: true });
  expect(host.childElementCount).toBe(2);
  malformed.destroy();
  expect(up.type).toBe('submit');
});

it.each(['4.00', ''])(
  'hydrates Vue SSR with a pre-load numeric draft of "%s"',
  async draft => {
    const inputRef = vi.fn();
    const onChange = vi.fn();
    const create = () =>
      createSSRApp({
        render: () =>
          h(VueNumberInput, { ...copies, hydrate: true, inputRef, onChange })
      });
    const { host, form, input, up } = setup(await renderVue(create()));
    expect(up).toBeDisabled();
    input.focus();
    input.value = draft;
    const app = create();
    app.mount(host);
    await nextTick();
    expect(input).toHaveFocus();
    expect(input.value).toBe(draft);
    expect(up).toBeEnabled();
    expect(inputRef).toHaveBeenCalledExactlyOnceWith(input);
    expect(onChange).not.toHaveBeenCalled();
    input.blur();
    expect(onChange).toHaveBeenCalledExactlyOnceWith(
      draft ? 4 : NaN,
      expect.any(Event)
    );
    form.reset();
    expect(input).toHaveValue(2);
    up.click();
    await nextTick();
    expect(input).toHaveValue(4);
    expect(new FormData(form).getAll('amount')).toEqual(['4']);
    app.unmount();
    expect(inputRef).toHaveBeenLastCalledWith(null);
  }
);

it.each([
  [{}, true],
  [{ readOnly: true }, false],
  [{ disabled: true }, false],
  [{ step: 'any' as const }, false]
] as const)(
  'hydrates server number buttons in Vue with %j',
  async (props, enabled) => {
    const options = { ...copies, ...props };
    const { host, up, down, input } = setup(renderNumberInput(options));
    expect(up).toBeDisabled();
    expect(down).toBeDisabled();
    const app = createSSRApp({
      render: () => h(VueNumberInput, { ...options, hydrate: true })
    });
    app.mount(host);
    await nextTick();
    expect(up.disabled).toBe(!enabled);
    expect(down.disabled).toBe(!enabled);
    up.click();
    await nextTick();
    expect(input).toHaveValue(enabled ? 4 : 2);
    app.unmount();
  }
);

it('lets a controlled Vue value override a draft and respects disabled ancestors', async () => {
  const onChange = vi.fn();
  const create = () =>
    createSSRApp({
      render: () =>
        h(VueNumberInput, { ...copies, hydrate: true, value: 4, onChange })
    });
  const { host, input, up } = setup(await renderVue(create()));
  input.value = '8';
  host.disabled = true;
  const app = create();
  app.mount(host);
  await nextTick();
  expect(input).toHaveValue(4);
  fireEvent.keyDown(input, { key: 'ArrowUp' });
  fireEvent.click(up);
  fireEvent.blur(input);
  expect(onChange).not.toHaveBeenCalled();
  expect(input).toHaveValue(4);
  app.unmount();
});

it('does not reattach after restoring focus destroys the binding', () => {
  const { host, input, up } = setup(
    renderToString(<NumberInput {...copies} />)
  );
  const ref = { current: null as HTMLInputElement | null };
  const view = mountNumberInput(host, { hydrate: true, ref });
  input.focus();
  input.addEventListener('focus', () => view.destroy(), { once: true });
  // Exercise the non-atomic move used by browsers without moveBefore.
  const descriptor = Object.getOwnPropertyDescriptor(
    Element.prototype,
    'moveBefore'
  );
  try {
    Object.defineProperty(Element.prototype, 'moveBefore', {
      configurable: true,
      value: undefined
    });
    view.update({ as: 'section', ref });
    expect(ref.current).toBeNull();
    expect(host.firstElementChild?.localName).toBe('div');
    up.click();
    expect(input).toHaveValue(2);
  } finally {
    if (descriptor)
      Object.defineProperty(Element.prototype, 'moveBefore', descriptor);
    else Reflect.deleteProperty(Element.prototype, 'moveBefore');
  }
});
