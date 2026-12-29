import { vueControl } from '../common/adapters/vue';
import { mountMonitor } from './dom';

export type { MonitorOptions } from './dom';
export const Monitor = /* @__PURE__ */ vueControl('Monitor', mountMonitor);
