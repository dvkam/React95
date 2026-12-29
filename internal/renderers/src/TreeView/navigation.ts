import { isComposing } from '../common/isComposing';

export function itemFrom(target: EventTarget | null, root: HTMLElement) {
  if (!target || !('closest' in target)) return undefined;
  const item = (target as Element).closest<HTMLElement>('[role="treeitem"]');
  return item?.closest('[role="tree"]') === root ? item : undefined;
}

export function triggerFor(item: HTMLElement) {
  return item.querySelector<HTMLElement>(
    ':scope > details > summary, :scope > button'
  );
}

export function isDisabled(item: HTMLElement) {
  return Boolean(
    item.closest('[aria-disabled="true"]') ??
    triggerFor(item)?.matches(':disabled')
  );
}

function parentItem(item: HTMLElement) {
  return item.parentElement?.closest<HTMLElement>('[role="treeitem"]');
}

// The treeitem owns keyboard focus. A click on its summary or button also
// moves focus here so keyboard and pointer users share a single tab stop.
export function bindTreeNavigation(root: HTMLElement) {
  const doc = root.ownerDocument;
  const Controller = doc.defaultView?.AbortController ?? AbortController;
  const events = new Controller();
  const { signal } = events;
  let path: HTMLElement[] = [];
  let toggleOnly = false;
  let query = '';
  let lastTyped = 0;

  function activeElement() {
    const scope = root.getRootNode();
    return 'activeElement' in scope
      ? (scope as Document | ShadowRoot).activeElement
      : doc.activeElement;
  }

  function navigable(item: HTMLElement) {
    if (item.closest('[role="tree"]') !== root || isDisabled(item))
      return false;
    // A tree can mount in a hidden tab or a collapsed panel.
    const hidden = item.closest(
      'details:not([open]),[hidden],[inert],[aria-hidden="true"]'
    );
    return !hidden || hidden === root || !root.contains(hidden);
  }

  function visible() {
    return Array.from(
      root.querySelectorAll<HTMLElement>('[role="treeitem"]')
    ).filter(navigable);
  }

  // An arrow moves to the nearest visible neighbour. Walk from the active item
  // so an ordinary step does not visit the rest of a large tree.
  function adjacent(item: HTMLElement, backwards = false) {
    const walker = doc.createTreeWalker(root, NodeFilter.SHOW_ELEMENT);
    walker.currentNode = item;
    for (;;) {
      const node = (
        backwards ? walker.previousNode() : walker.nextNode()
      ) as HTMLElement | null;
      if (!node) return;
      if (node.getAttribute('role') === 'treeitem' && navigable(node))
        return node;
    }
  }

  let tabStop: HTMLElement | undefined;
  function setTabStop(item?: HTMLElement) {
    if (tabStop && tabStop !== item) tabStop.tabIndex = -1;
    if (item && item.getAttribute('tabindex') !== '0')
      item.setAttribute('tabindex', '0');
    tabStop = item;
  }

  function remember(item: HTMLElement) {
    path = [item];
    for (
      let parent = parentItem(item);
      parent && root.contains(parent);
      parent = parentItem(parent)
    ) {
      path.push(parent);
    }
    setTabStop(item);
  }

  // The DOM renderer already knows which rows are visible and enabled. A
  // React render or custom template may also set its own tab stops.
  function sync(rendered?: readonly HTMLElement[]) {
    const items = rendered ?? visible();
    const active = activeElement();
    const focused = itemFrom(active, root);
    const target =
      (focused && items.includes(focused) ? focused : undefined) ??
      path.find(item => items.includes(item)) ??
      items.find(item => item.getAttribute('aria-selected') === 'true') ??
      items[0];
    if (!rendered) {
      for (const item of root.querySelectorAll<HTMLElement>(
        '[role="treeitem"]'
      )) {
        if (item.closest('[role="tree"]') !== root) continue;
        if (item !== target && item.getAttribute('tabindex') !== '-1')
          item.tabIndex = -1;
        const trigger = triggerFor(item);
        if (trigger && trigger.tabIndex !== -1) trigger.tabIndex = -1;
      }
    }
    setTabStop(target);
    // A controlled collapse can remove the active element before this runs.
    if (
      path.length &&
      target !== focused &&
      (focused || !active || active === doc.body)
    ) {
      if (target) target.focus();
      else focused?.blur();
    }
  }

  function keyDown(event: KeyboardEvent) {
    if (
      event.defaultPrevented ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      isComposing(event)
    )
      return;
    const item = itemFrom(event.target, root);
    if (!item || !navigable(item)) return;
    const trigger = triggerFor(item);
    if (event.target !== item && event.target !== trigger) return;
    const branch = trigger?.tagName === 'SUMMARY';
    const expanded = branch && trigger.parentElement?.hasAttribute('open');
    let next: HTMLElement | undefined;
    let activate = false;

    if (event.key.length !== 1 || event.key === ' ') query = '';
    switch (event.key) {
      case 'ArrowDown':
        next = adjacent(item);
        break;
      case 'ArrowUp':
        next = adjacent(item, true);
        break;
      case 'Home':
        next = visible()[0];
        break;
      case 'End':
        next = visible().at(-1);
        break;
      case 'ArrowRight':
      case 'ArrowLeft': {
        const rtl = doc.defaultView?.getComputedStyle(root).direction === 'rtl';
        const open = (event.key === 'ArrowRight') !== rtl;
        if (open) {
          if (expanded) {
            const child = adjacent(item);
            if (child && item.contains(child)) next = child;
          } else activate = branch;
        } else if (expanded) activate = true;
        else {
          const parent = parentItem(item);
          if (parent && root.contains(parent)) next = parent;
        }
        break;
      }
      case 'Enter':
      case ' ':
        activate = true;
        break;
      default: {
        if (event.key.length !== 1) return;
        const letter = event.key.toLocaleLowerCase();
        if (event.timeStamp - lastTyped > 600 || query === letter) query = '';
        query += letter;
        lastTyped = event.timeStamp;
        const items = visible();
        const index = items.indexOf(item);
        const start = query.length === 1 ? index + 1 : index;
        next = [...items.slice(start), ...items.slice(0, start)].find(
          candidate => {
            const name =
              candidate.getAttribute('aria-label') ??
              candidate
                .querySelector(':scope > details')
                ?.getAttribute('aria-label') ??
              triggerFor(candidate)?.textContent;
            return name?.trim().toLocaleLowerCase().startsWith(query);
          }
        );
      }
    }

    event.preventDefault();
    if (activate && trigger) {
      // Use the normal click path so adapters receive their native click event.
      toggleOnly = event.key === 'ArrowRight' || event.key === 'ArrowLeft';
      try {
        trigger.click();
      } finally {
        toggleOnly = false;
      }
    } else next?.focus();
  }

  root.addEventListener(
    'mousedown',
    event => {
      if (event.button !== 0 || event.defaultPrevented) return;
      const item = itemFrom(event.target, root);
      if (
        !item ||
        (event.target !== item &&
          !triggerFor(item)?.contains(event.target as Node))
      )
        return;
      // Keep focus on the treeitem rather than its inner disclosure or button.
      event.preventDefault();
      if (!isDisabled(item)) item.focus({ preventScroll: true });
    },
    { signal }
  );
  root.addEventListener(
    'focusin',
    event => {
      const item = itemFrom(event.target, root);
      if (item && !isDisabled(item)) remember(item);
    },
    { signal }
  );
  root.addEventListener(
    'focusout',
    () => {
      queueMicrotask(() => {
        if (!root.contains(activeElement())) path = [];
      });
    },
    { signal }
  );
  sync();
  return {
    sync,
    keyDown,
    isToggleOnly: () => toggleOnly,
    destroy: () => events.abort()
  };
}
