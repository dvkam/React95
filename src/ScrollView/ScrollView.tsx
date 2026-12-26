import { forwardRef } from 'react';

import type { CommonStyledProps } from '../types';

export const SCROLL_VIEW_CLASS_NAME = 'react95-scrollview';
export const SCROLL_VIEW_CONTENT_CLASS_NAME = 'react95-scrollview-content';

type ScrollViewProps = {
  children?: React.ReactNode;
  shadow?: boolean;
} & React.HTMLAttributes<HTMLDivElement> &
  CommonStyledProps;

const ScrollView = forwardRef<HTMLDivElement, ScrollViewProps>(
  (
    {
      as = 'div',
      children,
      className,
      shadow = true,
      ...otherProps
    }: ScrollViewProps,
    ref
  ) => {
    const Component = as as React.ElementType;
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
        <div className={SCROLL_VIEW_CONTENT_CLASS_NAME}>{children}</div>
      </Component>
    );
  }
);

ScrollView.displayName = 'ScrollView';

export { ScrollView, type ScrollViewProps };
