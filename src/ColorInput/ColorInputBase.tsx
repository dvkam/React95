import { forwardRef, useLayoutEffect, useRef, useState } from 'react';

import { Button } from '../Button/Button';
import useForkRef from '../common/hooks/useForkRef';
import { useNativePreview } from '../common/hooks/useNativePreview';
import { mergeClassName } from '../common/layout';
import { observeColorReset } from '../common/observeReset';
import { Separator } from '../Separator/Separator';
import type { CommonStyledProps } from '../types';

export const COLOR_INPUT_CLASS_NAME = 'kit95-color-input';

export type ColorInputProps = {
  defaultValue?: string;
  value?: string;
  variant?: 'default' | 'flat';
} & Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  'defaultValue' | 'value'
> &
  CommonStyledProps;

export type TriggerProps = Pick<
  ColorInputProps,
  'className' | 'disabled' | 'variant' | 'children'
>;

export function ColorInputTrigger({
  className,
  disabled = false,
  ...props
}: TriggerProps) {
  return (
    <Button
      {...props}
      as='div'
      disabled={disabled}
      className={mergeClassName(COLOR_INPUT_CLASS_NAME, className)}
    />
  );
}

function useColorPreview(
  inputRef: React.RefObject<HTMLInputElement | null>,
  defaultValue: string,
  value: string | undefined,
  as: ColorInputProps['as']
) {
  const [preview, setPreview] = useState(defaultValue);
  const accepted = useRef(defaultValue);
  useLayoutEffect(() => {
    const input = inputRef.current;
    if (!input) return;
    if (value !== undefined) {
      if (input.value !== value) input.value = value;
      accepted.current = input.value;
      return;
    }
    // A user can edit the server-rendered input before hydration.
    accepted.current = input.value;
    setPreview(input.value);
    let editing = false;
    const reset = observeColorReset(input, current => {
      // Reset bypasses React's value setter. Record the browser's normalized
      // default before React compares it with the next native edit.
      if (editing) input.value = input.defaultValue;
      const color = input.value;
      input.value = color;
      if (editing && color !== current)
        Reflect.set(HTMLInputElement.prototype, 'value', current, input);
      accepted.current = color;
      setPreview(color);
    });
    const flush = () => {
      editing = true;
      reset.flush();
      editing = false;
    };
    input.addEventListener('input', flush, true);
    input.addEventListener('change', flush, true);
    return () => {
      input.removeEventListener('input', flush, true);
      input.removeEventListener('change', flush, true);
      reset.destroy();
    };
  }, [inputRef, value, as]);

  function accept(input: HTMLInputElement, change = false) {
    if (input.readOnly || input.matches(':disabled')) {
      const field = input;
      field.value = value ?? accepted.current;
      return false;
    }
    // The browser lowercases hex colors. React may see a second change
    // when it restores a controlled value with uppercase digits.
    if (change && value !== undefined && input.value === accepted.current)
      return false;
    if (value === undefined) {
      accepted.current = input.value;
      setPreview(input.value);
    }
    return true;
  }
  return [value ?? preview, accept] as const;
}

export function createColorInput(Trigger: React.ComponentType<TriggerProps>) {
  const ColorInput = forwardRef<HTMLInputElement, ColorInputProps>(
    (
      {
        as,
        className,
        value,
        defaultValue = '#008080',
        onChange,
        onInput,
        disabled = false,
        readOnly,
        variant = 'default',
        ...props
      },
      ref
    ) => {
      const native = useNativePreview();
      const inputRef = useRef<HTMLInputElement>(null);
      const mergedRef = useForkRef(inputRef, ref);
      const [color, accept] = useColorPreview(
        inputRef,
        defaultValue,
        value,
        as
      );
      const Field = (as ?? 'input') as React.ElementType;
      const handleChange: React.ChangeEventHandler<
        HTMLInputElement
      > = event => {
        if (accept(event.currentTarget, true)) onChange?.(event);
      };
      const handleInput: ColorInputProps['onInput'] = event => {
        if (accept(event.currentTarget)) onInput?.(event);
      };

      return (
        <Trigger disabled={disabled} variant={variant}>
          <Field
            {...props}
            className={mergeClassName('kit95-color-input__input', className)}
            data-kit95-native-preview={native ? '' : undefined}
            defaultValue={value === undefined ? defaultValue : undefined}
            disabled={disabled}
            onInput={handleInput}
            onChange={handleChange}
            readOnly={readOnly ?? disabled}
            ref={mergedRef}
            type='color'
            value={value}
          />
          <div
            className='kit95-color-input__preview'
            role='presentation'
            style={{ background: color }}
          />
          {variant === 'default' && (
            <Separator orientation='vertical' size={21} />
          )}
          <span className='kit95-color-input__chevron' />
        </Trigger>
      );
    }
  );

  ColorInput.displayName = 'ColorInput';
  return ColorInput;
}
