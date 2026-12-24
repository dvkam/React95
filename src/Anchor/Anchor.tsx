import React from 'react';
import styled from '../common/styled';

import type { CommonStyledProps } from '../types';

const { forwardRef } = React;

type AnchorProps = {
  children: React.ReactNode;
  underline?: boolean;
} & React.AnchorHTMLAttributes<HTMLAnchorElement> &
  CommonStyledProps;

const StyledAnchor = styled.a<{ underline: boolean }>`
  color: ${({ theme }) => theme.anchor};
  font-size: inherit;
  text-decoration: ${({ underline }) => (underline ? 'underline' : 'none')};
  &:visited {
    color: ${({ theme }) => theme.anchorVisited};
  }
`;

const Anchor = forwardRef<HTMLAnchorElement, AnchorProps>(
  ({ children, underline = true, ...otherProps }: AnchorProps, ref) => {
    return (
      <StyledAnchor ref={ref} underline={underline} {...otherProps}>
        {children}
      </StyledAnchor>
    );
  }
);

Anchor.displayName = 'Anchor';

export { Anchor, type AnchorProps };
