import { createControlElements } from '../common/controlElements';
import { createRefBinding, type ElementRef } from '../common/elementProps';
import type { HydrateOptions } from '../common/hydration';
import {
  activeControls,
  attribute,
  clearHandlers,
  frame,
  nativeAttributes
} from '../common/native';
import {
  claimPicker,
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

export type { SliderMark, SliderOnChangeHandler } from './core';

export type SliderOptions = HydrateOptions &
  PickerFieldOptions &
  SliderScaleOptions &
  Omit<SliderControllerOptions, 'scale'> & {
    as?: keyof HTMLElementTagNameMap;
    ref?: ElementRef<HTMLElement>;
    defaultValue?: number;
    size?: number | string;
    ariaValueText?: string;
  };

function sliderDefaults(
  root: HTMLElement,
  input: HTMLInputElement,
  frame: SliderOptions
): SliderOptions {
  const step = root.dataset['step'] ?? input.step;
  const { '--kit95-slider-size': size, ...style } = frame.style ?? {};
  const settings: SliderOptions = {
    ...frame,
    style,
    min: Number(input.min || 0),
    max: Number(input.max || 100),
    step: step === 'null' ? null : Number(step) || 1,
    orientation:
      root.dataset['orientation'] === 'vertical' ? 'vertical' : 'horizontal',
    defaultValue: Number(input.defaultValue || input.min || 0),
    disabled: input.disabled
  };
  if (size !== undefined) settings.size = size;
  if (input.id || root.id) settings.id = input.id || root.id;
  if (input.name) settings.name = input.name;
  if (input.hasAttribute('tabindex')) settings.tabIndex = input.tabIndex;
  const form = input.getAttribute('form');
  if (form !== null) settings.form = form;
  if (root.dir === 'rtl' || root.dir === 'ltr' || root.dir === 'auto')
    settings.dir = root.dir;
  for (const [name, prop] of [
    ['aria-label', 'ariaLabel'],
    ['aria-labelledby', 'ariaLabelledBy'],
    ['aria-describedby', 'ariaDescribedBy'],
    ['aria-valuetext', 'ariaValueText']
  ] as const) {
    const value = input.getAttribute(name);
    if (value !== null) settings[prop] = value;
  }
  const ticks = root.querySelectorAll<HTMLElement>(
    ':scope > .kit95-slider-tick[data-value]'
  );
  if (ticks.length)
    settings.marks = Array.from(ticks, tick => ({
      value: Number(tick.dataset['value']),
      label: tick.textContent
    }));
  return settings;
}

export function mountSlider(host: HTMLElement, options: SliderOptions = {}) {
  const { el } = createControlElements(host.ownerDocument);
  const bind = createRefBinding<HTMLElement>();
  const claimed = claimPicker(
    host,
    options,
    options.as ?? 'div',
    SLIDER_CLASS_NAME,
    node => {
      if (
        !node.querySelector(':scope > .kit95-slider-groove') ||
        !node.querySelector(':scope > .kit95-slider-thumb')
      )
        return null;
      return node.querySelector<HTMLInputElement>(
        ':scope > input[type="range"].kit95-slider-input'
      );
    },
    true
  );
  let root = claimed?.root ?? el(options.as ?? 'div');
  activeControls.add(root);
  const input = claimed?.field ?? el('input', 'kit95-slider-input');
  // React puts the id on the frame. The standalone renderer labels the input.
  const frameId = Boolean(claimed && root.id && !input.id);
  const groove =
    claimed?.root.querySelector<HTMLElement>(':scope > .kit95-slider-groove') ??
    el('span', 'kit95-slider-groove');
  let defaults: SliderOptions | undefined;
  if (claimed) defaults = sliderDefaults(root, input, claimed.appearance);
  else {
    input.type = 'range';
    root.append(input, groove, el('span', 'kit95-slider-thumb'));
    host.append(root);
  }

  let controller: SliderController | undefined;
  let form: HTMLFormElement | null = null;
  let previous: SliderScaleOptions | undefined;
  let scale: ReturnType<typeof createSliderScale>;
  let destroyed = false;
  const mounted = () => !destroyed;
  let current = options;
  input.onkeydown = event => current.onKeyDown?.(event);

  function update(snapshot: SliderOptions) {
    if (destroyed) return;
    const next = defaults ? { ...defaults, ...snapshot } : snapshot;
    const tag = next.as ?? 'div';
    const replace = root.localName !== tag;
    const focused = replace && input.matches(':focus');
    const initial = !controller;
    if (replace) {
      controller?.destroy();
      controller = undefined;
      const previousRoot = root;
      clearHandlers(previousRoot);
      activeControls.delete(previousRoot);
      root = el(tag);
      activeControls.add(root);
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
    nativeAttributes(
      root,
      claimed ? { ...claimed.defaults, ...attributes } : attributes
    );
    frame(root, SLIDER_CLASS_NAME, next);
    updateField(root, input, next);
    attribute(frameId ? root : input, 'id', id);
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
    root.dataset['step'] = String(step === undefined ? 1 : step);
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
        tick.dataset['value'] = String(mark.value);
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
    if (initial && !claimed) input.value = input.defaultValue;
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
      activeControls.delete(root);
      if (claimed) {
        const value = input.value;
        const focused = input.matches(':focus');
        claimed.release(root);
        if (input.value !== value) input.value = value;
        if (focused && !input.matches(':focus'))
          input.focus({ preventScroll: true });
      } else root.remove();
    }
  };
}
