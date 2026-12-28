import { angularControl } from '../common/adapters/angular';
import { mountGroupBox } from './dom';

export type { GroupBoxOptions } from './dom';
export const connectGroupBox = /* @__PURE__ */ angularControl(mountGroupBox);
