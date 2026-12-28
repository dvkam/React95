import { vueControl } from '../common/adapters/vue';
import { mountTable } from './dom';

export type { TableOptions } from './dom';
export const Table = /* @__PURE__ */ vueControl('Table', mountTable);
