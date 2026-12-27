import { createLayoutCompat } from '../common/layoutCompat';
import { FRAME_CLASS_NAME, Frame as BaseFrame, type FrameProps } from './Frame';

import frameCss from './Frame.css?raw';

const Frame = /* @__PURE__ */ createLayoutCompat<HTMLDivElement, FrameProps>({
  Component: BaseFrame,
  rawCss: frameCss,
  className: FRAME_CLASS_NAME,
  themeKeys: [
    'borderDark',
    'borderDarkest',
    'borderLight',
    'borderLightest',
    'canvas',
    'canvasText',
    'material',
    'materialText'
  ],
  displayName: 'Frame'
});

export { FRAME_CLASS_NAME, Frame, type FrameProps };
