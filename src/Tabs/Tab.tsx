import { forwardRef } from 'react';

import type { CommonStyledProps } from '../types';

type TabProps = {
  children?: React.ReactNode;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  onClick?: (value: any, event: React.MouseEvent<HTMLButtonElement>) => void;
  selected?: boolean;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  value?: any;
} & Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'onClick' | 'value'> &
  CommonStyledProps;

const Tab = forwardRef<HTMLButtonElement, TabProps>(
  (
    {
      value,
      onClick,
      selected = false,
      children,
      as: Component = 'button',
      className,
      ...otherProps
    },
    ref
  ) => {
    return (
      <Component
        className={className ? `react95-tab ${className}` : 'react95-tab'}
        type={Component === 'button' ? 'button' : undefined}
        aria-selected={selected}
        onClick={(e: React.MouseEvent<HTMLButtonElement>) =>
          otherProps['aria-disabled'] !== true &&
          otherProps['aria-disabled'] !== 'true' &&
          onClick?.(value, e)
        }
        ref={ref}
        role='tab'
        {...otherProps}
      >
        {children}
      </Component>
    );
  }
);

Tab.displayName = 'Tab';

export { Tab, type TabProps };
