import { forwardRef } from 'react';

import type { CommonStyledProps } from '../types';
import { getTabAttributes, isTabDisabled } from './core';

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
    const isNativeButton = Component === 'button';
    const isNonButtonIntrinsic =
      typeof Component === 'string' && !isNativeButton;
    const isDisabled = isTabDisabled({ disabled, ariaDisabled });
    const attrs = getTabAttributes(
      {
        selected,
        disabled: isDisabled,
        hidden: Boolean(otherProps.hidden),
        tabIndex: otherProps.tabIndex === 0 ? 0 : -1,
        item: { disabled, ariaDisabled }
      },
      {
        nativeButton: isNativeButton,
        nonButtonIntrinsic: isNonButtonIntrinsic,
        href,
        type,
        styled: true,
        className
      }
    );

    return (
      <Component
        role={attrs.role}
        {...otherProps}
        className={attrs.class}
        href={attrs.href}
        type={attrs.type}
        disabled={attrs.disabled}
        aria-disabled={attrs['aria-disabled']}
        data-disabled={attrs['data-disabled']}
        aria-selected={attrs['aria-selected']}
        onMouseDown={(e: React.MouseEvent<HTMLButtonElement>) => {
          if (isDisabled) {
            e.preventDefault();
            return;
          }
          onMouseDown?.(e);
        }}
        onClick={(e: React.MouseEvent<HTMLButtonElement>) => {
          if (isDisabled) {
            e.preventDefault();
            return;
          }
          onClick?.(value, e);
        }}
        ref={ref}
      >
        {children}
      </Component>
    );
  }
);

Tab.displayName = 'Tab';

export { Tab, type TabProps };
