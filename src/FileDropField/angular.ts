import { angularControl } from '../common/adapters/angular';
import { mountFileDropField } from './dom';

export type { FileDropFieldOptions } from './dom';
export const connectFileDropField =
  /* @__PURE__ */ angularControl(mountFileDropField);
