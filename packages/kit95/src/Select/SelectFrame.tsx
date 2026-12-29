import { forwardRef } from 'react';

import { Button } from '../Button/Button';
import { mergeClassName } from '../common/layout';
import type { SelectVariants } from './Select.types';

export const SELECT_CLASS_NAME = 'kit95-select';

export type SelectFrameProps = React.HTMLAttributes<HTMLDivElement> & {
  disabled: boolean;
  native?: boolean;
  shadow: boolean;
  variant: SelectVariants;
};

export const SelectFrame = forwardRef<HTMLDivElement, SelectFrameProps>(
  ({ className, disabled, native, shadow, variant, ...props }, ref) => (
    <div
      {...props}
      className={mergeClassName(SELECT_CLASS_NAME, className)}
      data-disabled={disabled ? '' : undefined}
      data-native={native ? '' : undefined}
      data-shadow={shadow ? undefined : 'false'}
      data-variant={variant}
      ref={ref}
    />
  )
);

export function DropdownButton({
  disabled,
  variant
}: Pick<SelectFrameProps, 'disabled' | 'variant'>) {
  return (
    <Button
      aria-hidden='true'
      as='div'
      className='kit95-select__button'
      data-testid='select-button'
      disabled={disabled}
      tabIndex={-1}
      variant={variant === 'flat' ? 'flat' : 'raised'}
    >
      <span className='kit95-select__icon' data-testid='select-icon' />
    </Button>
  );
}
