import { forwardRef } from 'react';

import { mergeClassName, type LayoutComponent } from '../common/layout';
import type { CommonStyledProps } from '../types';

export const APP_BAR_CLASS_NAME = 'kit95-app-bar';

type AppBarProps = {
  children: React.ReactNode;
  /** @deprecated Use `position` instead */
  fixed?: boolean;
  position?: React.CSSProperties['position'];
} & React.HTMLAttributes<HTMLElement> &
  CommonStyledProps;

const AppBar = forwardRef<HTMLElement, AppBarProps>(
  (
    { as = 'header', className, fixed = true, position = 'fixed', ...props },
    ref
  ) => {
    const Component = as as React.ElementType;
    return (
      <Component
        {...props}
        className={mergeClassName(APP_BAR_CLASS_NAME, className)}
        data-position={fixed ? position : 'absolute'}
        ref={ref}
      />
    );
  }
) as LayoutComponent<HTMLElement, AppBarProps>;

AppBar.displayName = 'AppBar';

export { AppBar, type AppBarProps };
