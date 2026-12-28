import { keepInputDraft, vueControl } from '../common/adapters/vue';
import { mountSlider } from './dom';

export type { SliderOptions, SliderMark, SliderOnChangeHandler } from './dom';
export const Slider = /* @__PURE__ */ vueControl(
  'Slider',
  mountSlider,
  keepInputDraft
);
