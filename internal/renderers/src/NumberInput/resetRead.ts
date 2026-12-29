import { reconcileNumberInputEntry } from './formData';

// A native reset writes the default value after the reset listeners return.
// A submission or FormData read can happen before the reset timer runs.
export function observeNumberInputResetReads(
  input: HTMLInputElement,
  getResetValue: () => string | undefined
): () => void {
  const form = input.form;
  const restore = (event: Event) => {
    if (event.target !== form) return;
    const previousValue = input.value;
    const value = getResetValue();
    if (value === undefined || previousValue === value) return;
    if (input.value !== value) {
      const target = input;
      target.value = value;
    }
    if ('formData' in event) {
      reconcileNumberInputEntry(
        (event as FormDataEvent).formData,
        input,
        previousValue
      );
    }
  };

  form?.addEventListener('submit', restore, true);
  form?.addEventListener('formdata', restore, true);
  return () => {
    form?.removeEventListener('submit', restore, true);
    form?.removeEventListener('formdata', restore, true);
  };
}
