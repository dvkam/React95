import { solidControl } from '../common/adapters/solid';
import { mountMonitor } from './dom';

export type { MonitorOptions } from './dom';
export const createMonitor = /* @__PURE__ */ solidControl(mountMonitor);
