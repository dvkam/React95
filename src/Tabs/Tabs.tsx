import React from 'react';

import { noOp } from '../common/utils';
import type { CommonStyledProps } from '../types';
import type { TabProps } from './Tab';

const { forwardRef, useMemo } = React;

type TabsProps = {
  value?: TabProps['value'];
  onChange?: TabProps['onClick'];
  children?: React.ReactNode;
  rows?: number;
} & Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'onChange' | 'value'> &
  CommonStyledProps;

function splitToChunks<T>(array: T[], parts: number) {
  const result = [];
  for (let i = parts; i > 0; i -= 1) {
    result.push(array.splice(0, Math.ceil(array.length / i)));
  }
  return result;
}

const Tabs = forwardRef<HTMLDivElement, TabsProps>(
  (
    {
      value,
      onChange = noOp,
      children,
      rows = 1,
      as: Component = 'div',
      className,
      ...otherProps
    },
    ref
  ) => {
    // split tabs into equal rows and assign key to each row
    const tabRowsToRender = useMemo(() => {
      const childrenWithProps =
        React.Children.map(children, child => {
          if (!React.isValidElement<TabProps>(child)) {
            return null;
          }
          const tabProps = {
            selected: child.props.value === value,
            onClick: onChange
          };
          return React.cloneElement(child, tabProps);
        }) ?? [];

      const tabRows = splitToChunks(childrenWithProps, rows).map((tabs, i) => ({
        key: i,
        tabs
      }));

      // move row containing currently selected tab to the bottom
      const currentlySelectedRowIndex = tabRows.findIndex(tabRow =>
        tabRow.tabs.some(tab => tab.props.selected)
      );
      const [selectedRow] = tabRows.splice(currentlySelectedRowIndex, 1);
      if (selectedRow) {
        tabRows.push(selectedRow);
      }

      return tabRows;
    }, [children, onChange, rows, value]);

    return (
      <Component
        className={className ? `react95-tabs ${className}` : 'react95-tabs'}
        {...otherProps}
        data-multi-row={rows > 1 || undefined}
        role='tablist'
        ref={ref}
      >
        {tabRowsToRender.map(row => (
          <div key={row.key} className='react95-tab-row' data-testid='tab-row'>
            {row.tabs}
          </div>
        ))}
      </Component>
    );
  }
);

Tabs.displayName = 'Tabs';

export * from './Tab';

export * from './TabBody';

export { Tabs, type TabsProps };
