import { createLayoutCompat } from '../common/layoutCompat';
import {
  SLIDER_CLASS_NAME,
  Slider as BaseSlider,
  type SliderProps
} from './Slider';

import sliderCss from './Slider.css?raw';

const Slider = /* @__PURE__ */ createLayoutCompat<HTMLDivElement, SliderProps>({
  Component: BaseSlider,
  rawCss: sliderCss,
  className: SLIDER_CLASS_NAME,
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
  displayName: 'Slider'
});

export { SLIDER_CLASS_NAME, Slider, type SliderProps };
export type { SliderOnChangeHandler } from './Slider';
