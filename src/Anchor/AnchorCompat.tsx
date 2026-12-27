import { createScopedCompat } from '../common/compat';
import type { ThemeColorKey } from '../common/themes/css';
import {
  ANCHOR_CLASS_NAME,
  Anchor as BaseAnchor,
  type AnchorProps
} from './Anchor';

import anchorCss from './Anchor.css?raw';

const ANCHOR_THEME_KEYS: readonly ThemeColorKey[] = ['anchor', 'anchorVisited'];

const Anchor = /* @__PURE__ */ createScopedCompat<
  HTMLAnchorElement,
  AnchorProps
>({
  Component: BaseAnchor,
  rawCss: anchorCss,
  className: ANCHOR_CLASS_NAME,
  themeKeys: ANCHOR_THEME_KEYS,
  displayName: 'Anchor'
});

export { ANCHOR_CLASS_NAME, Anchor, type AnchorProps };
