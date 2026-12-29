import { forwardRef } from 'react';

import type { CommonStyledProps } from '../types';
import { TAB_BODY_CLASS_NAME } from './core';

type TabBodyProps = {
  children: React.ReactNode;
} & React.HTMLAttributes<HTMLDivElement> &
  CommonStyledProps;

const TabBody = forwardRef<HTMLDivElement, TabBodyProps>(
  ({ children, as: Component = 'div', className, ...otherProps }, ref) => {
    return (
      <Component
        className={
          className
            ? `${TAB_BODY_CLASS_NAME} ${className}`
            : TAB_BODY_CLASS_NAME
        }
        ref={ref}
        {...otherProps}
      >
        {children}
      </Component>
    );
  }
);

TabBody.displayName = 'TabBody';

export { TabBody, type TabBodyProps };
