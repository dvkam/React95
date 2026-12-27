import { useMemo } from 'react';
import useControlledOrUncontrolled from '../common/hooks/useControlledOrUncontrolled';
import {
  StyledDropdownButton,
  StyledDropdownIcon,
  StyledFlatSelectWrapper,
  StyledSelectWrapper
} from './Select.styles';

import type { ForwardedSelectProps, SelectOption } from './Select.types';

const emptyArray: [] = [];

type SelectCommonOptions<T> = ForwardedSelectProps<
  T,
  | 'defaultValue'
  | 'disabled'
  | 'onChange'
  | 'options'
  | 'readOnly'
  | 'value'
  | 'variant'
> &
  Pick<React.HTMLAttributes<HTMLDivElement>, 'className' | 'style'> & {
    native: boolean;
    width?: React.CSSProperties['width'];
  };

export const useSelectCommon = <T,>({
  className,
  defaultValue,
  disabled = false,
  native,
  onChange,
  options: optionsProp = emptyArray,
  readOnly,
  style,
  value: valueProp,
  variant,
  width
}: SelectCommonOptions<T>) => {
  const options = useMemo(
    () => optionsProp.filter(Boolean) as SelectOption<T>[],
    [optionsProp]
  );

  const [value, setValue] = useControlledOrUncontrolled({
    defaultValue: defaultValue ?? options?.[0]?.value,
    onChange,
    readOnly,
    value: valueProp
  });

  const isEnabled = !(disabled || readOnly);

  const wrapperProps: React.HTMLAttributes<HTMLDivElement> = useMemo(
    () => ({
      className,
      style: { ...style, width }
    }),
    [className, style, width]
  );

  const DropdownButton = useMemo(
    () => (
      <StyledDropdownButton
        forwardedAs='div'
        data-testid='select-button'
        disabled={disabled}
        $disabled={disabled}
        $native={native}
        tabIndex={-1}
        variant={variant === 'flat' ? 'flat' : 'raised'}
      >
        <StyledDropdownIcon data-testid='select-icon' $disabled={disabled} />
      </StyledDropdownButton>
    ),
    [disabled, native, variant]
  );

  const Wrapper = useMemo(
    () => (variant === 'flat' ? StyledFlatSelectWrapper : StyledSelectWrapper),
    [variant]
  );

  return useMemo(
    () => ({
      isEnabled,
      options,
      value,
      setValue,
      wrapperProps,
      DropdownButton,
      Wrapper
    }),
    [DropdownButton, Wrapper, isEnabled, options, setValue, value, wrapperProps]
  );
};
