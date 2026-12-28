import { forwardRef, useLayoutEffect, useMemo, useRef } from 'react';

import useForkRef from '../common/hooks/useForkRef';
import { observeReset } from '../common/observeReset';
import { nativeOptions, type NativeRow } from './nativeOptions';
import {
  multipleSelection,
  restoreSelection,
  selectedChoices,
  type Selection
} from './nativeSelection';
import type { SelectNativeProps } from './Select.types';
import { DropdownButton, type SelectFrame } from './SelectFrame';

function renderOption(row: NativeRow): React.ReactElement {
  if ('group' in row)
    return (
      <optgroup
        key={row.key}
        label={row.group.label}
        disabled={row.group.disabled}
      >
        {row.children.map(renderOption)}
      </optgroup>
    );
  const { option } = row;
  return (
    <option key={row.key} value={option.value} disabled={option.disabled}>
      {option.label ?? option.value}
    </option>
  );
}

export function createSelectNative(Frame: typeof SelectFrame) {
  const SelectNative = forwardRef<HTMLSelectElement, SelectNativeProps>(
    (
      {
        className,
        defaultValue,
        disabled = false,
        multiple,
        onChange,
        onInput,
        options,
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
      const list = useMemo(() => nativeOptions(options), [options]);
      const optionNodes = useMemo(() => list.rows.map(renderOption), [list]);
      const single = multiple
        ? -1
        : list.single(value ?? defaultValue, props.size);
      // React's missing-value fallback tests option.disabled alone. Skip
      // disabled groups too, including after a declined controlled change.
      const selected = multiple
        ? (value ?? defaultValue)
        : list.choices[single]?.value;
      const selectRef = useRef<HTMLSelectElement>(null);
      const mergedRef = useForkRef(selectRef, ref);
      const locked = useRef<Selection>(-1);
      const pending = useRef<ReturnType<typeof observeReset> | null>(null);
      useLayoutEffect(() => {
        const select = selectRef.current;
        if (!select) return;

        // React only sets defaultSelected on mount. Keep the form reset
        // target up to date without changing the current selection.
        let initial: Selection;
        if (multiple) {
          const selection = multipleSelection(
            select.options,
            value ?? defaultValue,
            value === undefined
          );
          initial = selection.initial;
          locked.current = selection.live;
        } else {
          initial = single;
          locked.current = value === undefined ? select.selectedIndex : initial;
          let position = 0;
          for (const option of select.options) {
            const isDefault = position++ === initial;
            if (option.defaultSelected !== isDefault)
              option.defaultSelected = isDefault;
          }
          restoreSelection(select, locked.current);
        }
        const reset = observeReset(select, () => {
          locked.current = initial;
        });
        pending.current = reset;
        return () => {
          pending.current = null;
          reset.destroy();
        };
      }, [defaultValue, list, multiple, readOnly, single, value]);

      function allowEdit(select: HTMLSelectElement) {
        pending.current?.flush();
        if (!select.matches(':disabled') && !readOnly) return true;
        restoreSelection(select, locked.current);
        return false;
      }
      const handleChange: React.ChangeEventHandler<
        HTMLSelectElement
      > = event => {
        const select = event.currentTarget;
        if (!allowEdit(select)) return;
        if (value === undefined)
          locked.current = multiple
            ? new Set(select.selectedOptions)
            : select.selectedIndex;
        if (multiple)
          onChange?.(selectedChoices(select, list.choices), {
            fromEvent: event
          });
        else {
          const option = list.choices[select.selectedIndex];
          if (option) onChange?.(option, { fromEvent: event });
        }
      };

      return (
        <Frame
          native
          dir={props.dir}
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
              defaultValue={
                value === undefined && defaultValue !== undefined
                  ? selected
                  : undefined
              }
              disabled={disabled}
              multiple={multiple}
              onChange={handleChange}
              onInput={event => {
                if (allowEdit(event.currentTarget)) onInput?.(event);
              }}
              ref={mergedRef}
              value={value === undefined ? undefined : selected}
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
