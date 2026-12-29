import { keepInputDraft, vueControl } from '../common/adapters/vue';
import { mountColorInput } from './dom';

export type { ColorInputOptions } from './dom';
export const ColorInput = /* @__PURE__ */ vueControl(
  'ColorInput',
  mountColorInput,
  keepInputDraft
);
