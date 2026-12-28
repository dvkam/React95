import { forwardRef, useLayoutEffect, useRef, useState } from 'react';

import { Button } from '../Button/Button';
import useForkRef from '../common/hooks/useForkRef';
import { useNativePreview } from '../common/hooks/useNativePreview';
import { mergeClassName } from '../common/layout';
import { observeReset } from '../common/observeReset';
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
  const pending = useRef<ReturnType<typeof observeReset> | null>(null);
  useLayoutEffect(() => {
    const input = inputRef.current;
    if (!input) return;
    if (value !== undefined) {
      if (input.value !== value) input.value = value;
      return;
    }
    // A user can edit the server-rendered input before hydration.
    accepted.current = input.value;
    setPreview(input.value);
    const reset = observeReset(input, () => {
      accepted.current = input.defaultValue;
      setPreview(input.defaultValue);
    });
    pending.current = reset;
    return () => {
      pending.current = null;
      reset.destroy();
    };
  }, [inputRef, value, as]);

  function accept(input: HTMLInputElement) {
    pending.current?.flush();
    if (input.readOnly || input.matches(':disabled')) {
      const field = input;
      field.value = value ?? accepted.current;
      return false;
    }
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
        if (accept(event.currentTarget)) onChange?.(event);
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
