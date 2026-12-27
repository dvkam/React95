import {
  forwardRef,
  useId,
  useLayoutEffect,
  useRef,
  type ElementType
} from 'react';

import useForkRef from '../common/hooks/useForkRef';
import { mergeClassName } from '../common/layout';
import type { CommonStyledProps } from '../types';
import { bindTooltip } from './binding';
import type { TooltipOptions } from './placement';

export const TOOLTIP_CLASS_NAME = 'kit95-tooltip';
export const TOOLTIP_TRIGGER_CLASS_NAME = 'kit95-tooltip-trigger';

type TriggerEvent =
  | React.FocusEvent<HTMLDivElement>
  | React.MouseEvent<HTMLDivElement>;

type TriggerCallbacks = Pick<
  React.HTMLAttributes<HTMLDivElement>,
  'onBlur' | 'onFocus' | 'onMouseEnter' | 'onMouseLeave'
>;

export type TooltipProps = {
  children: React.ReactNode;
  text: string;
} & TooltipOptions<TriggerEvent> &
  TriggerCallbacks &
  Omit<
    React.HTMLAttributes<HTMLSpanElement>,
    keyof TriggerCallbacks | 'onClose' | 'onOpen' | 'hidden'
  > &
  CommonStyledProps;

export function createTooltip(Trigger: ElementType) {
  const Tooltip = forwardRef<HTMLSpanElement, TooltipProps>(
    (
      {
        as = 'span',
        className,
        children,
        disableFocusListener = false,
        disableMouseListener = false,
        enterDelay = 1000,
        leaveDelay = 0,
        onBlur,
        onClose,
        onFocus,
        onMouseEnter,
        onMouseLeave,
        onOpen,
        text,
        id,
        position = 'top',
        ...props
      },
      ref
    ) => {
      const generated = useId();
      const tipId = id || generated;
      const trigger = useRef<HTMLDivElement>(null);
      const label = useRef<HTMLSpanElement>(null);
      const mergedRef = useForkRef(label, ref);
      const handlers = useRef({ onOpen, onClose });
      const controller = useRef<ReturnType<
        typeof bindTooltip<TriggerEvent>
      > | null>(null);
      useLayoutEffect(() => {
        handlers.current = { onOpen, onClose };
      });

      useLayoutEffect(() => {
        if (!trigger.current || !label.current) return;
        const binding = bindTooltip<TriggerEvent>(
          trigger.current,
          label.current,
          {
            disableFocusListener,
            enterDelay,
            leaveDelay,
            position,
            onOpen: event => handlers.current.onOpen?.(event),
            onClose: event => handlers.current.onClose?.(event)
          }
        );
        controller.current = binding;
        return () => {
          binding.destroy();
          controller.current = null;
        };
      }, [
        as,
        tipId,
        disableFocusListener,
        disableMouseListener,
        enterDelay,
        leaveDelay,
        position
      ]);

      function handleFocus(
        event: React.FocusEvent<HTMLDivElement>,
        active: boolean
      ) {
        if (
          event.relatedTarget instanceof Node &&
          event.currentTarget.contains(event.relatedTarget)
        )
          return;
        (active ? onFocus : onBlur)?.(event);
        controller.current?.update('focus', active, event);
      }
      function handleMouse(
        event: React.MouseEvent<HTMLDivElement>,
        active: boolean
      ) {
        (active ? onMouseEnter : onMouseLeave)?.(event);
        controller.current?.update('hover', active, event);
      }
      const Tip = as as ElementType;
      return (
        <Trigger
          className={TOOLTIP_TRIGGER_CLASS_NAME}
          ref={trigger}
          data-testid='tooltip-wrapper'
          onBlur={
            disableFocusListener
              ? undefined
              : (e: React.FocusEvent<HTMLDivElement>) => handleFocus(e, false)
          }
          onFocus={
            disableFocusListener
              ? undefined
              : (e: React.FocusEvent<HTMLDivElement>) => handleFocus(e, true)
          }
          onMouseEnter={
            disableMouseListener
              ? undefined
              : (e: React.MouseEvent<HTMLDivElement>) => handleMouse(e, true)
          }
          onMouseLeave={
            disableMouseListener
              ? undefined
              : (e: React.MouseEvent<HTMLDivElement>) => handleMouse(e, false)
          }
        >
          <Tip
            data-testid='tooltip'
            {...props}
            id={tipId}
            className={mergeClassName(TOOLTIP_CLASS_NAME, className)}
            ref={mergedRef}
            role='tooltip'
            hidden
          >
            {text}
          </Tip>
          {children}
        </Trigger>
      );
    }
  );
  Tooltip.displayName = 'Tooltip';
  return Tooltip;
}
