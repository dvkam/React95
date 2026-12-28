import { createControlElements, setText } from '../common/controlElements';
import { mergeClassName } from '../common/layout';
import { createMenuController } from './core';

export type MenuListItemOptions = {
  id: string;
  label: string;
  disabled?: boolean;
  primary?: boolean;
  square?: boolean;
  size?: 'sm' | 'md' | 'lg';
};
export type MenuListOptions = {
  items: readonly MenuListItemOptions[];
  ariaLabel: string;
  inline?: boolean;
  fullWidth?: boolean;
  shadow?: boolean;
  dir?: 'rtl' | 'ltr';
  className?: string;
  onSelect?: (id: string, event: MouseEvent) => void;
};

export function mountMenuList(host: HTMLElement, options: MenuListOptions) {
  const { el } = createControlElements(host.ownerDocument);
  const list = el('ul');
  const nodes = new Map<string, HTMLLIElement>();
  let current = options;
  let controller: ReturnType<typeof createMenuController> | undefined;
  let destroyed = false;

  function update(next: MenuListOptions) {
    if (destroyed) return;
    const ids = new Set(next.items.map(item => item.id));
    if (ids.size !== next.items.length)
      throw new Error('MenuList requires unique item IDs.');
    const focused = list.querySelector<HTMLElement>(':focus');
    current = next;
    list.className = mergeClassName('kit95-menu-list', next.className);
    list.role = next.inline ? 'menubar' : 'menu';
    list.setAttribute('aria-label', next.ariaLabel);
    list.setAttribute(
      'aria-orientation',
      next.inline ? 'horizontal' : 'vertical'
    );
    list.toggleAttribute('data-inline', Boolean(next.inline));
    list.toggleAttribute('data-full-width', Boolean(next.fullWidth));
    list.toggleAttribute('data-shadow', Boolean(next.shadow));
    if (next.dir) list.dir = next.dir;
    else list.removeAttribute('dir');

    for (const [id, node] of nodes) {
      if (ids.has(id)) continue;
      node.onclick = null;
      node.remove();
      nodes.delete(id);
    }
    next.items.forEach(
      ({ id, label, disabled, primary, square, size }, index) => {
        let node = nodes.get(id);
        if (!node) {
          node = el('li', 'kit95-menu-item');
          node.role = 'menuitem';
          node.onclick = event => current.onSelect?.(id, event);
          nodes.set(id, node);
        }
        setText(node, label);
        node.setAttribute('aria-disabled', String(Boolean(disabled)));
        node.toggleAttribute('data-primary', Boolean(primary));
        node.toggleAttribute('data-square', Boolean(square));
        node.dataset['size'] = size ?? 'lg';
        const before = list.children.item(index);
        if (before !== node) list.insertBefore(node, before);
      }
    );
    controller ??= createMenuController(list);
    if (focused) {
      if (list.contains(focused) && !focused.matches('[aria-disabled="true"]'))
        focused.focus();
      else controller.focusFirst();
    }
  }
  update(options);
  host.append(list);
  return {
    update,
    focusFirst() {
      controller?.focusFirst();
    },
    destroy() {
      destroyed = true;
      controller?.destroy();
      for (const node of nodes.values()) node.onclick = null;
      nodes.clear();
      list.remove();
    }
  };
}
