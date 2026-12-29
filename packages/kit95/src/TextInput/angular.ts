import { angularControl } from '../common/adapters/angular';
import { mountTextInput } from './dom';

export type { TextInputOptions } from './dom';
export const connectTextInput = /* @__PURE__ */ angularControl(mountTextInput);
