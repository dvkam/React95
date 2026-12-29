import React, { useCallback } from 'react';
import { useGlobals } from 'storybook/manager-api';

import themes from '../../packages/kit95/src/common/themes';
import { themeFor } from './constants';
import { ThemeButton } from './ThemeButton';

const {
  original,
  rainyDay,
  vaporTeal,
  theSixtiesUSA,
  olive,
  tokyoDark,
  rose,
  plum,
  matrix,
  travel,
  ...otherThemes
} = themes;

const themeList = [
  original,
  rainyDay,
  vaporTeal,
  theSixtiesUSA,
  olive,
  tokyoDark,
  rose,
  plum,
  matrix,
  travel,
  ...Object.values(otherThemes)
];

type ThemesProps = {
  active?: boolean;
};

export function ThemeList({ active }: ThemesProps) {
  const [globals, updateGlobals] = useGlobals();
  const themeName = themeFor(globals['theme']).name;

  const handleChoose = useCallback(
    (newThemeName: string) => {
      updateGlobals({ theme: newThemeName });
    },
    [updateGlobals]
  );

  if (!active) {
    return null;
  }

  return (
    <div className='kit95-swatches' data-kit95-theme='original'>
      {themeList.map(theme => (
        <ThemeButton
          active={themeName === theme.name}
          key={theme.name}
          onChoose={handleChoose}
          theme={theme}
        />
      ))}
    </div>
  );
}
