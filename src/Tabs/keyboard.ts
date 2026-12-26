type TabKeyEvent = Pick<
  KeyboardEvent,
  | 'target'
  | 'key'
  | 'altKey'
  | 'ctrlKey'
  | 'metaKey'
  | 'defaultPrevented'
  | 'preventDefault'
>;

export function handleTabKeyDown(event: TabKeyEvent) {
  const { key, target, altKey, ctrlKey, metaKey, defaultPrevented } = event;
  if (
    ![
      'Home',
      'End',
      'ArrowLeft',
      'ArrowRight',
      'ArrowUp',
      'ArrowDown'
    ].includes(key) ||
    defaultPrevented ||
    altKey ||
    ctrlKey ||
    metaKey ||
    !(target instanceof HTMLElement)
  )
    return;
  const list = target.closest('[role="tablist"]');
  if (!list || !target.matches('[role="tab"]')) return;

  // Keep the original keyboard order when the active row moves to the bottom.
  const rows = Array.from(
    list.querySelectorAll<HTMLElement>(':scope > .react95-tab-row')
  )
    .sort((a, b) => Number(a.dataset.rowIndex) - Number(b.dataset.rowIndex))
    .map(row =>
      Array.from(
        row.querySelectorAll<HTMLElement>(
          ':scope > [role="tab"]:not(:disabled, [aria-disabled="true"], [data-disabled=""], [data-disabled="true"], [hidden])'
        )
      )
    )
    .filter(row => row.length);
  const tabs = rows.flat();
  const index = tabs.indexOf(target);
  if (index < 0) return;

  const direction = key === 'ArrowRight' || key === 'ArrowDown' ? 1 : -1;
  const vertical = key === 'ArrowUp' || key === 'ArrowDown';
  let next: HTMLElement | undefined;
  if (key === 'Home') {
    [next] = tabs;
  } else if (key === 'End') {
    next = tabs.at(-1);
  } else if (vertical && rows.length > 1) {
    const row = rows.findIndex(items => items.includes(target));
    const adjacent = rows.at((row + direction) % rows.length);
    const column = rows[row]?.indexOf(target) ?? 0;
    next = adjacent?.[column] ?? adjacent?.at(-1);
  } else {
    if (vertical && list.getAttribute('aria-orientation') !== 'vertical')
      return;
    const rtl = !vertical && getComputedStyle(list).direction === 'rtl';
    next = tabs.at((index + (rtl ? -direction : direction)) % tabs.length);
  }
  event.preventDefault();
  if (next && next !== target) {
    next.focus();
    next.click();
    // Selection changes the tab's width and can move its row.
    queueMicrotask(() => {
      next.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
    });
  }
}
