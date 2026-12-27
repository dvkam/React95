import { Button } from '../Button/StyledButton';
import { createScopedCompat } from '../common/compat';
import { NumberInput } from '../NumberInput/NumberInputCompat';
import { ScrollView } from '../ScrollView/ScrollViewCompat';
import { Select } from '../Select/Select';
import { Toolbar } from '../Toolbar/ToolbarCompat';
import { Window, WindowContent, WindowHeader } from '../Window/WindowCompat';
import {
  createDatePicker,
  DATE_PICKER_CLASS_NAME,
  type DatePickerProps
} from './DatePickerBase';

import datePickerCss from './DatePicker.css?raw';

const Base = /* @__PURE__ */ createDatePicker({
  Button,
  NumberInput,
  ScrollView,
  Select,
  Toolbar,
  Window,
  WindowContent,
  WindowHeader
});

const DatePicker = /* @__PURE__ */ createScopedCompat<
  HTMLDivElement,
  DatePickerProps
>({
  Component: Base,
  // The root components already include their own styles.
  rawCss:
    typeof datePickerCss === 'string'
      ? datePickerCss.replace(/@import[^;]*;/g, '')
      : '',
  className: DATE_PICKER_CLASS_NAME,
  themeKeys: [
    'canvas',
    'canvasText',
    'canvasTextInvert',
    'hoverBackground',
    'materialDark'
  ],
  displayName: 'DatePicker'
});

export {
  DATE_PICKER_CLASS_NAME,
  DatePicker as DatePicker__UNSTABLE,
  type DatePickerProps
};
