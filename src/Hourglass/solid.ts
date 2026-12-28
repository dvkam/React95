import { solidControl } from '../common/adapters/solid';
import { mountHourglass } from './dom';

export type { HourglassOptions } from './dom';
export const createHourglass = /* @__PURE__ */ solidControl(mountHourglass);
