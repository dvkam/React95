import { forwardRef, useLayoutEffect, useMemo, useRef } from 'react';

import useForkRef from '../common/hooks/useForkRef';
import type { SelectNativeProps } from './Select.types';
import { DropdownButton, type SelectFrame } from './SelectFrame';
import { useSelectOptions } from './useSelectOptions';

export function createSelectNative(
  Frame: typeof SelectFrame,
  Field: React.ElementType = 'select'
) {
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
      // Keep native option nodes across inserts and moves. Equal values
      // get a stable ordinal within that value instead of a list index.
      const optionNodes = useMemo(() => {
        const occurrences = new Map<string, number>();
        return options.map(option => {
          const count = occurrences.get(option.value) ?? 0;
          occurrences.set(option.value, count + 1);
          return (
            <option key={`${count}-${option.value}`} value={option.value}>
              {option.label ?? option.value}
            </option>
          );
        });
      }, [options]);

      const selectRef = useRef<HTMLSelectElement>(null);
      const mergedRef = useForkRef(selectRef, ref);
      const lockedIndex = useRef(-1);
      useLayoutEffect(() => {
        const select = selectRef.current;
        if (!select) return;
        const index = select.selectedIndex;
        lockedIndex.current = index;

        // React only sets defaultSelected on mount. Keep the form reset
        // target up to date without changing the current selection.
        const resetIndex =
          value === undefined
            ? options.findIndex(option => option.value === defaultValue)
            : index;
        let position = 0;
        for (const option of select.options) {
          const isDefault = position === resetIndex;
          position += 1;
          if (option.defaultSelected !== isDefault) {
            option.defaultSelected = isDefault;
          }
        }
        if (select.selectedIndex !== index) select.selectedIndex = index;
      }, [defaultValue, options, readOnly, value]);

      const handleChange: React.ChangeEventHandler<
        HTMLSelectElement
      > = event => {
        const select = event.currentTarget;
        if (disabled || readOnly) {
          if (readOnly) select.selectedIndex = lockedIndex.current;
          return;
        }
        const option = options[select.selectedIndex];
        if (option) onChange?.(option, { fromEvent: event });
      };

      return (
        <Frame
          native
          className={className}
          disabled={disabled}
          shadow={shadow}
          style={{ ...style, width: width ?? style?.width }}
          variant={variant}
        >
          <div className='kit95-select__trigger'>
            <Field
              {...props}
              className='kit95-select__native'
              defaultValue={value === undefined ? defaultValue : undefined}
              disabled={disabled}
              onChange={handleChange}
              ref={mergedRef}
              value={value}
            >
              {optionNodes}
            </Field>
            <DropdownButton variant={variant} disabled={disabled} />
          </div>
        </Frame>
      );
    }
  );
  SelectNative.displayName = 'SelectNative';
  return SelectNative;
}
