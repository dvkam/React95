import { vueControl } from '../common/adapters/vue';
import { mountFrame } from './dom';

export type { FrameOptions } from './dom';
export const Frame = /* @__PURE__ */ vueControl('Frame', mountFrame);
