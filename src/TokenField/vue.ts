import { vueControl } from '../common/adapters/vue';
import { mountTokenField } from './dom';

export type { TokenFieldOptions } from './dom';
export const TokenField = /* @__PURE__ */ vueControl(
  'TokenField',
  mountTokenField
);
