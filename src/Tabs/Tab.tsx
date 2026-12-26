import { forwardRef } from 'react';

import type { CommonStyledProps } from '../types';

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
    const isAriaDisabled = ariaDisabled === true || ariaDisabled === 'true';
    const isDisabled = Boolean(disabled) || isAriaDisabled;
    const resolvedAriaDisabled =
      ariaDisabled !== undefined
        ? ariaDisabled
        : !isNativeButton && disabled
          ? true
          : undefined;

    return (
      <Component
        role='tab'
        {...otherProps}
        className={className ? `react95-tab ${className}` : 'react95-tab'}
        href={isDisabled ? undefined : href}
        type={isNativeButton ? (type ?? 'button') : type}
        disabled={isNonButtonIntrinsic ? undefined : disabled}
        aria-disabled={resolvedAriaDisabled}
        data-disabled={disabled ? '' : undefined}
        aria-selected={selected}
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
