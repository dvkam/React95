import { createControlElements } from '../common/controlElements';
import { isComposing } from '../common/isComposing';
import type { FilterBarAddConfig } from './model';

// Opened only by the disclosure. Native labels and non-submit buttons let the
// editor live inside a host form without adding fields to its submission.
export function openEditor(panel: HTMLElement, close: () => void) {
  const { el, button } = createControlElements(panel.ownerDocument);
  const fields = el('div', 'kit95-filter-bar__fields');
  function select(name: string) {
    const label = el('label', '', name);
    const input = el('select');
    label.append(input);
    fields.append(label);
    return input;
  }
  const field = select('Field');
  const operator = select('Operator');
  const value = select('Value');
  const actions = el('div', 'kit95-filter-bar__actions');
  const apply = button('Apply');
  apply.dataset['primary'] = '';
  const cancel = button('Cancel');
  actions.append(apply, cancel);
  panel.append(fields, actions);

  function choices(
    input: HTMLSelectElement,
    items: FilterBarAddConfig['fields'],
    reset = false
  ) {
    const previous = input.value;
    if (
      input.length !== items.length ||
      items.some(
        (item, index) =>
          input.options[index]?.value !== item.value ||
          input.options[index].textContent !== item.label
      )
    ) {
      input.replaceChildren(
        ...items.map(item => {
          const option = el('option', '', item.label);
          option.value = item.value;
          option.selected = !reset && item.value === previous;
          return option;
        })
      );
    } else if (reset) {
      const first = input.options[0];
      if (first) first.selected = true;
    }
  }

  const form = field.form;
  let resetValues: (() => void) | undefined;
  function reset(event: Event) {
    // Native selects reset after the event, without firing change.
    queueMicrotask(() => {
      if (!event.defaultPrevented) resetValues?.();
    });
  }
  form?.addEventListener('reset', reset);

  function update(config: FilterBarAddConfig) {
    const previous = field.value;
    choices(field, config.fields);
    choices(operator, config.operators);
    function refresh(reset: boolean) {
      choices(
        value,
        field.value ? config.getValueOptions(field.value) : [],
        reset
      );
      apply.disabled = !field.value || !operator.value || !value.value;
    }
    refresh(previous !== field.value);
    resetValues = () => refresh(true);
    field.onchange = resetValues;
    operator.onchange = value.onchange = () => refresh(false);
    apply.onclick = () => {
      const draft = {
        field: field.value,
        operator: operator.value,
        value: value.value
      };
      close();
      config.onApply(draft);
    };
  }
  cancel.onclick = close;
  fields.onkeydown = actions.onkeydown = (event: KeyboardEvent) => {
    if (event.key !== 'Escape' || event.defaultPrevented || isComposing(event))
      return;
    event.preventDefault();
    event.stopPropagation();
    close();
  };

  return {
    update,
    focus: () => field.focus(),
    destroy() {
      form?.removeEventListener('reset', reset);
      resetValues = undefined;
      field.onchange = operator.onchange = value.onchange = null;
      apply.onclick = cancel.onclick = null;
      fields.onkeydown = actions.onkeydown = null;
      fields.remove();
      actions.remove();
    }
  };
}
