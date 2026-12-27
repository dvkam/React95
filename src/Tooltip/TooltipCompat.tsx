import { scopeClassCss } from '../common/compat';
import { createLayoutCompat } from '../common/layoutCompat';
import styled from '../common/styled';
import {
  TOOLTIP_CLASS_NAME,
  TOOLTIP_TRIGGER_CLASS_NAME,
  createTooltip,
  type TooltipProps
} from './TooltipBase';

import css from './Tooltip.css?raw';

const start = css.search(/\.kit95-tooltip\s*\{/);
const Trigger = styled.div`
  ${scopeClassCss(css.slice(0, start), TOOLTIP_TRIGGER_CLASS_NAME)}
`;
const BaseTooltip = /* @__PURE__ */ createTooltip(Trigger);
const Tooltip = /* @__PURE__ */ createLayoutCompat<
  HTMLSpanElement,
  TooltipProps
>({
  Component: BaseTooltip,
  displayName: 'Tooltip',
  className: TOOLTIP_CLASS_NAME,
  tag: 'span',
  rawCss: css.slice(start),
  themeKeys: ['borderDarkest', 'tooltip']
});

export {
  Tooltip,
  TOOLTIP_CLASS_NAME,
  TOOLTIP_TRIGGER_CLASS_NAME,
  type TooltipProps
};
