// Disabled fieldsets exempt controls inside their first legend. If another
// legend comes first, the browser updates :disabled on the submitted input.
export function observeSelectFieldsets(
  input: HTMLInputElement,
  refresh: () => void
) {
  function attach() {
    let group = input.closest('fieldset');
    if (!group) return;
    const observer = new MutationObserver(refresh);
    const childList = Boolean(input.closest('legend'));
    while (group) {
      observer.observe(group, { attributeFilter: ['disabled'], childList });
      group = group.parentElement?.closest('fieldset') ?? null;
    }
    return () => observer.disconnect();
  }
  if (input.isConnected) return attach();

  // A framework can mount into a detached host just before inserting it.
  let disposed = false;
  let disconnect: (() => void) | undefined;
  queueMicrotask(() => {
    if (disposed) return;
    disconnect = attach();
    refresh();
  });
  return () => {
    disposed = true;
    disconnect?.();
  };
}
