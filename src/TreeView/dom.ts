import { createControlElements, setText } from '../common/controlElements';
import { TREE_VIEW_CLASS_NAME, toggleTreeNode } from './core';
import { bindTreeNavigation } from './navigation';

type NodeId = string | number;

export type TreeViewItem = {
  id: NodeId;
  label: string;
  icon?: string | HTMLElement;
  disabled?: boolean;
  items?: readonly TreeViewItem[];
};

export type TreeViewOptions = {
  ariaLabel: string;
  tree: readonly TreeViewItem[];
  className?: string;
  dir?: 'ltr' | 'rtl';
  disabled?: boolean;
  defaultExpanded?: readonly NodeId[];
  defaultSelected?: NodeId;
  expanded?: readonly NodeId[];
  selected?: NodeId | null;
  onNodeSelect?: (event: MouseEvent, id: NodeId) => void;
  onNodeToggle?: (event: MouseEvent, ids: NodeId[]) => void;
  onKeyDown?: (event: KeyboardEvent) => void;
};

export function mountTreeView(host: HTMLElement, options: TreeViewOptions) {
  const { el } = createControlElements(host.ownerDocument);
  const root = el('ul');
  root.role = 'tree';
  const navigation = bindTreeNavigation(root);
  let current = options;
  let expanded = options.defaultExpanded ?? [];
  let selected = options.defaultSelected;
  let destroyed = false;

  root.onkeydown = event => {
    current.onKeyDown?.(event);
    if (!destroyed) navigation.keyDown(event);
  };

  function createItem(id: NodeId, branch: boolean) {
    const row = el('li', 'kit95-tree-item');
    row.role = 'treeitem';
    const icon = el('span', 'kit95-tree-icon');
    icon.setAttribute('aria-hidden', 'true');
    const text = el('span', 'kit95-tree-text kit95-switch__label');
    const title = el(
      branch ? 'label' : 'button',
      'kit95-tree-title kit95-switch'
    );
    title.append(icon, text);
    const details = branch ? el('details', 'kit95-tree-details') : null;
    const group = branch ? el('ul', 'kit95-tree-group') : null;
    const trigger = branch ? el('summary', 'kit95-tree-summary') : title;
    trigger.tabIndex = -1;
    if (details && group) {
      group.role = 'group';
      trigger.append(title);
      details.append(trigger);
      row.append(details);
    } else {
      title.setAttribute('type', 'button');
      row.append(title);
    }

    trigger.onclick = event => {
      event.preventDefault();
      if (row.hasAttribute('aria-disabled')) return;
      row.focus({ preventScroll: true });
      const choose = !navigation.isToggleOnly();
      const next = branch
        ? toggleTreeNode(current.expanded ?? expanded, id)
        : null;
      if (choose && current.selected === undefined) selected = id;
      if (next && current.expanded === undefined) expanded = next;
      update(current);
      if (choose) current.onNodeSelect?.(event, id);
      if (next && !destroyed) current.onNodeToggle?.(event, next);
    };
    return { row, title, icon, text, trigger, details, group };
  }

  let rows = new Map<NodeId, ReturnType<typeof createItem>>();

  function update(next: TreeViewOptions) {
    if (destroyed) return;
    current = next;
    root.className = next.className
      ? TREE_VIEW_CLASS_NAME + ' ' + next.className
      : TREE_VIEW_CLASS_NAME;
    root.setAttribute('aria-label', next.ariaLabel);
    if (next.dir) root.dir = next.dir;
    else root.removeAttribute('dir');
    if (next.disabled) root.setAttribute('aria-disabled', 'true');
    else root.removeAttribute('aria-disabled');

    const open = new Set(next.expanded ?? expanded);
    const choice = next.selected === undefined ? selected : next.selected;
    const retained = new Map<NodeId, ReturnType<typeof createItem>>();

    function render(
      parent: HTMLUListElement,
      items: readonly TreeViewItem[],
      disabled: boolean
    ) {
      items.forEach((item, index) => {
        if (retained.has(item.id))
          throw new Error('TreeView requires unique item IDs.');
        const branch = Boolean(item.items?.length);
        const previous = rows.get(item.id);
        const record =
          previous && Boolean(previous.details) === branch
            ? previous
            : createItem(item.id, branch);
        retained.set(item.id, record);
        const { row, title, icon, text, details, group } = record;
        const inactive = disabled || Boolean(item.disabled);
        if (inactive) row.setAttribute('aria-disabled', 'true');
        else row.removeAttribute('aria-disabled');
        row.setAttribute('aria-selected', String(choice === item.id));
        row.setAttribute('aria-label', item.label);
        title.toggleAttribute('data-disabled', inactive);
        if (!branch) title.toggleAttribute('disabled', inactive);
        setText(text, item.label);
        if (typeof item.icon === 'object') {
          if (icon.firstChild !== item.icon) icon.replaceChildren(item.icon);
        } else if (
          icon.firstElementChild ||
          icon.textContent !== (item.icon ?? '')
        ) {
          icon.replaceChildren(item.icon ?? '');
        }
        const before = parent.children.item(index);
        if (before !== row) parent.insertBefore(row, before);
        if (details && group && item.items) {
          details.open = open.has(item.id);
          row.setAttribute('aria-expanded', String(details.open));
          if (details.open) {
            if (!group.parentNode) details.append(group);
            render(group, item.items, inactive);
          } else group.remove();
        }
      });
    }

    render(root, next.tree, Boolean(next.disabled));
    for (const [id, record] of rows) {
      if (retained.get(id) === record) continue;
      record.trigger.onclick = null;
      record.row.remove();
    }
    rows = retained;
    navigation.sync();
  }

  update(options);
  host.append(root);
  return {
    update,
    destroy() {
      destroyed = true;
      navigation.destroy();
      root.onkeydown = null;
      for (const { trigger } of rows.values()) trigger.onclick = null;
      rows.clear();
      root.remove();
    }
  };
}
