import {
  defineComponent,
  h,
  onBeforeUnmount,
  onMounted,
  shallowRef,
  watch,
  type DefineSetupFnComponent
} from 'vue';

import type { MountControl, MountedControl } from './control';

export function vueControl<Options>(
  name: string,
  mount: MountControl<Options>
): DefineSetupFnComponent<{ options: Options }> {
  return defineComponent(
    (props: { options: Options }) => {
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
      return () => h('div', { ref: host });
    },
    { name, props: ['options'] }
  );
}
