import {
  forwardRef,
  type ElementType,
  type FieldsetHTMLAttributes,
  type ReactNode
} from 'react';
import type { CommonStyledProps } from '../types';

export const GROUP_BOX_CLASS_NAME = 'react95-groupbox';
export const GROUP_BOX_LEGEND_CLASS_NAME = 'react95-groupbox-legend';

type GroupBoxProps = {
  label?: ReactNode;
  children?: ReactNode;
  disabled?: boolean;
  variant?: 'default' | 'flat';
} & FieldsetHTMLAttributes<HTMLFieldSetElement> &
  CommonStyledProps;

const GroupBox = forwardRef<HTMLFieldSetElement, GroupBoxProps>(
  (
    {
      as = 'fieldset',
      children,
      className,
      disabled = false,
      label,
      variant = 'default',
      ...otherProps
    },
    ref
  ) => {
    const Component = as as ElementType;
    const mergedClassName = className
      ? `${GROUP_BOX_CLASS_NAME} ${className}`
      : GROUP_BOX_CLASS_NAME;
    const hasLabel =
      label !== undefined && label !== null && label !== false && label !== '';

    return (
      <Component
        aria-disabled={disabled}
        data-disabled={disabled ? '' : undefined}
        data-variant={variant}
        {...otherProps}
        className={mergedClassName}
        ref={ref}
      >
        {hasLabel ? (
          <legend className={GROUP_BOX_LEGEND_CLASS_NAME}>{label}</legend>
        ) : null}
        {children}
      </Component>
    );
  }
);

GroupBox.displayName = 'GroupBox';

export { GroupBox, type GroupBoxProps };
