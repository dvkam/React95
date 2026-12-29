import { angularControl } from '../common/adapters/angular';
import { mountSeparator } from './dom';

export type { SeparatorOptions } from './dom';
export const connectSeparator = /* @__PURE__ */ angularControl(mountSeparator);
