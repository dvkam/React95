import { forwardRef, useLayoutEffect, useRef, type ElementType } from 'react';

import useForkRef from '../common/hooks/useForkRef';
import { mergeClassName, type LayoutComponent } from '../common/layout';
import type { CommonStyledProps } from '../types';
import { createMenuController } from './core';

export const MENU_LIST_CLASS_NAME = 'kit95-menu-list';

type MenuListProps = React.HTMLAttributes<HTMLUListElement> & {
  fullWidth?: boolean;
  shadow?: boolean;
  inline?: boolean;
  /** Disable when the host already manages keyboard focus. */
  manageFocus?: boolean;
} & CommonStyledProps;

const MenuList = forwardRef<HTMLUListElement, MenuListProps>(
  (
    {
      as = 'ul',
      className,
      inline,
      fullWidth,
      shadow,
      role = 'menu',
      manageFocus = true,
      onKeyDown,
      'aria-orientation': orientation,
      ...props
    },
    ref
  ) => {
    const list = useRef<HTMLUListElement>(null);
    const mergedRef = useForkRef(list, ref);
    const controller = useRef<ReturnType<typeof createMenuController> | null>(
      null
    );
    useLayoutEffect(() => {
      const node = list.current;
      if (!node || !manageFocus || (role !== 'menu' && role !== 'menubar'))
        return;
      const menu = createMenuController(node, { listenForKeys: false });
      controller.current = menu;
      return () => {
        controller.current = null;
        menu.destroy();
      };
    }, [as, manageFocus, role]);
    const Component = as as ElementType;
    return (
      <Component
        {...props}
        ref={mergedRef}
        role={role}
        className={mergeClassName(MENU_LIST_CLASS_NAME, className)}
        data-inline={inline ? '' : undefined}
        data-full-width={fullWidth ? '' : undefined}
        data-shadow={shadow ? '' : undefined}
        aria-orientation={orientation ?? (inline ? 'horizontal' : undefined)}
        onKeyDown={(event: React.KeyboardEvent<HTMLUListElement>) => {
          onKeyDown?.(event);
          if (!event.defaultPrevented)
            controller.current?.handleKeyDown(event.nativeEvent);
        }}
      />
    );
  }
) as LayoutComponent<HTMLUListElement, MenuListProps>;
MenuList.displayName = 'MenuList';

export * from './MenuListItem';
export { MenuList, type MenuListProps };
