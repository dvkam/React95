export type ElementRef<T extends HTMLElement> =
  | ((element: T | null) => void)
  | { current: T | null };

function assign<T extends HTMLElement>(ref: ElementRef<T>, node: T | null) {
  if (typeof ref === 'function') ref(node);
  else {
    const target = ref;
    target.current = node;
  }
}

// A different callback or a replacement element ends the old binding.
export function createRefBinding<T extends HTMLElement>() {
  let current: ElementRef<T> | undefined;
  let element: T | undefined;
  let revision = 0;
  return (ref?: ElementRef<T>, node?: T) => {
    const version = ++revision;
    if (current === ref && element === node) return;
    if (current) {
      // Releasing the old ref can destroy the mount or replace it again.
      const previous = current;
      current = undefined;
      element = undefined;
      assign(previous, null);
      if (revision !== version) return;
    }
    current = node ? ref : undefined;
    element = node;
    if (current && node) assign(current, node);
  };
}
