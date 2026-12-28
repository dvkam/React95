import { angularControl } from '../common/adapters/angular';
import { mountRadio } from './dom';

export type { RadioOptions } from './dom';
export const connectRadio = /* @__PURE__ */ angularControl(mountRadio);
