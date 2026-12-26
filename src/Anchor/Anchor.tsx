import { forwardRef } from 'react';

import type { CommonStyledProps } from '../types';

export const ANCHOR_CLASS_NAME = 'react95-anchor';

type AnchorProps = {
  children?: React.ReactNode;
  underline?: boolean;
} & React.AnchorHTMLAttributes<HTMLAnchorElement> &
  CommonStyledProps;

const Anchor = forwardRef<HTMLAnchorElement, AnchorProps>(
  (
    {
      as = 'a',
      children,
      className,
      underline = true,
      ...otherProps
    }: AnchorProps,
    ref
  ) => {
    const Component = as as React.ElementType;
    const hasAnchorClass =
      typeof className === 'string' &&
      className.split(/\s+/).includes(ANCHOR_CLASS_NAME);
    const mergedClassName = className
      ? hasAnchorClass
        ? className
        : `${ANCHOR_CLASS_NAME} ${className}`
      : ANCHOR_CLASS_NAME;

    return (
      <Component
        {...otherProps}
        className={mergedClassName}
        data-underline={underline ? undefined : 'false'}
        ref={ref}
      >
        {children}
      </Component>
    );
  }
);

Anchor.displayName = 'Anchor';

export { Anchor, type AnchorProps };
