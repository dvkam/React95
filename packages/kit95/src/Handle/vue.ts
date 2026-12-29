import { vueControl } from '../common/adapters/vue';
import { mountHandle } from './dom';

export type { HandleOptions } from './dom';
export const Handle = /* @__PURE__ */ vueControl('Handle', mountHandle);
