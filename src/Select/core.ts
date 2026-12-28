export type SelectOption<T> = {
  label?: string;
  value: T;
};

export type SelectState<T> = {
  selectedIndex: number;
  selectedOption: SelectOption<T> | undefined;
  activeIndex: number;
  activeOption: SelectOption<T> | undefined;
};

export function getSelectState<T>(
  options: readonly SelectOption<T>[],
  value: T | undefined,
  active?: SelectOption<T>
): SelectState<T> {
  const selectedIndex = options.findIndex(option => option.value === value);
  const match = active
    ? options.findIndex(
        option => option === active || option.value === active.value
      )
    : -1;
  // A missing value leaves the selection empty. The first option is still
  // reachable by keyboard when the list opens.
  const firstIndex = options.length ? 0 : -1;
  const activeIndex = match >= 0 ? match : Math.max(firstIndex, selectedIndex);
  return {
    selectedIndex,
    selectedOption: options[selectedIndex],
    activeIndex,
    activeOption: options[activeIndex]
  };
}

export type SelectMove =
  | number
  | 'first'
  | 'last'
  | 'next'
  | 'previous'
  | 'selected';

export function moveSelectIndex(
  move: SelectMove,
  length: number,
  activeIndex: number,
  selectedIndex: number
): number {
  if (length === 0) return -1;

  let index: number;
  switch (move) {
    case 'first':
      return 0;
    case 'last':
      return length - 1;
    case 'next':
      index = activeIndex + 1;
      break;
    case 'previous':
      index = activeIndex - 1;
      break;
    case 'selected':
      index = selectedIndex;
      break;
    default:
      index = move;
  }
  return Math.min(length - 1, Math.max(0, index));
}

export type SelectKeyAction =
  | { type: 'open' | 'dismiss' }
  | { type: 'move'; move: SelectMove }
  | { type: 'commit'; focusTrigger: boolean }
  | { type: 'search'; letter: string };

export type SelectKey = {
  key?: string;
  code?: string;
  altKey?: boolean;
  ctrlKey?: boolean;
  metaKey?: boolean;
  shiftKey?: boolean;
  isComposing?: boolean;
};

/** An undefined action leaves the event to the browser. Shift+Tab commits
 * the active option and lets the browser move focus. A combobox does this
 * in both directions because the listbox never takes DOM focus. */
export function getSelectKeyAction(
  event: SelectKey,
  open: boolean,
  combobox = false
): SelectKeyAction | undefined {
  const { altKey, ctrlKey, metaKey, shiftKey, isComposing } = event;
  const key =
    event.key && event.key !== 'Unidentified' ? event.key : event.code;
  if (
    !key ||
    isComposing ||
    altKey ||
    ctrlKey ||
    metaKey ||
    (shiftKey && key !== 'Tab')
  )
    return undefined;

  if (combobox) {
    if (!open && key === 'Enter') return { type: 'open' };
    if (open && key === 'Tab') return { type: 'commit', focusTrigger: false };
    if (key === 'Home') return { type: 'move', move: 'first' };
    if (key === 'End') return { type: 'move', move: 'last' };
  }

  switch (key) {
    case 'ArrowDown':
      return open ? { type: 'move', move: 'next' } : { type: 'open' };
    case 'ArrowUp':
      return open ? { type: 'move', move: 'previous' } : { type: 'open' };
    case 'Home':
      return open ? { type: 'move', move: 'first' } : { type: 'open' };
    case 'End':
      return open ? { type: 'move', move: 'last' } : { type: 'open' };
    case ' ':
    case 'Space':
      return open ? { type: 'commit', focusTrigger: true } : { type: 'open' };
    case 'Enter':
    case 'Tab':
      return open ? { type: 'commit', focusTrigger: !shiftKey } : undefined;
    case 'Escape':
      return open ? { type: 'dismiss' } : undefined;
    default: {
      const letter = /^Key[A-Z]$/.test(key) ? key.slice(3) : key;
      return /^\p{L}$/u.test(letter) ? { type: 'search', letter } : undefined;
    }
  }
}

export function searchSelectOptions<T>(
  options: readonly SelectOption<T>[],
  prefix: string,
  letter: string,
  currentIndex: number
): { prefix: string; index: number } {
  const next = letter.toLocaleUpperCase();
  const find = (text: string, after = -1) =>
    options.findIndex(
      (option, index) =>
        index > after && option.label?.toLocaleUpperCase().startsWith(text)
    );

  // Repeat a single letter to cycle through matching options. If a longer
  // prefix fails, restart the search with the last letter.
  const index =
    prefix === next ? find(next, currentIndex) : find(prefix + next);
  if (index < 0) return { prefix: next, index: find(next) };
  return { prefix: prefix === next ? next : prefix + next, index };
}
