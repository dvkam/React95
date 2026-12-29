import { forwardRef } from 'react';

import type { CommonStyledProps } from '../types';

export const SCROLL_VIEW_CLASS_NAME = 'kit95-scrollview';
export const SCROLL_VIEW_CONTENT_CLASS_NAME = 'kit95-scrollview-content';

type ScrollViewProps = {
  children?: React.ReactNode;
  scrollLabel?: string | undefined;
  shadow?: boolean;
} & React.HTMLAttributes<HTMLDivElement> &
  CommonStyledProps;

const ScrollView = forwardRef<HTMLDivElement, ScrollViewProps>(
  (
    {
      as = 'div',
      children,
      className,
      scrollLabel,
      shadow = true,
      ...otherProps
    }: ScrollViewProps,
    ref
  ) => {
    const Component = as as React.ElementType;
    const label = scrollLabel?.trim() || undefined;
    const hasScrollViewClass =
      typeof className === 'string' &&
      className.split(/\s+/).includes(SCROLL_VIEW_CLASS_NAME);
    const mergedClassName = className
      ? hasScrollViewClass
        ? className
        : `${SCROLL_VIEW_CLASS_NAME} ${className}`
      : SCROLL_VIEW_CLASS_NAME;

    return (
      <Component
        {...otherProps}
        className={mergedClassName}
        data-shadow={shadow ? undefined : 'false'}
        ref={ref}
      >
        <div
          className={SCROLL_VIEW_CONTENT_CLASS_NAME}
          role={label ? 'region' : undefined}
          aria-label={label}
          tabIndex={label ? 0 : undefined}
        >
          {children}
        </div>
      </Component>
    );
  }
);

ScrollView.displayName = 'ScrollView';

export { ScrollView, type ScrollViewProps };
