import { fromAction } from 'svelte/attachments';

import type { AdapterOptions, MountControl } from '../common/adapters/control';
import { hydrateControl } from '../hydrate';

export function attachHydratedControl<Mount extends MountControl<never>>(
  mount: Mount,
  options: () => AdapterOptions<Mount>
) {
  return fromAction(
    (element: HTMLElement, initial: AdapterOptions<Mount>) =>
      hydrateControl(element, mount, initial),
    options
  );
}
