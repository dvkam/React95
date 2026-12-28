import { solidControl } from '../common/adapters/solid';
import { mountFrame } from './dom';

export type { FrameOptions } from './dom';
export const createFrame = /* @__PURE__ */ solidControl(mountFrame);
