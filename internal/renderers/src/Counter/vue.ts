import { vueControl } from '../common/adapters/vue';
import { mountCounter } from './dom';

export type { CounterOptions } from './dom';
export const Counter = /* @__PURE__ */ vueControl('Counter', mountCounter);
