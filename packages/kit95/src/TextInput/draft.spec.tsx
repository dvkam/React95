import { fireEvent } from '@testing-library/react';
import { renderToString } from 'react-dom/server';

import { captureTextInputDraft, TextInput } from './TextInput';

function setup() {
  const box = document.body.appendChild(document.createElement('main'));
  onTestFinished(() => box.remove());
  box.innerHTML = renderToString(
    <>
      <form id='entry' />
      <TextInput name='notes' form='entry' multiline defaultValue='Notes' />
      <TextInput name='outside' multiline defaultValue='Other' />
    </>
  );
  const form = box.querySelector('form');
  const [field, other] = box.querySelectorAll('textarea');
  if (!form || !field || !other) throw new Error('Missing form controls');
  field.value = 'A draft';
  return { field, other, form };
}

it('restores a backward selection once and leaves the original reset value', () => {
  const { field, form } = setup();
  field.focus();
  field.setSelectionRange(1, 5, 'backward');
  const restore = captureTextInputDraft(field);
  field.value = 'Notes';
  restore();
  expect(field).toHaveFocus();
  expect(field.selectionStart).toBe(1);
  expect(field.selectionEnd).toBe(5);
  expect(field.selectionDirection).toBe('backward');
  expect(new FormData(form).get('notes')).toBe('A draft');
  form.reset();
  restore();
  expect(field.value).toBe('Notes');
});

it('tracks edits and selections while waiting for the layout effect', () => {
  const { field } = setup();
  const restore = captureTextInputDraft(field);
  fireEvent.input(field, { target: { value: 'Later draft' } });
  field.focus();
  field.setSelectionRange(2, 7);
  field.dispatchEvent(new Event('selectionchange'));
  field.value = 'Notes';
  restore();
  expect(field.value).toBe('Later draft');
  expect(field.selectionStart).toBe(2);
  expect(field.selectionEnd).toBe(7);
});

it('treats a cleared field as an edit and leaves another field focused', () => {
  const { field, other } = setup();
  const restore = captureTextInputDraft(field);
  fireEvent.input(field, { target: { value: '' } });
  other.focus();
  field.value = 'Notes';
  restore();
  expect(field.value).toBe('');
  expect(other).toHaveFocus();
});

it('respects accepted and cancelled resets, even with an external form', () => {
  const { field, form } = setup();
  field.remove();
  const reset = captureTextInputDraft(field);
  form.after(field);
  form.reset();
  reset();
  expect(field.value).toBe('Notes');
  field.value = 'Draft';
  const cancel = captureTextInputDraft(field);
  form.addEventListener('reset', event => event.preventDefault());
  form.reset();
  field.value = 'Notes';
  cancel();
  expect(field.value).toBe('Draft');
});

it('keeps post-reset edits made before the reset timer runs', () => {
  const { field, form } = setup();
  const restore = captureTextInputDraft(field);
  form.reset();
  fireEvent.input(field, { target: { value: 'Next' } });
  field.value = 'Notes';
  restore();
  expect(field.value).toBe('Next');
});

it('ignores a newer value, a changed default and a detached field', () => {
  const { field, other } = setup();
  const restore = captureTextInputDraft(field);
  field.value = 'Newer';
  restore();
  expect(field.value).toBe('Newer');
  const update = captureTextInputDraft(field);
  field.defaultValue = 'Revised';
  field.value = 'Revised';
  update();
  expect(field.value).toBe('Revised');
  other.value = 'Edit';
  const detach = captureTextInputDraft(other);
  other.remove();
  other.value = 'Other';
  detach();
  expect(other.value).toBe('Other');
});

it('allows an abandoned hydration to release listeners', () => {
  const { field } = setup();
  const controller = new AbortController();
  const restore = captureTextInputDraft(field, controller.signal);
  controller.abort();
  field.value = 'Notes';
  restore();
  expect(field.value).toBe('Notes');
});

it('accepts a matching server default with normalized line endings', () => {
  const { field, form } = setup();
  field.defaultValue = 'Notes\nRevision';
  const restore = captureTextInputDraft(field);
  field.defaultValue = 'Notes\r\nRevision';
  field.value = field.defaultValue;
  restore();
  expect(field.value).toBe('A draft');
  form.reset();
  expect(field.value).toBe('Notes\nRevision');
});
