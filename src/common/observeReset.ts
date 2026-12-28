// A second reset or a user edit can arrive before the first timer runs.
export function observeReset(
  input: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement,
  restore: () => void,
  timing?: 'microtask'
) {
  let pending: Event | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  function flush() {
    if (pending?.eventPhase !== Event.NONE) return;
    const event = pending;
    pending = undefined;
    if (!event.defaultPrevented) restore();
  }
  function reset(event: Event) {
    if (input.form !== event.target) return;
    flush();
    pending = event;
    clearTimeout(timer);
    // Scripted file resets should settle before the next task. A native
    // click can run microtasks before later listeners cancel the reset.
    if (timing === 'microtask') queueMicrotask(flush);
    timer = setTimeout(flush, 0);
  }
  const tree = input.getRootNode();
  tree.addEventListener('reset', reset, true);
  return {
    flush,
    destroy() {
      tree.removeEventListener('reset', reset, true);
      clearTimeout(timer);
      pending = undefined;
    }
  };
}

// A color's reset value can differ from its HTML attribute. Read the
// browser-normalized value. If a blocked edit arrived before the timer,
// restore the default first so that edit cannot become the locked value.
export function observeColorReset(
  input: HTMLInputElement,
  restore: (color: string) => void
) {
  return observeReset(input, () => {
    const field = input;
    if (field.readOnly || field.matches(':disabled'))
      field.value = field.defaultValue;
    restore(field.value);
  });
}
