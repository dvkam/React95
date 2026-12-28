import { angularControl, type ControlHost } from '../common/adapters/angular';
import type { MountControl } from '../common/adapters/control';
import { hydrateControl } from '../hydrate';

export function connectHydratedControl<Options>(
  host: ControlHost,
  mount: MountControl<Options>,
  options: () => NoInfer<Options>
) {
  angularControl<Options>((element, initial) =>
    hydrateControl(element, mount, initial)
  )(host, options);
}
