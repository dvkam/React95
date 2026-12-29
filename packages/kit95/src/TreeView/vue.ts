import { vueControl } from '../common/adapters/vue';
import { mountTreeView } from './dom';

export type { TreeViewItem, TreeViewOptions } from './dom';
export const TreeView = /* @__PURE__ */ vueControl('TreeView', mountTreeView);
