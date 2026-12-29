import { defineComponent, h, inject, ssrContextKey, type VNode } from 'vue';

import { getSize } from '../common/utils';
import type { SelectNativeOptions } from './domNative';
import type { NativeRow } from './nativeOptions';
import { getSelectNativeParts } from './nativeParts';
import { SelectNative as Host } from './vue';

export { Select } from './vue';

function nativeField(options: SelectNativeOptions) {
  const parts = getSelectNativeParts(options);
  let index = 0;
  function render(row: NativeRow): VNode {
    if ('group' in row) {
      const { label, disabled } = row.group;
      return h('optgroup', { label, disabled }, row.children.map(render));
    }
    const { value, label, disabled } = row.option;
    const selected = parts.selected(value, index++);
    return h('option', { value, disabled, selected }, label ?? value);
  }

  const attributes = Object.fromEntries(
    Object.entries(options).filter(([name]) =>
      /^(?:aria|data)-[\w.:-]+$/.test(name)
    )
  );
  const field = h(
    'select',
    {
      ...attributes,
      ...parts.select,
      accesskey: options.accessKey,
      autofocus: options.autoFocus,
      hidden: options.hidden
    },
    parts.rows.map(render)
  );
  const arrow = h('div', parts.arrow, [
    h('span', { class: 'kit95-select__icon' })
  ]);
  const style =
    options.style || options.width !== undefined
      ? {
          ...options.style,
          ...(options.width !== undefined && { width: getSize(options.width) })
        }
      : undefined;
  return h('div', { ...parts.root, ...(style && { style }) }, [
    h('div', { class: 'kit95-select__trigger' }, [field, arrow])
  ]);
}

// The Node entry also runs in client tests. Only server renders need the slot.
export const SelectNative: typeof Host = defineComponent(
  (props: { options: SelectNativeOptions }, { slots }) => {
    const server = inject<object | null>(ssrContextKey, null);
    return () =>
      h(
        Host,
        props,
        server && props.options.hydrate && !slots['default']
          ? { default: () => nativeField(props.options) }
          : slots
      );
  },
  { name: 'SelectNative', props: ['options'] }
);
