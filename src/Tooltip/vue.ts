import { vueControl } from '../common/adapters/vue';
import { mountTooltip } from './dom';

export type { TooltipOptions } from './dom';
export const Tooltip = /* @__PURE__ */ vueControl('Tooltip', mountTooltip);
