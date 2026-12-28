import { vueControl } from '../common/adapters/vue';
import { mountAnchor } from './dom';

export type { AnchorOptions } from './dom';
export const Anchor = /* @__PURE__ */ vueControl('Anchor', mountAnchor, true);
