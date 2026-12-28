import { angularControl } from '../common/adapters/angular';
import { mountFrame } from './dom';

export type { FrameOptions } from './dom';
export const connectFrame = /* @__PURE__ */ angularControl(mountFrame);
