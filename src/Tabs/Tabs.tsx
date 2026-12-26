import React, { forwardRef, useMemo } from 'react';

import { noOp } from '../common/utils';
import type { CommonStyledProps } from '../types';
import { handleTabKeyDown } from './keyboard';
import type { TabProps } from './Tab';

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
      onKeyDown,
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
      const tabs = React.Children.toArray(children).filter(
        (child): child is React.ReactElement<TabProps> =>
          React.isValidElement<TabProps>(child)
      );
      const enabled = ({ props }: React.ReactElement<TabProps>) =>
        !props.disabled &&
        props['aria-disabled'] !== true &&
        props['aria-disabled'] !== 'true' &&
        !props.hidden;
      const current =
        tabs.find(tab => enabled(tab) && tab.props.value === value) ??
        tabs.find(enabled);
      const childrenWithProps = tabs.map(tab => {
        const tabOnClick = tab.props.onClick;
        return React.cloneElement(tab, {
          selected: tab.props.value === value,
          tabIndex: tab === current ? 0 : -1,
          onClick: tabOnClick
            ? (tabValue, event) => {
                tabOnClick(tabValue, event);
                onChange(tabValue, event);
              }
            : onChange
        });
      });

      const tabRows = splitToChunks(childrenWithProps, rows).map(
        (items, i) => ({
          key: i,
          tabs: items
        })
      );

      // move row containing currently selected tab to the bottom
      const currentlySelectedRowIndex = tabRows.findIndex(tabRow =>
        tabRow.tabs.some(tab => tab.props.selected)
      );
      if (currentlySelectedRowIndex >= 0) {
        const [selectedRow] = tabRows.splice(currentlySelectedRowIndex, 1);
        if (selectedRow) {
          tabRows.push(selectedRow);
        }
      }

      return tabRows;
    }, [children, onChange, rows, value]);

    return (
      <Component
        className={className ? `react95-tabs ${className}` : 'react95-tabs'}
        {...otherProps}
        data-multi-row={rows > 1 || undefined}
        onKeyDown={(event: React.KeyboardEvent<HTMLButtonElement>) => {
          onKeyDown?.(event);
          handleTabKeyDown(event);
        }}
        role='tablist'
        ref={ref}
      >
        {tabRowsToRender.map(row => (
          <div
            key={row.key}
            data-row-index={row.key}
            className='react95-tab-row'
            data-testid='tab-row'
          >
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
