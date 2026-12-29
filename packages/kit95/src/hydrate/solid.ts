import type { AdapterOptions, MountControl } from '../common/adapters/control';
import { solidControl } from '../common/adapters/solid';
import { hydrateControl } from '../hydrate';

export function createHydratedControl<Mount extends MountControl<never>>(
  mount: Mount,
  options: () => AdapterOptions<Mount>
) {
  return solidControl<AdapterOptions<Mount>>((element, initial) =>
    hydrateControl(element, mount, initial)
  )(options);
}
