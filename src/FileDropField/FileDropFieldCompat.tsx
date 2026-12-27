import { createScopedCompat } from '../common/compat';
import {
  FILE_DROP_FIELD_CLASS_NAME,
  FileDropField as BaseFileDropField,
  type FileDropFieldProps
} from './FileDropField';

import rawCss from './FileDropField.css?raw';

export * from './FileDropField';
export const FileDropField = /* @__PURE__ */ createScopedCompat<
  HTMLInputElement,
  FileDropFieldProps
>({
  Component: BaseFileDropField,
  className: FILE_DROP_FIELD_CLASS_NAME,
  rawCss,
  themeKeys: [
    'borderDark',
    'borderDarkest',
    'borderLight',
    'borderLightest',
    'material',
    'materialText',
    'canvas',
    'canvasText',
    'materialTextDisabled'
  ],
  displayName: 'FileDropField'
});
