import { forwardRef } from 'react';

import { mergeClassName, type LayoutComponent } from '../common/layout';
import type { CommonStyledProps } from '../types';

export const TOOLBAR_CLASS_NAME = 'kit95-toolbar';

type ToolbarProps = {
  noPadding?: boolean;
} & React.HTMLAttributes<HTMLDivElement> &
  CommonStyledProps;

const Toolbar = forwardRef<HTMLDivElement, ToolbarProps>(
  ({ as = 'div', className, noPadding, ...props }, ref) => {
    const Component = as as React.ElementType;
    return (
      <Component
        {...props}
        className={mergeClassName(TOOLBAR_CLASS_NAME, className)}
        data-no-padding={noPadding ? '' : undefined}
        ref={ref}
      />
    );
  }
) as LayoutComponent<HTMLDivElement, ToolbarProps>;

Toolbar.displayName = 'Toolbar';

export { Toolbar, type ToolbarProps };
