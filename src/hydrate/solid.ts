import type { MountControl } from '../common/adapters/control';
import { solidControl } from '../common/adapters/solid';
import { hydrateControl } from '../hydrate';

export function createHydratedControl<Options>(
  mount: MountControl<Options>,
  options: () => NoInfer<Options>
) {
  return solidControl<Options>((element, initial) =>
    hydrateControl(element, mount, initial)
  )(options);
}
