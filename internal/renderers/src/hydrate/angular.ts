import {
  angularEventControl,
  type ControlHost
} from '../common/adapters/angular';
import type { AdapterOptions, MountControl } from '../common/adapters/control';
import { hydrateControl } from '../hydrate';

type RefreshKey = 'onChange' | 'onQueryChange' | 'onRevealChange';
type RefreshOptions = Partial<Record<RefreshKey, (...args: never[]) => void>>;

// Match the immediate refresh used by connectTabs, connectTokenField and
// connectVersionCompare without importing their browser bundles.
function refreshKey(current: RefreshOptions) {
  if (current.onQueryChange) return 'onQueryChange';
  if (current.onRevealChange) return 'onRevealChange';
  if (current.onChange && 'items' in current && 'ariaLabel' in current)
    return 'onChange';
  return;
}

export function connectHydratedControl<Mount extends MountControl<never>>(
  host: ControlHost,
  mount: Mount,
  options: () => AdapterOptions<Mount>
): void;
export function connectHydratedControl<Options extends RefreshOptions>(
  host: ControlHost,
  mount: MountControl<Options>,
  options: () => Options
) {
  angularEventControl<RefreshKey, Options>(
    (element, initial) => hydrateControl(element, mount, initial),
    refreshKey
  )(host, options);
}
