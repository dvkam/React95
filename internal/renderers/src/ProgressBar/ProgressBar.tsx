import { forwardRef } from 'react';

import { mergeClassName, type LayoutComponent } from '../common/layout';
import type { CommonStyledProps } from '../types';

export const PROGRESS_BAR_CLASS_NAME = 'kit95-progress-bar';

type ProgressBarProps = {
  hideValue?: boolean;
  shadow?: boolean;
  value?: number;
  variant?: 'default' | 'tile';
} & React.HTMLAttributes<HTMLDivElement> &
  CommonStyledProps;

const ProgressBar = forwardRef<HTMLDivElement, ProgressBarProps>(
  (
    {
      as = 'div',
      className,
      hideValue,
      shadow = true,
      style,
      value,
      variant = 'default',
      ...props
    },
    ref
  ) => {
    const Component = as as React.ElementType;
    const percent =
      value !== undefined && Number.isFinite(value)
        ? Math.min(100, Math.max(0, value))
        : undefined;
    const label =
      !hideValue && variant !== 'tile' && percent !== undefined
        ? `${percent}%`
        : undefined;
    return (
      <Component
        ref={ref}
        role='progressbar'
        aria-valuenow={percent}
        {...props}
        className={mergeClassName(PROGRESS_BAR_CLASS_NAME, className)}
        style={{ '--kit95-progress-value': `${percent ?? 0}%`, ...style }}
        data-variant={variant}
        data-shadow={shadow ? undefined : 'false'}
      >
        <span className='kit95-progress-bar__track' aria-hidden='true'>
          <span className='kit95-progress-bar__value' data-label={label}>
            {label}
          </span>
        </span>
      </Component>
    );
  }
) as LayoutComponent<HTMLDivElement, ProgressBarProps>;

ProgressBar.displayName = 'ProgressBar';

export { ProgressBar, type ProgressBarProps };
