import { angularControl } from '../common/adapters/angular';
import { mountHourglass } from './dom';

export type { HourglassOptions } from './dom';
export const connectHourglass = /* @__PURE__ */ angularControl(mountHourglass);
