import { activeControls, attribute, setChildren } from './native';

export type HydrateOptions = {
  /** Reuse a matching server-rendered control on the first mount. */
  hydrate?: boolean;
};

// Read only supported native props. In particular, value on an editable
// input is a reset default and must never become a controlled value.
const strings = [
  'id',
  'name',
  'form',
  'accessKey',
  'title',
  'dir',
  'role',
  'tabIndex',
  'href',
  'hrefLang',
  'download',
  'ping',
  'referrerPolicy',
  'rel',
  'target',
  'type',
  'formAction',
  'formEncType',
  'formMethod',
  'formTarget',
  'autoComplete',
  'placeholder',
  'autoCapitalize',
  'enterKeyHint',
  'spellCheck',
  'inputMode',
  'maxLength',
  'minLength',
  'wrap',
  'rows',
  'cols',
  'accept',
  'capture',
  'list',
  'min',
  'max',
  'pattern',
  'size',
  'step'
];
const flags = [
  'autoFocus',
  'hidden',
  'disabled',
  'formNoValidate',
  'required',
  'readOnly',
  'multiple'
];

export function nativeDefaults(node: HTMLElement) {
  const values: Record<string, string | boolean> = {};
  for (const prop of strings) {
    const value = node.getAttribute(prop);
    if (value !== null)
      values[prop] = prop === 'capture' && !value ? true : value;
  }
  for (const prop of flags) if (node.hasAttribute(prop)) values[prop] = true;
  if (node.localName === 'button') {
    values['type'] ??= 'submit';
    if (node.hasAttribute('value'))
      values['value'] = node.getAttribute('value') ?? '';
  }
  for (const { name, value } of node.attributes) {
    if (
      name === 'aria-checked' &&
      value === 'mixed' &&
      node.dataset['indeterminate'] === 'true'
    )
      continue;
    if (name === 'aria-disabled' && node.hasAttribute('data-disabled'))
      continue;
    if (name === 'aria-label') values['ariaLabel'] = value;
    else if (name === 'aria-labelledby') values['ariaLabelledBy'] = value;
    else if (name === 'aria-describedby') values['ariaDescribedBy'] = value;
    else if (name.startsWith('aria-') || name.startsWith('data-'))
      values[name] = value;
  }
  return values;
}

// The frame owns visual options, while the native field owns form attributes.
export function frameDefaults(root: HTMLElement, base: string) {
  const values: Record<string, string | boolean> = {};
  for (const prop of [
    'active',
    'disabled',
    'fullWidth',
    'indeterminate',
    'primary',
    'square'
  ]) {
    const value = root.dataset[prop];
    if (value !== undefined) values[prop] = value !== 'false';
  }
  for (const prop of ['variant', 'size']) {
    const value = root.dataset[prop];
    if (value) values[prop] = value;
  }
  for (const prop of ['shadow', 'underline'])
    if (root.dataset[prop] === 'false') values[prop] = false;
  const className = [...root.classList]
    .filter(
      token =>
        token !== base &&
        token !== 'kit95-scrollview' &&
        token !== 'kit95-switch'
    )
    .join(' ');
  const style = Object.fromEntries(
    Array.from(root.style, key => [key, root.style.getPropertyValue(key)])
  );
  return { ...values, className, style };
}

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
    if (activeControls.has(root) || !matches(root)) continue;
    const restore = [remember(root)];
    return {
      root,
      defaults: nativeDefaults(root),
      appearance: frameDefaults(root, base),
      children: [...root.childNodes],
      track(node: HTMLElement) {
        restore.push(remember(node));
      },
      release(current: HTMLElement) {
        if (current !== root && current.parentNode === host)
          current.replaceWith(root);
        for (const undo of restore) undo();
      }
    };
  }
  return undefined;
}

export type ClaimedControl = ReturnType<typeof claimControl>;
