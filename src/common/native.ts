import type { MountedControl } from './adapters/control';
import {
  attribute,
  createRefBinding,
  frame,
  type ElementRef,
  type NativeStyle
} from './elementProps';
import type { ClaimedControl } from './hydration';

export { attribute, frame, setStyle, type NativeStyle } from './elementProps';

type CustomAttribute = `aria-${string}` | `data-${string}`;
type Attribute = string | number | boolean | undefined;
export type Content = string | number | ChildNode;
export type NativeOptions = {
  id?: string;
  accessKey?: string;
  autoFocus?: boolean;
  className?: string;
  style?: NativeStyle;
  role?: string;
  title?: string;
  tabIndex?: number;
  dir?: 'rtl' | 'ltr' | 'auto';
  hidden?: boolean;
  ariaLabel?: string;
  ariaLabelledBy?: string;
  ariaDescribedBy?: string;
  [key: CustomAttribute]: Attribute;
  onClick?: (event: MouseEvent) => void;
  onFocus?: (event: FocusEvent) => void;
  onBlur?: (event: FocusEvent) => void;
  onKeyDown?: (event: KeyboardEvent) => void;
  onKeyUp?: (event: KeyboardEvent) => void;
  onInvalid?: (event: Event) => void;
  onTouchStart?: (event: TouchEvent) => void;
};

export type ContainerOptions = NativeOptions & {
  as?: keyof HTMLElementTagNameMap;
  ref?: ElementRef<HTMLElement>;
  children?: Content | readonly Content[];
};

// Keep native focus and blur events for the element itself. Its children
// report focus changes through the bubbling focusin and focusout events.
function childFocus(this: HTMLElement, event: FocusEvent) {
  if (event.target === this) return;
  if (event.type === 'focusin') this.onfocus?.(event);
  else this.onblur?.(event);
}

// Desktop browsers can dispatch touch events without exposing ontouchstart.
const touchStarts = new WeakMap<HTMLElement, (event: TouchEvent) => void>();

function setTouchStart(
  node: HTMLElement,
  callback?: NativeOptions['onTouchStart']
) {
  const previous = touchStarts.get(node);
  if (previous === callback) return;
  if (previous) node.removeEventListener('touchstart', previous);
  if (callback) {
    node.addEventListener('touchstart', callback);
    touchStarts.set(node, callback);
  } else touchStarts.delete(node);
}

export function nativeAttributes(node: HTMLElement, options: NativeOptions) {
  const target = node;
  attribute(node, 'id', options.id);
  attribute(node, 'accesskey', options.accessKey);
  node.toggleAttribute('autofocus', Boolean(options.autoFocus));
  attribute(node, 'role', options.role);
  attribute(node, 'title', options.title);
  attribute(node, 'tabindex', options.tabIndex);
  attribute(node, 'dir', options.dir);
  node.toggleAttribute('hidden', Boolean(options.hidden));
  for (const name of node.getAttributeNames()) {
    if (name.startsWith('aria-') || name.startsWith('data-'))
      node.removeAttribute(name);
  }
  attribute(node, 'aria-label', options.ariaLabel);
  attribute(node, 'aria-labelledby', options.ariaLabelledBy);
  attribute(node, 'aria-describedby', options.ariaDescribedBy);
  for (const name of Object.keys(options)) {
    if (name.startsWith('aria-') || name.startsWith('data-')) {
      attribute(node, name, options[name as CustomAttribute]);
    }
  }
  target.onclick = options.onClick ?? null;
  target.onfocus = options.onFocus ?? null;
  target.onblur = options.onBlur ?? null;
  target.onkeydown = options.onKeyDown ?? null;
  if (options.onFocus) target.addEventListener('focusin', childFocus);
  else target.removeEventListener('focusin', childFocus);
  if (options.onBlur) target.addEventListener('focusout', childFocus);
  else target.removeEventListener('focusout', childFocus);
  target.onkeyup = options.onKeyUp ?? null;
  target.oninvalid = options.onInvalid ?? null;
  setTouchStart(target, options.onTouchStart);
}

export function clearHandlers(node: HTMLElement) {
  const target = node;
  target.onclick = target.onfocus = target.onblur = target.onkeydown = null;
  target.removeEventListener('focusin', childFocus);
  target.removeEventListener('focusout', childFocus);
  target.onkeyup = target.oninvalid = null;
  setTouchStart(target);
}

export function asChildren(
  content: ContainerOptions['children']
): readonly Content[] {
  if (content === undefined) return [];
  return typeof content === 'object' && !('nodeType' in content)
    ? content
    : [content];
}

// A supplied Text node can move to another parent later in the same update.
// Only rewrite text created here for primitive values.
const ownedText = new WeakSet<ChildNode>();

// Leave retained children in place so a focused input keeps its selection.
export function setChildren(
  node: HTMLElement,
  children: ContainerOptions['children']
) {
  const items = asChildren(children);
  // A caller can take a rendered text node and supply it as a child.
  for (const item of items)
    if (typeof item === 'object') ownedText.delete(item);
  items.forEach((item, index) => {
    const current = node.childNodes[index];
    if (current === item) return;
    if (typeof item === 'object') {
      node.insertBefore(item, current ?? null);
    } else if (current && ownedText.has(current)) {
      if (current.nodeValue !== String(item)) current.nodeValue = String(item);
    } else {
      const text = node.ownerDocument.createTextNode(String(item));
      ownedText.add(text);
      node.insertBefore(text, current ?? null);
    }
  });
  while (node.childNodes.length > items.length) node.lastChild?.remove();
}

// Hydration never takes over a control already owned by a live mount.
export const activeControls = new WeakSet<HTMLElement>();

export function mountContainer<Options extends ContainerOptions>(
  host: HTMLElement,
  options: Options,
  tag: keyof HTMLElementTagNameMap,
  base: string,
  render: (node: HTMLElement, next: Options) => void,
  claimed?: ClaimedControl
): MountedControl<Options> {
  let root =
    claimed?.root ?? host.ownerDocument.createElement(options.as ?? tag);
  activeControls.add(root);
  const bind = createRefBinding<HTMLElement>();
  let destroyed = false;
  function renderRoot(snapshot: Options) {
    const next = claimed
      ? { ...claimed.defaults, ...claimed.appearance, ...snapshot }
      : snapshot;
    const nextTag = next.as ?? tag;
    if (root.localName !== nextTag) {
      const replacement = host.ownerDocument.createElement(nextTag);
      clearHandlers(root);
      activeControls.delete(root);
      activeControls.add(replacement);
      root.replaceWith(replacement);
      root = replacement;
    }
    nativeAttributes(root, next);
    frame(root, base, next);
    render(root, next);
  }
  function syncRef(next: Options) {
    if (!destroyed) bind(next.ref, root);
  }
  renderRoot(options);
  if (!claimed) host.append(root);
  syncRef(options);
  return {
    update(next) {
      if (destroyed) return;
      // A retained input can move into or out of a window body.
      const focused = root.querySelector<HTMLElement>(':focus');
      renderRoot(next);
      if (focused && root.contains(focused) && !focused.matches(':focus'))
        focused.focus({ preventScroll: true });
      syncRef(next);
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      bind();
      clearHandlers(root);
      activeControls.delete(root);
      if (claimed) claimed.release(root);
      else root.remove();
    }
  };
}
