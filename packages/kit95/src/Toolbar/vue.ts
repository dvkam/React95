import { vueControl } from '../common/adapters/vue';
import { mountToolbar } from './dom';

export type { ToolbarOptions } from './dom';
export const Toolbar = /* @__PURE__ */ vueControl('Toolbar', mountToolbar);
