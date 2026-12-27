import {
  forwardRef,
  type ElementType,
  type HTMLAttributes,
  type ReactNode,
  type Ref
} from 'react';

import type { CommonStyledProps } from '../types';

export const WINDOW_CLASS_NAME = 'react95-window';
export const WINDOW_RESIZE_HANDLE_CLASS_NAME = 'react95-window-resize-handle';

type WindowProps = {
  children?: ReactNode;
  resizable?: boolean;
  resizeRef?: Ref<HTMLSpanElement>;
  shadow?: boolean;
} & HTMLAttributes<HTMLDivElement> &
  CommonStyledProps;

const Window = forwardRef<HTMLDivElement, WindowProps>(
  (
    {
      as,
      children,
      className = '',
      resizable = false,
      resizeRef,
      shadow = true,
      ...otherProps
    },
    ref
  ) => {
    const Component = (as ?? 'div') as ElementType;
    const mergedClassName = className
      ? `${WINDOW_CLASS_NAME} ${className}`
      : WINDOW_CLASS_NAME;

    return (
      <Component
        ref={ref}
        className={mergedClassName}
        data-shadow={shadow ? 'true' : 'false'}
        {...otherProps}
      >
        {children}
        {resizable && (
          <span
            className={WINDOW_RESIZE_HANDLE_CLASS_NAME}
            data-testid='resizeHandle'
            ref={resizeRef}
          />
        )}
      </Component>
    );
  }
);

Window.displayName = 'Window';

export * from './WindowContent';

export * from './WindowHeader';

export { Window, type WindowProps };
