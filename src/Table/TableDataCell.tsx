import React from 'react';
import styled from '../common/styled';
import type { CommonStyledProps } from '../types';

const { forwardRef } = React;

type TableDataCellProps = {
  children?: React.ReactNode;
} & React.HTMLAttributes<HTMLTableCellElement> &
  CommonStyledProps;

const StyledTd = styled.td`
  padding: 0 8px;
`;

const TableDataCell = forwardRef<HTMLTableCellElement, TableDataCellProps>(
  function TableDataCell({ children, ...otherProps }, ref) {
    return (
      <StyledTd ref={ref} {...otherProps}>
        {children}
      </StyledTd>
    );
  }
);

TableDataCell.displayName = 'TableDataCell';

export { TableDataCell, type TableDataCellProps };
