import { createSliderScale, type SliderScale } from './scale';

export type SliderOnChangeHandler = (value: number) => void;

export type SliderControllerOptions = {
  scale?: SliderScale;
  value?: number | undefined;
  onChange?: SliderOnChangeHandler | undefined;
  onChangeCommitted?: SliderOnChangeHandler | undefined;
};

type SliderKey = Pick<
  KeyboardEvent,
  | 'altKey'
  | 'ctrlKey'
  | 'metaKey'
  | 'key'
  | 'keyCode'
  | 'defaultPrevented'
  | 'preventDefault'
  | 'target'
>;

// The range owns focus, form submission and reset. The scale owns snapping,
// including mark-only values and an endpoint between two regular steps.
export function connectSlider(
  root: HTMLElement,
  options: SliderControllerOptions,
  keyboard: 'native' | 'delegated'
) {
  const range = root.querySelector<HTMLInputElement>('input[type=range]');
  if (!range) throw new Error('Slider requires a range input');
  const input = range;
  const doc = root.ownerDocument;
  const listeners = new AbortController();
  const { signal } = listeners;
  let drag: AbortController | undefined;
  let current = options;
  let proposed: number | undefined;
  let resetRoot: Node | undefined;
  let scale =
    options.scale ??
    createSliderScale({
      min: Number(input.min),
      max: input.max === '' ? 100 : Number(input.max),
      step: Number(input.step) || 1,
      orientation:
        root.dataset['orientation'] === 'vertical' ? 'vertical' : 'horizontal'
    });
  const disabled = () => input.matches(':disabled');
  const rtl = () => doc.defaultView?.getComputedStyle(root).direction === 'rtl';

  function paint(value: number) {
    const next = scale.bound(value);
    input.value = String(next);
    input.setAttribute('aria-valuenow', String(next));
    root.style.setProperty(
      '--kit95-slider-position',
      String(scale.percent(next)) + '%'
    );
  }

  function cancel() {
    proposed = undefined;
    drag?.abort();
    drag = undefined;
  }

  function sync(next: SliderControllerOptions) {
    const tree = input.getRootNode();
    if (tree !== resetRoot) {
      resetRoot?.removeEventListener('reset', reset, true);
      tree.addEventListener('reset', reset, { capture: true, signal });
      resetRoot = tree;
    }
    current = next;
    if (next.scale) scale = next.scale;
    root.setAttribute('data-orientation', scale.orientation);
    input.setAttribute('aria-orientation', scale.orientation);
    input.min = String(scale.min);
    input.max = String(scale.max);
    input.step = 'any';
    if (next.value !== undefined)
      input.defaultValue = String(scale.bound(next.value));
    paint(next.value ?? input.valueAsNumber);
    if (disabled()) cancel();
  }

  function change(value: number) {
    paint(current.value ?? value);
    current.onChange?.(value);
  }

  function commit(value: number) {
    proposed = undefined;
    if (!disabled() && !signal.aborted) current.onChangeCommitted?.(value);
  }

  function keyDown(event: SliderKey, composing: boolean) {
    if (
      event.target !== input ||
      disabled() ||
      event.defaultPrevented ||
      composing ||
      event.keyCode === 229 ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey
    )
      return;
    const value = scale.keyValue(input.valueAsNumber, event.key, rtl());
    if (value === undefined) return;
    event.preventDefault();
    change(value);
    commit(value);
  }

  // Pointer events are followed by compatibility mouse or touch events.
  // Keep a single active drag and ignore all other fingers until it ends.
  function begin(point: MouseEvent | Touch) {
    if (drag || disabled()) return;
    const active = new AbortController();
    drag = active;
    const config = { signal: active.signal };
    input.focus({ preventScroll: true });
    if (drag !== active || signal.aborted) return;
    const reverse = rtl();
    const read = (p: MouseEvent | Touch) =>
      scale.pointerValue(p, root.getBoundingClientRect(), reverse);
    let last: number | undefined;
    function move(p: MouseEvent | Touch) {
      if (disabled()) {
        cancel();
        return;
      }
      last = read(p);
      if (last !== undefined) change(last);
    }
    function finish(p: MouseEvent | Touch) {
      cancel();
      if (disabled()) return;
      const value = read(p);
      if (value === undefined) return;
      if (last !== value) change(value);
      commit(value);
    }
    if ('pointerId' in point) {
      const match = (e: PointerEvent) => e.pointerId === point.pointerId;
      doc.addEventListener(
        'pointermove',
        e => {
          if (match(e)) move(e);
        },
        config
      );
      doc.addEventListener(
        'pointerup',
        e => {
          if (match(e)) finish(e);
        },
        config
      );
      doc.addEventListener(
        'pointercancel',
        e => {
          if (match(e)) cancel();
        },
        config
      );
    } else if ('identifier' in point) {
      const match = (e: TouchEvent) =>
        Array.from(e.changedTouches).find(
          t => t.identifier === point.identifier
        );
      doc.addEventListener(
        'touchmove',
        e => {
          const t = match(e);
          if (t) move(t);
        },
        config
      );
      doc.addEventListener(
        'touchend',
        e => {
          const t = match(e);
          if (t) finish(t);
        },
        config
      );
      doc.addEventListener(
        'touchcancel',
        e => {
          if (match(e)) cancel();
        },
        config
      );
    } else {
      doc.addEventListener('mousemove', move, config);
      doc.addEventListener('mouseup', finish, config);
    }
    doc.defaultView?.addEventListener('blur', cancel, config);
    move(point);
  }

  root.addEventListener(
    'pointerdown',
    event => {
      if (event.button === 0 && !event.defaultPrevented && event.isPrimary)
        begin(event);
    },
    { signal }
  );
  root.addEventListener(
    'mousedown',
    event => {
      if (event.button !== 0 || disabled() || event.defaultPrevented) return;
      event.preventDefault();
      begin(event);
    },
    { signal }
  );
  root.addEventListener(
    'touchstart',
    event => {
      if (disabled() || event.defaultPrevented) return;
      event.preventDefault();
      const point = event.changedTouches[0];
      if (point) begin(point);
    },
    { signal, passive: false }
  );
  if (keyboard === 'native')
    input.addEventListener(
      'keydown',
      event => keyDown(event, event.isComposing),
      { signal }
    );
  input.addEventListener(
    'input',
    () => {
      if (disabled()) return;
      const next = scale.snap(input.valueAsNumber);
      // A controlled input may already show its old value by the time the
      // native change event follows input. Commit the same proposal as a key.
      proposed = current.value === undefined ? undefined : next;
      change(next);
    },
    { signal }
  );
  input.addEventListener(
    'change',
    () => commit(proposed ?? input.valueAsNumber),
    {
      signal
    }
  );

  function reset(event: Event) {
    if (event.target !== input.form) return;
    function restore() {
      if (
        !event.defaultPrevented &&
        !signal.aborted &&
        event.target === input.form
      ) {
        cancel();
        paint(current.value ?? input.valueAsNumber);
      }
    }
    // A trusted reset click can flush microtasks between listeners.
    // Wait for the browser to restore the value or a later listener to cancel.
    queueMicrotask(() => {
      if (event.eventPhase) setTimeout(restore, 0);
      else restore();
    });
  }

  sync(options);

  return {
    keyDown,
    sync,
    destroy: () => {
      cancel();
      listeners.abort();
    }
  };
}
