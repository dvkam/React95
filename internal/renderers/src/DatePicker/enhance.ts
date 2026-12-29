import { createControlElements } from '../common/controlElements';
import { isComposing } from '../common/isComposing';
import { observeReset } from '../common/observeReset';
import { mountDatePickerWithNativeMonth } from './nativeMonth';

const active = new WeakSet<HTMLInputElement>();

/** Add an optional calendar without replacing the input that owns the form value. */
export function enhanceDatePicker(root: HTMLElement) {
  const input = root.querySelector<HTMLInputElement>(
    ':scope > label > span > input[type=date]'
  );
  if (!input || !root.matches('.kit95-date-field'))
    throw new TypeError('Expected a server date field.');
  if (active.has(input)) throw new Error('Date field is already active.');
  active.add(input);
  const doc = root.ownerDocument;
  const { el, button } = createControlElements(doc);
  const trigger = button('Calendar…');
  trigger.setAttribute('aria-haspopup', 'dialog');
  const dialog = el('dialog', 'kit95-date-dialog');
  dialog.setAttribute('aria-label', input.labels?.[0]?.textContent || 'Date');
  const error = el('div');
  error.role = 'alert';
  let picker: ReturnType<typeof mountDatePickerWithNativeMonth> | undefined;
  const close = () => {
    if (dialog.open) dialog.close();
    picker?.destroy();
    picker = undefined;
    error.remove();
    error.textContent = '';
  };
  const sync = () => {
    trigger.disabled = input.disabled || input.readOnly;
    if (trigger.disabled) close();
  };
  const observer = new MutationObserver(sync);
  observer.observe(input, {
    attributes: true,
    attributeFilter: ['disabled', 'readonly']
  });
  const reset = observeReset(input, close);
  const accept = (value: string) => {
    if (input.matches(':disabled') || input.readOnly) {
      close();
      return;
    }
    // Validate the draft without overwriting an earlier edit on rejection.
    const draft = input.cloneNode() as HTMLInputElement;
    draft.value = value;
    if (!draft.validity.valid) {
      error.textContent = draft.validationMessage;
      return;
    }
    const changed = input.value !== value;
    input.value = value;
    close();
    if (changed) {
      const EventType = doc.defaultView?.Event ?? Event;
      input.dispatchEvent(
        new EventType('input', { bubbles: true, composed: true })
      );
      input.dispatchEvent(new EventType('change', { bubbles: true }));
    }
  };
  dialog.onkeydown = event => {
    // Typing a year must not submit the form behind the dialog.
    if (
      event.key === 'Enter' &&
      !isComposing(event) &&
      (event.target as Element).matches('input[type=number]')
    )
      event.preventDefault();
  };
  trigger.onclick = () => {
    reset.flush();
    if (input.matches(':disabled') || input.readOnly || dialog.open) return;
    close();
    picker = mountDatePickerWithNativeMonth(dialog, {
      ...(input.value && { date: input.value }),
      onCancel: close,
      onAccept: accept
    });
    dialog.append(error);
    trigger.focus();
    dialog.showModal();
    dialog.querySelector<HTMLElement>('[data-day][tabindex="0"]')?.focus();
  };
  dialog.onclose = () => {
    if (!dialog.open) close();
  };
  root.append(trigger, dialog);
  sync();
  return {
    destroy() {
      if (!trigger.onclick) return;
      trigger.onclick = null;
      dialog.onclose = dialog.onkeydown = null;
      observer.disconnect();
      reset.destroy();
      close();
      trigger.remove();
      dialog.remove();
      active.delete(input);
    }
  };
}
