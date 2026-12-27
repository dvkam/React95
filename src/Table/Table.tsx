import { forwardRef, type ElementType } from 'react';

import { mergeClassName, type LayoutComponent } from '../common/layout';
import type { CommonStyledProps } from '../types';

export const TABLE_CLASS_NAME = 'kit95-table';

type TableProps = React.TableHTMLAttributes<HTMLTableElement> &
  CommonStyledProps;

const Table = forwardRef<HTMLTableElement, TableProps>(
  ({ as = 'table', className, ...props }, ref) => {
    const Component = as as ElementType;
    return (
      <div className='kit95-table-frame'>
        <Component
          {...props}
          className={mergeClassName(TABLE_CLASS_NAME, className)}
          ref={ref}
        />
      </div>
    );
  }
) as LayoutComponent<HTMLTableElement, TableProps>;

Table.displayName = 'Table';

export * from './TableBody';
export * from './TableDataCell';
export * from './TableHead';
export * from './TableHeadCell';
export * from './TableRow';

export { Table, type TableProps };
