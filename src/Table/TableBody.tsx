import React from 'react';
import styled from '../common/styled';
import { insetShadow } from '../common';
import type { CommonStyledProps } from '../types';

const { forwardRef } = React;

type TableBodyProps = {
  children?: React.ReactNode;
} & React.HTMLAttributes<HTMLTableSectionElement> &
  CommonStyledProps;

const StyledTableBody = styled.tbody`
  background: ${({ theme }) => theme.canvas};
  display: table-row-group;
  box-shadow: ${insetShadow};
  overflow-y: auto;
`;

const TableBody = forwardRef<HTMLTableSectionElement, TableBodyProps>(
  function TableBody({ children, ...otherProps }, ref) {
    return (
      <StyledTableBody ref={ref} {...otherProps}>
        {children}
      </StyledTableBody>
    );
  }
);

TableBody.displayName = 'TableBody';

export { TableBody, type TableBodyProps };
