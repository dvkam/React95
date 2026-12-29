import { fireEvent, within } from '@testing-library/react';

import { hydrateControl } from '../hydrate';
import { renderControl } from '../server';
import { mountFileDropField } from './dom';

it('keeps the picker and drag depth across updates and validates with the latest settings', () => {
  const host = document.createElement('div');
  document.body.append(host);
  const ui = within(host);
  const onPick = vi.fn();
  const field = mountFileDropField(host, { onPick, accept: ['.png'] });
  const input = field.input;
  expect(input).toHaveAccessibleName('Files to upload Browse files…');
  expect(input).toHaveAccessibleDescription('PNG');
  input.focus();
  const file = new File(['report'], 'report.pdf');
  const dataTransfer = { types: ['Files'], files: [file] };
  fireEvent.dragEnter(input, { dataTransfer });
  const next = vi.fn();
  field.update({ onPick: next, accept: ['.pdf'], multiple: false });
  expect(ui.getByText('Release to add files')).toBeInTheDocument();
  expect(input).toHaveFocus();
  expect(input).toHaveAccessibleDescription('PDF');
  expect(input.multiple).toBe(false);
  fireEvent.keyDown(input, { key: 'Escape' });
  expect(ui.getByText('Drop files here')).toBeInTheDocument();
  fireEvent.drop(input, { dataTransfer });
  expect(next).toHaveBeenCalledWith({
    accepted: [file],
    rejected: [],
    summary: 'One file added.'
  });
  expect(ui.getByRole('status')).toHaveTextContent('One file added.');
  fireEvent.dragEnter(input, { dataTransfer });
  field.update({ onPick, disabled: true, announceInternally: false });
  expect(ui.getByText('Drop files here')).toBeInTheDocument();
  expect(ui.queryByRole('status')).toBeNull();
  fireEvent.drop(input, { dataTransfer });
  field.update({ onPick });
  field.destroy();
  field.update({ onPick });
  expect(fireEvent.drop(input, { dataTransfer })).toBe(true);
  fireEvent.change(input, { target: { files: [file] } });
  expect(onPick).not.toHaveBeenCalled();
  expect(host).toBeEmptyDOMElement();
  host.remove();
});

it('moves focus after dismissal and clears local rejections on form reset', async () => {
  const form = document.createElement('form');
  document.body.append(form);
  const ui = within(form);
  const options = { onPick: vi.fn(), accept: ['.pdf'] };
  const field = mountFileDropField(form, options);
  const files = ['first.txt', 'last.txt'].map(name => new File(['test'], name));
  const pick = () => fireEvent.change(field.input, { target: { files } });
  pick();
  const first = ui.getByRole('button', { name: 'Dismiss first.txt' });
  const last = ui.getByRole('button', { name: 'Dismiss last.txt' });
  first.focus();
  first.click();
  expect(last).toHaveFocus();
  last.click();
  expect(field.input).toHaveFocus();
  pick();
  form.addEventListener('reset', event => event.preventDefault(), {
    once: true
  });
  form.reset();
  await Promise.resolve();
  expect(ui.getByRole('list')).toBeInTheDocument();
  form.reset();
  await Promise.resolve();
  expect(ui.queryByRole('list')).toBeNull();
  expect(ui.getByRole('status')).toBeEmptyDOMElement();
  const rejection = { id: 'a', name: 'a.pdf', size: 1, reason: 'Locked' };
  const onDismissRejection = vi.fn();
  field.update({ ...options, rejections: [rejection], onDismissRejection });
  const button = ui.getByRole('button', { name: 'Dismiss a.pdf' });
  button.focus();
  button.click();
  expect(onDismissRejection).toHaveBeenCalledWith('a');
  expect(button).toHaveFocus();
  field.update({ ...options, rejections: [] });
  expect(field.input).toHaveFocus();
  field.destroy();
  form.remove();
});

it('binds refs to the native picker and updates the wrapper style without replacing it', () => {
  const host = document.createElement('div');
  document.body.append(host);
  const onPick = vi.fn();
  const ref = vi.fn();
  const options = { onPick, ref, style: { maxWidth: '448px' } };
  const field = mountFileDropField(host, options);
  expect(ref).toHaveBeenCalledWith(field.input);
  const wrapper = host.firstElementChild;
  expect(wrapper).toHaveClass('kit95-file-drop-field');
  expect(wrapper).toHaveStyle({ 'max-width': '448px' });
  field.update({ ...options, multiple: false });
  expect(ref).toHaveBeenCalledTimes(1);
  const replacement = { current: null };
  field.update({ onPick, ref: replacement });
  expect(ref).toHaveBeenLastCalledWith(null);
  expect(replacement.current).toBe(field.input);
  expect(wrapper).not.toHaveStyle({ 'max-width': '448px' });
  field.destroy();
  expect(replacement.current).toBeNull();
  host.remove();
});

it('retains a new rejection picked between an accepted and a canceled reset', async () => {
  const form = document.body.appendChild(document.createElement('form'));
  const host = document.createElement('div');
  const options = { onPick: vi.fn(), validate: () => 'Locked' };
  const field = mountFileDropField(host, options);
  form.append(host);
  onTestFinished(() => {
    field.destroy();
    form.remove();
  });
  const pick = (name: string) =>
    fireEvent.change(field.input, {
      target: { files: [new File(['test'], name)] }
    });
  pick('first.pdf');
  form.reset();
  pick('second.pdf');
  form.addEventListener('reset', event => event.preventDefault(), {
    once: true
  });
  form.reset();
  await Promise.resolve();
  const ui = within(form);
  expect(ui.queryByText('first.pdf: Locked')).toBeNull();
  expect(ui.getByText('second.pdf: Locked')).toBeVisible();
  expect(ui.getByRole('status')).toHaveTextContent(/rejected/i);
});

it('validates pre-attachment file picks once and retains the original input', async () => {
  const host = document.body.appendChild(document.createElement('div'));
  onTestFinished(() => host.remove());
  const onPick = vi.fn();
  const options = { onPick, accept: ['.pdf'] };
  host.innerHTML = renderControl(document, mountFileDropField, options);
  const input = host.querySelector('input');
  if (!input) throw new Error('Missing file input.');
  const report = new File(['report'], 'report.pdf');
  const notes = new File(['notes'], 'notes.txt');
  fireEvent.change(input, { target: { files: [report, notes] } });
  input.focus();
  const control = hydrateControl(host, mountFileDropField, options);
  expect(onPick).not.toHaveBeenCalled();
  expect(input).toHaveFocus();
  expect(host.querySelector('input')).toBe(input);
  await Promise.resolve();
  expect(onPick).toHaveBeenCalledExactlyOnceWith({
    accepted: [report],
    rejected: [expect.objectContaining({ name: 'notes.txt' })],
    summary: 'One file added. One rejected.'
  });
  const ui = within(host);
  expect(ui.getByRole('status')).toHaveTextContent('One rejected.');
  expect(ui.getByRole('button', { name: 'Dismiss notes.txt' })).toBeVisible();
  control.destroy();
  expect(input).toHaveFocus();
  expect(ui.queryByRole('button')).toBeNull();
  expect(ui.getByRole('status')).toBeEmptyDOMElement();
});

it('does not deliver an early file pick after teardown', async () => {
  const host = document.createElement('div');
  const onPick = vi.fn();
  host.innerHTML = renderControl(document, mountFileDropField, { onPick });
  const input = host.querySelector('input');
  if (!input) throw new Error('Missing file input.');
  fireEvent.change(input, {
    target: { files: [new File(['draft'], 'draft.txt')] }
  });
  hydrateControl(host, mountFileDropField, { onPick }).destroy();
  await Promise.resolve();
  expect(onPick).not.toHaveBeenCalled();
});

it('delivers a pending pick when the app enables the picker again', async () => {
  const host = document.createElement('div');
  const options = { onPick: vi.fn(), label: 'Files' };
  const html = renderControl(document, mountFileDropField, options);
  host.innerHTML = html;
  const input = host.querySelector('input');
  if (!input) throw new Error('Missing file input.');
  fireEvent.change(input, {
    target: { files: [new File(['draft'], 'draft.txt')] }
  });
  const clear = vi.spyOn(input, 'value', 'set');
  const control = hydrateControl(host, mountFileDropField, options);
  control.update({ ...options, disabled: true, label: 'Wait' });
  await Promise.resolve();
  expect(clear).not.toHaveBeenCalled();
  expect(options.onPick).not.toHaveBeenCalled();
  control.update(options);
  await Promise.resolve();
  expect(clear).toHaveBeenCalledWith('');
  expect(options.onPick).toHaveBeenCalledOnce();
  control.destroy();
  expect(host.innerHTML).toBe(html);
});
