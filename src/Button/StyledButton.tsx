import { css } from 'styled-components';

import { themeToCssVarDeclarations } from '../common/compat';
import styled from '../common/styled';
import type { ThemeColorKey } from '../common/themes/css';
import type { Theme } from '../common/themes/types';
import {
  BUTTON_CLASS_NAME,
  Button as BaseButton,
  type ButtonOwnProps,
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

type StyledButtonBaseProps = Omit<ButtonProps<'button'>, 'as'>;

type StyledButtonAttrProps = ButtonOwnProps & {
  $as?: React.ElementType;
  as?: React.ElementType;
  forwardedAs?: React.ElementType;
};

const StyledBaseButton =
  BaseButton as React.ForwardRefExoticComponent<StyledButtonBaseProps>;

// Keep BaseButton as the rendered styled target when consumers pass `as` or
// `forwardedAs` so disabled activation guards, accessible attributes, and the
// default `type="button"` run consistently for root and extended buttons.
// Set both `$as` (styled-components v5) and `as` (styled-components v5/v6).
const StyledButton = styled(StyledBaseButton).attrs<StyledButtonAttrProps>(
  ({ as, forwardedAs }) => ({
    $as: BaseButton,
    as: BaseButton,
    forwardedAs: forwardedAs ?? as
  })
)<ButtonOwnProps>`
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
