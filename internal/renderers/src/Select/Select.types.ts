import type React from 'react';

import type { CommonStyledProps, HTMLDataAttributes } from '../types';
import type { SelectOption } from './core';
import type { NativeSelection, SelectNativeOption } from './nativeOptions';

export type { SelectOption } from './core';

type SelectChangeEventTargetValue<T> = { value: T; name: string | undefined };

export type SelectChangeEvent<T> =
  | (Omit<React.ChangeEvent<HTMLSelectElement>, 'target'> & {
      target: Omit<
        React.ChangeEvent<HTMLSelectElement>['target'],
        'name' | 'value'
      > &
        SelectChangeEventTargetValue<T>;
    })
  | (Omit<React.MouseEvent, 'target'> & {
      target: Omit<React.MouseEvent['target'], 'name' | 'value'> &
        SelectChangeEventTargetValue<T>;
    });

export type SelectRef = Pick<HTMLInputElement, 'value' | 'focus'> & {
  node: HTMLInputElement | null;
};

export type SelectVariants = 'default' | 'flat';

export type SelectFormatDisplayCallback<T> = (
  option: SelectOption<T>
) => React.ReactNode;

export type SelectCommonProps<T> = {
  'aria-label'?: string;
  'aria-labelledby'?: string;
  className?: string;
  defaultValue?: T;
  disabled?: boolean;
  form?: string;
  name?: string;
  onChange?: (
    selectedOption: SelectOption<T>,
    options: {
      fromEvent: Event | React.SyntheticEvent;
    }
  ) => void;
  options?: readonly (SelectOption<T> | null | undefined)[];
  readOnly?: boolean;
  shadow?: boolean;
  style?: React.CSSProperties;
  value?: T;
  variant?: SelectVariants;
  width?: React.CSSProperties['width'];
};

export type SelectInnerProps<T> = {
  formatDisplay?: SelectFormatDisplayCallback<T>;
  formatOption?: SelectFormatDisplayCallback<T>;
  inputProps?: React.HTMLAttributes<HTMLInputElement> & HTMLDataAttributes;
  /** @deprecated Use `aria-labelledby` instead */
  labelId?: string;
  menuMaxHeight?: string | number;
  onClose?: (options: { fromEvent: Event | React.SyntheticEvent }) => void;
  onOpen?: (options: { fromEvent: Event | React.SyntheticEvent }) => void;
  open?: boolean;
} & Pick<
  React.HTMLAttributes<HTMLDivElement>,
  'onBlur' | 'onFocus' | 'onKeyDown' | 'onMouseDown'
> &
  SelectCommonProps<T>;

export type ForwardedSelectProps<T, Keys extends keyof SelectInnerProps<T>> = {
  [Key in Keys]: SelectInnerProps<T>[Key];
};

export type SelectProps<T = string> = SelectInnerProps<T> &
  Omit<
    React.HTMLAttributes<HTMLDivElement>,
    'defaultValue' | 'name' | 'onChange' | 'onFocus' | 'style' | 'value'
  > &
  CommonStyledProps;

type NativeChange<T> = {
  onChange?: (
    selection: T,
    options: { fromEvent: React.ChangeEvent<HTMLSelectElement> }
  ) => void;
};

export type SelectNativeProps = Omit<
  SelectCommonProps<string>,
  'defaultValue' | 'value' | 'options' | 'onChange'
> &
  NativeSelection<
    NativeChange<SelectNativeOption>,
    NativeChange<SelectNativeOption[]>
  > &
  Omit<
    React.SelectHTMLAttributes<HTMLSelectElement>,
    'defaultValue' | 'multiple' | 'name' | 'onChange' | 'style' | 'value'
  >;
