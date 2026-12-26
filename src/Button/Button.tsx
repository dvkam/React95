import { forwardRef } from 'react';
import { noOp } from '../common/utils';
import type { CommonStyledProps, Sizes } from '../types';

export const BUTTON_CLASS_NAME = 'react95-button';

const preventDisabledClick: React.MouseEventHandler<
  HTMLButtonElement
> = event => {
  event.preventDefault();
};

type ButtonProps = {
  active?: boolean;
  children?: React.ReactNode;
  disabled?: boolean;
  fullWidth?: boolean;
  onClick?: React.ButtonHTMLAttributes<HTMLButtonElement>['onClick'];
  onTouchStart?: React.ButtonHTMLAttributes<HTMLButtonElement>['onTouchStart'];
  primary?: boolean;
  size?: Sizes;
  square?: boolean;
  type?: string;
} & (
  | {
      variant?: 'default' | 'raised' | 'flat' | 'thin';
    }
  | {
      /** @deprecated Use `thin` */
      variant?: 'menu';
    }
) &
  Omit<
    React.ButtonHTMLAttributes<HTMLButtonElement>,
    'disabled' | 'onClick' | 'onTouchStart' | 'type'
  > &
  CommonStyledProps;

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      active = false,
      as = 'button',
      children,
      className,
      disabled = false,
      fullWidth = false,
      onClick,
      onTouchStart = noOp,
      primary = false,
      size = 'md',
      square = false,
      type,
      variant = 'default',
      ...otherProps
    },
    ref
  ) => {
    const Component = as as React.ElementType;
    const isNativeButtonElement = as === 'button';
    const isAnchorElement = as === 'a';
    const isNonButtonIntrinsicElement =
      typeof as === 'string' && !isNativeButtonElement;
    const { 'aria-disabled': ariaDisabled, ...restProps } = otherProps;
    const elementProps =
      isAnchorElement && disabled && 'href' in restProps
        ? Object.fromEntries(
            Object.entries(restProps).filter(([key]) => key !== 'href')
          )
        : restProps;
    const hasButtonClass =
      typeof className === 'string' &&
      className.split(/\s+/).includes(BUTTON_CLASS_NAME);
    const mergedClassName = className
      ? hasButtonClass
        ? className
        : `${BUTTON_CLASS_NAME} ${className}`
      : BUTTON_CLASS_NAME;

    return (
      <Component
        {...elementProps}
        aria-disabled={
          isNativeButtonElement ? ariaDisabled : disabled ? true : ariaDisabled
        }
        className={mergedClassName}
        data-active={active ? '' : undefined}
        data-disabled={disabled ? '' : undefined}
        data-full-width={fullWidth ? '' : undefined}
        data-primary={primary ? '' : undefined}
        data-size={size}
        data-square={square ? '' : undefined}
        data-variant={variant}
        disabled={isNonButtonIntrinsicElement ? undefined : disabled}
        onClick={disabled ? preventDisabledClick : onClick}
        onTouchStart={onTouchStart}
        ref={ref}
        type={isNonButtonIntrinsicElement ? type : (type ?? 'button')}
      >
        {children}
      </Component>
    );
  }
);

Button.displayName = 'Button';

/** @deprecated Use `Button` */
export const StyledButton = Button;

export { Button, type ButtonProps };
