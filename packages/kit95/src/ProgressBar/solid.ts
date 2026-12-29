import { solidControl } from '../common/adapters/solid';
import { mountProgressBar } from './dom';

export type { ProgressBarOptions } from './dom';
export const createProgressBar = /* @__PURE__ */ solidControl(mountProgressBar);
