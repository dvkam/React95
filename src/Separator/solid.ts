import { solidControl } from '../common/adapters/solid';
import { mountSeparator } from './dom';

export type { SeparatorOptions } from './dom';
export const createSeparator = /* @__PURE__ */ solidControl(mountSeparator);
