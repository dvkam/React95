import { createControlElements, setText } from '../common/controlElements';
import { createRefBinding, type ElementRef } from '../common/elementRef';
import { frame, type NativeStyle } from '../common/native';
import {
  attachFileDropField,
  getFileHint,
  type FilePickResult,
  type FileRejection,
  type FileValidationOptions
} from './core';

export type {
  FilePickResult,
  FileRejection,
  FileValidationOptions
} from './core';

export type FileDropFieldOptions = FileValidationOptions & {
  className?: string;
  style?: NativeStyle;
  ref?: ElementRef<HTMLInputElement>;
  label?: string;
  hint?: string;
  disabled?: boolean;
  onPick: (result: FilePickResult) => void;
  rejections?: readonly FileRejection[];
  onDismissRejection?: (id: string) => void;
  announceInternally?: boolean;
};

let nextId = 0;

export function mountFileDropField(
  host: HTMLElement,
  options: FileDropFieldOptions
) {
  const { el } = createControlElements(host.ownerDocument);
  const id = 'kit95-file-drop-' + ++nextId;
  const bindRef = createRefBinding<HTMLInputElement>();
  const root = el('div');
  const label = el('label');
  label.id = id + '-label';
  label.htmlFor = id;
  const well = el('div', 'kit95-file-drop-field__well');
  const inner = el('div', 'kit95-file-drop-field__inner');
  const copy = el('div', 'kit95-file-drop-field__copy');
  const prompt = el('strong', '', 'Drop files here');
  const hint = el('span');
  hint.id = id + '-hint';
  const picker = el('div', 'kit95-file-drop-field__picker');
  const input = el('input');
  input.id = id;
  input.type = 'file';
  const browse = el('span', '', 'Browse files…');
  browse.id = id + '-browse';
  browse.setAttribute('aria-hidden', 'true');
  input.setAttribute('aria-labelledby', label.id + ' ' + browse.id);
  input.setAttribute('aria-describedby', hint.id);
  copy.append(prompt, hint);
  picker.append(input, browse);
  inner.append(copy, picker);
  well.append(inner);
  root.append(label, well);
  const list = el('ul');
  list.setAttribute('aria-label', 'Rejected files');
  const status = el('div');
  status.role = 'status';
  status.setAttribute('aria-atomic', 'true');

  let current = options;
  let errors: FileRejection[] = [];
  let destroyed = false;
  let form: HTMLFormElement | null = null;
  let detach: (() => void) | undefined;

  function createRow(id: string) {
    const row = el('li');
    const reason = el('bdi');
    const dismiss = el('button', '', 'Dismiss');
    dismiss.type = 'button';
    dismiss.onclick = () => {
      if (!current.rejections) {
        errors = errors.filter(error => error.id !== id);
        renderErrors();
      }
      current.onDismissRejection?.(id);
    };
    row.append(reason, dismiss);
    return { row, reason, dismiss };
  }
  const rows = new Map<string, ReturnType<typeof createRow>>();

  function renderErrors() {
    const items = current.rejections ?? errors;
    const active = list.querySelector<HTMLButtonElement>('button:focus');
    const index = active
      ? Array.from(list.querySelectorAll('button')).indexOf(active)
      : -1;
    const retained = new Set(items.map(item => item.id));
    for (const [id, record] of rows) {
      if (retained.has(id)) continue;
      record.dismiss.onclick = null;
      record.row.remove();
      rows.delete(id);
    }
    items.forEach((error, position) => {
      const record = rows.get(error.id) ?? createRow(error.id);
      rows.set(error.id, record);
      setText(record.reason, error.reason);
      record.dismiss.setAttribute('aria-label', 'Dismiss ' + error.name);
      const before = list.children.item(position);
      if (before !== record.row) list.insertBefore(record.row, before);
    });
    if (items.length && !list.parentNode) well.after(list);
    if (!items.length) list.remove();
    if (active && !active.matches(':focus')) {
      const replacement = list.children.item(index) ?? list.lastElementChild;
      (list.contains(active)
        ? active
        : (replacement?.querySelector('button') ?? input)
      ).focus();
    }
  }

  function picked(result: FilePickResult) {
    if (!current.rejections && result.rejected.length) {
      errors.push(...result.rejected);
      renderErrors();
    }
    if (current.announceInternally !== false)
      status.replaceChildren(result.summary);
    current.onPick(result);
  }

  function reset(event: Event) {
    const restore = () => {
      if (destroyed || event.defaultPrevented) return;
      errors = [];
      status.replaceChildren();
      renderErrors();
    };
    // A native click can flush microtasks before later listeners cancel reset.
    queueMicrotask(() => {
      if (event.eventPhase) setTimeout(restore, 0);
      else restore();
    });
  }

  function renderOptions(next: FileDropFieldOptions) {
    if (destroyed) return;
    current = next;
    frame(root, 'kit95-file-drop-field', next);
    setText(label, next.label ?? 'Files to upload');
    setText(hint, next.hint ?? getFileHint(next));
    if (next.accept) input.accept = next.accept.join(',');
    else input.removeAttribute('accept');
    input.multiple = next.multiple ?? true;
    const disabled = Boolean(next.disabled);
    if (!detach || input.disabled !== disabled) {
      detach?.();
      input.disabled = disabled;
      detach = attachFileDropField(well, input, () => ({
        ...current,
        onPick: picked,
        onDragChange(over) {
          setText(prompt, over ? 'Release to add files' : 'Drop files here');
        }
      }));
    }
    if (input.form !== form) {
      form?.removeEventListener('reset', reset);
      form = input.form;
      form?.addEventListener('reset', reset);
    }
    renderErrors();
    if (next.announceInternally === false) {
      status.remove();
      status.replaceChildren();
    } else if (!status.parentNode) root.append(status);
  }

  function update(next: FileDropFieldOptions) {
    renderOptions(next);
    if (!destroyed && current === next) bindRef(next.ref, input);
  }

  host.append(root);
  update(options);
  return {
    input,
    update,
    destroy() {
      if (destroyed) return;
      destroyed = true;
      bindRef();
      detach?.();
      form?.removeEventListener('reset', reset);
      for (const { dismiss } of rows.values()) dismiss.onclick = null;
      rows.clear();
      root.remove();
    }
  };
}
