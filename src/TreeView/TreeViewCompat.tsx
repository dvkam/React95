import { createLayoutCompat } from '../common/layoutCompat';
import {
  TREE_VIEW_CLASS_NAME,
  TreeView as BaseTreeView,
  type TreeViewProps
} from './TreeView';

import treeViewCss from './TreeView.css?raw';

const TreeView = /* @__PURE__ */ createLayoutCompat<
  HTMLUListElement,
  TreeViewProps
>({
  Component: BaseTreeView,
  className: TREE_VIEW_CLASS_NAME,
  rawCss: treeViewCss,
  tag: 'ul',
  themeKeys: [
    'borderDark',
    'materialText',
    'materialTextDisabled',
    'materialTextDisabledShadow',
    'materialTextInvert',
    'focusSecondary',
    'hoverBackground'
  ],
  displayName: 'TreeView'
}) as typeof BaseTreeView;

export { TREE_VIEW_CLASS_NAME, TreeView, type TreeViewProps };
export type { TreeLeaf } from './TreeView';
