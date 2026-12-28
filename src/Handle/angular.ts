import { angularControl } from '../common/adapters/angular';
import { mountHandle } from './dom';

export type { HandleOptions } from './dom';
export const connectHandle = /* @__PURE__ */ angularControl(mountHandle);
