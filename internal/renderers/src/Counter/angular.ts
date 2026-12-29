import { angularControl } from '../common/adapters/angular';
import { mountCounter } from './dom';

export type { CounterOptions } from './dom';
export const connectCounter = /* @__PURE__ */ angularControl(mountCounter);
