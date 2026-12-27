import {
  forwardRef,
  type ElementType,
  type HTMLAttributes,
  type ReactNode
} from 'react';

import type { CommonStyledProps } from '../types';

export const WINDOW_CONTENT_CLASS_NAME = 'react95-window-content';

type WindowContentProps = {
  children?: ReactNode;
} & HTMLAttributes<HTMLDivElement> &
  CommonStyledProps;

const WindowContent = forwardRef<HTMLDivElement, WindowContentProps>(
  function WindowContent({ as, children, className = '', ...otherProps }, ref) {
    const Component = (as ?? 'div') as ElementType;
    const mergedClassName = className
      ? `${WINDOW_CONTENT_CLASS_NAME} ${className}`
      : WINDOW_CONTENT_CLASS_NAME;

    return (
      <Component ref={ref} className={mergedClassName} {...otherProps}>
        {children}
      </Component>
    );
  }
);

WindowContent.displayName = 'WindowContent';

export { WindowContent, type WindowContentProps };
