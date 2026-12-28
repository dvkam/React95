import { angularControl } from '../common/adapters/angular';
import { mountCheckbox } from './dom';

export type { CheckboxOptions } from './dom';
export const connectCheckbox = /* @__PURE__ */ angularControl(mountCheckbox);
