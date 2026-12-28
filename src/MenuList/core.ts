import { isComposing } from '../common/isComposing';

const menuSelector = '[role="menu"],[role="menubar"]';
const itemSelector =
  '[role="menuitem"],[role="menuitemcheckbox"],[role="menuitemradio"]';

function disabled(item: HTMLElement) {
  return item.matches(':disabled,[aria-disabled="true"]');
}

function owner(root: HTMLElement, target: EventTarget | null) {
  if (!(target instanceof Element) || target.closest(menuSelector) !== root)
    return null;
  const item = target.closest<HTMLElement>(itemSelector);
  return item && root.contains(item) ? item : null;
}

function restore(item: HTMLElement, index: string | null) {
  if (index === null) item.removeAttribute('tabindex');
  else item.setAttribute('tabindex', index);
}

export type MenuControllerOptions = {
  /** Set to false if a framework forwards key events to handleKeyDown. */
  listenForKeys?: boolean;
};

export function createMenuController(
  root: HTMLElement,
  options: MenuControllerOptions = {}
) {
  const saved = new Map<HTMLElement, string | null>();
  let active: HTMLElement | undefined;
  let focused: HTMLElement | undefined;
  let temporaryIndex = false;
  let search = '';
  let lastKey = 0;
  let destroyed = false;

  // Read the item list only on mount or after a mutation. Arrow keys
  // update the two affected tab stops without rescanning the menu.
  let enabled: HTMLElement[] = [];
  const positions = new Map<HTMLElement, number>();

  function releaseRoot() {
    if (temporaryIndex && root.getAttribute('tabindex') === '-1')
      root.removeAttribute('tabindex');
    temporaryIndex = false;
  }

  function recoverFocus() {
    if (destroyed || !focused || !root.isConnected || positions.has(focused))
      return;
    const tree = root.getRootNode();
    const target =
      ('activeElement' in tree ? tree.activeElement : null) ??
      root.ownerDocument.activeElement;
    // Removing a focused item can leave focus on the document body.
    if (target && target !== focused && target !== root.ownerDocument.body) {
      focused = undefined;
      return;
    }
    if (active) {
      active.focus();
      return;
    }
    if (!root.hasAttribute('tabindex')) {
      root.setAttribute('tabindex', '-1');
      temporaryIndex = true;
    }
    focused = root;
    root.focus({ preventScroll: true });
    if (!root.matches(':focus') && focused === root) {
      focused = undefined;
      releaseRoot();
    }
  }

  function sync() {
    const items = Array.from(
      root.querySelectorAll<HTMLElement>(itemSelector)
    ).filter(item => item.closest(menuSelector) === root);
    enabled = items.filter(item => {
      const hidden = item.closest('[hidden],[inert],[aria-hidden="true"]');
      return (
        !disabled(item) &&
        (!hidden || hidden === root || !root.contains(hidden))
      );
    });
    positions.clear();
    enabled.forEach((item, index) => positions.set(item, index));
    const present = new Set(items);
    for (const [item, index] of saved) {
      if (!present.has(item)) {
        restore(item, index);
        saved.delete(item);
      }
    }
    const current = active;
    active =
      current && enabled.includes(current)
        ? current
        : (enabled.find(item => item.matches(':focus')) ??
          enabled.find(item => item.getAttribute('tabindex') === '0') ??
          enabled[0]);
    for (const item of items) {
      if (!saved.has(item)) saved.set(item, item.getAttribute('tabindex'));
      const index = item === active ? '0' : '-1';
      if (item.getAttribute('tabindex') !== index)
        item.setAttribute('tabindex', index);
    }
    if (!active) search = '';
    if (focused && !positions.has(focused)) {
      // The DOM adapter can restore a keyed replacement during the update.
      // Let that run before choosing another enabled item.
      if (focused === root || (!active && !root.contains(focused)))
        recoverFocus();
      else queueMicrotask(recoverFocus);
    }
    if (active) releaseRoot();
  }

  function onBlur(event: FocusEvent) {
    if (event.target !== focused) return;
    if (
      event.relatedTarget ||
      (event.target === root && root.hasAttribute('tabindex'))
    ) {
      focused = undefined;
      return;
    }
    // Chromium can fire focusout while removing an item. Allow sync to
    // move focus before treating a blur to the document as a departure.
    const previous = focused;
    queueMicrotask(() => {
      if (
        previous === focused &&
        root.contains(previous) &&
        !disabled(previous) &&
        !root.matches(':focus-within')
      )
        focused = undefined;
    });
  }

  function onFocus(event: Event) {
    const item = owner(root, event.target);
    if (!item) return;
    focused = event.target === item ? item : undefined;
    if (observer.takeRecords().length) sync();
    if (active === item || !positions.has(item)) return;
    active?.setAttribute('tabindex', '-1');
    item.setAttribute('tabindex', '0');
    active = item;
  }

  function guardClick(event: Event) {
    const item = owner(root, event.target);
    if (item && disabled(item)) {
      event.preventDefault();
      event.stopPropagation();
    }
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (
      destroyed ||
      event.defaultPrevented ||
      isComposing(event) ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey
    )
      return;
    const item = owner(root, event.target);
    if (!item || event.target !== item || item.isContentEditable) return;
    if (observer.takeRecords().length) sync();
    const key = event.key;
    if (key === 'Enter' || key === ' ') {
      event.preventDefault();
      if (!event.repeat && positions.has(item)) item.click();
      return;
    }
    const horizontal =
      root.getAttribute('aria-orientation') === 'horizontal' ||
      (root.getAttribute('role') === 'menubar' &&
        !root.hasAttribute('aria-orientation'));
    const next = horizontal ? 'ArrowRight' : 'ArrowDown';
    const previous = horizontal ? 'ArrowLeft' : 'ArrowUp';
    const letter = key.length === 1;
    if (
      key !== next &&
      key !== previous &&
      key !== 'Home' &&
      key !== 'End' &&
      !letter
    )
      return;
    const items = enabled;
    const count = items.length;
    if (!count) return;
    const index = positions.get(item) ?? -1;
    let destination: HTMLElement | undefined;
    if (letter) {
      const char = key.toLocaleLowerCase();
      const now = event.timeStamp;
      search = now - lastKey < 500 && search !== char ? search + char : char;
      lastKey = now;
      // Repeated initials cycle. A longer prefix can still match this item.
      const start = index + (search.length === 1 ? 1 : 0);
      for (let offset = 0; offset < count; offset++) {
        const option = items[(Math.max(0, start) + offset) % count];
        if (!option) continue;
        const label = option.getAttribute('aria-label') ?? option.textContent;
        if (label.trim().toLocaleLowerCase().startsWith(search)) {
          destination = option;
          break;
        }
      }
    } else {
      search = '';
      if (key === 'Home') destination = items[0];
      else if (key === 'End') destination = items.at(-1);
      else {
        const rtl = horizontal && getComputedStyle(root).direction === 'rtl';
        const delta = (key === next) !== rtl ? 1 : -1;
        destination = items[(index + count + delta) % count];
      }
    }
    if (destination) {
      event.preventDefault();
      destination.focus();
    }
  }

  const Observer =
    root.ownerDocument.defaultView?.MutationObserver ?? MutationObserver;
  const observer = new Observer(sync);
  observer.observe(root, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: [
      'role',
      'hidden',
      'inert',
      'aria-hidden',
      'disabled',
      'aria-disabled'
    ]
  });
  root.addEventListener('focusin', onFocus);
  root.addEventListener('focusout', onBlur);
  root.addEventListener('click', guardClick, true);
  if (options.listenForKeys !== false)
    root.addEventListener('keydown', handleKeyDown);
  sync();

  return {
    handleKeyDown,
    sync() {
      if (destroyed) return;
      observer.takeRecords();
      sync();
    },
    focusFirst() {
      if (destroyed) return;
      if (observer.takeRecords().length) sync();
      if (enabled[0]) enabled[0].focus();
      else recoverFocus();
    },
    destroy() {
      destroyed = true;
      observer.disconnect();
      root.removeEventListener('focusin', onFocus);
      root.removeEventListener('focusout', onBlur);
      releaseRoot();
      root.removeEventListener('click', guardClick, true);
      root.removeEventListener('keydown', handleKeyDown);
      for (const [item, index] of saved) restore(item, index);
      saved.clear();
      enabled = [];
      positions.clear();
      active = undefined;
    }
  };
}
