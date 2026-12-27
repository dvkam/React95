import { forwardRef } from 'react';

import { noOp } from '../common/utils';
import type { CommonStyledProps, Sizes } from '../types';

export const BUTTON_CLASS_NAME = 'react95-button';

const preventDisabledClick: React.MouseEventHandler<HTMLElement> = event => {
  event.preventDefault();
};

type ButtonOwnProps = {
  active?: boolean;
  children?: React.ReactNode;
  disabled?: boolean;
  fullWidth?: boolean;
  primary?: boolean;
  size?: Sizes;
  square?: boolean;
} & (
  | {
      variant?: 'default' | 'raised' | 'flat' | 'thin';
    }
  | {
      /** @deprecated Use `thin` */
      variant?: 'menu';
    }
);

type PolymorphicButtonProps<C extends React.ElementType = 'button'> =
  ButtonOwnProps & {
    /**
     * "as" polymorphic prop allows to render a different HTML element or React component
     * @see {@link https://styled-components.com/docs/api#as-polymorphic-prop}
     */
    as?: C;
  } & Omit<React.ComponentPropsWithRef<C>, keyof ButtonOwnProps | 'as'>;

type DefaultButtonProps = ButtonOwnProps &
  Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, keyof ButtonOwnProps> &
  CommonStyledProps;

type ButtonProps<C extends React.ElementType | undefined = undefined> = [
  C
] extends [React.ElementType]
  ? PolymorphicButtonProps<C>
  : DefaultButtonProps;

type ButtonComponent = {
  <C extends React.ElementType = 'button'>(
    props: PolymorphicButtonProps<C>
  ): React.ReactElement | null;
  (props: DefaultButtonProps): React.ReactElement | null;
  displayName?: string;
};

type InternalButtonProps = ButtonOwnProps & {
  as?: React.ElementType;
  className?: string;
  onClick?: React.MouseEventHandler<HTMLElement>;
  onTouchStart?: React.TouchEventHandler<HTMLElement>;
  type?: string;
  'aria-disabled'?: React.AriaAttributes['aria-disabled'];
  [key: string]: unknown;
};

const ButtonImpl = forwardRef<HTMLElement, InternalButtonProps>(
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
    const isNonButtonIntrinsicElement =
      typeof as === 'string' && !isNativeButtonElement;
    const { 'aria-disabled': ariaDisabled, ...restProps } = otherProps;
    const elementProps =
      disabled && 'href' in restProps
        ? Object.fromEntries(
            Object.entries(restProps).filter(([key]) => key !== 'href')
          )
        : restProps;
    const hasButtonClass =
      typeof className === 'string' &&
      className.split(/\s+/).includes(BUTTON_CLASS_NAME);
    const mergedClassName =
      typeof className === 'string' && className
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

ButtonImpl.displayName = 'Button';

const Button = ButtonImpl as ButtonComponent;

/** @deprecated Use `Button` */
export const StyledButton = Button;

export { Button, type ButtonOwnProps, type ButtonProps };
