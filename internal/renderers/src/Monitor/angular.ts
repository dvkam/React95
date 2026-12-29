import { angularControl } from '../common/adapters/angular';
import { mountMonitor } from './dom';

export type { MonitorOptions } from './dom';
export const connectMonitor = /* @__PURE__ */ angularControl(mountMonitor);
