import { angularControl } from '../common/adapters/angular';
import { mountSlider } from './dom';

export type { SliderOptions } from './dom';
export const connectSlider = /* @__PURE__ */ angularControl(mountSlider);
