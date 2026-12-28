import { vueControl } from '../common/adapters/vue';
import { mountSelect } from './dom';

export type { SelectOptions } from './dom';
export const Select = /* @__PURE__ */ vueControl('Select', mountSelect);
