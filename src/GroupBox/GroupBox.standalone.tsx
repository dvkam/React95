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
  /**
   * Disables the group box. When rendered as a native `<fieldset>`, this sets
   * the native `disabled` attribute so descendant form controls outside the
   * first `<legend>` are disabled and excluded from form submission. Pass
   * `aria-disabled="true"` without `disabled` if you only want visual disabled
   * styling.
   */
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
    const isNativeFieldset = as === 'fieldset';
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
        disabled={isNativeFieldset ? disabled : undefined}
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
