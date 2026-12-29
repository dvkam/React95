import type { SelectOption } from './core';

export function selectOptions<T>(
  options?: readonly (SelectOption<T> | null | undefined)[]
) {
  return options?.filter(option => option != null) ?? [];
}

// Scroll only the popup. A combobox keeps DOM focus on the trigger.
export function revealOption(menu: HTMLElement, row: HTMLElement) {
  const end = row.offsetTop + row.offsetHeight;
  if (row.offsetTop < menu.scrollTop) menu.scrollTo(0, row.offsetTop);
  else if (end > menu.scrollTop + menu.clientHeight)
    menu.scrollTo(0, end - menu.clientHeight);
}

// Tab and an outside press also blur a combobox. If its owner keeps the
// popup open, the same interaction still gets only one close request.
export function createCloseGuard() {
  let requested = false;
  return (type: string) => {
    if (type === 'blur' || type === 'focusout') {
      const duplicate = requested;
      requested = false;
      return !duplicate;
    }
    requested = true;
    setTimeout(() => {
      requested = false;
    }, 0);
    return true;
  };
}
