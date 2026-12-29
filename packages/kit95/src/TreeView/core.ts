import {
  bindTreeNavigation,
  isDisabled,
  itemFrom,
  triggerFor
} from './navigation';

export const TREE_VIEW_CLASS_NAME = 'kit95-tree-view';

export type TreeNode<T> = {
  id: T;
  items?: readonly TreeNode<T>[];
  disabled?: boolean;
};

export function toggleTreeNode<T>(expanded: readonly T[], id: T): T[] {
  return expanded.includes(id)
    ? expanded.filter(item => item !== id)
    : [...expanded, id];
}

// Resolve the initial tab stop without relying on layout or a browser.
export function getTreeViewTabStop<T>(
  tree: readonly TreeNode<T>[],
  expanded: readonly T[],
  selected?: T
) {
  const open = new Set(expanded);
  function find(nodes: readonly TreeNode<T>[]): TreeNode<T> | undefined {
    for (const node of nodes) {
      if (node.disabled) continue;
      if (node.id === selected) return node;
      if (node.items && open.has(node.id)) {
        const child = find(node.items);
        if (child) return child;
      }
    }
    return undefined;
  }
  return (
    (selected !== undefined ? find(tree) : undefined) ??
    tree.find(node => !node.disabled)
  );
}

export type TreeViewControllerOptions = {
  onSelect?: (item: HTMLElement, event: MouseEvent) => void;
  onToggle?: (item: HTMLElement, expanded: boolean, event: MouseEvent) => void;
};

export function createTreeViewController(
  root: HTMLElement,
  options: TreeViewControllerOptions = {}
) {
  const events = new AbortController();
  function syncItems() {
    for (const item of root.querySelectorAll<HTMLElement>(
      '[role="treeitem"]'
    )) {
      if (item.closest('[role="tree"]') !== root) continue;
      const branch = item.querySelector(':scope > details');
      if (branch)
        item.setAttribute('aria-expanded', String(branch.hasAttribute('open')));
      else item.removeAttribute('aria-expanded');
      if (!item.hasAttribute('aria-selected'))
        item.setAttribute('aria-selected', 'false');
    }
  }
  syncItems();
  const navigation = bindTreeNavigation(root);
  root.addEventListener('keydown', navigation.keyDown, {
    signal: events.signal
  });
  root.addEventListener(
    'click',
    event => {
      const item = itemFrom(event.target, root);
      if (!item || event.defaultPrevented) return;
      const trigger = triggerFor(item);
      if (!trigger?.contains(event.target as Node)) return;
      event.preventDefault();
      if (isDisabled(item)) return;
      item.focus({ preventScroll: true });
      if (!navigation.isToggleOnly()) {
        for (const node of root.querySelectorAll(
          '[role="treeitem"][aria-selected="true"]'
        )) {
          if (node.closest('[role="tree"]') === root)
            node.setAttribute('aria-selected', 'false');
        }
        item.setAttribute('aria-selected', 'true');
        options.onSelect?.(item, event);
      }
      const branch = item.querySelector<HTMLDetailsElement>(':scope > details');
      if (branch) {
        branch.open = !branch.open;
        item.setAttribute('aria-expanded', String(branch.open));
        options.onToggle?.(item, branch.open, event);
        navigation.sync();
      }
    },
    { signal: events.signal }
  );
  return {
    sync() {
      syncItems();
      navigation.sync();
    },
    destroy() {
      events.abort();
      navigation.destroy();
    }
  };
}
