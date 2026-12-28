import { solidControl } from '../common/adapters/solid';
import { mountCounter } from './dom';

export type { CounterOptions } from './dom';
export const createCounter = /* @__PURE__ */ solidControl(mountCounter);
