import { onBeforeUnmount, onMounted, watch, type Ref } from 'vue';

import type { MountControl, MountedControl } from '../common/adapters/control';
import { hydrateControl } from '../hydrate';

export function useHydratedControl<Options>(
  host: Readonly<Ref<HTMLElement | null | undefined>>,
  mount: MountControl<Options>,
  options: () => NoInfer<Options>
) {
  let control: MountedControl<Options> | undefined;
  onMounted(() => {
    watch(
      [host, options],
      ([element, next], [previous]) => {
        if (element !== previous) {
          control?.destroy();
          control = undefined;
        }
        if (!element) return;
        if (control) control.update(next);
        else control = hydrateControl(element, mount, next);
      },
      { flush: 'post', immediate: true }
    );
  });
  onBeforeUnmount(() => control?.destroy());
}
