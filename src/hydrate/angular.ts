import { angularControl, type ControlHost } from '../common/adapters/angular';
import type { AdapterOptions, MountControl } from '../common/adapters/control';
import { hydrateControl } from '../hydrate';

export function connectHydratedControl<Mount extends MountControl<never>>(
  host: ControlHost,
  mount: Mount,
  options: () => AdapterOptions<Mount>
) {
  angularControl<AdapterOptions<Mount>>((element, initial) =>
    hydrateControl(element, mount, initial)
  )(host, options);
}
