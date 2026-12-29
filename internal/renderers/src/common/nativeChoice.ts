import type { MountedControl } from './adapters/control';
import { createControlElements, setText } from './controlElements';
import {
  createRefBinding,
  sharedElements,
  type ElementRef
} from './elementProps';
import { claimControl, nativeDefaults } from './hydration';
import { activeControls, attribute, clearHandlers, frame } from './native';
import {
  fieldAttributes,
  matchesField,
  type FieldOptions
} from './nativeField';
import { resetListener, resetRoot } from './observeReset';

export type ChoiceOptions = FieldOptions & {
  checked?: boolean;
  defaultChecked?: boolean;
  label?: string | number;
  ref?: ElementRef<HTMLInputElement>;
  onInput?: (checked: boolean, event: Event) => void;
  onChange?: (checked: boolean, event: Event) => void;
};

type Options = ChoiceOptions & {
  value?: string | number | boolean;
  indeterminate?: boolean;
};

// The browser clears the old radio before firing change on the new one.
// A rejected choice must restore the controlled sibling, including for FormData.
// A form can span independently bundled controls.
const selectedRadios = /* @__PURE__ */ sharedElements('kit95.selectedRadio');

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
  const claimed = claimControl(host, options, 'label', base, candidate => {
    const input = candidate.firstElementChild;
    const box = input?.nextElementSibling;
    const label = box?.nextElementSibling;
    return Boolean(
      input?.matches('input.' + prefix + '__input') &&
      input.getAttribute('type') === type &&
      matchesField(input, options) &&
      (options.value === undefined ||
        input.getAttribute('value') === String(options.value)) &&
      box?.matches('span.' + base + '__box') &&
      (!label ||
        (label.matches('span.' + prefix + '__label') &&
          !label.nextElementSibling))
    );
  });
  const root = claimed?.root ?? el('label');
  activeControls.add(root);
  const input =
    claimed?.root.querySelector('input') ?? el('input', prefix + '__input');
  const box =
    claimed?.root.querySelector<HTMLSpanElement>('.' + base + '__box') ??
    el('span', base + '__box');
  const icon = box.querySelector('span') ?? el('span');
  const label =
    claimed?.root.querySelector<HTMLSpanElement>('.' + prefix + '__label') ??
    el('span', prefix + '__label');
  const defaults = claimed && {
    ...claimed.appearance,
    ...nativeDefaults(input)
  };
  const originalValue = input.getAttribute('value') ?? undefined;
  const defaultChecked = input.defaultChecked;
  const indeterminate = input.indeterminate;
  const initialLabel = label.textContent;
  if (claimed) {
    for (const node of [input, box, icon, label]) claimed.track(node);
  } else {
    input.type = type;
    root.append(input, box);
    host.append(root);
  }
  box.setAttribute('role', 'presentation');
  let current = options;
  let resetTarget: Node | null = null;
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

  const reset = resetListener(input, sync);

  function update(snapshot: Options) {
    if (destroyed) return;
    const next = defaults ? { ...defaults, ...snapshot } : snapshot;
    current = next;
    frame(root, radio ? 'kit95-switch kit95-radio' : base, next);
    attribute(root, 'data-variant', next.variant ?? 'default');
    root.toggleAttribute('data-disabled', Boolean(next.disabled));
    fieldAttributes(input, next);
    attribute(input, 'value', next.value ?? originalValue);
    if (radio) {
      if (next.checked) selectedRadios.add(input);
      else selectedRadios.delete(input);
    } else {
      root.toggleAttribute('data-indeterminate', Boolean(next.indeterminate));
      attribute(input, 'data-indeterminate', Boolean(next.indeterminate));
      if (next.indeterminate) attribute(input, 'aria-checked', 'mixed');
    }
    const initial = next.checked ?? next.defaultChecked ?? defaultChecked;
    if (input.defaultChecked !== initial) input.defaultChecked = initial;
    const text = next.label ?? initialLabel;
    if (text === '') label.remove();
    else {
      setText(label, String(text));
      if (!label.parentNode) root.append(label);
    }
    // Connected choices without a form attribute can listen on the form itself.
    const tree =
      input.isConnected && !next.form ? input.form : resetRoot(input);
    if (tree !== resetTarget) {
      resetTarget?.removeEventListener('reset', reset, true);
      resetTarget = tree;
      tree?.addEventListener('reset', reset, true);
    }
    input.onclick = event => {
      const disabled = input.matches(':disabled');
      if (disabled || input.readOnly) event.preventDefault();
      if (!disabled) current.onClick?.(event);
    };
    sync();
    bindRef(next.ref, input);
  }

  input.oninput = event => {
    if (input.matches(':disabled') || input.readOnly) return;
    if (current.indeterminate) input.indeterminate = true;
    current.onInput?.(input.checked, event);
  };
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
      if (destroyed) return;
      destroyed = true;
      resetTarget?.removeEventListener('reset', reset, true);
      if (radio) selectedRadios.delete(input);
      clearHandlers(input);
      input.oninput = input.onchange = null;
      bindRef();
      activeControls.delete(root);
      if (claimed) {
        const checked = input.checked;
        claimed.release(root);
        input.indeterminate = indeterminate;
        if (input.checked !== checked) input.checked = checked;
      } else root.remove();
    }
  };
}
