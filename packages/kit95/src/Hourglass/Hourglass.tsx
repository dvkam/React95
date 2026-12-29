import { forwardRef } from 'react';

import {
  mergeClassName,
  sizeStyle,
  type LayoutComponent
} from '../common/layout';
import type { CommonStyledProps } from '../types';

export const HOURGLASS_CLASS_NAME = 'kit95-hourglass';

type HourglassProps = {
  size?: string | number;
} & React.HTMLAttributes<HTMLDivElement> &
  CommonStyledProps;

const Hourglass = forwardRef<HTMLDivElement, HourglassProps>(
  ({ as = 'div', className, size, style, ...props }, ref) => {
    const Component = as as React.ElementType;
    return (
      <Component
        {...props}
        className={mergeClassName(HOURGLASS_CLASS_NAME, className)}
        style={sizeStyle('--kit95-hourglass-size', size, style)}
        ref={ref}
      >
        <span />
      </Component>
    );
  }
) as LayoutComponent<HTMLDivElement, HourglassProps>;

Hourglass.displayName = 'Hourglass';

export { Hourglass, type HourglassProps };
