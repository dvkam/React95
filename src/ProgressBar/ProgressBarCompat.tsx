import { createLayoutCompat } from '../common/layoutCompat';
import {
  ProgressBar as BaseProgressBar,
  PROGRESS_BAR_CLASS_NAME,
  type ProgressBarProps
} from './ProgressBar';

import progressBarCss from './ProgressBar.css?raw';

const ProgressBar = /* @__PURE__ */ createLayoutCompat<
  HTMLDivElement,
  ProgressBarProps
>({
  Component: BaseProgressBar,
  className: PROGRESS_BAR_CLASS_NAME,
  displayName: 'ProgressBar',
  rawCss: progressBarCss,
  themeKeys: [
    'borderDark',
    'borderLightest',
    'borderDarkest',
    'borderLight',
    'material',
    'canvas',
    'materialText',
    'materialTextInvert',
    'progress'
  ]
});

export { ProgressBar, PROGRESS_BAR_CLASS_NAME, type ProgressBarProps };
