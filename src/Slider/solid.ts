import { solidControl } from '../common/adapters/solid';
import { mountSlider } from './dom';

export type { SliderOptions, SliderMark, SliderOnChangeHandler } from './dom';
export const createSlider = /* @__PURE__ */ solidControl(mountSlider);
