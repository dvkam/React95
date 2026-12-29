import { vueControl } from '../common/adapters/vue';
import { mountHourglass } from './dom';

export type { HourglassOptions } from './dom';
export const Hourglass = /* @__PURE__ */ vueControl(
  'Hourglass',
  mountHourglass
);
