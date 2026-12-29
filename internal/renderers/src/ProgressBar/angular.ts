import { angularControl } from '../common/adapters/angular';
import { mountProgressBar } from './dom';

export type { ProgressBarOptions } from './dom';
export const connectProgressBar =
  /* @__PURE__ */ angularControl(mountProgressBar);
