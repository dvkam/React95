import { solidControl } from '../common/adapters/solid';
import { mountGroupBox } from './dom';

export type { GroupBoxOptions } from './dom';
export const createGroupBox = /* @__PURE__ */ solidControl(mountGroupBox);
