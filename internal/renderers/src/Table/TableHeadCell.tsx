import { forwardRef, type ElementType } from 'react';

import { mergeClassName, type LayoutComponent } from '../common/layout';
import { noOp } from '../common/utils';
import type { CommonStyledProps } from '../types';
import { getTableSortAttributes, type TableSortDirection } from './core';

type TableHeadCellProps = {
  disabled?: boolean;
  sort?: TableSortDirection | null;
  /** Render a native sort button for a plain text heading. */
  onSort?: () => void;
} & React.ThHTMLAttributes<HTMLTableCellElement> &
  CommonStyledProps;

const TableHeadCell = forwardRef<HTMLTableCellElement, TableHeadCellProps>(
  function TableHeadCell(
    {
      as = 'th',
      className,
      disabled = false,
      children,
      onClick,
      onTouchStart = noOp,
      onSort,
      sort,
      ...props
    },
    ref
  ) {
    const Component = as as ElementType;
    const sortClick: React.MouseEventHandler<HTMLButtonElement> | undefined =
      onSort;
    return (
      <Component
        aria-disabled={disabled}
        {...getTableSortAttributes(sort)}
        onClick={disabled ? undefined : onClick}
        onTouchStart={disabled ? undefined : onTouchStart}
        ref={ref}
        {...props}
        className={mergeClassName('kit95-table-heading', className)}
      >
        {sortClick ? (
          <button
            type='button'
            className='kit95-table-sort'
            disabled={disabled}
            onClick={event => {
              if (
                !event.defaultPrevented &&
                !event.currentTarget.matches(':disabled')
              )
                sortClick(event);
            }}
          >
            {children}
            <span aria-hidden='true'>
              {sort === 'asc' ? '▲' : sort === 'desc' ? '▼' : '↕'}
            </span>
          </button>
        ) : (
          <div>{children}</div>
        )}
      </Component>
    );
  }
) as LayoutComponent<HTMLTableCellElement, TableHeadCellProps>;

TableHeadCell.displayName = 'TableHeadCell';

export { TableHeadCell, type TableHeadCellProps };
