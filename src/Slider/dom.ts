import { createControlElements } from '../common/controlElements';
import { mergeClassName } from '../common/layout';
import {
  attribute,
  updateField,
  type PickerFieldOptions
} from '../common/pickerFields';
import { getSize } from '../common/utils';
import {
  createSliderController,
  createSliderScale,
  SLIDER_CLASS_NAME,
  type SliderController,
  type SliderControllerOptions,
  type SliderScaleOptions
} from './core';

export type SliderOptions = PickerFieldOptions &
  SliderScaleOptions &
  Omit<SliderControllerOptions, 'scale'> & {
    defaultValue?: number;
    size?: number | string;
    ariaValueText?: string;
  };

export function mountSlider(host: HTMLElement, options: SliderOptions = {}) {
  const { el } = createControlElements(host.ownerDocument);
  const root = el('div');
  const input = el('input', 'kit95-slider-input');
  input.type = 'range';
  const groove = el('span', 'kit95-slider-groove');
  root.append(input, groove, el('span', 'kit95-slider-thumb'));
  host.append(root);

  let controller: SliderController | undefined;
  let form: HTMLFormElement | null = null;
  let previous: SliderScaleOptions | undefined;
  let scale: ReturnType<typeof createSliderScale>;
  let destroyed = false;

  function update(next: SliderOptions) {
    if (destroyed) return;
    root.className = mergeClassName(SLIDER_CLASS_NAME, next.className);
    updateField(root, input, next);
    attribute(input, 'aria-valuetext', next.ariaValueText);
    root.style.setProperty('--kit95-slider-size', getSize(next.size ?? ''));

    const { min, max, step, marks, orientation } = next;
    if (
      !previous ||
      previous.min !== min ||
      previous.max !== max ||
      previous.step !== step ||
      previous.marks !== marks ||
      previous.orientation !== orientation
    ) {
      scale = createSliderScale(next);
      previous = next;
      input.min = String(scale.min);
      input.max = String(scale.max);
      input.step = 'any';
      input.setAttribute('aria-valuemin', input.min);
      input.setAttribute('aria-valuemax', input.max);
      root.toggleAttribute('data-marks', scale.marks.length > 0);
      while (input.nextElementSibling && input.nextElementSibling !== groove)
        input.nextElementSibling.remove();
      const side = orientation === 'vertical' ? 'bottom' : 'insetInlineStart';
      for (const mark of scale.marks) {
        const tick = el('span', 'kit95-slider-tick');
        tick.setAttribute('aria-hidden', 'true');
        tick.style[side] = String(scale.percent(mark.value)) + '%';
        if (mark.label)
          tick.append(el('span', 'kit95-slider-mark', mark.label));
        root.insertBefore(tick, groove);
      }
    }
    input.defaultValue = String(
      scale.bound(next.value ?? next.defaultValue ?? scale.min)
    );
    if (!controller) input.value = input.defaultValue;
    const settings = {
      scale,
      value: next.value,
      onChange: next.onChange,
      onChangeCommitted: next.onChangeCommitted
    };
    if (controller && input.form === form) controller.sync(settings);
    else {
      controller?.destroy();
      form = input.form;
      controller = createSliderController(root, settings);
    }
  }

  update(options);
  return {
    update,
    destroy() {
      destroyed = true;
      controller?.destroy();
      root.remove();
    }
  };
}
