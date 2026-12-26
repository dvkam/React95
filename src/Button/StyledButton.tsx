import { css } from 'styled-components';
import { themeToCssVarDeclarations } from '../common/compat';
import styled from '../common/styled';
import type { ThemeColorKey } from '../common/themes/css';
import type { Theme } from '../common/themes/types';
import {
  BUTTON_CLASS_NAME,
  Button as BaseButton,
  type ButtonProps
} from './Button';
import buttonCss from './Button.css?raw';

const BUTTON_THEME_KEYS: readonly ThemeColorKey[] = [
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
];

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
    const overrides = themeToCssVarDeclarations(
      theme as Partial<Theme>,
      BUTTON_THEME_KEYS
    );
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
