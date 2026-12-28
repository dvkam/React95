import { createControlElements } from '../common/controlElements';
import { createRefBinding, type ElementRef } from '../common/elementProps';
import {
  attribute,
  clearHandlers,
  frame,
  nativeAttributes
} from '../common/native';
import { updateField, type PickerFieldOptions } from '../common/pickerFields';
import { getSize } from '../common/utils';
import {
  createSliderController,
  createSliderScale,
  SLIDER_CLASS_NAME,
  type SliderController,
  type SliderControllerOptions,
  type SliderScaleOptions
} from './core';

export type { SliderMark, SliderOnChangeHandler } from './core';

export type SliderOptions = PickerFieldOptions &
  SliderScaleOptions &
  Omit<SliderControllerOptions, 'scale'> & {
    as?: keyof HTMLElementTagNameMap;
    ref?: ElementRef<HTMLElement>;
    defaultValue?: number;
    size?: number | string;
    ariaValueText?: string;
  };

export function mountSlider(host: HTMLElement, options: SliderOptions = {}) {
  const { el } = createControlElements(host.ownerDocument);
  const bind = createRefBinding<HTMLElement>();
  let root = el(options.as ?? 'div');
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
  const mounted = () => !destroyed;
  let current = options;
  input.onkeydown = event => current.onKeyDown?.(event);

  function update(next: SliderOptions) {
    if (destroyed) return;
    const tag = next.as ?? 'div';
    const replace = root.localName !== tag;
    const focused = replace && input.matches(':focus');
    const initial = !controller;
    if (replace) {
      controller?.destroy();
      controller = undefined;
      const previousRoot = root;
      clearHandlers(previousRoot);
      root = el(tag);
      root.append(...previousRoot.childNodes);
      previousRoot.replaceWith(root);
    }
    current = next;
    const {
      id,
      tabIndex,
      ariaLabel,
      ariaLabelledBy,
      ariaDescribedBy,
      ariaValueText,
      'aria-label': label,
      'aria-labelledby': labelledBy,
      'aria-describedby': describedBy,
      'aria-valuetext': valueText,
      onKeyDown: _onKeyDown,
      ...attributes
    } = next;
    nativeAttributes(root, attributes);
    frame(root, SLIDER_CLASS_NAME, next);
    updateField(root, input, next);
    attribute(input, 'id', id);
    attribute(input, 'tabindex', tabIndex);
    attribute(input, 'aria-label', label ?? ariaLabel);
    attribute(input, 'aria-labelledby', labelledBy ?? ariaLabelledBy);
    attribute(input, 'aria-describedby', describedBy ?? ariaDescribedBy);
    attribute(input, 'aria-valuetext', valueText ?? ariaValueText);
    attribute(input, 'aria-disabled', next.disabled || undefined);
    if (
      next.size !== undefined &&
      !root.style.getPropertyValue('--kit95-slider-size')
    )
      root.style.setProperty('--kit95-slider-size', getSize(next.size));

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
      while (input.nextElementSibling && input.nextElementSibling !== groove)
        input.nextElementSibling.remove();
      const side = orientation === 'vertical' ? 'bottom' : 'insetInlineStart';
      for (const mark of scale.marks) {
        const tick = el('span', 'kit95-slider-tick');
        tick.setAttribute('aria-hidden', 'true');
        tick.dataset['testid'] = 'tick';
        tick.style[side] = String(scale.percent(mark.value)) + '%';
        if (mark.label) {
          const label = el('span', 'kit95-slider-mark', mark.label);
          label.dataset['testid'] = 'mark';
          tick.append(label);
        }
        root.insertBefore(tick, groove);
      }
    }
    root.toggleAttribute('data-marks', scale.marks.length > 0);
    input.defaultValue = String(
      scale.bound(next.value ?? next.defaultValue ?? scale.min)
    );
    if (initial) input.value = input.defaultValue;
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
    if (focused && !input.disabled) input.focus({ preventScroll: true });
    if (mounted()) bind(current.ref, root);
  }

  update(options);
  return {
    update,
    destroy() {
      if (destroyed) return;
      destroyed = true;
      controller?.destroy();
      clearHandlers(root);
      input.onkeydown = null;
      bind();
      root.remove();
    }
  };
}
