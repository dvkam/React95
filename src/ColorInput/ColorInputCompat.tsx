import { createScopedCompat } from '../common/compat';
import styled from '../common/styled';
import {
  COLOR_INPUT_CLASS_NAME,
  ColorInputTrigger,
  createColorInput,
  type ColorInputProps,
  type TriggerProps
} from './ColorInputBase';

import colorInputCss from './ColorInput.css?raw';

const Trigger = /* @__PURE__ */ createScopedCompat<
  HTMLDivElement,
  TriggerProps
>({
  Component: ColorInputTrigger,
  rawCss: colorInputCss,
  className: COLOR_INPUT_CLASS_NAME,
  themeKeys: [
    'borderDark',
    'borderDarkest',
    'borderLight',
    'borderLightest',
    'canvas',
    'flatDark',
    'flatLight',
    'material',
    'materialText',
    'materialTextDisabled',
    'materialTextDisabledShadow'
  ],
  displayName: 'ColorInputTrigger'
});

// The root entry also exposes this input for use outside a ColorInput.
export const StyledColorInput = styled.input`
  box-sizing: border-box;
  width: 100%;
  height: 100%;
  position: absolute;
  left: 0;
  top: 0;
  opacity: 0;
  z-index: 1;
  cursor: pointer;
  &:disabled {
    cursor: default;
  }
`;

const ColorInput = /* @__PURE__ */ createColorInput(Trigger, StyledColorInput);
export { COLOR_INPUT_CLASS_NAME, ColorInput, type ColorInputProps };
