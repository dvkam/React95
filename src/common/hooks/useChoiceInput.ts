import { useCallback, useLayoutEffect, useRef } from 'react';
import type { ForwardedRef, MouseEvent, MouseEventHandler } from 'react';

import useForkRef from './useForkRef';

export function useChoiceInput(
  ref: ForwardedRef<HTMLInputElement>,
  checked: boolean | undefined,
  readOnly: boolean | undefined,
  onClick: MouseEventHandler<HTMLInputElement> | undefined
): {
  inputRef: React.RefObject<HTMLInputElement | null>;
  mergedRef: React.RefCallback<HTMLInputElement> | null;
  handleClick: MouseEventHandler<HTMLInputElement>;
} {
  const inputRef = useRef<HTMLInputElement>(null);
  const mergedRef = useForkRef(inputRef, ref);

  // React hydrates the browser's checked state even for controlled inputs.
  // Native reset and immediate FormData reads also need the latest default.
  useLayoutEffect(() => {
    const input = inputRef.current;
    if (!input || checked === undefined) return;
    if (input.checked !== checked) input.checked = checked;
    if (input.defaultChecked !== checked) input.defaultChecked = checked;
  });

  // Browsers ignore readonly for checkboxes and radios.
  const handleClick = useCallback(
    (event: MouseEvent<HTMLInputElement>) => {
      if (readOnly) event.preventDefault();
      onClick?.(event);
    },
    [readOnly, onClick]
  );
  return { inputRef, mergedRef, handleClick };
}
