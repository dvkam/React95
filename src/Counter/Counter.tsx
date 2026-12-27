import { forwardRef } from 'react';

import { mergeClassName, type LayoutComponent } from '../common/layout';
import type { CommonStyledProps, Sizes } from '../types';

export const COUNTER_CLASS_NAME = 'kit95-counter';

type CounterProps = {
  minLength?: number;
  size?: Sizes | 'xl';
  value?: number;
} & React.HTMLAttributes<HTMLDivElement> &
  CommonStyledProps;

// Top, middle, bottom, upper left, upper right, lower left and lower right.
// CSS lights the segments according to data-digit.
const segments = (
  <>
    <i />
    <i />
    <i />
    <i />
    <i />
    <i />
    <i />
  </>
);

const Counter = forwardRef<HTMLDivElement, CounterProps>(
  (
    { as = 'div', className, value = 0, minLength = 3, size = 'md', ...props },
    ref
  ) => {
    const Component = as as React.ElementType;
    const digits =
      value < 0
        ? `-${String(-value).padStart(minLength - 1, '0')}`
        : String(value).padStart(minLength, '0');

    return (
      <Component
        {...props}
        className={mergeClassName(COUNTER_CLASS_NAME, className)}
        data-size={size}
        ref={ref}
      >
        {Array.from(digits, (digit, index) => (
          <span data-digit={digit} key={index}>
            <span>{digit}</span>
            {/\d/.test(digit) && segments}
          </span>
        ))}
      </Component>
    );
  }
) as LayoutComponent<HTMLDivElement, CounterProps>;

Counter.displayName = 'Counter';

export { Counter, type CounterProps };
