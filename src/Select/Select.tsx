import { createScopedCompat } from '../common/compat';
import styled from '../common/styled';
import { createSelect } from './SelectBase';
import {
  SELECT_CLASS_NAME,
  SelectFrame,
  type SelectFrameProps
} from './SelectFrame';
import { createSelectNative } from './SelectNativeBase';

import selectCss from './Select.css?raw';

const Frame = /* @__PURE__ */ createScopedCompat<
  HTMLDivElement,
  SelectFrameProps
>({
  Component: SelectFrame,
  rawCss: selectCss,
  className: SELECT_CLASS_NAME,
  themeKeys: [
    'borderDark',
    'borderDarkest',
    'borderLight',
    'borderLightest',
    'canvas',
    'canvasText',
    'canvasTextInvert',
    'flatDark',
    'flatLight',
    'focusSecondary',
    'hoverBackground',
    'material',
    'materialText',
    'materialTextDisabled',
    'materialTextDisabledShadow'
  ],
  displayName: 'SelectFrame'
});

const Trigger = styled.div``;
const NativeField = styled.select``;

export const Select = /* @__PURE__ */ createSelect(Frame, Trigger);
export const SelectNative = /* @__PURE__ */ createSelectNative(
  Frame,
  NativeField
);
export { SELECT_CLASS_NAME };
export type {
  SelectNativeProps,
  SelectOption,
  SelectProps,
  SelectRef
} from './Select.types';
