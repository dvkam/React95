import { fireEvent } from '@testing-library/react';

import {
  createTreeViewController,
  getTreeViewTabStop,
  toggleTreeNode
} from './core';

describe('TreeView state', () => {
  it('uses the selected item only if it is visible and enabled', () => {
    const child = { id: 3 };
    const tree = [
      { id: 1, disabled: true },
      { id: 2, items: [child] }
    ];
    expect(getTreeViewTabStop(tree, [2], 3)).toBe(child);
    expect(getTreeViewTabStop(tree, [], 3)).toBe(tree[1]);
    expect(getTreeViewTabStop(tree, [2], 1)).toBe(tree[1]);
    expect(getTreeViewTabStop([], [])).toBeUndefined();
  });

  it('preserves generic identities and ancestor expansion order', () => {
    const parent = { label: 'A' };
    const child = { label: 'A' };
    const initial = [parent];
    const expanded = toggleTreeNode(initial, child);
    expect(initial).toHaveLength(1);
    expect(expanded[0]).toBe(parent);
    expect(expanded[1]).toBe(child);
    expect(toggleTreeNode(expanded, parent)[0]).toBe(child);
  });
});

describe('TreeView HTML controller', () => {
  function setup() {
    const root = document.createElement('ul');
    root.setAttribute('role', 'tree');
    root.innerHTML = `
      <li role="treeitem" aria-label="Files">
        <details>
          <summary>Files</summary>
          <ul role="group">
            <li role="treeitem"><button type="button" disabled>Blocked</button></li>
            <li role="treeitem"><button type="button">Music</button></li>
          </ul>
        </details>
      </li>
      <li role="treeitem"><button type="button">Memo</button></li>`;
    document.body.append(root);
    const onSelect = vi.fn();
    const onToggle = vi.fn();
    const controller = createTreeViewController(root, { onSelect, onToggle });
    const [branch, disabled, leaf, last] =
      root.querySelectorAll<HTMLElement>('[role="treeitem"]');
    if (!branch || !disabled || !leaf || !last)
      throw new Error('Missing fixture item');
    const press = (key: string) =>
      fireEvent.keyDown(document.activeElement ?? root, { key });
    return {
      root,
      branch,
      disabled,
      leaf,
      last,
      onSelect,
      onToggle,
      controller,
      press
    };
  }

  afterEach(() => document.body.replaceChildren());

  it('leaves pointer focus, editing and activation to controls inside a row', () => {
    const { branch, last, controller, press, onSelect } = setup();
    const editor = document.createElement('input');
    const action = document.createElement('button');
    action.textContent = 'Rename';
    last.append(editor, action);
    branch.focus();
    expect(fireEvent.mouseDown(editor)).toBe(true);
    editor.focus();
    for (const key of [
      'Home',
      'ArrowUp',
      'ArrowLeft',
      'End',
      'f',
      ' ',
      'Enter'
    ]) {
      expect(press(key)).toBe(true);
      expect(editor).toHaveFocus();
    }
    action.focus();
    expect(press(' ')).toBe(true);
    fireEvent.click(action);
    expect(onSelect).not.toHaveBeenCalled();
    last.focus();
    press('Home');
    expect(branch).toHaveFocus();
    controller.destroy();
  });

  it('connects native disclosures and skips hidden or disabled items', () => {
    const {
      root,
      branch,
      disabled,
      leaf,
      last,
      onSelect,
      onToggle,
      controller,
      press
    } = setup();
    expect(branch.tabIndex).toBe(0);
    expect(branch).toHaveAttribute('aria-expanded', 'false');
    branch.focus();
    press('ArrowDown');
    expect(last).toHaveFocus();
    press('ArrowUp');
    press('ArrowRight');
    expect(onSelect).not.toHaveBeenCalled();
    expect(onToggle).toHaveBeenLastCalledWith(
      branch,
      true,
      expect.any(MouseEvent)
    );
    press('ArrowRight');
    expect(leaf).toHaveFocus();
    expect(leaf).not.toHaveAttribute('aria-expanded');
    press(' ');
    expect(onSelect).toHaveBeenCalledWith(leaf, expect.any(MouseEvent));
    expect(leaf).toHaveAttribute('aria-selected', 'true');
    expect(disabled.tabIndex).toBe(-1);
    expect(root.querySelectorAll('[tabindex="0"]')).toHaveLength(1);
    press('ArrowLeft');
    expect(branch).toHaveFocus();
    press('ArrowLeft');
    expect(branch).toHaveAttribute('aria-expanded', 'false');
    press('m');
    expect(last).toHaveFocus();
    controller.destroy();
    press('Home');
    expect(last).toHaveFocus();
  });

  it('skips inert, hidden and nested trees that appear between arrow presses', () => {
    const { branch, last, controller, press } = setup();
    branch.focus();
    last.insertAdjacentHTML(
      'beforebegin',
      `
      <li role="treeitem" inert><button>Busy</button></li>
      <li role="treeitem" hidden><button>Hidden</button></li>
      <li role="tree"><span role="treeitem"><button>Nested</button></span></li>
    `
    );
    press('ArrowDown');
    expect(last).toHaveFocus();
    press('ArrowUp');
    expect(branch).toHaveFocus();
    controller.destroy();
  });

  it('mirrors expansion and restores focus after the caller closes a branch', () => {
    const { root, branch, leaf, controller, press } = setup();
    root.style.direction = 'rtl';
    branch.focus();
    press('ArrowLeft');
    press('ArrowLeft');
    expect(leaf).toHaveFocus();
    branch.querySelector('details')?.removeAttribute('open');
    controller.sync();
    expect(branch).toHaveFocus();
    expect(branch).toHaveAttribute('aria-expanded', 'false');
    controller.destroy();
  });

  it('keeps a tab stop when a hidden panel opens around a tree', () => {
    const { branch, controller, root } = setup();
    const panel = document.createElement('div');
    panel.hidden = true;
    document.body.append(panel);
    panel.append(root);
    controller.sync();
    panel.hidden = false;
    expect(branch.tabIndex).toBe(0);
    expect(root.querySelectorAll('[tabindex="0"]')).toHaveLength(1);
    controller.destroy();
  });

  it('prevents disabled disclosures from toggling or selecting', () => {
    const { branch, onSelect, onToggle, controller } = setup();
    branch.setAttribute('aria-disabled', 'true');
    controller.sync();
    branch.querySelector('summary')?.click();
    expect(branch.tabIndex).toBe(-1);
    expect(branch).toHaveAttribute('aria-expanded', 'false');
    expect(onSelect).not.toHaveBeenCalled();
    expect(onToggle).not.toHaveBeenCalled();
    controller.destroy();
  });
});
