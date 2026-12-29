import { vueControl } from '../common/adapters/vue';
import { mountScrollView } from './dom';

export type { ScrollViewOptions } from './dom';
export const ScrollView = /* @__PURE__ */ vueControl(
  'ScrollView',
  mountScrollView
);
