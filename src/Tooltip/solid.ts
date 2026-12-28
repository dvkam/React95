import { solidControl } from '../common/adapters/solid';
import { mountTooltip } from './dom';

export type { TooltipOptions } from './dom';
export const createTooltip = /* @__PURE__ */ solidControl(mountTooltip);
