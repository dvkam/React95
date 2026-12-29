import { forwardRef, useLayoutEffect, useRef } from 'react';

import useControlledOrUncontrolled from '../common/hooks/useControlledOrUncontrolled';
import useForkRef from '../common/hooks/useForkRef';
import { mergeClassName } from '../common/layout';
import type { CommonStyledProps } from '../types';
import {
  getTreeViewTabStop,
  toggleTreeNode,
  TREE_VIEW_CLASS_NAME
} from './core';
import { bindTreeNavigation } from './navigation';

type TreeLeaf<T = unknown> = {
  disabled?: boolean;
  icon?: React.ReactNode;
  id: T;
  items?: TreeLeaf<T>[];
  label?: string;
};

type TreeViewProps<T = unknown> = {
  defaultExpanded?: T[];
  defaultSelected?: T;
  disabled?: boolean;
  expanded?: T[];
  onNodeSelect?: (event: React.MouseEvent<HTMLElement>, id: T) => void;
  onNodeToggle?: (
    event: React.MouseEvent<HTMLElement>,
    expandedIds: T[]
  ) => void;
  selected?: T;
  tree: TreeLeaf<T>[];
} & React.HTMLAttributes<HTMLUListElement> &
  CommonStyledProps;

function TreeInner<T>(
  {
    as = 'ul',
    className,
    defaultExpanded = [],
    defaultSelected,
    disabled = false,
    expanded,
    onKeyDown,
    onNodeSelect,
    onNodeToggle,
    selected,
    tree,
    ...props
  }: TreeViewProps<T>,
  ref: React.ForwardedRef<HTMLUListElement>
) {
  const Root = as as React.ElementType;
  const [open, setOpen] = useControlledOrUncontrolled({
    defaultValue: defaultExpanded,
    onChange: onNodeToggle,
    onChangePropName: 'onNodeToggle',
    value: expanded,
    valuePropName: 'expanded'
  });
  const [choice, setChoice] = useControlledOrUncontrolled({
    defaultValue: defaultSelected,
    onChange: onNodeSelect,
    onChangePropName: 'onNodeSelect',
    value: selected,
    valuePropName: 'selected'
  });

  const root = useRef<HTMLUListElement | null>(null);
  const handleRef = useForkRef(ref, root);
  const navigation = useRef<ReturnType<typeof bindTreeNavigation> | null>(null);
  useLayoutEffect(() => {
    if (!root.current) return;
    const controller = bindTreeNavigation(root.current);
    navigation.current = controller;
    return () => {
      controller.destroy();
      navigation.current = null;
    };
  }, [Root]);
  useLayoutEffect(() => navigation.current?.sync());

  const tabStop = disabled ? undefined : getTreeViewTabStop(tree, open, choice);
  const expandedIds = new Set(open);

  function renderItems(
    items: TreeLeaf<T>[],
    parentDisabled: boolean
  ): React.ReactNode {
    return items.map((item, index) => {
      const branch = Boolean(item.items?.length);
      const isOpen = branch && expandedIds.has(item.id);
      const inactive = parentDisabled || Boolean(item.disabled);
      const key =
        typeof item.id === 'string' || typeof item.id === 'number'
          ? typeof item.id + ':' + item.id
          : index;

      function activate(event: React.MouseEvent<HTMLElement>) {
        event.preventDefault();
        if (inactive) return;
        event.currentTarget
          .closest<HTMLElement>('[role="treeitem"]')
          ?.focus({ preventScroll: true });
        if (!navigation.current?.isToggleOnly()) {
          setChoice(() => item.id);
          onNodeSelect?.(event, item.id);
        }
        if (branch) {
          const next = toggleTreeNode(open, item.id);
          setOpen(next);
          onNodeToggle?.(event, next);
        }
      }

      const title = (
        <>
          <span className='kit95-tree-icon' aria-hidden>
            {item.icon}
          </span>
          <span className='kit95-tree-text kit95-switch__label'>
            {item.label}
          </span>
        </>
      );
      const titleProps = {
        className: 'kit95-tree-title kit95-switch',
        'data-disabled': inactive ? '' : undefined
      };
      return (
        <li
          key={key}
          className='kit95-tree-item'
          role='treeitem'
          aria-label={branch ? undefined : item.label}
          aria-expanded={branch ? isOpen : undefined}
          aria-selected={choice === item.id}
          aria-disabled={inactive || undefined}
          tabIndex={item === tabStop ? 0 : -1}
        >
          {branch ? (
            <details
              className='kit95-tree-details'
              open={isOpen}
              aria-label={item.label}
            >
              <summary
                className='kit95-tree-summary'
                tabIndex={-1}
                onClick={activate}
              >
                <label {...titleProps}>{title}</label>
              </summary>
              {isOpen && item.items && (
                <ul className='kit95-tree-group' role='group'>
                  {renderItems(item.items, inactive)}
                </ul>
              )}
            </details>
          ) : (
            <button
              {...titleProps}
              type='button'
              disabled={inactive}
              tabIndex={-1}
              onClick={activate}
            >
              {title}
            </button>
          )}
        </li>
      );
    });
  }

  return (
    <Root
      {...props}
      className={mergeClassName(TREE_VIEW_CLASS_NAME, className)}
      role='tree'
      onKeyDown={(event: React.KeyboardEvent<HTMLUListElement>) => {
        onKeyDown?.(event);
        if (!event.defaultPrevented)
          navigation.current?.keyDown(event.nativeEvent);
      }}
      aria-disabled={disabled || undefined}
      ref={handleRef}
    >
      {renderItems(tree, disabled)}
    </Root>
  );
}

const TreeView = forwardRef(TreeInner) as {
  <T>(
    props: TreeViewProps<T> & React.RefAttributes<HTMLUListElement>
  ): React.ReactElement | null;
  displayName?: string;
};
TreeView.displayName = 'TreeView';

export { TREE_VIEW_CLASS_NAME, TreeView, type TreeViewProps, type TreeLeaf };
