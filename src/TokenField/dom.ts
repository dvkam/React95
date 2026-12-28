import {
  createControlElements,
  keyedRows,
  setText
} from '../common/controlElements';
import {
  attribute,
  createRefBinding,
  frame,
  type ElementRef,
  type NativeStyle
} from '../common/elementProps';
import { generatedId } from '../common/generatedId';
import {
  getField,
  isSuggestionKey,
  scrollToActive,
  TOKEN_FIELD_CLASS_NAME,
  type FieldState,
  type TokenFieldOptions as FieldOptions
} from './core';

export type { PersonRef } from './core';

export type TokenFieldOptions = FieldOptions & {
  className?: string;
  style?: NativeStyle;
  inputRef?: ElementRef<HTMLInputElement>;
};

type Field = ReturnType<typeof getField>;

export function mountTokenField(
  element: HTMLElement,
  options: TokenFieldOptions
) {
  const { el, button } = createControlElements(element.ownerDocument);
  const id = generatedId('token');
  const root = el('div');
  const bind = createRefBinding<HTMLInputElement>();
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
  well.role = 'presentation';
  input.type = 'text';
  input.autocomplete = 'off';
  input.spellcheck = false;
  input.role = 'combobox';
  attribute(input, 'aria-autocomplete', 'list');
  listbox.role = 'listbox';
  attribute(listbox, 'aria-label', 'Directory suggestions');
  status.role = 'status';
  status.ariaAtomic = 'true';
  labels.append(label, count);
  well.append(list, input);
  feedback.append(message, retry);
  root.append(labels, well, feedback, listbox, status);
  element.append(root);

  let current = options;
  let state: FieldState = { open: false };
  let field: Field;
  let composing = false;
  // The controller supplies the signal option to every listener.
  const Controller =
    element.ownerDocument.defaultView?.AbortController ?? AbortController;
  const events = new Controller();
  let mountedRoot: HTMLElement | null = root;
  const readRoot = () => mountedRoot;

  const tokens = keyedRows<Field['tokens'][number]>(
    list,
    token => token.id,
    id => {
      const row = el('li');
      let hidden: HTMLInputElement | undefined;
      const plate = el('span', 'kit95-token-field__plate');
      const name = el('bdi');
      const remove = el('button');
      const cross = el('span', '', '×');
      const note = el('span');
      remove.type = 'button';
      cross.ariaHidden = 'true';
      note.role = 'note';
      remove.append(cross);
      plate.append(name, remove);
      row.append(plate, note);
      return {
        row,
        update(token, index) {
          if (current.name) {
            if (!hidden) {
              hidden = el('input');
              hidden.type = 'hidden';
              hidden.value = id;
              row.append(hidden);
            }
            attribute(hidden, 'name', current.name);
          } else if (hidden) {
            hidden.remove();
            hidden = undefined;
          }
          setText(name, token.label);
          attribute(remove, 'aria-label', `Remove ${token.label}`);
          attribute(remove, 'data-index', index);
          note.toggleAttribute('hidden', !token.reason);
          setText(note, token.reason ?? '');
        }
      };
    }
  );
  const results = keyedRows<Field['results'][number]>(
    listbox,
    result => result.person.id,
    () => {
      const row = el('div');
      const marker = el('span');
      const name = el('bdi');
      const email = el('bdi');
      const team = el('bdi');
      const badge = el('span', '', 'Already added');
      row.role = 'option';
      row.tabIndex = -1;
      marker.ariaHidden = 'true';
      row.append(marker, name, email, team, badge);
      return {
        row,
        update(result, index) {
          attribute(row, 'id', result.id);
          attribute(row, 'data-index', index);
          attribute(row, 'aria-selected', result.selected);
          attribute(row, 'aria-disabled', result.disabled || undefined);
          setText(marker, result.selected ? '▸' : '');
          setText(name, result.person.name);
          setText(email, result.person.email);
          setText(team, result.person.team);
          badge.toggleAttribute('hidden', !result.disabled);
        }
      };
    }
  );

  function setState(next: FieldState) {
    state = next;
    render();
  }

  function render() {
    if (!mountedRoot) return;
    const previous = input.getAttribute('aria-activedescendant');
    field = getField(current, state, setState, id);
    if (state.active && !field.activeId) state = { open: state.open };
    attribute(input, 'id', field.inputId);
    attribute(label, 'for', field.inputId);
    attribute(listbox, 'id', field.listId);
    setText(label, field.searchLabel);
    setText(count, field.count);
    attribute(list, 'aria-label', field.committedLabel);
    const focused = list.querySelector<HTMLButtonElement>(':focus');
    list.toggleAttribute('hidden', !field.tokens.length);
    tokens(field.tokens);
    if (focused && !focused.matches(':focus')) {
      const remaining = list.querySelectorAll('button');
      const target = list.contains(focused)
        ? focused
        : (remaining[
            Math.min(Number(focused.dataset['index']), remaining.length - 1)
          ] ?? input);
      target.focus();
    }
    attribute(input, 'placeholder', field.placeholder);
    attribute(input, 'aria-expanded', field.visible);
    attribute(input, 'aria-busy', current.busy || undefined);
    listbox.toggleAttribute('hidden', !field.visible);
    results(field.results);
    attribute(input, 'aria-controls', field.visible ? field.listId : undefined);
    attribute(input, 'aria-activedescendant', field.activeId);
    if (field.activeId && previous !== field.activeId) scrollToActive(root);
    if (retry.matches(':focus') && (!current.error || !current.onRetry))
      input.focus();
    feedback.toggleAttribute('hidden', !field.feedback);
    feedback.toggleAttribute('data-error', Boolean(current.error));
    retry.toggleAttribute('hidden', !current.error || !current.onRetry);
    setText(message, field.feedback);
    setText(status, field.status);
  }

  function update(next: TokenFieldOptions) {
    if (!mountedRoot) return;
    current = next;
    frame(root, TOKEN_FIELD_CLASS_NAME, next);
    if (!composing) {
      if (input.value !== current.query) input.value = current.query;
      if (input.defaultValue !== current.query)
        input.defaultValue = current.query;
    }
    render();
    if (readRoot()) bind(current.inputRef, input);
  }

  input.addEventListener('focus', () => field.open(), events);
  input.addEventListener('blur', () => field.close(), events);
  // A declined query produces no framework update. Let a queued render
  // accept the edit first. Leave unfinished composition text alone.
  function reconcile() {
    if (mountedRoot && !composing && input.value !== current.query)
      input.value = current.query;
  }
  input.addEventListener(
    'input',
    () => {
      field.change(input.value, readRoot);
      if (!composing && input.value !== current.query)
        queueMicrotask(reconcile);
    },
    events
  );
  input.addEventListener(
    'keydown',
    event => field.keyDown(event, composing, readRoot),
    events
  );
  input.addEventListener(
    'compositionstart',
    () => {
      composing = true;
    },
    events
  );
  input.addEventListener(
    'compositionend',
    () => {
      composing = false;
      // Firefox runs microtasks between compositionend and the final input.
      // Let that input reach the parent before restoring a declined edit.
      if (input.value !== current.query) setTimeout(reconcile, 0);
    },
    events
  );
  retry.addEventListener('click', () => field.retry(readRoot), events);
  well.addEventListener(
    'mousedown',
    event => {
      if (event.target === well) {
        event.preventDefault();
        input.focus();
      }
    },
    events
  );
  listbox.addEventListener(
    'mousedown',
    event => event.preventDefault(),
    events
  );
  function commit(event: Event) {
    const option = (event.target as Element).closest<HTMLElement>(
      '[role="option"]'
    );
    if (option) field.commit(Number(option.dataset['index']), readRoot);
  }
  listbox.addEventListener('click', commit, events);
  listbox.addEventListener(
    'keydown',
    event => {
      if (isSuggestionKey(event, composing)) {
        event.preventDefault();
        commit(event);
      }
    },
    events
  );
  list.addEventListener(
    'click',
    event => {
      const remove = (event.target as Element).closest('button');
      if (remove) field.remove(Number(remove.dataset['index']), readRoot);
    },
    events
  );
  update(options);

  return {
    update,
    destroy() {
      mountedRoot = null;
      events.abort();
      bind();
      root.remove();
    }
  };
}
