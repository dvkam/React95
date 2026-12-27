import { forwardRef, useLayoutEffect, useRef } from 'react';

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
      const selectRef = useRef<HTMLSelectElement>(null);
      const mergedRef = useForkRef(selectRef, ref);
      const lockedValue = useRef('');
      useLayoutEffect(() => {
        const select = selectRef.current;
        if (!select) return;
        lockedValue.current = select.value;

        // A controlled select must keep its committed value on form reset.
        if (value !== undefined) {
          for (const option of select.options) {
            option.defaultSelected = option.selected;
          }
        }
      }, [options, readOnly, value]);

      const handleChange: React.ChangeEventHandler<
        HTMLSelectElement
      > = event => {
        const select = event.currentTarget;
        if (disabled || readOnly) {
          if (readOnly) select.value = lockedValue.current;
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
              {options.map((option, index) => (
                <option key={`${option.value}-${index}`} value={option.value}>
                  {option.label ?? option.value}
                </option>
              ))}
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
