import { angularControl } from '../common/adapters/angular';
import { mountTable } from './dom';

export type { TableOptions } from './dom';
export const connectTable = /* @__PURE__ */ angularControl(mountTable);
