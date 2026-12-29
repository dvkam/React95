import { angularControl } from '../common/adapters/angular';
import { mountTooltip } from './dom';

export type { TooltipOptions } from './dom';
export const connectTooltip = /* @__PURE__ */ angularControl(mountTooltip);
