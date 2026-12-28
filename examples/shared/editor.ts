export const documents = ['Cover', 'Map', 'Ticket'].map(name => {
  const id = name.toLowerCase();
  return {
    id,
    name,
    title: 'title-' + id,
    notes: 'notes-' + id,
    tab: 'tab-' + id,
    panel: 'panel-' + id
  };
});

// The framework owns each field. Kit95 handles keyboard navigation and history.
export function connectEditor(
  form: HTMLFormElement,
  enhanceTabs: (
    root: HTMLElement,
    options?: { initialPanelId?: string | undefined }
  ) => { destroy(): void },
  reverse: () => void,
  afterRender: (commit: () => void) => void
) {
  const command = form.querySelector<HTMLElement>('[data-order]');
  const button = command?.querySelector('button');
  if (!command || !button) throw new Error('Missing order button.');
  let tabs = enhanceTabs(form);
  const controller = new AbortController();
  const { signal } = controller;

  const doc = form.ownerDocument;
  function rememberFocus() {
    const field = doc.activeElement;
    return () => {
      if (
        field instanceof HTMLElement &&
        form.contains(field) &&
        doc.activeElement === doc.body
      ) {
        field.focus({ preventScroll: true });
      }
    };
  }

  // A browser can follow the initial fragment after hydration and blur
  // a field the visitor edited while the module downloaded.
  if (doc.readyState !== 'complete' && doc.location.hash) {
    doc.defaultView?.addEventListener('load', rememberFocus(), {
      once: true,
      signal
    });
  }

  function reorder() {
    const restore = rememberFocus();
    reverse();
    afterRender(() => {
      if (signal.aborted) return;
      const initialPanelId = form.querySelector(
        ':scope > [role="tabpanel"]:not([hidden])'
      )?.id;
      tabs.destroy();
      restore();
      // Read the new order after focus returns to the edited section.
      tabs = enhanceTabs(form, { initialPanelId });
    });
  }

  command.hidden = false;
  button.addEventListener('click', reorder, { signal });
  form.addEventListener(
    'keydown',
    event => {
      if (
        !event.defaultPrevented &&
        event.ctrlKey &&
        event.key === 'Enter' &&
        !event.isComposing &&
        event.keyCode !== 229
      ) {
        event.preventDefault();
        if (!event.repeat) reorder();
      }
    },
    { signal }
  );
  return () => {
    controller.abort();
    tabs.destroy();
    command.hidden = true;
  };
}
