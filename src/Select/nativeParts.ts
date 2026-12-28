import { classes, field, type Field } from '../fields/html';
import { nativeOptions, type NativeSelection } from './nativeOptions';

// The string renderer and Vue need the same selection across option groups.
export function getSelectNativeParts(
  props: Field & NativeSelection & { shadow?: boolean }
) {
  const list = nativeOptions(props.options);
  const selected = props.multiple
    ? new Set(props.value ?? props.defaultValue)
    : list.single(props.value ?? props.defaultValue, props.size);
  const disabled = props.disabled ? '' : undefined;
  return {
    root: {
      class: classes('kit95-select', props.className),
      dir: props.dir,
      'data-variant': props.variant ?? 'default',
      'data-disabled': disabled,
      'data-readonly': props.readOnly ? '' : undefined,
      'data-native': '',
      'data-shadow': props.shadow ? undefined : 'false'
    },
    select: {
      class: 'kit95-select__native',
      multiple: props.multiple,
      size: props.size,
      ...field(props),
      readonly: undefined,
      'aria-readonly': props.readOnly ? 'true' : undefined
    },
    arrow: {
      class: 'kit95-button kit95-select__button',
      tabindex: -1,
      'aria-hidden': 'true',
      'data-disabled': disabled,
      'data-size': 'md',
      'data-variant': props.variant === 'flat' ? 'flat' : 'raised'
    },
    rows: list.rows,
    selected: (value: string, index: number) =>
      typeof selected === 'number' ? selected === index : selected.has(value)
  };
}
