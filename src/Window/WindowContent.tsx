import React from 'react';
import styled from '../common/styled';
import type { CommonStyledProps } from '../types';

const { forwardRef } = React;

type WindowContentProps = {
  children?: React.ReactNode;
} & React.HTMLAttributes<HTMLDivElement> &
  CommonStyledProps;

const StyledWindowContent = styled.div`
  padding: 16px;
`;

const WindowContent = forwardRef<HTMLDivElement, WindowContentProps>(
  function WindowContent({ children, ...otherProps }, ref) {
    return (
      <StyledWindowContent ref={ref} {...otherProps}>
        {children}
      </StyledWindowContent>
    );
  }
);

WindowContent.displayName = 'WindowContent';

export { WindowContent, type WindowContentProps };
