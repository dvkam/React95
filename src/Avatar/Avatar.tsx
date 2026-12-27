import { forwardRef } from 'react';

import {
  mergeClassName,
  sizeStyle,
  type LayoutComponent
} from '../common/layout';
import type { CommonStyledProps } from '../types';

export const AVATAR_CLASS_NAME = 'kit95-avatar';

type AvatarProps = {
  alt?: string;
  noBorder?: boolean;
  size?: string | number;
  square?: boolean;
  src?: string;
} & React.HTMLAttributes<HTMLDivElement> &
  CommonStyledProps;

const Avatar = forwardRef<HTMLDivElement, AvatarProps>(
  (
    {
      as = 'div',
      alt = '',
      children,
      className,
      noBorder,
      size,
      square,
      src,
      style,
      ...props
    },
    ref
  ) => {
    const Component = as as React.ElementType;
    return (
      <Component
        {...props}
        className={mergeClassName(AVATAR_CLASS_NAME, className)}
        data-image={src ? '' : undefined}
        data-no-border={noBorder ? '' : undefined}
        data-square={square ? '' : undefined}
        style={sizeStyle('--kit95-avatar-size', size, style)}
        ref={ref}
      >
        {src ? <img src={src} alt={alt} /> : children}
      </Component>
    );
  }
) as LayoutComponent<HTMLDivElement, AvatarProps>;

Avatar.displayName = 'Avatar';

export { Avatar, type AvatarProps };
