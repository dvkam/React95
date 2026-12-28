import { onBeforeUnmount, onMounted, watch, type Ref } from 'vue';

import type {
  AdapterOptions,
  MountControl,
  MountedControl
} from '../common/adapters/control';
import { hydrateControl } from '../hydrate';

export function useHydratedControl<Mount extends MountControl<never>>(
  host: Readonly<Ref<HTMLElement | null | undefined>>,
  mount: Mount,
  options: () => AdapterOptions<Mount>
) {
  let control: MountedControl<AdapterOptions<Mount>> | undefined;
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
