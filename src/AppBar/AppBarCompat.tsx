import { createLayoutCompat } from '../common/layoutCompat';
import {
  APP_BAR_CLASS_NAME,
  AppBar as BaseAppBar,
  type AppBarProps
} from './AppBar';

import appBarCss from './AppBar.css?raw';

const AppBar = /* @__PURE__ */ createLayoutCompat<HTMLElement, AppBarProps>({
  Component: BaseAppBar,
  tag: 'header',
  rawCss: appBarCss,
  className: APP_BAR_CLASS_NAME,
  themeKeys: [
    'borderDark',
    'borderDarkest',
    'borderLight',
    'borderLightest',
    'material',
    'materialText'
  ],
  displayName: 'AppBar'
});

export { APP_BAR_CLASS_NAME, AppBar, type AppBarProps };
