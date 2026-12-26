import { css } from 'styled-components';
import styled from '../common/styled';
import { themeCssVars } from '../common/themes/css';
import type { Theme } from '../common/themes/types';
import {
  BUTTON_CLASS_NAME,
  Button as BaseButton,
  type ButtonProps
} from './Button';
import buttonCss from './Button.css?raw';

const BUTTON_THEME_KEYS = [
  'borderDark',
  'borderDarkest',
  'borderLight',
  'borderLightest',
  'canvas',
  'checkmark',
  'flatDark',
  'flatLight',
  'material',
  'materialText',
  'materialTextDisabled',
  'materialTextDisabledShadow'
] as const;

// Scope the shared static stylesheet to this styled component so root consumers
// and ServerStyleSheet SSR get Button styles without a separate CSS import.
// Webpack/Storybook handles `./Button.css?raw` through style-loader instead of
// returning a string, so guard before transforming.
const scopedButtonCss =
  typeof buttonCss === 'string'
    ? buttonCss
        .replaceAll(':where(.react95-button)', '&')
        .replaceAll(':where(', '&:where(')
    : '';

const getThemeCssVarOverrides = (theme?: Partial<Theme>) => {
  if (!theme) {
    return '';
  }

  return BUTTON_THEME_KEYS.reduce((declarations, key) => {
    const value = theme[key];
    const cssVar = themeCssVars[key];
    if (
      typeof value === 'string' &&
      value.length > 0 &&
      value !== `var(${cssVar})`
    ) {
      return `${declarations}${cssVar}: ${value};\n`;
    }
    return declarations;
  }, '');
};

const StyledButton = styled(BaseButton).attrs<ButtonProps>(
  ({
    active = false,
    disabled = false,
    fullWidth = false,
    primary = false,
    size = 'md',
    square = false,
    variant = 'default'
  }) => ({
    className: BUTTON_CLASS_NAME,
    'data-active': active ? '' : undefined,
    'data-disabled': disabled ? '' : undefined,
    'data-full-width': fullWidth ? '' : undefined,
    'data-primary': primary ? '' : undefined,
    'data-size': size,
    'data-square': square ? '' : undefined,
    'data-variant': variant
  })
)<ButtonProps>`
  ${({ theme }) => {
    const overrides = getThemeCssVarOverrides(theme as Partial<Theme>);
    return overrides
      ? css`
          ${overrides}
        `
      : '';
  }}
  ${scopedButtonCss}
`;

StyledButton.displayName = 'Button';

const Button = StyledButton;

export { BUTTON_CLASS_NAME, Button, StyledButton, type ButtonProps };
