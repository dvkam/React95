import { fromAction } from 'svelte/attachments';

import type { MountControl } from '../common/adapters/control';
import { hydrateControl } from '../hydrate';

export function attachHydratedControl<Options>(
  mount: MountControl<Options>,
  options: () => NoInfer<Options>
) {
  return fromAction(
    (element: HTMLElement, initial: Options) =>
      hydrateControl(element, mount, initial),
    options
  );
}
