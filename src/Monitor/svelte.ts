import { fromAction } from 'svelte/attachments';

import { mountMonitor, type MonitorOptions } from './dom';

export type { MonitorOptions } from './dom';

export function attachMonitor(options: () => MonitorOptions) {
  return fromAction(mountMonitor, options);
}
