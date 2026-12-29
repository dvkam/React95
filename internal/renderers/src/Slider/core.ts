import { connectSlider, type SliderControllerOptions } from './controller';

export type {
  SliderControllerOptions,
  SliderOnChangeHandler
} from './controller';

export {
  createSliderScale,
  type SliderMark,
  type SliderScale,
  type SliderScaleOptions
} from './scale';

export const SLIDER_CLASS_NAME = 'kit95-slider';

export type SliderController = ReturnType<typeof createSliderController>;

export function createSliderController(
  root: HTMLElement,
  options: SliderControllerOptions = {}
) {
  const { sync, destroy } = connectSlider(root, options, 'native');
  return { sync, destroy };
}
