import { clamp, getDecimalPrecision } from '../common/utils';

export type SliderMark = { value: number; label?: string };

export type SliderScaleOptions = {
  min?: number;
  max?: number;
  marks?: boolean | readonly SliderMark[];
  step?: number | null;
  orientation?: 'horizontal' | 'vertical';
};

export type SliderScale = ReturnType<typeof createSliderScale>;

export function createSliderScale({
  min = 0,
  max = 100,
  marks = false,
  step = 1,
  orientation = 'horizontal'
}: SliderScaleOptions = {}) {
  const start = Number.isFinite(min) ? min : 0;
  const end = Number.isFinite(max) ? Math.max(start, max) : start;
  const span = end - start;
  const interval = step && step > 0 && Number.isFinite(step) ? step : null;
  // A fractional origin can be more precise than the interval.
  const digits = Math.max(
    getDecimalPrecision(start),
    getDecimalPrecision(interval ?? 1)
  );
  const at = (index: number) => {
    const value = start + index * (interval ?? 0);
    return digits > 100 ? value : Number(value.toFixed(digits));
  };
  const ticks: SliderMark[] = [];
  if (marks === true && interval) {
    // Limit automatic ticks on microscopic steps. Explicit marks are independent.
    const count = Math.round(span / interval);
    if (count < 10000) {
      for (let i = 0; i <= count; i++) {
        const value = at(i);
        if (value <= end) ticks.push({ value });
      }
    }
  } else if (typeof marks !== 'boolean') {
    for (const mark of marks) {
      if (mark.value >= start && mark.value <= end) ticks.push(mark);
    }
    ticks.sort((a, b) => a.value - b.value);
  }

  function bound(value: number) {
    return Number.isFinite(value) ? clamp(value, start, end) : start;
  }

  function percent(value: number) {
    return span ? (100 * (bound(value) - start)) / span : 0;
  }

  function snap(value: number) {
    const target = bound(value);
    if (interval) {
      if (target === end) return end;
      // Preserve half-step ties such as 0.15 / 0.1.
      const offset = (target - start) / interval;
      return bound(at(Math.round(offset + Number.EPSILON * offset)));
    }
    // When two marks are equally close, choose the higher one.
    let nearest = target;
    let distance = Infinity;
    for (const mark of ticks) {
      const delta = Math.abs(mark.value - target);
      if (delta <= distance) {
        nearest = mark.value;
        distance = delta;
      }
    }
    return nearest;
  }

  function keyValue(value: number, key: string, rtl = false) {
    const reverse = orientation === 'horizontal' && rtl;
    let increase: boolean;
    switch (key) {
      case 'Home':
        return snap(start);
      case 'End':
        return snap(end);
      case 'PageUp':
      case 'PageDown':
        if (interval) {
          const page = Math.max(span / 10, interval);
          return snap(value + (key === 'PageUp' ? page : -page));
        }
        increase = key === 'PageUp';
        break;
      case 'ArrowRight':
        increase = !reverse;
        break;
      case 'ArrowLeft':
        increase = reverse;
        break;
      case 'ArrowUp':
        increase = true;
        break;
      case 'ArrowDown':
        increase = false;
        break;
      default:
        return undefined;
    }
    if (interval) return snap(value + (increase ? interval : -interval));
    const mark = increase
      ? ticks.find(m => m.value > value)
      : ticks.findLast(m => m.value < value);
    return mark?.value ?? value;
  }

  function pointerValue(
    point: { clientX: number; clientY: number },
    rect: Pick<DOMRect, 'bottom' | 'left' | 'height' | 'width'>,
    rtl = false
  ) {
    const vertical = orientation === 'vertical';
    const length = vertical ? rect.height : rect.width;
    if (!length) return undefined;
    const distance = vertical
      ? rect.bottom - point.clientY
      : point.clientX - rect.left;
    const fraction = distance / length;
    return snap(start + span * (!vertical && rtl ? 1 - fraction : fraction));
  }

  return {
    min: start,
    max: end,
    orientation,
    marks: ticks,
    bound,
    percent,
    snap,
    keyValue,
    pointerValue
  };
}
