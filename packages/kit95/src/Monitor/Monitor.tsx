import { forwardRef } from 'react';

import { mergeClassName, type LayoutComponent } from '../common/layout';
import type { CommonStyledProps } from '../types';

export const MONITOR_CLASS_NAME = 'kit95-monitor';

type MonitorProps = {
  backgroundStyles?: React.CSSProperties;
} & React.HTMLAttributes<HTMLDivElement> &
  CommonStyledProps;

const Monitor = forwardRef<HTMLDivElement, MonitorProps>(
  ({ as = 'div', backgroundStyles, children, className, ...props }, ref) => {
    const Component = as as React.ElementType;
    return (
      <Component
        {...props}
        className={mergeClassName(MONITOR_CLASS_NAME, className)}
        ref={ref}
      >
        <div className='kit95-monitor-inner'>
          <div className='kit95-monitor-body'>
            <div
              className='kit95-monitor-screen kit95-scrollview'
              data-shadow='false'
              data-testid='background'
              style={backgroundStyles}
            >
              {children}
            </div>
          </div>
          <div className='kit95-monitor-stand' />
        </div>
      </Component>
    );
  }
) as LayoutComponent<HTMLDivElement, MonitorProps>;

Monitor.displayName = 'Monitor';

export { Monitor, type MonitorProps };
