import { solidControl } from '../common/adapters/solid';
import { mountTreeView } from './dom';

export type { TreeViewItem, TreeViewOptions } from './dom';
export const createTreeView = /* @__PURE__ */ solidControl(mountTreeView);
