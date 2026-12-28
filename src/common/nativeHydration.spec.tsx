import { fireEvent, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { renderToString } from 'react-dom/server';

import { Anchor } from '../Anchor/Anchor';
import { mountAnchor } from '../Anchor/dom';
import { Button } from '../Button/Button';
import { mountButton } from '../Button/dom';
import { Checkbox } from '../Checkbox/Checkbox';
import { mountCheckbox } from '../Checkbox/dom';
import { mountRadio } from '../Radio/dom';
import { Radio } from '../Radio/Radio';
import { mountTextInput } from '../TextInput/dom';
import { TextInput } from '../TextInput/TextInput';

function setup(children: ReactNode) {
  const form = document.createElement('form');
  form.innerHTML = renderToString(<>{children}</>);
  document.body.append(form);
  onTestFinished(() => form.remove());
  return { form, ui: within(form) };
}

it('keeps an edited textarea, its selection and its original reset default across a remount', () => {
  const { form, ui } = setup(
    <TextInput multiline name='notes' defaultValue='Saved' />
  );
  const field = ui.getByRole<HTMLTextAreaElement>('textbox');
  const root = field.parentElement;
  field.focus();
  field.value = 'A draft';
  field.setSelectionRange(2, 5, 'backward');
  const onInput = vi.fn();
  const ref = {
    current: null as HTMLTextAreaElement | HTMLInputElement | null
  };
  const options = {
    hydrate: true,
    name: 'notes',
    multiline: true,
    onInput,
    ref
  };
  const control = mountTextInput(form, options);
  control.update({ ...options, variant: 'flat' });
  expect(ref.current).toBe(field);
  expect(field.parentElement).toBe(root);
  expect(field).toHaveFocus();
  expect(field.selectionStart).toBe(2);
  expect(field.selectionEnd).toBe(5);
  expect(field.selectionDirection).toBe('backward');
  expect(new FormData(form).getAll('notes')).toEqual(['A draft']);
  expect(onInput).not.toHaveBeenCalled();
  fireEvent.input(field, { target: { value: 'More text' } });
  expect(onInput).toHaveBeenCalledOnce();
  control.destroy();
  expect(field).toHaveFocus();
  expect(field).toHaveValue('More text');
  expect(ref.current).toBeNull();
  fireEvent.input(field);
  expect(onInput).toHaveBeenCalledOnce();
  const next = mountTextInput(form, options);
  expect(ref.current).toBe(field);
  form.reset();
  expect(field).toHaveValue('Saved');
  next.destroy();
});

it('respects checked edits to a checkbox and a radio group in either mount order', () => {
  const { form, ui } = setup(
    <>
      <Checkbox defaultChecked label='Publish' name='publish' />
      <Radio defaultChecked label='Brief' name='format' value='brief' />
      <Radio label='Full' name='format' value='full' />
    </>
  );
  const publish = ui.getByRole<HTMLInputElement>('checkbox');
  const brief = ui.getByRole<HTMLInputElement>('radio', { name: 'Brief' });
  const full = ui.getByRole<HTMLInputElement>('radio', { name: 'Full' });
  publish.click();
  full.click();
  const onChange = vi.fn();
  const a = mountCheckbox(form, { name: 'publish', hydrate: true, onChange });
  const b = mountRadio(form, {
    name: 'format',
    value: 'full',
    hydrate: true,
    onChange
  });
  const c = mountRadio(form, {
    name: 'format',
    value: 'brief',
    hydrate: true,
    onChange
  });
  expect(ui.getAllByRole('radio')).toEqual([brief, full]);
  expect(ui.getByRole('checkbox')).toBe(publish);
  expect(publish).not.toBeChecked();
  expect(full).toBeChecked();
  expect(new FormData(form).getAll('format')).toEqual(['full']);
  expect(onChange).not.toHaveBeenCalled();
  publish.click();
  brief.click();
  expect(onChange).toHaveBeenCalledTimes(2);
  a.destroy();
  b.destroy();
  c.destroy();
  publish.click();
  full.click();
  expect(onChange).toHaveBeenCalledTimes(2);
  form.reset();
  expect(publish).toBeChecked();
  expect(brief).toBeChecked();
  expect(full).not.toBeChecked();
});

it('restores a link, a submit button and their original contents on teardown', () => {
  const { form, ui } = setup(
    <>
      <Button type='submit'>
        <span>Save</span>
      </Button>
      <Anchor href='#help'>Help</Anchor>
    </>
  );
  const button = ui.getByRole('button');
  const content = button.firstElementChild;
  const link = ui.getByRole('link');
  const onClick = vi.fn((event: MouseEvent) => event.preventDefault());
  const initial = vi.fn((event: MouseEvent) => event.preventDefault());
  link.onclick = initial;
  const save = mountButton(form, { hydrate: true, type: 'submit', onClick });
  const help = mountAnchor(form, { hydrate: true, href: '#other', onClick });
  expect(ui.getByRole('button')).toBe(button);
  expect(ui.getByRole('link')).toBe(link);
  expect(button.firstElementChild).toBe(content);
  button.click();
  link.click();
  expect(onClick).toHaveBeenCalledTimes(2);
  save.update({ disabled: true, children: 'Pending' });
  save.destroy();
  help.destroy();
  expect(link).toHaveAttribute('href', '#help');
  expect(button).toHaveAttribute('type', 'submit');
  expect(button).not.toBeDisabled();
  expect(button.firstElementChild).toBe(content);
  link.click();
  expect(initial).toHaveBeenCalledOnce();
  expect(onClick).toHaveBeenCalledTimes(2);
});

it('keeps unrelated hosts, mismatched controls and active mounts intact', () => {
  const { form, ui } = setup(
    <>
      <TextInput name='other' />
      <TextInput name='title' defaultValue='Original' />
    </>
  );
  const [other, title] = ui.getAllByRole('textbox');
  const options = { hydrate: true, name: 'title' };
  const first = mountTextInput(form, options);
  const second = mountTextInput(form, { ...options, defaultValue: 'Second' });
  expect(ui.getAllByRole('textbox')).toHaveLength(3);
  expect(title).toHaveValue('Original');
  second.destroy();
  first.destroy();
  expect(ui.getAllByRole('textbox')).toEqual([other, title]);
  const ordinary = mountTextInput(form, { name: 'title' });
  expect(ui.getAllByRole('textbox')).toHaveLength(3);
  ordinary.destroy();
});

it('keeps form association when adding callbacks to server fields', () => {
  const { form } = setup(
    <>
      <TextInput name='title' defaultValue='Saved' />
      <Checkbox name='accept' defaultChecked value='yes' />
    </>
  );
  const text = mountTextInput(form, { hydrate: true });
  const check = mountCheckbox(form, { hydrate: true });
  expect([...new FormData(form)]).toEqual([
    ['title', 'Saved'],
    ['accept', 'yes']
  ]);
  text.destroy();
  check.destroy();
});

it('does not adopt a sibling created by another live binding', () => {
  const { form, ui } = setup(null);
  const first = mountTextInput(form, { defaultValue: 'First' });
  const next = mountTextInput(form, { hydrate: true, defaultValue: 'Next' });
  expect(
    ui.getAllByRole('textbox').map(field => (field as HTMLInputElement).value)
  ).toEqual(['First', 'Next']);
  first.destroy();
  next.destroy();
  expect(form).toBeEmptyDOMElement();
});
