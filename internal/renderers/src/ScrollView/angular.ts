import { angularControl } from '../common/adapters/angular';
import { mountScrollView } from './dom';

export type { ScrollViewOptions } from './dom';
export const connectScrollView =
  /* @__PURE__ */ angularControl(mountScrollView);
