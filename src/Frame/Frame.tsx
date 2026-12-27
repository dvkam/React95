import { forwardRef } from 'react';

import { mergeClassName, type LayoutComponent } from '../common/layout';
import type { CommonStyledProps } from '../types';

export const FRAME_CLASS_NAME = 'kit95-frame';

type FrameProps = {
  shadow?: boolean;
} & (
  | {
      variant?: 'window' | 'button' | 'field' | 'status';
    }
  | {
      /** @deprecated Use 'window', 'button' or 'status' */
      variant?: 'outside' | 'inside' | 'well';
    }
) &
  React.HTMLAttributes<HTMLDivElement> &
  CommonStyledProps;

const Frame = forwardRef<HTMLDivElement, FrameProps>(
  ({ as = 'div', className, shadow, variant = 'window', ...props }, ref) => {
    const Component = as as React.ElementType;
    return (
      <Component
        {...props}
        className={mergeClassName(FRAME_CLASS_NAME, className)}
        data-shadow={shadow ? 'true' : undefined}
        data-variant={variant}
        ref={ref}
      />
    );
  }
) as LayoutComponent<HTMLDivElement, FrameProps>;

Frame.displayName = 'Frame';

export { Frame, type FrameProps };
