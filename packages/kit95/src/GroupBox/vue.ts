import { vueControl } from '../common/adapters/vue';
import { mountGroupBox } from './dom';

export type { GroupBoxOptions } from './dom';
export const GroupBox = /* @__PURE__ */ vueControl('GroupBox', mountGroupBox);
