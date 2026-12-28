import { attribute, setChildren } from './native';

export type HydrateOptions = {
  /** Reuse a matching server-rendered control on the first mount. */
  hydrate?: boolean;
};

const claimed = new WeakSet<HTMLElement>();

// Keep the original nodes. Replacing a focused textarea or file input loses
// browser state that can't be recovered from its HTML attributes.
function remember(node: HTMLElement) {
  const attrs = new Map(
    Array.from(node.attributes, attr => [attr.name, attr.value])
  );
  const children = [...node.childNodes];
  const handlers = {
    onclick: node.onclick,
    onfocus: node.onfocus,
    onblur: node.onblur,
    onkeydown: node.onkeydown,
    onkeyup: node.onkeyup,
    oninput: node.oninput,
    onchange: node.onchange,
    oninvalid: node.oninvalid
  };
  return () => {
    for (const name of node.getAttributeNames()) {
      if (!attrs.has(name)) node.removeAttribute(name);
    }
    for (const [name, value] of attrs) attribute(node, name, value);
    setChildren(node, children);
    Object.assign(node, handlers);
  };
}

export function claimControl<K extends keyof HTMLElementTagNameMap>(
  host: HTMLElement,
  options: HydrateOptions,
  tag: K,
  base: string,
  matches: (node: HTMLElementTagNameMap[K]) => boolean
) {
  if (!options.hydrate) return;
  for (const child of host.children) {
    if (child.localName !== tag || !child.classList.contains(base)) continue;
    const root = child as HTMLElementTagNameMap[K];
    if (claimed.has(root) || !matches(root)) continue;
    claimed.add(root);
    const restore = [remember(root)];
    return {
      root,
      children: [...root.childNodes],
      track(node: HTMLElement) {
        restore.push(remember(node));
      },
      release(current: HTMLElement) {
        if (current !== root && current.parentNode === host)
          current.replaceWith(root);
        for (const undo of restore) undo();
        claimed.delete(root);
      }
    };
  }
  return undefined;
}

export type ClaimedControl = ReturnType<typeof claimControl>;
