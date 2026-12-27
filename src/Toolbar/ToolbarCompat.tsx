import { createLayoutCompat } from '../common/layoutCompat';
import {
  TOOLBAR_CLASS_NAME,
  Toolbar as BaseToolbar,
  type ToolbarProps
} from './Toolbar';

import toolbarCss from './Toolbar.css?raw';

const Toolbar = /* @__PURE__ */ createLayoutCompat<
  HTMLDivElement,
  ToolbarProps
>({
  Component: BaseToolbar,
  rawCss: toolbarCss,
  className: TOOLBAR_CLASS_NAME,
  displayName: 'Toolbar'
});

export { TOOLBAR_CLASS_NAME, Toolbar, type ToolbarProps };
