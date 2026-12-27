import { forwardRef } from 'react';

import { createScopedCompat } from '../common/compat';
import styled from '../common/styled';
import {
  TextInput as BaseTextInput,
  TEXT_INPUT_CLASS_NAME,
  type TextInputProps
} from './TextInput';

import textInputCss from './TextInput.css?raw';

// Keep styling props from styled(TextInput) off native fields.
const Input = styled.input``;
const Textarea = styled.textarea``;
const TextInputWithTarget = forwardRef<
  HTMLInputElement | HTMLTextAreaElement,
  TextInputProps
>((props, ref) => (
  <BaseTextInput
    {...props}
    as={props.as ?? (props.multiline ? Textarea : Input)}
    ref={ref}
  />
));

const TextInput = /* @__PURE__ */ createScopedCompat<
  HTMLInputElement | HTMLTextAreaElement,
  TextInputProps
>({
  Component: TextInputWithTarget,
  rawCss: textInputCss,
  className: TEXT_INPUT_CLASS_NAME,
  themeKeys: [
    'borderDark',
    'borderDarkest',
    'borderLight',
    'borderLightest',
    'canvas',
    'canvasText',
    'flatDark',
    'flatLight',
    'material',
    'materialText',
    'materialTextDisabled',
    'materialTextDisabledShadow'
  ],
  displayName: 'TextInput'
});

export { TEXT_INPUT_CLASS_NAME, TextInput, type TextInputProps };
