import { isComposing, type CompositionKey } from '../common/isComposing';

export type SelectOption<T> = {
  disabled?: boolean;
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
        option =>
          !option.disabled &&
          (option === active || option.value === active.value)
      )
    : -1;
  const activeIndex =
    match >= 0
      ? match
      : moveSelectIndex('selected', options, -1, selectedIndex);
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
  choices: number | readonly SelectOption<unknown>[],
  activeIndex: number,
  selectedIndex: number
): number {
  const options = typeof choices === 'number' ? undefined : choices;
  const length = typeof choices === 'number' ? choices : choices.length;
  if (length === 0) return -1;
  const enabled = (index: number) =>
    index >= 0 && index < length && !options?.[index]?.disabled;
  let index: number;
  switch (move) {
    case 'first':
      index = 0;
      break;
    case 'last':
      index = length - 1;
      break;
    case 'next':
      index = activeIndex + 1;
      break;
    case 'previous':
      index = activeIndex - 1;
      break;
    case 'selected':
      index = options?.[selectedIndex]?.disabled ? 0 : selectedIndex;
      break;
    default:
      index = move;
  }
  index = Math.min(length - 1, Math.max(0, index));
  if (enabled(index)) return index;
  if (typeof move !== 'number') {
    const direction = move === 'previous' || move === 'last' ? -1 : 1;
    for (index += direction; index >= 0 && index < length; index += direction) {
      if (enabled(index)) return index;
    }
  }
  return enabled(activeIndex) ? activeIndex : -1;
}

export type SelectKeyAction =
  | { type: 'open' | 'dismiss' }
  | { type: 'move'; move: SelectMove }
  | { type: 'commit'; focusTrigger: boolean }
  | { type: 'search'; letter: string };

export type SelectKey = CompositionKey & {
  key?: string;
  code?: string;
  altKey?: boolean;
  ctrlKey?: boolean;
  metaKey?: boolean;
  shiftKey?: boolean;
};

/** An undefined action leaves the event to the browser. Shift+Tab commits
 * the active option and lets the browser move focus. A combobox does this
 * in both directions because the listbox never takes DOM focus. */
export function getSelectKeyAction(
  event: SelectKey,
  open: boolean,
  combobox = false
): SelectKeyAction | undefined {
  const { altKey, ctrlKey, metaKey, shiftKey } = event;
  const key =
    event.key && event.key !== 'Unidentified' ? event.key : event.code;
  if (
    !key ||
    isComposing(event) ||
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
      const letter = /^(?:Key[A-Z]|Digit[0-9])$/.test(key)
        ? key.slice(-1)
        : key;
      return /^[\p{L}\p{N}]$/u.test(letter)
        ? { type: 'search', letter }
        : undefined;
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
        index > after &&
        !option.disabled &&
        (option.label ?? String(option.value))
          .toLocaleUpperCase()
          .startsWith(text)
    );

  // Repeat a single letter to cycle through matching options. If a longer
  // prefix fails, restart the search with the last letter.
  const index =
    prefix === next ? find(next, currentIndex) : find(prefix + next);
  if (index < 0) return { prefix: next, index: find(next) };
  return { prefix: prefix === next ? next : prefix + next, index };
}
