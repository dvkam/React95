import React, { useCallback } from 'react';
import styled, { ThemeProvider } from 'styled-components';

import type { Theme } from '../../src/types';

const SwatchButton = styled.button<{ $active: boolean; theme: Theme }>`
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 36px;
  padding: 0 10px;
  font-family: inherit;
  font-size: 14px;
  cursor: pointer;
  color: ${({ theme }: { theme: Theme }) => theme.materialText};
  background: ${({ theme }: { theme: Theme }) => theme.material};
  border: 2px solid;
  border-color: ${({ $active, theme }: { $active: boolean; theme: Theme }) =>
    $active
      ? `${theme.borderDarkest} ${theme.borderLightest} ${theme.borderLightest} ${theme.borderDarkest}`
      : `${theme.borderLightest} ${theme.borderDarkest} ${theme.borderDarkest} ${theme.borderLightest}`};
  box-shadow: ${({ $active, theme }: { $active: boolean; theme: Theme }) =>
    $active
      ? `inset 1px 1px 0 ${theme.borderDark}, inset -1px -1px 0 ${theme.borderLight}`
      : `inset 1px 1px 0 ${theme.borderLight}, inset -1px -1px 0 ${theme.borderDark}`};
  font-weight: ${({ $active }) => ($active ? 'bold' : 'normal')};
`;

export function ThemeButton({
  active,
  onChoose,
  theme
}: {
  active: boolean;
  onChoose: (themeName: string) => void;
  theme: Theme;
}) {
  const handleClick = useCallback(() => {
    onChoose(theme.name);
  }, [onChoose, theme.name]);

  return (
    <ThemeProvider theme={theme}>
      <SwatchButton $active={active} onClick={handleClick} type='button'>
        {theme.name}
      </SwatchButton>
    </ThemeProvider>
  );
}
