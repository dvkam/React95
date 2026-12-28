import { vueControl } from '../common/adapters/vue';
import { mountSlider } from './dom';

export type { SliderOptions } from './dom';
export const Slider = /* @__PURE__ */ vueControl('Slider', mountSlider);
