type Attribute = string | number | boolean | undefined;
export type NativeStyle = Readonly<Record<string, string | number>>;

export type ElementRef<T extends object> =
  | ((element: T | null) => void)
  | { current: T | null };

function assign<T extends object>(ref: ElementRef<T>, node: T | null) {
  if (typeof ref === 'function') ref(node);
  else {
    const target = ref;
    target.current = node;
  }
}

// A different callback or a replacement element ends the old binding.
export function createRefBinding<T extends object>() {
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

export function attribute(node: Element, name: string, value: Attribute) {
  if (value === undefined) node.removeAttribute(name);
  else if (node.getAttribute(name) !== String(value)) {
    node.setAttribute(name, String(value));
  }
}

export function setStyle(node: HTMLElement, style?: NativeStyle) {
  node.removeAttribute('style');
  if (!style) return;
  for (const [name, value] of Object.entries(style)) {
    const key = name.startsWith('--')
      ? name
      : name.replace(/[A-Z]/g, c => '-' + c.toLowerCase());
    if (typeof value === 'number') node.style.removeProperty(key);
    node.style.setProperty(key, String(value));
    // The CSS parser accepts unitless numbers for opacity and line-height.
    // Retry rejected numeric lengths as pixels, as React does for width.
    if (typeof value === 'number' && value && !node.style.getPropertyValue(key))
      node.style.setProperty(key, value + 'px');
  }
}

export function frame(
  node: HTMLElement,
  base: string,
  options: { className?: string; style?: NativeStyle }
) {
  const names = (base + ' ' + (options.className ?? '')).match(/\S+/g);
  attribute(node, 'class', [...new Set(names)].join(' '));
  setStyle(node, options.style);
}

// Separate bundles share this Kit95 key. cloneNode leaves the symbol behind.
export function sharedElements(key: string) {
  const owner = Symbol.for(key);
  const local = new WeakSet<HTMLElement>();
  type Root = HTMLElement & { [owner]?: WeakSet<HTMLElement> };

  // A frozen root can keep its symbol after teardown. The set still releases
  // the claim. A root that already refused a symbol uses this bundle's set.
  function bindings(root: Root) {
    return root[owner] ?? local;
  }

  return {
    add(root: HTMLElement) {
      Reflect.defineProperty(root, owner, { value: local, configurable: true });
      bindings(root).add(root);
    },
    has(root: HTMLElement) {
      return bindings(root).has(root);
    },
    delete(root: HTMLElement) {
      bindings(root).delete(root);
      Reflect.deleteProperty(root, owner);
    }
  };
}

export const activeControls = /* @__PURE__ */ sharedElements(
  'kit95.activeControl'
);

export function rememberAttributes(node: Element) {
  const attrs = new Map(
    Array.from(node.attributes, attr => [attr.name, attr.value])
  );
  return () => {
    for (const name of node.getAttributeNames()) {
      if (!attrs.has(name)) node.removeAttribute(name);
    }
    for (const [name, value] of attrs) attribute(node, name, value);
  };
}
