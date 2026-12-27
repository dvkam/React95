import {
  forwardRef,
  type ElementType,
  type HTMLAttributes,
  type ReactNode
} from 'react';

import type { CommonStyledProps } from '../types';

export const WINDOW_HEADER_CLASS_NAME = 'react95-window-header';

type WindowHeaderProps = {
  children?: ReactNode;
  active?: boolean;
} & HTMLAttributes<HTMLDivElement> &
  CommonStyledProps;

const WindowHeader = forwardRef<HTMLDivElement, WindowHeaderProps>(
  function WindowHeader(
    { active = true, as, children, className = '', ...otherProps },
    ref
  ) {
    const Component = (as ?? 'div') as ElementType;
    const mergedClassName = className
      ? `${WINDOW_HEADER_CLASS_NAME} ${className}`
      : WINDOW_HEADER_CLASS_NAME;

    return (
      <Component
        ref={ref}
        className={mergedClassName}
        data-active={active ? 'true' : 'false'}
        {...otherProps}
      >
        {children}
      </Component>
    );
  }
);

WindowHeader.displayName = 'WindowHeader';

export { WindowHeader, type WindowHeaderProps };
