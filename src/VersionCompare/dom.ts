import { createControlElements, setText } from '../common/controlElements';
import {
  attribute,
  createRefBinding,
  setStyle,
  type ElementRef,
  type NativeStyle
} from '../common/elementProps';
import { generatedId } from '../common/generatedId';
import {
  bindPreviewDrag,
  bindStepReadout,
  comparison,
  percent,
  sides,
  type Side,
  type VersionCompareOptions as ComparisonOptions
} from './model';
export type { VersionCompareSide } from './model';

export type VersionCompareOptions = ComparisonOptions & {
  style?: NativeStyle;
  ref?: ElementRef<HTMLDivElement>;
};

export function mountVersionCompare(
  element: HTMLElement,
  options: VersionCompareOptions
) {
  const { el, button } = createControlElements(element.ownerDocument);
  let current = options;
  let destroyed = false;
  const mounted = () => !destroyed;
  let endDrag: (() => void) | undefined;
  const errors: Partial<Record<Side, string>> = {};
  const root = el('div');
  const bind = createRefBinding<HTMLDivElement>();

  function text(value = '') {
    const node = el('bdi', '', value);
    node.dir = 'ltr';
    return node;
  }
  function frame(variant: string) {
    const node = el('div', 'kit95-frame');
    node.dataset['variant'] = variant;
    return node;
  }

  const endpoints = el('div', 'kit95-version-compare__buttons');
  const buttons = comparison(options, errors).endpoints.map(({ value }) => {
    const action = button('');
    const label = el('bdi');
    action.append(label);
    action.onclick = () => current.onRevealChange(value);
    endpoints.append(action);
    return { action, label };
  });
  const mismatch = text(
    'Aspect ratios differ. Both revisions fit without stretching.'
  );
  const failed = el('strong', '', 'Preview unavailable');
  const preview = el('div', 'kit95-version-compare__preview');
  const field = frame('field');
  const stage = el('div', 'kit95-version-compare__stage');
  const divider = el('div', 'kit95-version-compare__divider');
  divider.ariaHidden = 'true';
  divider.append(el('span', '', '||'));
  field.append(stage);
  const slider = el('div', 'kit95-slider');
  const input = el('input', 'kit95-slider-input');
  input.type = 'range';
  input.min = '0';
  input.max = '100';
  input.step = '1';
  input.oninput = () => {
    readout.removeAttribute('aria-live');
    const next = input.valueAsNumber;
    input.value = String(percent(current.reveal));
    current.onRevealChange(next);
  };
  slider.append(
    input,
    el('span', 'kit95-slider-groove'),
    el('span', 'kit95-slider-thumb')
  );
  preview.append(field, slider);

  const controls = el('div', 'kit95-version-compare__buttons');
  const decrease = button('−');
  const increase = button('+');
  const readout = text();
  const unbindReadout = bindStepReadout(readout, decrease, increase);
  const describe = button('Describe changes');
  const description = frame('status');
  description.id = generatedId('description');
  description.hidden = true;
  const changes = text();
  description.append(changes);
  attribute(describe, 'aria-controls', description.id);
  attribute(describe, 'aria-expanded', 'false');
  describe.onclick = () => {
    description.hidden = !description.hidden;
    setText(changes, description.hidden ? '' : current.description);
    attribute(describe, 'aria-expanded', !description.hidden);
  };
  decrease.onclick = () => {
    const value = percent(current.reveal);
    if (value > 0) current.onRevealChange(percent(value - 5));
  };
  increase.onclick = () => {
    const value = percent(current.reveal);
    if (value < 100) current.onRevealChange(percent(value + 5));
  };
  controls.append(decrease, readout, increase, describe);
  root.append(endpoints, mismatch, failed, preview, controls, description);

  function revision(side: Side) {
    const figure = el('figure');
    figure.dataset['side'] = side;
    const caption = el('figcaption');
    const title = el('strong');
    const label = el('bdi');
    const dimensions = text();
    title.append(label);
    caption.append(title, dimensions);
    const error = text();
    const retry = button('Retry preview');
    retry.onclick = () => {
      describe.focus();
      if (!mounted()) return;
      delete errors[side];
      update(current);
      current.onRetryPreview?.(side);
    };
    stage.append(figure);
    let image: HTMLImageElement | undefined;
    function discard() {
      if (!image) return;
      image.onerror = null;
      image.remove();
      image = undefined;
    }
    return {
      update(view: ReturnType<typeof comparison>) {
        const data = current[side];
        const info = view.preview(side);
        if (view.fitted) {
          setText(label, data.label);
          setText(dimensions, info.dimensions);
          if (!caption.parentNode) figure.prepend(caption);
        } else caption.remove();
        if (info.error) {
          discard();
          setText(error, info.error);
          attribute(retry, 'aria-label', info.retryLabel);
          if (!retry.parentNode) figure.append(error, retry);
          return;
        }
        error.remove();
        if (retry.matches(':focus')) {
          describe.focus();
          if (!mounted()) return;
        }
        retry.remove();
        if (!image || image.getAttribute('src') !== data.src) {
          discard();
          image = el('img');
          image.draggable = false;
          image.onerror = () => {
            errors[side] = data.src;
            update(current);
          };
          image.src = data.src;
          figure.append(image);
        }
        image.alt = data.alt;
        if (side === 'before') image.style.clipPath = view.clipPath;
      },
      destroy() {
        discard();
        retry.onclick = null;
      }
    };
  }
  const revisions = sides.map(revision);
  stage.append(divider);

  function update(next: VersionCompareOptions) {
    if (!mounted()) return;
    const changed = sides.some(side => next[side].src !== current[side].src);
    current = next;
    for (const side of sides)
      if (errors[side] !== next[side].src) delete errors[side];
    const view = comparison(next, errors);
    const { reveal, fitted, draggable } = view;
    root.className = view.className;
    setStyle(root, next.style);
    attribute(root, 'dir', next.dir);
    if (
      fitted &&
      (endpoints.matches(':focus-within') ||
        [decrease, increase, input].some(item => item.matches(':focus')))
    ) {
      describe.focus();
      if (!mounted() || next !== current) return;
    }
    for (const node of [
      endpoints,
      slider,
      divider,
      decrease,
      increase,
      readout
    ])
      node.hidden = fitted;
    mismatch.hidden = !view.mismatch;
    failed.hidden = !view.failed.length;
    view.endpoints.forEach(({ label, value }, index) => {
      const item = buttons[index];
      if (!item) return;
      setText(item.label, label);
      attribute(item.action, 'aria-pressed', reveal === value);
      item.action.toggleAttribute('data-active', reveal === value);
    });
    preview.style.maxWidth = view.width;
    stage.style.aspectRatio = view.aspectRatio;
    stage.style.setProperty('--kit95-reveal', reveal + '%');
    stage.toggleAttribute('data-fitted', fitted);
    stage.toggleAttribute('data-draggable', draggable);
    for (const entry of revisions) {
      entry.update(view);
      if (!mounted() || next !== current) return;
    }
    if (changed || !draggable) {
      endDrag?.();
      endDrag = undefined;
    }
    if (draggable && !endDrag)
      endDrag = bindPreviewDrag(stage, readout, () => current);
    input.defaultValue = String(reveal);
    input.value = String(reveal);
    attribute(input, 'aria-label', view.rangeLabel);
    attribute(input, 'aria-valuetext', view.valueText);
    slider.style.setProperty('--kit95-slider-position', reveal + '%');
    attribute(decrease, 'aria-label', view.decrease);
    attribute(decrease, 'aria-disabled', reveal === 0);
    attribute(increase, 'aria-label', view.increase);
    attribute(increase, 'aria-disabled', reveal === 100);
    setText(readout, view.readout);
    if (changed) {
      description.hidden = true;
      attribute(describe, 'aria-expanded', 'false');
    }
    setText(changes, description.hidden ? '' : next.description);
    if (mounted()) bind(current.ref, root);
  }

  element.append(root);
  update(options);
  return {
    update,
    destroy() {
      destroyed = true;
      unbindReadout();
      endDrag?.();
      for (const entry of revisions) entry.destroy();
      for (const { action } of buttons) action.onclick = null;
      input.oninput = null;
      decrease.onclick = increase.onclick = describe.onclick = null;
      bind();
      root.remove();
    }
  };
}
