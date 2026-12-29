import React from 'react';

import type { Theme } from '../../internal/renderers/src/types';

export function ThemeButton({
  active,
  onChoose,
  theme
}: {
  active: boolean;
  onChoose: (themeName: string) => void;
  theme: Theme;
}) {
  return (
    <button
      type='button'
      className='kit95-swatch'
      data-kit95-theme={theme.name}
      aria-pressed={active}
      onClick={() => onChoose(theme.name)}
    >
      {theme.name}
    </button>
  );
}
