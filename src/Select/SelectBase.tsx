import {
  forwardRef,
  memo,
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
  disabled,
  formatOption,
  index,
  label,
  option,
  selected,
  setRef,
  value
}: {
  activateOptionIndex: (optionIndex: number, option: SelectOption<T>) => void;
  active: boolean;
  comboId: string | undefined;
  disabled: boolean | undefined;
  formatOption: SelectProps<T>['formatOption'];
  index: number;
  label: string;
  option: SelectOption<T>;
  selected: boolean;
  setRef: (ref: HTMLDivElement | null, optionIndex: number) => void;
  value: T;
}) {
  const handleOnMouseEnter = useCallback(() => {
    activateOptionIndex(index, option);
  }, [activateOptionIndex, index, option]);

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
      aria-label={formatOption ? label : undefined}
      aria-disabled={disabled || undefined}
      aria-selected={selected ? 'true' : undefined}
      data-value={value}
      id={comboId ?? id}
      onMouseDown={disabled ? event => event.preventDefault() : undefined}
      onMouseEnter={disabled ? undefined : handleOnMouseEnter}
      ref={handleSetRef}
      role='option'
      tabIndex={active && !comboId ? 0 : -1}
    >
      {formatOption ? formatOption(option) : label}
    </div>
  );
}

const Option = /* @__PURE__ */ memo(
  SelectInnerOption
) as typeof SelectInnerOption;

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
      formatOption,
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
    const resetValue =
      defaultValue ?? options.find(option => !option.disabled)?.value;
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
      handleTriggerPress,
      handleOptionClick,
      handleSetDropdownRef,
      handleSetOptionRef,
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

    const label = selectedOption
      ? (selectedOption.label ?? String(selectedOption.value))
      : '';
    const displayLabel =
      selectedOption && formatDisplay ? formatDisplay(selectedOption) : label;
    const menuLabel =
      typeof displayLabel === 'string' || typeof displayLabel === 'number'
        ? String(displayLabel)
        : label;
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
        open
          ? options.map((option, index) => {
              // A new list can contain edited option objects. Pass the
              // rendered fields separately so memo sees those edits.
              const key = `${String(option.value)}-${index}`;
              const active = index === activeIndex;
              const selected = option === selectedOption;
              return (
                <Option
                  activateOptionIndex={handleActivateOptionIndex}
                  active={active}
                  comboId={combobox ? dropdownMenuId + '-' + index : undefined}
                  disabled={option.disabled}
                  formatOption={formatOption}
                  index={index}
                  key={key}
                  label={option.label ?? String(option.value)}
                  option={option}
                  selected={selected}
                  setRef={handleSetOptionRef}
                  value={option.value}
                />
              );
            })
          : null,
      [
        activeIndex,
        combobox,
        dropdownMenuId,
        formatOption,
        handleActivateOptionIndex,
        handleSetOptionRef,
        open,
        options,
        selectedOption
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
          type={as === 'button' ? 'button' : undefined}
          disabled={as === 'button' ? !isEnabled : undefined}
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
          onMouseDown={isEnabled ? handleTriggerPress : onMouseDown}
          ref={selectRef}
          role={role}
          tabIndex={tabIndex}
          {...otherProps}
          onClick={
            isEnabled
              ? (event: React.MouseEvent<HTMLDivElement>) => {
                  otherProps.onClick?.(event);
                  if (!event.defaultPrevented && !event.detail)
                    handleTriggerPress(event);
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
              ariaLabel ?? (ariaLabelledBy || labelId ? undefined : menuLabel)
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
