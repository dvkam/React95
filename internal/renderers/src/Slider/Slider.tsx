import { forwardRef, useLayoutEffect, useMemo, useRef } from 'react';

import useForkRef from '../common/hooks/useForkRef';
import { useNativePreview } from '../common/hooks/useNativePreview';
import { mergeClassName, sizeStyle } from '../common/layout';
import type { CommonStyledProps } from '../types';
import { connectSlider } from './controller';
import {
  createSliderScale,
  SLIDER_CLASS_NAME,
  type SliderMark,
  type SliderOnChangeHandler
} from './core';

export { SLIDER_CLASS_NAME, type SliderOnChangeHandler };

type SliderProps = {
  defaultValue?: number;
  disabled?: boolean;
  form?: string;
  marks?: boolean | SliderMark[];
  max?: number;
  min?: number;
  name?: string;
  onChange?: SliderOnChangeHandler;
  onChangeCommitted?: SliderOnChangeHandler;
  orientation?: 'horizontal' | 'vertical';
  size?: string | number;
  step?: number | null;
  value?: number;
  variant?: 'default' | 'flat';
} & Omit<React.HTMLAttributes<HTMLDivElement>, 'defaultValue' | 'onChange'> &
  CommonStyledProps;

const Slider = forwardRef<HTMLDivElement, SliderProps>(
  (
    {
      as = 'div',
      className,
      defaultValue,
      disabled = false,
      form,
      marks = false,
      max = 100,
      min = 0,
      name,
      onChange,
      onChangeCommitted,
      onKeyDown,
      orientation = 'horizontal',
      size,
      step = 1,
      style,
      value,
      variant = 'default',
      tabIndex,
      'aria-label': label,
      'aria-labelledby': labelledBy,
      'aria-describedby': describedBy,
      'aria-valuetext': valueText,
      ...props
    },
    ref
  ) => {
    const Component = as as React.ElementType;
    const native = useNativePreview();
    const scale = useMemo(
      () => createSliderScale({ min, max, step, marks, orientation }),
      [min, max, step, marks, orientation]
    );
    const initial = scale.bound(value ?? defaultValue ?? min);
    const rootRef = useRef<HTMLDivElement | null>(null);
    const handleRef = useForkRef(ref, rootRef);
    const active = useRef<{
      root: HTMLDivElement;
      controller: ReturnType<typeof connectSlider>;
    } | null>(null);
    // Replacing a consumer's callback ref during a drag must not end the drag.
    useLayoutEffect(() => {
      const root = rootRef.current;
      const settings = { scale, value, onChange, onChangeCommitted };
      if (active.current?.root === root) {
        active.current.controller.sync(settings);
        return;
      }
      active.current?.controller.destroy();
      active.current = root
        ? { root, controller: connectSlider(root, settings, 'delegated') }
        : null;
    });
    useLayoutEffect(
      () => () => {
        active.current?.controller.destroy();
        active.current = null;
      },
      []
    );

    return (
      <Component
        {...props}
        onKeyDown={(event: React.KeyboardEvent<HTMLDivElement>) => {
          onKeyDown?.(event);
          if (event.nativeEvent.defaultPrevented) return;
          active.current?.controller.keyDown(
            event,
            event.nativeEvent.isComposing
          );
        }}
        className={mergeClassName(SLIDER_CLASS_NAME, className)}
        data-orientation={orientation}
        data-step={String(step)}
        data-variant={variant}
        data-marks={scale.marks.length ? '' : undefined}
        data-disabled={disabled ? '' : undefined}
        style={{
          '--kit95-slider-position': String(scale.percent(initial)) + '%',
          ...sizeStyle('--kit95-slider-size', size, style)
        }}
        ref={handleRef}
      >
        <input
          className='kit95-slider-input'
          data-kit95-native-preview={native ? '' : undefined}
          type='range'
          min={scale.min}
          max={scale.max}
          step='any'
          defaultValue={initial}
          name={name}
          form={form}
          disabled={disabled}
          tabIndex={tabIndex}
          aria-label={label}
          aria-labelledby={labelledBy}
          aria-describedby={describedBy}
          aria-valuetext={native ? undefined : valueText}
          aria-disabled={disabled || undefined}
          aria-orientation={orientation}
          aria-valuemax={scale.max}
          aria-valuemin={scale.min}
          aria-valuenow={native ? undefined : initial}
        />
        {scale.marks.map((mark, index) => (
          <span
            className='kit95-slider-tick'
            data-testid='tick'
            data-value={mark.value}
            aria-hidden
            key={index}
            style={{
              [orientation === 'vertical' ? 'bottom' : 'insetInlineStart']:
                String(scale.percent(mark.value)) + '%'
            }}
          >
            {mark.label && (
              <span className='kit95-slider-mark' data-testid='mark'>
                {mark.label}
              </span>
            )}
          </span>
        ))}
        <span className='kit95-slider-groove' />
        <span className='kit95-slider-thumb' />
      </Component>
    );
  }
);

Slider.displayName = 'Slider';

export { Slider, type SliderProps };
