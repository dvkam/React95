import {
  defineComponent,
  h,
  onBeforeUnmount,
  onMounted,
  shallowRef,
  watch,
  type DefineSetupFnComponent,
  type Slots,
  type VNode
} from 'vue';

import type { MountControl, MountedControl } from './control';

export function vueControl<Options>(
  name: string,
  mount: MountControl<Options>,
  allowFallback = false
): DefineSetupFnComponent<{ options: Options }> {
  return defineComponent(
    (props: { options: Options }, { slots }: { slots: Slots }) => {
      // The DOM binding owns the slot after mount. Keep the initial VNodes
      // so subsequent prop updates cannot replace an edited field.
      const fallback =
        allowFallback && (props.options as { hydrate?: boolean }).hydrate
          ? slots['default']
          : undefined;
      let content: VNode[] | undefined;
      const host = shallowRef<HTMLElement>();
      let control: MountedControl<Options> | undefined;
      onMounted(() => {
        if (host.value) control = mount(host.value, props.options);
      });
      watch(
        () => props.options,
        next => control?.update(next),
        { flush: 'post' }
      );
      onBeforeUnmount(() => control?.destroy());
      return () =>
        h(
          'div',
          { ref: host },
          fallback ? (content ??= fallback()) : undefined
        );
    },
    { name, props: ['options'] }
  );
}
