import { vueControl } from '../common/adapters/vue';
import { mountRadio } from './dom';

export type { RadioOptions } from './dom';
export const Radio = /* @__PURE__ */ vueControl('Radio', mountRadio, true);
