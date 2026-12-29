import { useCallback, useLayoutEffect, useRef } from 'react';

import { resetRoot } from '../common/observeReset';
import { observeInputResetReads } from '../common/resetRead';

// Hidden inputs have no independent reset value. Wait until every reset
// listener has had a chance to cancel, then restore the committed default.
export function useSelectReset(
  inputRef: React.RefObject<HTMLInputElement | null>,
  restore: () => string | undefined
) {
  const latest = useRef(restore);
  const flush = useRef<() => void>(() => {});
  useLayoutEffect(() => {
    latest.current = restore;
  });

  useLayoutEffect(() => {
    const input = inputRef.current;
    if (!input) return undefined;
    const root = resetRoot(input);
    let pending: Event | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let stopObserving: (() => void) | undefined;

    function clear() {
      clearTimeout(timer);
      stopObserving?.();
      stopObserving = undefined;
      pending = undefined;
    }

    function acceptedValue() {
      if (pending?.eventPhase !== Event.NONE) return undefined;
      const { defaultPrevented } = pending;
      clear();
      return defaultPrevented ? undefined : latest.current();
    }

    const applyReset = () => {
      const value = acceptedValue();
      if (value !== undefined) input.value = value;
    };

    const onReset = (event: Event) => {
      if (input.form !== event.target) return;
      applyReset();
      pending = event;
      // A submit, FormData read or new selection can precede the timer.
      stopObserving = observeInputResetReads(input, acceptedValue);
      timer = setTimeout(applyReset, 0);
    };

    flush.current = applyReset;
    root.addEventListener('reset', onReset, true);
    return () => {
      root.removeEventListener('reset', onReset, true);
      clear();
      flush.current = () => {};
    };
  }, [inputRef]);

  return useCallback(() => flush.current(), []);
}
