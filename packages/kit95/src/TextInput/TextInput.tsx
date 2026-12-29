import { forwardRef, useLayoutEffect, useRef } from 'react';

import useForkRef from '../common/hooks/useForkRef';
import { useNativePreview } from '../common/hooks/useNativePreview';
import { mergeClassName } from '../common/layout';
import { noOp } from '../common/utils';
import type { CommonStyledProps } from '../types';

export const TEXT_INPUT_CLASS_NAME = 'kit95-text-input';

type TextInputProps = {
  fullWidth?: boolean;
  shadow?: boolean;
  variant?: 'default' | 'flat';
} & CommonStyledProps &
  (
    | ({
        multiline?: false | undefined;
      } & React.InputHTMLAttributes<HTMLInputElement>)
    | ({
        multiline: true;
        type?: never;
      } & React.TextareaHTMLAttributes<HTMLTextAreaElement>)
  );

const TextInput = forwardRef<
  HTMLInputElement | HTMLTextAreaElement,
  TextInputProps
>(
  (
    {
      as,
      className,
      disabled = false,
      fullWidth = false,
      multiline = false,
      onChange = noOp,
      readOnly,
      shadow = true,
      style,
      type = 'text',
      variant = 'default',
      ...props
    },
    ref
  ) => {
    const Field = (as ??
      (multiline ? 'textarea' : 'input')) as React.ElementType;
    const native = useNativePreview();
    const inputRef = useRef<HTMLInputElement | HTMLTextAreaElement>(null);
    const mergedRef = useForkRef(inputRef, ref);
    const controlled =
      (Field === 'input' || Field === 'textarea') && props.value !== undefined;
    useLayoutEffect(() => {
      const input = inputRef.current;
      if (!native || !input || input.type === 'file') return;
      const expected = String(props.value);
      if (input.value !== expected || input.validity.badInput)
        input.value = expected;
    }, [native, props.value]);
    const frameClass =
      variant === 'flat'
        ? className
        : mergeClassName('kit95-scrollview', className);

    return (
      <div
        className={mergeClassName(TEXT_INPUT_CLASS_NAME, frameClass)}
        data-disabled={disabled ? '' : undefined}
        data-full-width={fullWidth ? '' : undefined}
        data-shadow={shadow ? undefined : 'false'}
        data-testid={`variant-${variant}`}
        data-variant={variant}
        style={style}
      >
        <Field
          {...props}
          className='kit95-text-input__field'
          data-multiline={multiline ? '' : undefined}
          disabled={disabled}
          onChange={disabled ? undefined : onChange}
          readOnly={readOnly ?? disabled}
          ref={controlled ? mergedRef : ref}
          type={multiline ? undefined : type}
        />
      </div>
    );
  }
);

TextInput.displayName = 'TextInput';

export { TextInput, type TextInputProps };

export { captureTextInputDraft } from './draft';
