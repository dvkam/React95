import { solidControl } from '../common/adapters/solid';
import { mountTreeView } from './dom';

export type { TreeViewOptions } from './dom';
export const createTreeView = /* @__PURE__ */ solidControl(mountTreeView);
