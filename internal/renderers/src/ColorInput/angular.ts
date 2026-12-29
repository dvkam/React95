import { angularControl } from '../common/adapters/angular';
import { mountColorInput } from './dom';

export type { ColorInputOptions } from './dom';
export const connectColorInput =
  /* @__PURE__ */ angularControl(mountColorInput);
