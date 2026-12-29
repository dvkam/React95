import { solidControl } from '../common/adapters/solid';
import { mountAnchor } from './dom';

export type { AnchorOptions } from './dom';
export const createAnchor = /* @__PURE__ */ solidControl(mountAnchor);
