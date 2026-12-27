import { createControlElements, setText } from '../common/controlElements';
import {
  getField,
  scrollToActive,
  TOKEN_FIELD_CLASS_NAME,
  type FieldState,
  type TokenFieldOptions
} from './core';

export type { PersonRef, TokenFieldOptions } from './core';

let nextId = 0;

// Keep the input, Remove buttons and highlighted options in place when a
// framework updates unrelated props. Reorder only when the host changes order.
function keyedRows<T>(
  parent: HTMLElement,
  create: () => {
    row: HTMLElement;
    update: (data: T, index: number) => void;
  }
) {
  const rows = new Map<string, ReturnType<typeof create>>();
  return (data: readonly T[], keyOf: (item: T) => string) => {
    const keys = new Set(data.map(keyOf));
    for (const [key, item] of rows) {
      if (!keys.has(key)) {
        item.row.remove();
        rows.delete(key);
      }
    }
    data.forEach((value, index) => {
      const key = keyOf(value);
      const item = rows.get(key) ?? create();
      rows.set(key, item);
      item.update(value, index);
      const before = parent.children.item(index);
      if (before !== item.row) parent.insertBefore(item.row, before);
    });
  };
}

type Field = ReturnType<typeof getField>;

export function mountTokenField(
  element: HTMLElement,
  options: TokenFieldOptions
) {
  const { el, button } = createControlElements(element.ownerDocument);
  const id = `kit95-token-${++nextId}`;
  const root = el('div', TOKEN_FIELD_CLASS_NAME);
  const labels = el('div', 'kit95-token-field__labels');
  const label = el('label');
  const count = el('span');
  const well = el('div', 'kit95-token-field__well');
  const list = el('ul');
  const input = el('input');
  const feedback = el('div', 'kit95-token-field__feedback');
  const message = el('span');
  const retry = button('Retry');
  const listbox = el('div', 'kit95-token-field__listbox');
  const status = el('span');
  well.setAttribute('role', 'presentation');
  input.type = 'text';
  input.autocomplete = 'off';
  input.spellcheck = false;
  input.setAttribute('role', 'combobox');
  input.setAttribute('aria-autocomplete', 'list');
  listbox.setAttribute('role', 'listbox');
  listbox.setAttribute('aria-label', 'Directory suggestions');
  status.setAttribute('role', 'status');
  status.setAttribute('aria-atomic', 'true');
  labels.append(label, count);
  well.append(list, input);
  feedback.append(message, retry);
  root.append(labels, well, feedback, listbox, status);
  element.append(root);

  let current = options;
  let state: FieldState = { open: false };
  let field: Field;
  let composing = false;
  let destroyed = false;

  const tokens = keyedRows<Field['tokens'][number]>(list, () => {
    const row = el('li');
    const plate = el('span', 'kit95-token-field__plate');
    const name = el('bdi');
    const remove = el('button');
    const cross = el('span', '', '×');
    const note = el('span');
    remove.type = 'button';
    cross.setAttribute('aria-hidden', 'true');
    note.setAttribute('role', 'note');
    remove.append(cross);
    plate.append(name, remove);
    row.append(plate, note);
    return {
      row,
      update(token, index) {
        setText(name, token.label);
        remove.setAttribute('aria-label', `Remove ${token.label}`);
        remove.dataset['index'] = String(index);
        note.hidden = !token.reason;
        setText(note, token.reason ?? '');
      }
    };
  });
  const results = keyedRows<Field['results'][number]>(listbox, () => {
    const row = el('div');
    const marker = el('span');
    const name = el('bdi');
    const email = el('bdi');
    const team = el('bdi');
    const badge = el('span', '', 'Already added');
    row.setAttribute('role', 'option');
    marker.setAttribute('aria-hidden', 'true');
    row.append(marker, name, email, team, badge);
    return {
      row,
      update(result, index) {
        row.id = result.id;
        row.dataset['index'] = String(index);
        row.setAttribute('aria-selected', String(result.selected));
        if (result.disabled) row.setAttribute('aria-disabled', 'true');
        else row.removeAttribute('aria-disabled');
        setText(marker, result.selected ? '▸' : '');
        setText(name, result.person.name);
        setText(email, result.person.email);
        setText(team, result.person.team);
        badge.hidden = !result.disabled;
      }
    };
  });

  function setState(next: FieldState) {
    state = next;
    render();
  }

  function render() {
    if (destroyed) return;
    const previous = input.getAttribute('aria-activedescendant');
    field = getField(current, state, setState, id);
    if (state.active && !field.activeId) state = { open: state.open };
    label.htmlFor = input.id = field.inputId;
    setText(label, field.searchLabel);
    setText(count, field.count);
    list.setAttribute('aria-label', field.committedLabel);
    const focused = list.querySelector<HTMLButtonElement>(':focus');
    list.hidden = !field.tokens.length;
    tokens(field.tokens, token => token.id);
    if (focused && !focused.matches(':focus')) {
      const remaining = list.querySelectorAll('button');
      const target = list.contains(focused)
        ? focused
        : (remaining[
            Math.min(Number(focused.dataset['index']), remaining.length - 1)
          ] ?? input);
      target.focus();
    }
    input.placeholder = field.placeholder;
    input.setAttribute('aria-expanded', String(field.visible));
    if (current.busy) input.setAttribute('aria-busy', 'true');
    else input.removeAttribute('aria-busy');
    listbox.id = field.listId;
    listbox.hidden = !field.visible;
    results(field.results, result => result.person.id);
    if (field.visible) input.setAttribute('aria-controls', field.listId);
    else input.removeAttribute('aria-controls');
    if (field.activeId) {
      input.setAttribute('aria-activedescendant', field.activeId);
      if (previous !== field.activeId) scrollToActive(root);
    } else input.removeAttribute('aria-activedescendant');
    if (retry.matches(':focus') && (!current.error || !current.onRetry))
      input.focus();
    feedback.hidden = !field.feedback;
    feedback.toggleAttribute('data-error', Boolean(current.error));
    retry.hidden = !current.error || !current.onRetry;
    setText(message, field.feedback);
    setText(status, field.status);
  }

  function update(next: TokenFieldOptions) {
    if (destroyed) return;
    current = next;
    if (!composing) {
      if (input.value !== current.query) input.value = current.query;
      if (input.defaultValue !== current.query)
        input.defaultValue = current.query;
    }
    render();
  }

  input.onfocus = () => field.open();
  input.onblur = () => field.close();
  input.oninput = () => field.change(input.value);
  input.onkeydown = event => field.keyDown(event, composing, root);
  const start = () => {
    composing = true;
  };
  const end = () => {
    composing = false;
  };
  input.addEventListener('compositionstart', start);
  input.addEventListener('compositionend', end);
  retry.onclick = () => field.retry(root);
  well.onmousedown = event => {
    if (event.target === well) {
      event.preventDefault();
      input.focus();
    }
  };
  listbox.onmousedown = event => event.preventDefault();
  listbox.onclick = event => {
    const option = (event.target as Element).closest<HTMLElement>(
      '[role="option"]'
    );
    if (option) field.commit(Number(option.dataset['index']), root);
  };
  list.onclick = event => {
    const remove = (event.target as Element).closest('button');
    if (remove) field.remove(Number(remove.dataset['index']), root);
  };
  update(options);

  return {
    update,
    destroy() {
      destroyed = true;
      input.removeEventListener('compositionstart', start);
      input.removeEventListener('compositionend', end);
      input.onfocus = input.onblur = input.oninput = input.onkeydown = null;
      retry.onclick =
        well.onmousedown =
        listbox.onmousedown =
        listbox.onclick =
        list.onclick =
          null;
      root.remove();
    }
  };
}
