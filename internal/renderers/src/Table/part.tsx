import { forwardRef } from 'react';

import { mergeClassName, type LayoutComponent } from '../common/layout';
import type { CommonStyledProps } from '../types';

export function tablePart<
  E extends HTMLElement,
  P extends React.HTMLAttributes<E> & CommonStyledProps
>(tag: React.ElementType, base: string, displayName: string) {
  const Part = forwardRef<E, P>(({ as = tag, className, ...props }, ref) => {
    const Component = as as React.ElementType;
    return (
      <Component
        {...props}
        className={mergeClassName(base, className)}
        ref={ref}
      />
    );
  }) as LayoutComponent<E, P>;
  Part.displayName = displayName;
  return Part;
}
