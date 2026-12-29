import { createControlElements, setText } from '../common/controlElements';
import { createRefBinding, type ElementRef } from '../common/elementProps';
import {
  attribute,
  clearHandlers,
  frame,
  nativeAttributes,
  setChildren,
  type Content,
  type NativeOptions
} from '../common/native';
import { TREE_VIEW_CLASS_NAME, toggleTreeNode } from './core';
import { bindTreeNavigation } from './navigation';

type NodeId = string | number;

export type TreeViewItem<T = NodeId> = {
  id: T;
  label: string;
  icon?: Content | readonly Content[];
  disabled?: boolean;
  items?: readonly TreeViewItem<T>[];
};

export type TreeViewOptions<T = NodeId> = NativeOptions & {
  ref?: ElementRef<HTMLUListElement>;
  // A tree can mix numeric and string IDs. Do not narrow T to the first node.
  tree: readonly TreeViewItem<NoInfer<T>>[];
  disabled?: boolean;
  defaultExpanded?: readonly NoInfer<T>[];
  defaultSelected?: NoInfer<T>;
  expanded?: readonly NoInfer<T>[];
  selected?: NoInfer<T> | null;
  onNodeSelect?(event: MouseEvent, id: T): void;
  onNodeToggle?(event: MouseEvent, ids: T[]): void;
};

export function mountTreeView<T = NodeId>(
  host: HTMLElement,
  options: TreeViewOptions<T>
) {
  const { el } = createControlElements(host.ownerDocument);
  const root = el('ul');
  const bindRef = createRefBinding<HTMLUListElement>();
  const navigation = bindTreeNavigation(root);
  let current = options;
  let expanded = options.defaultExpanded ?? [];
  let selected = options.defaultSelected;
  let destroyed = false;

  function keyDown(event: KeyboardEvent) {
    current.onKeyDown?.(event);
    if (!destroyed) navigation.keyDown(event);
  }

  function createItem(id: T, branch: boolean) {
    const row = el('li', 'kit95-tree-item');
    row.role = 'treeitem';
    row.tabIndex = -1;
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

    const enabled = () =>
      !destroyed && root.contains(row) && !row.hasAttribute('aria-disabled');
    trigger.onclick = event => {
      event.preventDefault();
      if (!enabled()) return;
      row.focus({ preventScroll: true });
      // A host focus handler can close the tree or disable this branch.
      if (!enabled()) return;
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

  let rows = new Map<T, ReturnType<typeof createItem>>();

  function renderOptions(next: TreeViewOptions<T>) {
    if (destroyed) return;
    current = next;
    frame(root, TREE_VIEW_CLASS_NAME, next);
    // Removing the role even briefly makes Firefox replace the accessible tree.
    nativeAttributes(root, next, 'tree');
    root.onkeydown = keyDown;
    attribute(root, 'aria-disabled', next.disabled || undefined);

    const open = new Set(next.expanded ?? expanded);
    const choice = next.selected === undefined ? selected : next.selected;
    const retained = new Map<T, ReturnType<typeof createItem>>();
    const enabled: HTMLElement[] = [];
    const blocked = root.closest('[aria-disabled="true"]');

    function render(
      parent: HTMLUListElement,
      items: readonly TreeViewItem<T>[],
      disabled: boolean
    ) {
      let before = parent.firstElementChild;
      for (const item of items) {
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
        if (!inactive && !blocked) enabled.push(row);
        if (row.hasAttribute('aria-disabled') !== inactive) {
          attribute(row, 'aria-disabled', inactive || undefined);
          title.toggleAttribute('data-disabled', inactive);
          if (!branch) title.toggleAttribute('disabled', inactive);
        }
        attribute(row, 'aria-selected', choice === item.id);
        const labeled = details ?? row;
        if (labeled.getAttribute('aria-label') !== item.label) {
          labeled.setAttribute('aria-label', item.label);
          setText(text, item.label);
        }
        if (item.icon !== undefined || icon.firstChild)
          setChildren(icon, item.icon);
        if (before !== row) parent.insertBefore(row, before);
        if (details && group && item.items) {
          const isOpen = open.has(item.id);
          if (details.open !== isOpen) details.open = isOpen;
          attribute(row, 'aria-expanded', isOpen);
          if (details.open) {
            if (!group.parentNode) details.append(group);
            render(group, item.items, inactive);
          } else group.remove();
        }
        // A child may have moved here from the next sibling position.
        before = row.nextElementSibling;
      }
    }

    render(root, next.tree, Boolean(next.disabled));
    for (const [id, record] of rows) {
      if (retained.get(id) === record) continue;
      record.trigger.onclick = null;
      record.row.remove();
    }
    rows = retained;
    // A disabled fieldset affects native buttons but leaves summaries and
    // controls inside its first legend enabled. Ask the browser in that case.
    navigation.sync(root.closest('fieldset:disabled') ? undefined : enabled);
  }

  function update(next: TreeViewOptions<T>) {
    renderOptions(next);
    if (!destroyed && current === next) bindRef(next.ref, root);
  }

  renderOptions(options);
  host.append(root);
  if (root.closest('fieldset:disabled')) navigation.sync();
  bindRef(options.ref, root);
  return {
    update,
    destroy() {
      if (destroyed) return;
      destroyed = true;
      navigation.destroy();
      bindRef();
      clearHandlers(root);
      for (const { trigger } of rows.values()) trigger.onclick = null;
      rows.clear();
      root.remove();
    }
  };
}
