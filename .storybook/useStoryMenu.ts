import { useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';

// The examples own the popup. MenuList handles navigation between items.
export function useStoryMenu() {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLUListElement>(null);

  useLayoutEffect(() => {
    if (open)
      menu.current?.querySelector<HTMLElement>('[tabindex="0"]')?.focus();
  }, [open]);

  function close() {
    setOpen(false);
    trigger.current?.focus();
  }

  return {
    open,
    triggerProps: {
      ref: trigger,
      active: open,
      'aria-haspopup': 'menu' as const,
      'aria-expanded': open,
      onClick: () => setOpen(current => !current)
    },
    menuProps: {
      ref: menu,
      onClick: close,
      onKeyDown(event: KeyboardEvent) {
        if (event.key === 'Escape') {
          event.preventDefault();
          close();
        }
      },
      onBlur(event: React.FocusEvent<HTMLUListElement>) {
        const next = event.relatedTarget;
        if (next !== trigger.current && !event.currentTarget.contains(next)) {
          setOpen(false);
        }
      }
    }
  };
}
