import { forwardRef } from 'react';

import {
  mergeClassName,
  sizeStyle,
  type LayoutComponent
} from '../common/layout';
import type { CommonStyledProps } from '../types';

export const HANDLE_CLASS_NAME = 'kit95-handle';

type HandleProps = {
  size?: string | number;
} & React.HTMLAttributes<HTMLDivElement> &
  CommonStyledProps;

const Handle = forwardRef<HTMLDivElement, HandleProps>(
  ({ as = 'div', className, size, style, ...props }, ref) => {
    const Component = as as React.ElementType;
    return (
      <Component
        {...props}
        className={mergeClassName(HANDLE_CLASS_NAME, className)}
        style={sizeStyle('--kit95-handle-size', size, style)}
        ref={ref}
      />
    );
  }
) as LayoutComponent<HTMLDivElement, HandleProps>;

Handle.displayName = 'Handle';

export { Handle, type HandleProps };
