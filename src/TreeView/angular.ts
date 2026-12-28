import { angularControl } from '../common/adapters/angular';
import { mountTreeView } from './dom';

export type { TreeViewItem, TreeViewOptions } from './dom';
export const connectTreeView = /* @__PURE__ */ angularControl(mountTreeView);
