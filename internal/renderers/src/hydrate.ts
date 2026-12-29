import type {
  AdapterOptions,
  MountControl,
  MountedControl
} from './common/adapters/control';
import { activeControls } from './common/elementProps';
import { readDisclosures } from './TreeView/disclosures';

// A non-field adapter rebuilds the widget. Transfer focus only when the
// same control still occupies the same position in the new markup.
function captureFocus(root: Element) {
  const active = root.matches(':focus') ? root : root.querySelector(':focus');
  if (!active) return;
  const selection = active.matches('input,textarea')
    ? (active as HTMLInputElement | HTMLTextAreaElement)
    : undefined;
  const path: number[] = [];
  for (
    let node = active;
    node !== root && node.parentElement;
    node = node.parentElement
  )
    path.unshift(Array.from(node.parentElement.children).indexOf(node));
  return (replacement: Element) => {
    let next: Element | null = replacement;
    for (const index of path) next = next?.children.item(index) ?? null;
    if (
      next?.localName !== active.localName ||
      next.closest('[hidden],[inert],:disabled,[aria-disabled=true]')
    )
      return;
    for (const key of [
      'role',
      'type',
      'name',
      'href',
      'aria-label',
      'data-tab-value',
      'data-day'
    ])
      if (next.getAttribute(key) !== active.getAttribute(key)) return;
    if (next.matches('summary.kit95-tree-summary')) {
      if (
        next.parentElement?.getAttribute('aria-label') ===
        active.parentElement?.getAttribute('aria-label')
      )
        next
          .closest<HTMLElement>('[role="treeitem"]')
          ?.focus({ preventScroll: true });
      return;
    }
    const target = next as HTMLElement;
    target.focus({ preventScroll: true });
    if (selection && target.matches(':focus')) {
      const field = target as HTMLInputElement | HTMLTextAreaElement;
      const { selectionStart, selectionEnd, selectionDirection } = selection;
      if (
        field.value === selection.value &&
        selectionStart !== null &&
        selectionEnd !== null
      )
        field.setSelectionRange(
          selectionStart,
          selectionEnd,
          selectionDirection ?? 'none'
        );
    }
  };
}

// A parent can move a server host into a new tab panel or table cell.
// Move the actual node back on teardown, including any FileList it owns.
function rememberSlots(root: Element) {
  const slots = Array.from(
    root.querySelectorAll('[data-kit95-slot]'),
    node => ({
      node,
      parent: node.parentNode,
      end: node.nextSibling
    })
  ).reverse();
  if (!slots.length) return;
  function focused() {
    const active = root.ownerDocument.activeElement;
    if (!active || !slots.some(({ node }) => node.contains(active))) return;
    return (container: Element) => {
      const doc = active.ownerDocument;
      if (
        doc.activeElement === doc.body &&
        container.contains(active) &&
        !active.closest('[hidden],[inert],:disabled,[aria-disabled=true]')
      )
        (active as HTMLElement).focus({ preventScroll: true });
    };
  }
  return {
    focused,
    restore() {
      // Restore later siblings first so the insertion point is in place.
      for (const { node, parent, end } of slots)
        if (parent && !node.isConnected && !root.contains(node))
          parent.insertBefore(node, end?.parentNode === parent ? end : null);
    }
  };
}

/** Attach one DOM adapter to its dedicated host. Keep matching native fields. */
export function hydrateControl<Mount extends MountControl<never>>(
  host: HTMLElement,
  mount: Mount,
  options: AdapterOptions<Mount>
): MountedControl<AdapterOptions<Mount>>;
export function hydrateControl<Options>(
  host: HTMLElement,
  mount: MountControl<Options>,
  options: Options
): MountedControl<Options> {
  const original = host.firstElementChild;
  if (
    activeControls.has(host) ||
    original?.nextElementSibling ||
    (original && activeControls.has(original as HTMLElement))
  )
    throw new Error('Use a dedicated host for each server control.');

  const slots = original && rememberSlots(original);
  const resume = slots?.focused();
  const focus = original && !resume && captureFocus(original);
  const end = original?.nextSibling ?? null;
  let control: MountedControl<Options> | undefined;
  let replaced = false;
  function release() {
    const refocus = control ? slots?.focused() : resume;
    try {
      control?.destroy();
    } finally {
      slots?.restore();
      if (replaced && original && !host.childElementCount)
        host.insertBefore(original, end?.parentNode === host ? end : null);
      activeControls.delete(host);
      refocus?.(host);
    }
  }

  activeControls.add(host);
  try {
    const folders = original?.classList.contains('kit95-tree-view')
      ? readDisclosures(original, options)
      : undefined;
    control = mount(host, { ...options, ...folders, hydrate: true });
    const next = original?.parentNode === host && original.nextElementSibling;
    if (next) {
      const restore = focus && original.matches(':focus-within');
      replaced = true;
      // Preserve the framework's boundary comments around the fragment.
      if (end?.parentNode === host) original.replaceWith(next);
      else original.remove();
      if (restore) focus(next);
      resume?.(next);
    }
  } catch (error) {
    if (!control)
      for (const child of host.querySelectorAll(':scope > *'))
        if (child !== original) child.remove();
    release();
    throw error;
  }

  let destroyed = false;
  return {
    update(next) {
      if (!destroyed) control.update(next);
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      release();
    }
  };
}
