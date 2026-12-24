import React from 'react';

import styled from '../common/styled';
import { createBorderStyles, createBoxStyles } from '../common';
import type { CommonStyledProps } from '../types';

const { forwardRef } = React;

type TabBodyProps = {
  children: React.ReactNode;
} & React.HTMLAttributes<HTMLDivElement> &
  CommonStyledProps;

const StyledTabBody = styled.div`
  ${createBoxStyles()}
  ${createBorderStyles()}
  position: relative;
  display: block;
  height: 100%;
  padding: 16px;
  font-size: 1rem;
`;
const TabBody = forwardRef<HTMLDivElement, TabBodyProps>(
  ({ children, ...otherProps }, ref) => {
    return (
      <StyledTabBody ref={ref} {...otherProps}>
        {children}
      </StyledTabBody>
    );
  }
);

TabBody.displayName = 'TabBody';

export { TabBody, type TabBodyProps };
