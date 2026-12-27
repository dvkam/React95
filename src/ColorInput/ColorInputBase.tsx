import { forwardRef, useEffect, useRef, useState } from 'react';

import { Button } from '../Button/Button';
import useForkRef from '../common/hooks/useForkRef';
import { mergeClassName } from '../common/layout';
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
  value: string | undefined
) {
  const [preview, setPreview] = useState(defaultValue);
  useEffect(() => {
    const root = inputRef.current?.getRootNode();
    if (!root || value !== undefined) {
      return undefined;
    }

    // The input can change forms without a render. Check its current owner
    // and read the color after the browser applies or cancels the reset.
    let timer: ReturnType<typeof setTimeout> | undefined;
    const onReset = (event: Event) => {
      const input = inputRef.current;
      if (input && event.target === input.form) {
        clearTimeout(timer);
        timer = setTimeout(() => setPreview(input.value), 0);
      }
    };
    root.addEventListener('reset', onReset, true);
    return () => {
      clearTimeout(timer);
      root.removeEventListener('reset', onReset, true);
    };
  }, [inputRef, value]);

  return [value ?? preview, setPreview] as const;
}

export function createColorInput(
  Trigger: React.ComponentType<TriggerProps>,
  StyledInput?: React.ElementType
) {
  const ColorInput = forwardRef<HTMLInputElement, ColorInputProps>(
    (
      {
        as,
        className,
        value,
        defaultValue = '#008080',
        onChange,
        disabled = false,
        readOnly,
        variant = 'default',
        ...props
      },
      ref
    ) => {
      const inputRef = useRef<HTMLInputElement>(null);
      const mergedRef = useForkRef(inputRef, ref);
      const [color, setColor] = useColorPreview(inputRef, defaultValue, value);
      const Field = (StyledInput ?? as ?? 'input') as React.ElementType;
      const handleChange: React.ChangeEventHandler<
        HTMLInputElement
      > = event => {
        if (value === undefined) {
          setColor(event.currentTarget.value);
        }
        onChange?.(event);
      };

      return (
        <Trigger disabled={disabled} variant={variant}>
          <Field
            {...props}
            as={StyledInput ? as : undefined}
            className={mergeClassName('kit95-color-input__input', className)}
            defaultValue={value === undefined ? defaultValue : undefined}
            disabled={disabled}
            onChange={disabled ? undefined : handleChange}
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
