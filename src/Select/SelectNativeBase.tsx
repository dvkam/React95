import { forwardRef, useLayoutEffect, useMemo, useRef } from 'react';

import useForkRef from '../common/hooks/useForkRef';
import { observeReset } from '../common/observeReset';
import { keyedOptions } from './options';
import type { SelectNativeProps } from './Select.types';
import { DropdownButton, type SelectFrame } from './SelectFrame';
import { useSelectOptions } from './useSelectOptions';

export function createSelectNative(Frame: typeof SelectFrame) {
  const SelectNative = forwardRef<HTMLSelectElement, SelectNativeProps>(
    (
      {
        className,
        defaultValue,
        disabled = false,
        onChange,
        options: optionsProp,
        readOnly,
        shadow = false,
        style,
        value,
        variant = 'default',
        width,
        ...props
      },
      ref
    ) => {
      const options = useSelectOptions(optionsProp);
      const optionNodes = useMemo(
        () =>
          keyedOptions(options).map(({ key, option }) => (
            <option key={key} value={option.value}>
              {option.label ?? option.value}
            </option>
          )),
        [options]
      );

      const selectRef = useRef<HTMLSelectElement>(null);
      const mergedRef = useForkRef(selectRef, ref);
      const lockedIndex = useRef(-1);
      const pending = useRef<ReturnType<typeof observeReset> | null>(null);
      useLayoutEffect(() => {
        const select = selectRef.current;
        if (!select) return;

        // React only sets defaultSelected on mount. Keep the form reset
        // target up to date without changing the current selection.
        const resetIndex = options.findIndex(
          option => option.value === (value ?? defaultValue)
        );
        const initial = options.length ? Math.max(0, resetIndex) : -1;
        const index = value === undefined ? select.selectedIndex : initial;
        lockedIndex.current = index;
        let position = 0;
        for (const option of select.options) {
          const isDefault = position === resetIndex;
          position += 1;
          if (option.defaultSelected !== isDefault) {
            option.defaultSelected = isDefault;
          }
        }
        if (select.selectedIndex !== index) select.selectedIndex = index;
        const reset = observeReset(select, () => {
          lockedIndex.current = initial;
        });
        pending.current = reset;
        return () => {
          pending.current = null;
          reset.destroy();
        };
      }, [defaultValue, options, readOnly, value]);

      const handleChange: React.ChangeEventHandler<
        HTMLSelectElement
      > = event => {
        const select = event.currentTarget;
        pending.current?.flush();
        if (select.matches(':disabled') || readOnly) {
          select.selectedIndex = lockedIndex.current;
          return;
        }
        if (value === undefined) lockedIndex.current = select.selectedIndex;
        const option = options[select.selectedIndex];
        if (option) onChange?.(option, { fromEvent: event });
      };

      return (
        <Frame
          native
          data-readonly={readOnly ? '' : undefined}
          className={className}
          disabled={disabled}
          shadow={shadow}
          style={{ ...style, width: width ?? style?.width }}
          variant={variant}
        >
          <div className='kit95-select__trigger'>
            <select
              {...props}
              className='kit95-select__native'
              aria-readonly={readOnly || undefined}
              defaultValue={value === undefined ? defaultValue : undefined}
              disabled={disabled}
              onChange={handleChange}
              ref={mergedRef}
              value={value}
            >
              {optionNodes}
            </select>
            <DropdownButton variant={variant} disabled={disabled} />
          </div>
        </Frame>
      );
    }
  );
  SelectNative.displayName = 'SelectNative';
  return SelectNative;
}
