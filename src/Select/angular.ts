import { angularControl } from '../common/adapters/angular';
import { mountSelect } from './dom';

export type { SelectOptions } from './dom';
export const connectSelect = /* @__PURE__ */ angularControl(mountSelect);
