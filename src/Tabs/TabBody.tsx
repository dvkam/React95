import React from 'react';

import type { CommonStyledProps } from '../types';

const { forwardRef } = React;

type TabBodyProps = {
  children: React.ReactNode;
} & React.HTMLAttributes<HTMLDivElement> &
  CommonStyledProps;

const TabBody = forwardRef<HTMLDivElement, TabBodyProps>(
  ({ children, as: Component = 'div', className, ...otherProps }, ref) => {
    return (
      <Component
        className={
          className ? `react95-tab-body ${className}` : 'react95-tab-body'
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
