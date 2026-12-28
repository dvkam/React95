import React, { forwardRef, useMemo } from 'react';

import type { CommonStyledProps } from '../types';
import {
  TABS_CLASS_NAME,
  TAB_ROW_CLASS_NAME,
  handleTabKeyDown,
  type TabDescriptor
} from './core';
import { mapTabRows } from './layout';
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
      onChange,
      onKeyDown,
      children,
      rows = 1,
      as: Component = 'div',
      className,
      ...otherProps
    },
    ref
  ) => {
    const tabRows = useMemo(() => {
      const items: ReactTabDescriptor[] = React.Children.toArray(children)
        .filter(React.isValidElement<TabProps>)
        .map(element => {
          const {
            disabled,
            hidden,
            'aria-disabled': ariaDisabled
          } = element.props;
          return {
            element,
            value: element.props.value as unknown,
            disabled: disabled ?? false,
            ...(ariaDisabled !== undefined && { ariaDisabled }),
            hidden: hidden ?? false
          };
        });

      return mapTabRows(
        items,
        value,
        rows,
        ({ element }, selected, tabIndex) => {
          const { onClick } = element.props;
          return React.cloneElement(element, {
            selected,
            tabIndex,
            onClick(tabValue, event) {
              if (!event.defaultPrevented) onClick?.(tabValue, event);
              if (!event.defaultPrevented) onChange?.(tabValue, event);
            }
          });
        }
      ).orderedRows;
    }, [children, rows, value, onChange]);

    return (
      // Firefox otherwise puts the scrollable list before its active tab.
      <Component
        tabIndex={-1}
        className={
          className ? `${TABS_CLASS_NAME} ${className}` : TABS_CLASS_NAME
        }
        {...otherProps}
        data-multi-row={tabRows.length > 1 || undefined}
        onKeyDown={(event: React.KeyboardEvent<HTMLButtonElement>) => {
          onKeyDown?.(event);
          handleTabKeyDown(event);
        }}
        role='tablist'
        ref={ref}
      >
        {tabRows.map(row => (
          <div
            key={row.index}
            data-row-index={row.index}
            className={TAB_ROW_CLASS_NAME}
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
