export const VERSION_COMPARE_CLASS_NAME = 'kit95-version-compare';

export type VersionCompareSide = {
  label: string;
  src: string;
  alt: string;
  width: number;
  height: number;
  failed?: boolean;
};

export type VersionCompareOptions = {
  before: VersionCompareSide;
  after: VersionCompareSide;
  description: string;
  reveal: number;
  onRevealChange: (percent: number) => void;
  onRetryPreview?: (side: 'before' | 'after') => void;
  dir?: 'ltr' | 'rtl';
  disablePreviewDrag?: boolean;
  className?: string;
};

export const sides = ['before', 'after'] as const;
export type Side = (typeof sides)[number];

export function percent(value: number) {
  return Number.isFinite(value)
    ? Math.min(100, Math.max(0, Math.round(value)))
    : 50;
}

export function comparison(
  options: VersionCompareOptions,
  errors: Partial<Record<Side, string>>
) {
  const { before, after, className, dir, disablePreviewDrag } = options;
  const reveal = percent(options.reveal);
  const local = before.label.toLowerCase();
  const shared = after.label.toLowerCase();
  const mismatch =
    before.width * after.height !== before.height * after.width ||
    [before.width, before.height, after.width, after.height].some(
      size => !Number.isFinite(size) || size <= 0
    );
  const failed = sides.filter(
    side => options[side].failed || errors[side] === options[side].src
  );
  const fitted = mismatch || failed.length > 0;
  return {
    className: className
      ? VERSION_COMPARE_CLASS_NAME + ' ' + className
      : VERSION_COMPARE_CLASS_NAME,
    mismatch,
    fitted,
    reveal,
    failed,
    draggable: !fitted && !disablePreviewDrag,
    width: fitted
      ? ''
      : Math.round((320 * before.width) / before.height) + 12 + 'px',
    aspectRatio: fitted ? '' : `${before.width} / ${before.height}`,
    clipPath:
      fitted || !dir
        ? ''
        : dir === 'rtl'
          ? `inset(0 0 0 ${100 - reveal}%)`
          : `inset(0 ${100 - reveal}% 0 0)`,
    readout: `${reveal}% ${local}`,
    rangeLabel: `Reveal ${local} versus ${shared}`,
    valueText: `${reveal}% ${local}, ${100 - reveal}% ${shared}`,
    endpoints: [
      { label: before.label, value: 100 },
      { label: 'Equal split', value: 50 },
      { label: after.label, value: 0 }
    ],
    decrease: `Decrease ${local} reveal by 5%`,
    increase: `Increase ${local} reveal by 5%`,
    preview(side: Side) {
      const { label, width, height } = options[side];
      return {
        dimensions: `${width} × ${height} px`,
        error: failed.includes(side)
          ? mismatch
            ? `Preview unavailable for ${label}.`
            : `${label}: Failed to load`
          : '',
        retryLabel:
          failed.length > 1 ? `Retry preview for ${label}` : 'Retry preview'
      };
    }
  };
}

export function bindStepReadout(
  readout: HTMLElement,
  ...steps: HTMLButtonElement[]
) {
  function enable() {
    if (!readout.ariaLive && steps.some(step => step.matches(':focus')))
      readout.setAttribute('aria-live', 'polite');
  }
  const mute = () => readout.removeAttribute('aria-live');
  for (const step of steps) {
    step.onfocus = step.onkeydown = enable;
    step.onblur = mute;
    step.addEventListener('click', enable, true);
  }
  // The user can focus a server-rendered button before hydration.
  enable();
  return () => {
    mute();
    for (const step of steps) {
      step.onfocus = step.onkeydown = step.onblur = null;
      step.removeEventListener('click', enable, true);
    }
  };
}

// Read the current callback on every move, even when the host re-renders
// during a drag. Pointer capture keeps moves on the stage outside its bounds.
export function bindPreviewDrag(
  stage: HTMLElement,
  readout: HTMLElement,
  getOptions: () => VersionCompareOptions
) {
  let active: number | undefined;
  let previous: number | undefined;
  let captured = false;
  function move(event: PointerEvent) {
    if (event.pointerId !== active) return;
    const rect = stage.getBoundingClientRect();
    if (!rect.width) return;
    const { dir, onRevealChange } = getOptions();
    const rtl = dir ? dir === 'rtl' : stage.matches(':dir(rtl)');
    const distance = rtl
      ? rect.right - event.clientX
      : event.clientX - rect.left;
    const next = percent((100 * distance) / rect.width);
    if (previous === next) return;
    previous = next;
    // Dragging keeps focus on the last button. Mute until the next step.
    readout.removeAttribute('aria-live');
    onRevealChange(next);
  }
  function start(event: PointerEvent) {
    if (event.button !== 0 || active !== undefined) return;
    event.preventDefault();
    active = event.pointerId;
    captured = event.isTrusted;
    if (captured) stage.setPointerCapture(active);
    move(event);
  }
  function stop(event: PointerEvent) {
    if (event.pointerId !== active) return;
    active = undefined;
    previous = undefined;
  }
  stage.addEventListener('pointerdown', start);
  stage.addEventListener('pointermove', move);
  stage.addEventListener('pointerup', stop);
  stage.addEventListener('pointercancel', stop);
  stage.addEventListener('lostpointercapture', stop);
  return () => {
    if (captured && active !== undefined && stage.hasPointerCapture(active))
      stage.releasePointerCapture(active);
    stage.removeEventListener('pointerdown', start);
    stage.removeEventListener('pointermove', move);
    stage.removeEventListener('pointerup', stop);
    stage.removeEventListener('pointercancel', stop);
    stage.removeEventListener('lostpointercapture', stop);
  };
}
