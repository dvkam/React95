import {
  forwardRef,
  useCallback,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState
} from 'react';

import useControlledOrUncontrolled from '../common/hooks/useControlledOrUncontrolled';
import type { SelectOption, SelectProps, SelectRef } from './Select.types';
import { DropdownButton, type SelectFrame } from './SelectFrame';
import { useSelectOptions } from './useSelectOptions';
import { useSelectState } from './useSelectState';

// A custom trigger does not inherit the fieldset's disabled state. Ask the
// hidden input so the browser also handles the first legend exception.
function useInputDisabled(
  inputRef: React.RefObject<HTMLInputElement | null>,
  disabled: boolean
) {
  const [inDisabledGroup, setInDisabledGroup] = useState(false);
  useLayoutEffect(() => {
    const input = inputRef.current;
    if (!input || disabled) return undefined;
    const update = () => setInDisabledGroup(input.matches(':disabled'));
    update();
    let group = input.closest('fieldset');
    if (!group) return undefined;

    const observer = new MutationObserver(update);
    while (group) {
      observer.observe(group, {
        attributes: true,
        attributeFilter: ['disabled']
      });
      group = group.parentElement?.closest('fieldset') ?? null;
    }
    return () => observer.disconnect();
  }, [inputRef, disabled]);
  return disabled || inDisabledGroup;
}

function SelectInnerOption<T>({
  activateOptionIndex,
  active,
  comboId,
  index,
  option,
  selected,
  setRef
}: {
  activateOptionIndex: (optionIndex: number) => void;
  active: boolean;
  comboId: string | undefined;
  index: number;
  option: SelectOption<T>;
  selected: boolean;
  setRef: (ref: HTMLDivElement | null, optionIndex: number) => void;
}) {
  const handleOnMouseEnter = useCallback(() => {
    activateOptionIndex(index);
  }, [activateOptionIndex, index]);

  const handleSetRef = useCallback(
    (ref: HTMLDivElement | null) => {
      setRef(ref, index);
    },
    [index, setRef]
  );

  const id = useId();

  return (
    <div
      className='kit95-select__option'
      data-active={active ? '' : undefined}
      aria-selected={selected ? 'true' : undefined}
      data-value={option.value}
      id={comboId ?? id}
      onMouseEnter={handleOnMouseEnter}
      ref={handleSetRef}
      role='option'
      tabIndex={active && !comboId ? 0 : -1}
    >
      {option.label}
    </div>
  );
}

export function createSelect(Frame: typeof SelectFrame) {
  function SelectInner<T>(
    {
      'aria-label': ariaLabel,
      'aria-labelledby': ariaLabelledBy,
      as,
      className,
      defaultValue,
      disabled = false,
      form,
      formatDisplay,
      inputProps,
      labelId,
      menuMaxHeight,
      name,
      onBlur,
      onChange,
      onClose,
      onFocus,
      onKeyDown,
      onMouseDown,
      onOpen,
      open: openProp,
      options: optionsProp,
      readOnly = false,
      role = 'button',
      shadow = true,
      style,
      variant = 'default',
      value: valueProp,
      width,
      ...otherProps
    }: SelectProps<T>,
    ref: React.ForwardedRef<SelectRef>
  ) {
    const Field = (as ?? 'div') as React.ElementType;
    const combobox = role === 'combobox';
    const options = useSelectOptions(optionsProp);
    const resetValue = defaultValue ?? options[0]?.value;
    const [value, setValue] = useControlledOrUncontrolled({
      defaultValue: resetValue,
      onChange,
      readOnly,
      value: valueProp
    });

    const inputRef = useRef<HTMLInputElement | null>(null);
    const inputDisabled = useInputDisabled(inputRef, disabled);
    const isEnabled = !inputDisabled && !readOnly;
    const selectRef = useRef<HTMLDivElement | null>(null);
    const wrapperRef = useRef<HTMLDivElement | null>(null);

    const {
      activeIndex,
      handleActivateOptionIndex,
      handleBlur,
      handleButtonKeyDown,
      handleDropdownBlur,
      handleDropdownFocus,
      handleDropdownKeyDown,
      handleFocus,
      handleMouseDown,
      handleOptionClick,
      handleSetDropdownRef,
      handleSetOptionRef,
      toggleDropdown,
      open,
      selectedOption
    } = useSelectState<T>({
      combobox,
      controlled: valueProp !== undefined,
      inputRef,
      resetValue,
      onBlur,
      onChange,
      onClose,
      onFocus,
      onKeyDown,
      onMouseDown,
      onOpen,
      open: openProp,
      options,
      readOnly: !isEnabled,
      value,
      selectRef,
      setValue,
      wrapperRef
    });

    const submittedValue = value === undefined ? '' : String(value);

    // The ref exposes the submitted input, but focus belongs on the trigger.
    useImperativeHandle(
      ref,
      () => ({
        focus: focusOptions => {
          selectRef.current?.focus(focusOptions);
        },
        node: inputRef.current,
        get value() {
          return inputRef.current?.value ?? submittedValue;
        }
      }),
      [submittedValue]
    );

    const displayLabel = useMemo(
      () =>
        !selectedOption
          ? ''
          : typeof formatDisplay === 'function'
            ? formatDisplay(selectedOption)
            : selectedOption.label,
      [formatDisplay, selectedOption]
    );
    const tabIndex = isEnabled ? 0 : undefined;

    const dropdownMenuStyle = useMemo(
      () =>
        menuMaxHeight
          ? { overflow: 'auto', maxHeight: menuMaxHeight }
          : undefined,
      [menuMaxHeight]
    );

    const dropdownMenuId = useId();

    const optionsContent = useMemo(
      () =>
        options.map((option, index) => {
          const key = `${String(value ?? '')}-${index}`;
          const active = index === activeIndex;
          const selected = option === selectedOption;
          return (
            <SelectInnerOption
              activateOptionIndex={handleActivateOptionIndex}
              active={active}
              comboId={combobox ? dropdownMenuId + '-' + index : undefined}
              index={index}
              key={key}
              option={option}
              selected={selected}
              setRef={handleSetOptionRef}
            />
          );
        }),
      [
        activeIndex,
        combobox,
        dropdownMenuId,
        handleActivateOptionIndex,
        handleSetOptionRef,
        options,
        selectedOption,
        value
      ]
    );

    return (
      <Frame
        className={className}
        disabled={inputDisabled}
        variant={variant}
        ref={wrapperRef}
        shadow={shadow}
        style={{ ...style, width: width ?? style?.width }}
      >
        <input
          disabled={disabled}
          form={form}
          name={value === undefined ? undefined : name}
          ref={inputRef}
          type='hidden'
          value={submittedValue}
          {...inputProps}
        />
        <Field
          className='kit95-select__trigger'
          aria-disabled={inputDisabled || readOnly}
          aria-controls={open ? dropdownMenuId : undefined}
          aria-expanded={open}
          aria-haspopup='listbox'
          aria-owns={open && !combobox ? dropdownMenuId : undefined}
          aria-activedescendant={
            combobox && open && activeIndex >= 0
              ? dropdownMenuId + '-' + activeIndex
              : undefined
          }
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledBy ?? labelId}
          onBlur={handleBlur}
          onFocus={handleFocus}
          onKeyDown={isEnabled ? handleButtonKeyDown : onKeyDown}
          onMouseDown={isEnabled ? handleMouseDown : onMouseDown}
          ref={selectRef}
          role={role}
          tabIndex={tabIndex}
          {...otherProps}
          onClick={
            combobox && isEnabled
              ? (event: React.MouseEvent<HTMLDivElement>) => {
                  otherProps.onClick?.(event);
                  if (!event.defaultPrevented && !event.detail) {
                    event.currentTarget.focus();
                    toggleDropdown({ fromEvent: event });
                  }
                }
              : otherProps.onClick
          }
        >
          <div className='kit95-select__content'>{displayLabel}</div>

          <DropdownButton variant={variant} disabled={inputDisabled} />
        </Field>
        {open && (
          <div
            className='kit95-select__menu'
            aria-label={
              ariaLabel ??
              (ariaLabelledBy || labelId ? undefined : displayLabel)
            }
            aria-labelledby={ariaLabelledBy ?? labelId}
            id={dropdownMenuId}
            onClick={handleOptionClick}
            onMouseDown={combobox ? event => event.preventDefault() : undefined}
            onBlur={handleDropdownBlur}
            onFocus={handleDropdownFocus}
            onKeyDown={handleDropdownKeyDown}
            ref={handleSetDropdownRef}
            role='listbox'
            style={dropdownMenuStyle}
            tabIndex={combobox ? -1 : 0}
          >
            {optionsContent}
          </div>
        )}
      </Frame>
    );
  }

  const Select = forwardRef(SelectInner);
  Select.displayName = 'Select';
  return Select as SelectComponent;
}

export type SelectComponent = {
  <T>(
    props: SelectProps<T> & React.RefAttributes<SelectRef>
  ): React.ReactElement | null;
  displayName?: string;
};
