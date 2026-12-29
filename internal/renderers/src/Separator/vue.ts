import { vueControl } from '../common/adapters/vue';
import { mountSeparator } from './dom';

export type { SeparatorOptions } from './dom';
export const Separator = /* @__PURE__ */ vueControl(
  'Separator',
  mountSeparator
);
