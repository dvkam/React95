import { forwardRef } from 'react';

import {
  mergeClassName,
  sizeStyle,
  type LayoutComponent
} from '../common/layout';
import type { CommonStyledProps, Orientation } from '../types';

export const SEPARATOR_CLASS_NAME = 'kit95-separator';

type SeparatorProps = {
  size?: string | number;
  orientation?: Orientation;
} & React.HTMLAttributes<HTMLDivElement> &
  CommonStyledProps;

const Separator = forwardRef<HTMLDivElement, SeparatorProps>(
  ({ as = 'div', className, orientation, size, style, ...props }, ref) => {
    const Component = as as React.ElementType;
    return (
      <Component
        {...props}
        className={mergeClassName(SEPARATOR_CLASS_NAME, className)}
        data-orientation={orientation}
        style={sizeStyle('--kit95-separator-size', size, style)}
        ref={ref}
      />
    );
  }
) as LayoutComponent<HTMLDivElement, SeparatorProps>;

Separator.displayName = 'Separator';

export { Separator, type SeparatorProps };
