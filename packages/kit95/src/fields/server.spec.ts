import { mountAnchor } from '../Anchor/dom';
import { mountButton } from '../Button/dom';
import { mountCheckbox } from '../Checkbox/dom';
import { mountRadio } from '../Radio/dom';
import { mountTextInput } from '../TextInput/dom';
import {
  renderAnchor,
  renderButton,
  renderCheckbox,
  renderRadio,
  renderTextInput
} from './server';

function formWith(...controls: string[]) {
  const form = document.createElement('form');
  form.innerHTML = controls.join('');
  document.body.append(form);
  return form;
}

afterEach(() => document.body.replaceChildren());

it('treats text and attributes as data and ignores unsupported attributes and tags', () => {
  const children = '</textarea><img src=x alt="surprise"> & "draft"';
  const props = {
    title: '" data-extra="bad',
    className: 'saved" autofocus="autofocus',
    style: { color: 'red' },
    onclick: 'ignored',
    children
  };
  const form = formWith(
    renderAnchor({ ...props, href: '#help' }),
    renderButton(props),
    renderCheckbox({ ...props, label: children }),
    renderRadio({ ...props, label: children }),
    renderTextInput({ ...props, multiline: true, defaultValue: children })
  );
  expect(
    form.querySelector('img,[data-extra],[autofocus],[onclick],[style]')
  ).toBeNull();
  expect(form.querySelector('textarea')).toHaveValue(children);
  for (const node of form.querySelectorAll('button,a,label'))
    expect(node.textContent).toBe(children);
  for (const node of form.querySelectorAll<HTMLElement>('[title]'))
    expect(node.title).toBe(props.title);
});

it.each([
  'javascript:alert(1)',
  'java\nscript:alert(1)',
  'data:text/html,test'
])('rejects a non-link URL %s', href => {
  expect(() => renderAnchor({ href })).toThrow(TypeError);
  expect(() => renderButton({ as: 'a', href })).toThrow(TypeError);
});

it('keeps form values and checked states usable before scripts load', () => {
  const form = formWith(
    renderTextInput({ name: 'title', value: 0, defaultValue: 'Ignored' }),
    renderTextInput({ name: 'notes', as: 'textarea', defaultValue: '\nSaved' }),
    renderTextInput({ name: 'file', type: 'file', defaultValue: 'Ignored' }),
    renderCheckbox({ name: 'publish', label: 0, defaultChecked: true }),
    renderCheckbox({ name: 'mixed', label: 'Mixed', indeterminate: true }),
    renderRadio({ name: 'mode', value: false, checked: true }),
    renderRadio({
      name: 'mode',
      value: true,
      checked: false,
      defaultChecked: true
    }),
    renderButton({ name: 'save', children: ['Save ', 1] }),
    renderButton({
      as: 'a',
      disabled: true,
      href: '/save',
      children: 'Save as'
    }),
    renderAnchor({ href: '/search?a=1&b=2', children: 'Search' })
  );
  const data = new FormData(form);
  expect(data.get('title')).toBe('0');
  expect(data.get('notes')).toBe('\nSaved');
  expect(data.get('publish')).toBe('on');
  expect(data.getAll('mode')).toEqual(['false']);
  expect(form.querySelector('[name=file]')).not.toHaveAttribute('value');
  expect(form.querySelector('[name=mixed]')).toHaveAttribute(
    'aria-checked',
    'mixed'
  );
  expect(form.querySelector('button')).toHaveAttribute('type', 'button');
  expect(form.querySelector('button')).toHaveTextContent('Save 1');
  expect(form.querySelector('a')).not.toHaveAttribute('href');
  expect(form.querySelector('a.kit95-anchor')).toHaveAttribute(
    'href',
    '/search?a=1&b=2'
  );
});

it('reuses all five controls and preserves edits, focus and reset defaults', () => {
  const notes = {
    name: 'notes',
    id: 'notes-id',
    variant: 'flat',
    defaultValue: 'Saved'
  } as const;
  const publish = { name: 'publish', label: 'Publish', defaultChecked: true };
  const mode = { name: 'mode', value: 'compact', label: 'Compact' };
  const save = { type: 'submit', children: 'Save' } as const;
  const help = { href: '#help', children: 'Help' };
  const form = formWith(
    renderTextInput(notes),
    renderCheckbox(publish),
    renderRadio(mode),
    renderButton(save),
    renderAnchor(help)
  );
  const roots = [...form.children];
  const input = form.querySelector('input');
  if (!input) throw new Error('Missing input');
  input.value = 'Draft';
  input.focus();
  input.setSelectionRange(1, 3);
  form.querySelector<HTMLInputElement>('[name=publish]')?.click();
  form.querySelector<HTMLInputElement>('[name=mode]')?.click();
  const controls = [
    mountTextInput(form, { ...notes, hydrate: true }),
    mountCheckbox(form, { ...publish, hydrate: true }),
    mountRadio(form, { ...mode, hydrate: true }),
    mountButton(form, { ...save, hydrate: true }),
    mountAnchor(form, { ...help, hydrate: true })
  ];
  expect(form.children).toHaveLength(5);
  roots.forEach((root, index) => expect(form.children[index]).toBe(root));
  expect(input).toHaveFocus();
  expect([input.selectionStart, input.selectionEnd]).toEqual([1, 3]);
  expect(Object.fromEntries(new FormData(form))).toEqual({
    notes: 'Draft',
    mode: 'compact'
  });
  controls.forEach(control => control.destroy());
  expect(input).toHaveValue('Draft');
  form.reset();
  expect(Object.fromEntries(new FormData(form))).toEqual({
    notes: 'Saved',
    publish: 'on'
  });
});
