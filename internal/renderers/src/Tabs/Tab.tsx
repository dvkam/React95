import { forwardRef } from 'react';

import type { CommonStyledProps } from '../types';
import { TAB_CLASS_NAME } from './core';
import { getTabControlAttributes, isTabDisabled } from './layout';

type TabProps = {
  children?: React.ReactNode;
  href?: string;
  // oxlint-disable-next-line typescript/no-explicit-any
  onClick?: (value: any, event: React.MouseEvent<HTMLButtonElement>) => void;
  selected?: boolean;
  // oxlint-disable-next-line typescript/no-explicit-any
  value?: any;
} & Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'onClick' | 'value'> &
  CommonStyledProps;

const preventDefault = (event: React.MouseEvent) => event.preventDefault();

const Tab = forwardRef<HTMLButtonElement, TabProps>(
  (
    {
      value,
      onClick,
      onMouseDown,
      selected = false,
      children,
      as: Component = 'button',
      className,
      disabled,
      href,
      type,
      'aria-disabled': ariaDisabled,
      ...otherProps
    },
    ref
  ) => {
    const item = {
      disabled: disabled ?? false,
      ...(ariaDisabled !== undefined && { ariaDisabled }),
      type,
      href
    };
    const isDisabled = isTabDisabled(item);
    const nativeButton = Component === 'button';
    const attrs = getTabControlAttributes(
      item,
      selected,
      isDisabled,
      nativeButton,
      typeof Component === 'string' && !nativeButton
    );

    return (
      <Component
        role='tab'
        {...otherProps}
        className={
          className ? `${TAB_CLASS_NAME} ${className}` : TAB_CLASS_NAME
        }
        {...attrs}
        onMouseDown={isDisabled ? preventDefault : onMouseDown}
        onClick={
          isDisabled
            ? preventDefault
            : (event: React.MouseEvent<HTMLButtonElement>) =>
                onClick?.(value, event)
        }
        ref={ref}
      >
        {children}
      </Component>
    );
  }
);

Tab.displayName = 'Tab';

export { Tab, type TabProps };
