import { angularControl } from '../common/adapters/angular';
import { mountAnchor } from './dom';

export type { AnchorOptions } from './dom';
export const connectAnchor = /* @__PURE__ */ angularControl(mountAnchor);
