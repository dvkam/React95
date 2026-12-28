import { forwardRef, type ElementType } from 'react';

import { mergeClassName, type LayoutComponent } from '../common/layout';
import type { CommonStyledProps, Sizes } from '../types';

export const MENU_LIST_ITEM_CLASS_NAME = 'kit95-menu-item';

type MenuListItemProps = {
  disabled?: boolean;
  square?: boolean;
  primary?: boolean;
  size?: Sizes;
} & React.HTMLAttributes<HTMLLIElement> &
  CommonStyledProps;

const MenuListItem = forwardRef<HTMLLIElement, MenuListItemProps>(
  (
    {
      as = 'li',
      className,
      disabled,
      primary,
      size = 'lg',
      square,
      onClick,
      role = 'menuitem',
      'aria-disabled': ariaDisabled,
      tabIndex,
      ...props
    },
    ref
  ) => {
    const Component = as as ElementType;
    const isButton =
      as === 'button' || ('$target' in props && props.$target === 'button');
    const blocked =
      disabled || ariaDisabled === true || ariaDisabled === 'true';
    return (
      <Component
        {...(isButton ? { type: 'button' } : {})}
        {...props}
        {...(as === 'a' && blocked ? { href: undefined } : {})}
        ref={ref}
        role={role}
        className={mergeClassName(MENU_LIST_ITEM_CLASS_NAME, className)}
        aria-disabled={blocked ? true : (ariaDisabled ?? disabled)}
        tabIndex={blocked ? -1 : tabIndex}
        data-primary={primary ? '' : undefined}
        data-square={square ? '' : undefined}
        data-size={size}
        onClick={
          blocked
            ? (event: React.MouseEvent) => {
                event.preventDefault();
                event.stopPropagation();
              }
            : onClick
        }
      />
    );
  }
) as LayoutComponent<HTMLLIElement, MenuListItemProps>;

MenuListItem.displayName = 'MenuListItem';
export { MenuListItem, type MenuListItemProps };
