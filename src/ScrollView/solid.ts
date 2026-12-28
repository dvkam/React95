import { solidControl } from '../common/adapters/solid';
import { mountScrollView } from './dom';

export type { ScrollViewOptions } from './dom';
export const createScrollView = /* @__PURE__ */ solidControl(mountScrollView);
