import { angularControl } from '../common/adapters/angular';
import { mountTokenField } from './dom';

export type { TokenFieldOptions } from './dom';
export const connectTokenField =
  /* @__PURE__ */ angularControl(mountTokenField);
