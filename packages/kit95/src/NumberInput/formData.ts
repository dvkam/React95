// The formdata event fires after the browser has collected the values.
// Check every same-name entry before changing one. A submitter, a custom
// element or an earlier listener can add entries that form.elements omits.
function findEntry(
  input: HTMLInputElement,
  previousValue: string,
  values: FormDataEntryValue[]
) {
  const { form, name } = input;
  if (!form) return -1;

  let index = 0;
  let match = -1;
  for (const field of form.elements) {
    if (
      field.getAttribute('name') !== name ||
      field.matches(':disabled') ||
      field.closest('datalist')
    )
      continue;
    if (field === input) {
      match = index;
      if (values[index++] !== previousValue) return -1;
    } else if (field instanceof HTMLSelectElement) {
      for (const option of field.selectedOptions) {
        if (option.disabled || option.closest('optgroup')?.disabled) continue;
        if (values[index++] !== option.value) return -1;
      }
    } else if (field instanceof HTMLTextAreaElement) {
      if (values[index++] !== field.value) return -1;
    } else if (field instanceof HTMLInputElement) {
      const { type } = field;
      if (
        type === 'submit' ||
        type === 'reset' ||
        type === 'button' ||
        type === 'image'
      )
        continue;
      if ((type === 'checkbox' || type === 'radio') && !field.checked) continue;
      if (type === 'file') {
        const length = Math.max(1, field.files?.length ?? 0);
        for (let i = 0; i < length; i++) {
          if (!(values[index++] instanceof File)) return -1;
        }
      } else if (values[index++] !== field.value) return -1;
    }
  }
  return index === values.length ? match : -1;
}

export function reconcileNumberInputEntry(
  formData: FormData,
  input: HTMLInputElement,
  previousValue: string
): void {
  const { name, value } = input;
  if (!name || value === previousValue || input.matches(':disabled')) return;
  const values = formData.getAll(name);
  const match = findEntry(input, previousValue, values);
  if (match < 0) return;
  if (values.length === 1) {
    formData.set(name, value);
    return;
  }

  // set() removes duplicates. Rebuild in the original order so other
  // fields, including files between repeated names, keep their positions.
  const entries = Array.from(formData);
  for (const key of new Set(formData.keys())) formData.delete(key);
  let index = 0;
  for (const [key, entry] of entries) {
    formData.append(key, key === name && index++ === match ? value : entry);
  }
}
