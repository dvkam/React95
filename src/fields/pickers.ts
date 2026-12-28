import {
  createNumberInputState,
  getNumberInputRootAttributes,
  getNumberInputFieldAttributes,
  getNumberInputInputAttributes,
  getNumberInputButtonAttributes
} from '../NumberInput/attributes';
import { NUMBER_INPUT_CLASS_NAMES as number } from '../NumberInput/step';
import {
  nativeOptions,
  type NativeRow,
  type NativeSelection
} from '../Select/nativeOptions';
import { createSliderScale } from '../Slider/scale';
import { attrs, classes, common, field, escape, type Field } from './html';

type Value<T> = { value?: T; defaultValue?: T };

export type ServerNumberInputOptions = Field &
  Value<number> & {
    min?: number;
    max?: number;
    step?: number | 'any';
    width?: number;
    incrementLabel?: string;
    decrementLabel?: string;
    placeholder?: string;
  };

export type ServerSelectNativeOptions = Field &
  NativeSelection & {
    shadow?: boolean;
    width?: number;
  };

export type ServerColorInputOptions = Field &
  Value<string> & {
    list?: string;
  };

export type ServerSliderOptions = Omit<
  Field,
  'readOnly' | 'required' | 'autoComplete'
> &
  Value<number> & {
    min?: number;
    max?: number;
    step?: number | null;
    orientation?: 'horizontal' | 'vertical';
    size?: number;
    marks?: boolean | readonly { value: number; label?: string }[];
  };

function width(value?: number) {
  return Number.isFinite(value) ? 'width:' + value + 'px' : undefined;
}

export function renderNumberInput(props: ServerNumberInputOptions = {}) {
  const state = createNumberInputState({
    ...props,
    value: props.value ?? props.defaultValue
  });
  const styled = { styled: true };
  const root = attrs({
    ...getNumberInputRootAttributes(state, {
      ...styled,
      className: props.className
    }),
    dir: props.dir,
    style: width(props.width) ?? 'width:auto'
  });
  const wrapper = attrs({
    ...getNumberInputFieldAttributes(styled),
    'data-testid': 'variant-' + state.variant
  });
  const input = attrs({
    ...getNumberInputInputAttributes(state, styled),
    ...common(props),
    form: props.form,
    autocomplete: props.autoComplete,
    required: props.required,
    placeholder: props.placeholder
  });
  function button(direction: 'up' | 'down') {
    const attributes = attrs({
      ...getNumberInputButtonAttributes(state, direction, styled),
      'data-testid': direction === 'up' ? 'increment' : 'decrement',
      disabled: true
    });
    const icon =
      number.icon +
      ' ' +
      (direction === 'up' ? number.iconUp : number.iconDown);
    return `<button${attributes}><span class="${icon}" aria-hidden="true"></span></button>`;
  }
  return `<div${root}><div${wrapper}><input${input}></div><div class="${number.buttons}">${button('up')}${button('down')}</div></div>`;
}

export function renderSelectNative(props: ServerSelectNativeOptions = {}) {
  const root = attrs({
    class: classes('kit95-select', props.className),
    dir: props.dir,
    'data-variant': props.variant ?? 'default',
    'data-disabled': props.disabled,
    'data-readonly': props.readOnly,
    'data-native': true,
    'data-shadow': props.shadow ? undefined : 'false',
    style: width(props.width)
  });
  const select = attrs({
    class: 'kit95-select__native',
    multiple: props.multiple,
    size: props.size,
    ...field(props),
    readonly: undefined,
    'aria-readonly': props.readOnly ? 'true' : undefined
  });
  const list = nativeOptions(props.options);
  const selected = props.multiple
    ? new Set(props.value ?? props.defaultValue)
    : list.single(props.value ?? props.defaultValue, props.size);
  let index = 0;
  function render(row: NativeRow): string {
    if ('group' in row) {
      const { label, disabled } = row.group;
      return `<optgroup${attrs({ label, disabled })}>${row.children.map(render).join('')}</optgroup>`;
    }
    const { value, label, disabled } = row.option;
    const match =
      typeof selected === 'number' ? selected === index++ : selected.has(value);
    const text = escape(value);
    return `<option value="${text}"${disabled ? ' disabled=""' : ''}${match ? ' selected=""' : ''}>${label === undefined ? text : escape(label)}</option>`;
  }
  const options = list.rows.map(render).join('');
  const arrow = attrs({
    class: 'kit95-button kit95-select__button',
    tabindex: -1,
    'aria-hidden': 'true',
    'data-disabled': props.disabled,
    'data-size': 'md',
    'data-variant': props.variant === 'flat' ? 'flat' : 'raised'
  });
  return `<div${root}><div class="kit95-select__trigger"><select${select}>${options}</select><div${arrow}><span class="kit95-select__icon"></span></div></div></div>`;
}

export function renderColorInput(props: ServerColorInputOptions = {}) {
  const value = props.value ?? props.defaultValue ?? '#008080';
  if (typeof value !== 'string' || !/^#[0-9a-f]{6}$/i.test(value))
    throw new TypeError('Use a six-digit hex color such as #008080.');
  const root = attrs({
    class: 'kit95-button kit95-color-input',
    dir: props.dir,
    'data-size': 'md',
    'data-variant': props.variant ?? 'default',
    'data-disabled': props.disabled,
    'aria-disabled': props.disabled ? 'true' : undefined
  });
  const input = attrs({
    class: classes('kit95-color-input__input', props.className),
    type: 'color',
    'data-kit95-native-preview': true,
    ...field(props),
    list: props.list,
    value
  });
  const separator =
    props.variant === 'flat'
      ? ''
      : '<div class="kit95-separator" aria-hidden="true" data-orientation="vertical" style="--kit95-separator-size:21px"></div>';
  return `<div${root}><input${input}><div class="kit95-color-input__preview" role="presentation" style="background:${value}"></div>${separator}<span class="kit95-color-input__chevron"></span></div>`;
}

export function renderSlider(props: ServerSliderOptions = {}) {
  const scale = createSliderScale(props);
  const value = scale.bound(props.value ?? props.defaultValue ?? scale.min);
  const { orientation, min, max, marks } = scale;
  let style = '--kit95-slider-position:' + scale.percent(value) + '%';
  if (Number.isFinite(props.size))
    style += ';--kit95-slider-size:' + props.size + 'px';
  const root = attrs({
    class: classes('kit95-slider', props.className),
    dir: props.dir,
    'data-variant': props.variant ?? 'default',
    'data-disabled': props.disabled,
    'data-orientation': orientation,
    'data-step': props.step === null ? 'null' : (props.step ?? 1),
    'data-marks': marks.length > 0,
    style
  });
  const input = attrs({
    class: 'kit95-slider-input',
    type: 'range',
    'data-kit95-native-preview': true,
    ...field(props),
    readonly: undefined,
    min,
    max,
    value,
    step: 'any',
    'aria-orientation': orientation,
    'aria-valuemin': min,
    'aria-valuemax': max,
    'aria-disabled': props.disabled ? 'true' : undefined
  });
  const edge = orientation === 'vertical' ? 'bottom' : 'inset-inline-start';
  const ticks = marks
    .map(mark => {
      const tick = attrs({
        class: 'kit95-slider-tick',
        'aria-hidden': 'true',
        'data-value': mark.value,
        style: edge + ':' + scale.percent(mark.value) + '%'
      });
      const label = mark.label
        ? `<span class="kit95-slider-mark">${escape(mark.label)}</span>`
        : '';
      return `<span${tick}>${label}</span>`;
    })
    .join('');
  return `<div${root}><input${input}>${ticks}<span class="kit95-slider-groove"></span><span class="kit95-slider-thumb"></span></div>`;
}
