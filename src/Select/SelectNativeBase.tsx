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
      // A fallback matched by value can select a disabled duplicate.
      // Let the browser use the first enabled option and lock by index.
      const unmatched =
        !multiple &&
        (value ?? defaultValue) !== undefined &&
        (value ?? defaultValue) !== list.choices[single]?.value;
      const controlled = value !== undefined;
      const selectRef = useRef<HTMLSelectElement>(null);
      const mergedRef = useForkRef(selectRef, ref);
      const locked = useRef<Selection>(-1);
      const pending = useRef<ReturnType<typeof observeReset> | null>(null);
      const previous = useRef<{
        rows: NativeRow[];
        grouped: boolean;
        multiple: boolean;
        nodes: HTMLOptionElement[];
      } | null>(null);
      useLayoutEffect(() => {
        const select = selectRef.current;
        if (!select) return;

        const old = previous.current;
        const nodes: HTMLOptionElement[] = [];
        if (controlled) previous.current = null;
        else {
          // React scopes keys to the parent. Recover an edited option when
          // a move or a group rename replaces its node. Flat lists retain
          // the original nodes and need no key lookup.
          const rows = list.grouped
            ? list.rows.flatMap(row => ('group' in row ? row.children : [row]))
            : list.rows;
          if (
            old &&
            old.multiple === Boolean(multiple) &&
            (old.grouped || list.grouped)
          ) {
            const selected = new Set<string>();
            old.rows.forEach((row, index) => {
              const prior = old.nodes[index];
              if (prior?.selected && !select.contains(prior))
                selected.add(row.key);
            });
            rows.forEach((row, index) => {
              if (!selected.has(row.key)) return;
              const option = select.options[index];
              if (option && !option.selected) option.selected = true;
            });
          }
          previous.current = {
            rows,
            grouped: list.grouped,
            multiple: Boolean(multiple),
            nodes
          };
        }

        // React only sets defaultSelected on mount. Keep the form reset
        // target up to date without changing the current selection.
        let initial: Selection;
        if (multiple) {
          if (!controlled)
            for (const option of select.options) nodes.push(option);
          const selection = multipleSelection(
            controlled ? select.options : nodes,
            value ?? defaultValue,
            value === undefined
          );
          initial = selection.initial;
          locked.current = selection.live;
        } else {
          initial = single;
          locked.current =
            controlled || (unmatched && select.selectedIndex < 0)
              ? initial
              : select.selectedIndex;
          let position = 0;
          for (const option of select.options) {
            if (!controlled) nodes.push(option);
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
      }, [
        controlled,
        defaultValue,
        list,
        multiple,
        readOnly,
        single,
        unmatched,
        value
      ]);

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
          if (controlled && unmatched && select === selectRef.current)
            restoreSelection(select, locked.current);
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
              defaultValue={controlled || unmatched ? undefined : defaultValue}
              disabled={disabled}
              multiple={multiple}
              onChange={handleChange}
              onInput={event => {
                if (allowEdit(event.currentTarget)) onInput?.(event);
              }}
              ref={mergedRef}
              value={unmatched ? undefined : value}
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
