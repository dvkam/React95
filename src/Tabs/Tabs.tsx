import React, { forwardRef, useMemo } from 'react';

import { noOp } from '../common/utils';
import type { CommonStyledProps } from '../types';
import {
  TABS_CLASS_NAME,
  TAB_ROW_CLASS_NAME,
  createTabsState,
  handleTabKeyDown,
  type TabDescriptor
} from './core';
import type { TabProps } from './Tab';

type TabsProps = {
  value?: TabProps['value'];
  onChange?: TabProps['onClick'];
  children?: React.ReactNode;
  rows?: number;
} & Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'onChange' | 'value'> &
  CommonStyledProps;

type ReactTabDescriptor = TabDescriptor<TabProps['value']> & {
  readonly element: React.ReactElement<TabProps>;
};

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
    const tabsState = useMemo(() => {
      const items: ReactTabDescriptor[] = React.Children.toArray(children)
        .filter((child): child is React.ReactElement<TabProps> =>
          React.isValidElement<TabProps>(child)
        )
        .map(element => {
          const {
            disabled,
            hidden,
            'aria-disabled': ariaDisabled
          } = element.props;
          return {
            element,
            value: element.props.value,
            disabled: disabled ?? false,
            ...(ariaDisabled !== undefined && { ariaDisabled }),
            hidden: hidden ?? false
          };
        });

      return createTabsState({ items, value, rows });
    }, [children, rows, value]);

    return (
      <Component
        className={
          className ? `${TABS_CLASS_NAME} ${className}` : TABS_CLASS_NAME
        }
        {...otherProps}
        data-multi-row={tabsState.isMultiRow || undefined}
        onKeyDown={(event: React.KeyboardEvent<HTMLButtonElement>) => {
          onKeyDown?.(event);
          handleTabKeyDown(event);
        }}
        role='tablist'
        ref={ref}
      >
        {tabsState.orderedRows.map(row => (
          <div
            key={row.index}
            data-row-index={row.index}
            className={TAB_ROW_CLASS_NAME}
            data-testid='tab-row'
          >
            {row.tabs.map(tab => {
              const tabElement = tab.item.element;
              const tabOnClick = tabElement.props.onClick;
              return React.cloneElement(tabElement, {
                selected: tab.selected,
                tabIndex: tab.tabIndex,
                onClick: tabOnClick
                  ? (tabValue, event) => {
                      tabOnClick(tabValue, event);
                      onChange(tabValue, event);
                    }
                  : onChange
              });
            })}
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
