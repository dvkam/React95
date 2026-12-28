import type { TreeViewItem, TreeViewOptions } from './dom';

// The server includes the children of collapsed folders so native details
// can reveal them. The client normally builds only the visible rows.
export function treeBranches(options: unknown) {
  const snapshot = options as TreeViewOptions<unknown> | undefined;
  if (!snapshot || !Array.isArray(snapshot.tree)) return;
  const branches: TreeViewItem<unknown>[] = [];
  function visit(items: readonly TreeViewItem<unknown>[]) {
    for (const item of items) {
      if (!item.items?.length) continue;
      branches.push(item);
      visit(item.items);
    }
  }
  visit(snapshot.tree);
  return { branches, snapshot };
}

export function readDisclosures(root: Element, options: unknown) {
  const tree = treeBranches(options);
  if (!tree || tree.snapshot.expanded !== undefined) return;
  const details = root.querySelectorAll<HTMLDetailsElement>(
    'details.kit95-tree-details'
  );
  if (details.length !== tree.branches.length) return;
  const defaultExpanded: unknown[] = [];
  for (const [index, item] of tree.branches.entries()) {
    const branch = details[index];
    if (branch?.getAttribute('aria-label') !== item.label) return;
    if (branch.open) defaultExpanded.push(item.id);
  }
  return { defaultExpanded };
}
