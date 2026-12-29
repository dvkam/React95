import { angularControl } from '../common/adapters/angular';
import { mountSlider } from './dom';

export type { SliderOptions, SliderMark, SliderOnChangeHandler } from './dom';
export const connectSlider = /* @__PURE__ */ angularControl(mountSlider);
