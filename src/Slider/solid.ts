import { solidControl } from '../common/adapters/solid';
import { mountSlider } from './dom';

export type { SliderOptions } from './dom';
export const createSlider = /* @__PURE__ */ solidControl(mountSlider);
