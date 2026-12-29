import { createRefBinding } from '../common/elementProps';
import {
  attribute,
  clearHandlers,
  frame,
  mountContainer,
  nativeAttributes,
  setChildren,
  type ContainerOptions,
  type Content
} from '../common/native';
import { linkAttributes, type LinkOptions } from '../common/nativeLink';
import { createMenuController } from './core';

export type MenuListItemProps = ContainerOptions &
  LinkOptions & {
    disabled?: boolean;
    primary?: boolean;
    square?: boolean;
    size?: 'sm' | 'md' | 'lg';
  };
export type MenuListItemOptions = Omit<MenuListItemProps, 'children'> & {
  id: string;
  label: Content | readonly Content[];
};
export type MenuListOptions = ContainerOptions & {
  items?: readonly MenuListItemOptions[];
  inline?: boolean;
  fullWidth?: boolean;
  shadow?: boolean;
  manageFocus?: boolean;
  onSelect?: (id: string, event: MouseEvent) => void;
};

function renderItem(element: HTMLElement, options: MenuListItemProps) {
  const item = element;
  const disabled =
    Boolean(options.disabled) || item.getAttribute('aria-disabled') === 'true';
  item.role = options.role ?? 'menuitem';
  if (item.localName === 'button') item.setAttribute('type', 'button');
  if (item.localName === 'a') linkAttributes(item, options, disabled);
  item.setAttribute('aria-disabled', String(disabled));
  item.toggleAttribute('data-primary', Boolean(options.primary));
  item.toggleAttribute('data-square', Boolean(options.square));
  item.dataset['size'] = options.size ?? 'lg';
  if (disabled) {
    item.tabIndex = -1;
    item.onclick = event => {
      event.preventDefault();
      event.stopPropagation();
    };
  }
  setChildren(item, options.children);
}

export function mountMenuListItem(
  host: HTMLElement,
  options: MenuListItemProps = {}
) {
  return mountContainer(host, options, 'li', 'kit95-menu-item', renderItem);
}

export function mountMenuList(
  host: HTMLElement,
  options: MenuListOptions = {}
) {
  const nodes = new Map<string, HTMLElement>();
  const refs = new Map<
    string,
    {
      ref: NonNullable<ContainerOptions['ref']>;
      bind: ReturnType<typeof createRefBinding<HTMLElement>>;
    }
  >();
  let list: HTMLElement;
  let controller: ReturnType<typeof createMenuController> | undefined;
  let destroyed = false;
  let revision = 0;

  function validate(next: MenuListOptions) {
    const items = next.items ?? [];
    const ids = new Map(items.map(item => [item.id, item.ref]));
    if (ids.size !== items.length)
      throw new Error('MenuList requires unique item IDs.');
    return ids;
  }
  let requested = validate(options);

  function renderItems(root: HTMLElement, next: MenuListOptions) {
    for (const [id, node] of nodes) {
      if (requested.has(id)) continue;
      clearHandlers(node);
      nodes.delete(id);
    }
    if (!next.items) {
      setChildren(root, next.children);
      return;
    }
    const children = next.items.map(({ id, label, ...props }) => {
      const tag = props.as ?? 'li';
      const previous = nodes.get(id);
      let node = previous;
      if (!node || node.localName !== tag) {
        if (previous) clearHandlers(previous);
        node = host.ownerDocument.createElement(tag);
        nodes.set(id, node);
      }
      frame(node, 'kit95-menu-item', props);
      nativeAttributes(node, {
        ...props,
        onClick(event) {
          props.onClick?.(event);
          if (!destroyed && !event.defaultPrevented && nodes.get(id) === node)
            next.onSelect?.(id, event);
        }
      });
      renderItem(node, { ...props, children: label });
      return node;
    });
    setChildren(root, children);
  }

  function render(element: HTMLElement, next: MenuListOptions) {
    const root = element;
    const role = next.role ?? 'menu';
    const managed =
      next.manageFocus !== false && (role === 'menu' || role === 'menubar');
    if (!managed || list !== root) {
      controller?.destroy();
      controller = undefined;
    }
    list = root;
    root.role = role;
    attribute(
      root,
      'aria-orientation',
      next['aria-orientation'] ?? (next.inline ? 'horizontal' : undefined)
    );
    root.toggleAttribute('data-inline', Boolean(next.inline));
    root.toggleAttribute('data-full-width', Boolean(next.fullWidth));
    root.toggleAttribute('data-shadow', Boolean(next.shadow));
    root.onkeydown = event => {
      next.onKeyDown?.(event);
      if (!event.defaultPrevented) controller?.handleKeyDown(event);
    };
    renderItems(root, next);
    if (managed) {
      if (controller) controller.sync();
      else controller = createMenuController(root, { listenForKeys: false });
    }
  }

  function bindItems(next: MenuListOptions, version: number) {
    // A surviving item can hand its ref to an earlier sibling.
    for (const [id, { ref, bind }] of refs) {
      if (requested.get(id) === ref) continue;
      refs.delete(id);
      bind();
      if (version !== revision) return;
    }
    for (const { id, ref } of next.items ?? []) {
      if (!ref) continue;
      const bind = refs.get(id)?.bind ?? createRefBinding<HTMLElement>();
      refs.set(id, { ref, bind });
      bind(ref, nodes.get(id));
      if (version !== revision) return;
    }
  }

  const control = mountContainer(
    host,
    options,
    'ul',
    'kit95-menu-list',
    render
  );
  bindItems(options, revision);
  return {
    update(next: MenuListOptions) {
      if (destroyed) return;
      requested = validate(next);
      const version = ++revision;
      const focused = list.querySelector<HTMLElement>(':focus');
      const focusedId =
        focused &&
        Array.from(nodes).find(([, node]) => node.contains(focused))?.[0];
      control.update(next);
      if (version !== revision) return;
      if (focused && controller) {
        const blocked =
          '[aria-disabled="true"],[hidden],[inert],[aria-hidden="true"]';
        if (!list.contains(focused) || focused.closest(blocked)) {
          const replacement =
            focusedId == null ? undefined : nodes.get(focusedId);
          if (replacement && !replacement.matches(blocked)) replacement.focus();
          else controller.focusFirst();
        }
      }
      if (version === revision) bindItems(next, version);
    },
    focusFirst() {
      controller?.focusFirst();
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      revision++;
      controller?.destroy();
      for (const node of nodes.values()) clearHandlers(node);
      nodes.clear();
      for (const { bind } of refs.values()) bind();
      refs.clear();
      control.destroy();
    }
  };
}
