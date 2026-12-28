import type { MountedControl } from './adapters/control';
import { createControlElements, setText } from './controlElements';
import { createRefBinding, type ElementRef } from './elementProps';
import { attribute, clearHandlers, frame } from './native';
import { fieldAttributes, type FieldOptions } from './nativeField';

export type ChoiceOptions = FieldOptions & {
  checked?: boolean;
  defaultChecked?: boolean;
  label?: string | number;
  ref?: ElementRef<HTMLInputElement>;
  onChange?: (checked: boolean, event: Event) => void;
};

type Options = ChoiceOptions & {
  value?: string | number | boolean;
  indeterminate?: boolean;
};

// The browser clears the old radio before firing change on the new one.
// A rejected choice must restore the controlled sibling, including for FormData.
const selectedRadios = new WeakSet<HTMLInputElement>();

function restoreRadioGroup(input: HTMLInputElement) {
  const tree = input.getRootNode() as ParentNode;
  for (const other of tree.querySelectorAll<HTMLInputElement>(
    'input[type=radio]'
  )) {
    if (
      selectedRadios.has(other) &&
      other.name === input.name &&
      other.form === input.form
    ) {
      other.checked = true;
      return;
    }
  }
}

export function mountChoice(
  host: HTMLElement,
  options: Options,
  type: 'checkbox' | 'radio'
): MountedControl<Options> {
  const { el } = createControlElements(host.ownerDocument);
  const radio = type === 'radio';
  const bindRef = createRefBinding<HTMLInputElement>();
  const base = 'kit95-' + type;
  const prefix = radio ? 'kit95-switch' : base;
  const root = el('label');
  const input = el('input', prefix + '__input');
  input.type = type;
  const box = el('span', base + '__box');
  box.setAttribute('role', 'presentation');
  const icon = el('span');
  const label = el('span', prefix + '__label');
  root.append(input, box);
  host.append(root);
  let current = options;
  let form: HTMLFormElement | null = null;
  let destroyed = false;

  function sync() {
    if (destroyed) return;
    if (current.checked !== undefined) input.checked = current.checked;
    const mixed = !radio && Boolean(current.indeterminate);
    input.indeterminate = mixed;
    // The :checked selector tracks the native group for uncontrolled radios.
    if (!mixed && !(radio ? current.checked : input.checked)) {
      icon.remove();
      return;
    }
    icon.className =
      base + (mixed ? '__indeterminate' : radio ? '__mark' : '__checkmark');
    icon.dataset['testid'] = mixed ? 'indeterminateIcon' : 'checkmarkIcon';
    if (!icon.parentNode) box.append(icon);
  }

  function reset(event: Event) {
    const restore = () => {
      if (!event.defaultPrevented && input.form === event.target) sync();
    };
    // A native reset click can flush microtasks before the default action.
    queueMicrotask(() => {
      if (event.eventPhase) setTimeout(restore, 0);
      else restore();
    });
  }

  function update(next: Options) {
    if (destroyed) return;
    current = next;
    frame(root, radio ? 'kit95-switch kit95-radio' : base, next);
    attribute(root, 'data-variant', next.variant ?? 'default');
    root.toggleAttribute('data-disabled', Boolean(next.disabled));
    fieldAttributes(input, next);
    attribute(input, 'value', next.value);
    if (radio) {
      if (next.checked) selectedRadios.add(input);
      else selectedRadios.delete(input);
    } else {
      root.toggleAttribute('data-indeterminate', Boolean(next.indeterminate));
      attribute(input, 'data-indeterminate', Boolean(next.indeterminate));
      if (next.indeterminate) attribute(input, 'aria-checked', 'mixed');
    }
    const initial = next.checked ?? Boolean(next.defaultChecked);
    if (input.defaultChecked !== initial) input.defaultChecked = initial;
    if (next.label === undefined || next.label === '') label.remove();
    else {
      setText(label, String(next.label));
      if (!label.parentNode) root.append(label);
    }
    if (input.form !== form) {
      form?.removeEventListener('reset', reset);
      form = input.form;
      form?.addEventListener('reset', reset);
    }
    input.onclick = event => {
      if (input.readOnly) event.preventDefault();
      if (!input.matches(':disabled')) current.onClick?.(event);
    };
    sync();
    bindRef(next.ref, input);
  }

  input.onchange = event => {
    if (input.matches(':disabled') || input.readOnly) return;
    if (current.indeterminate) input.indeterminate = true;
    current.onChange?.(input.checked, event);
    sync();
    if (!destroyed && radio && current.checked === false && input.name)
      restoreRadioGroup(input);
  };
  update(options);
  return {
    update,
    destroy() {
      destroyed = true;
      form?.removeEventListener('reset', reset);
      if (radio) selectedRadios.delete(input);
      clearHandlers(input);
      input.onchange = null;
      bindRef();
      root.remove();
    }
  };
}
