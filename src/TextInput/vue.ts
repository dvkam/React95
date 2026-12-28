import { vueControl, keepInputDraft } from '../common/adapters/vue';
import { mountTextInput } from './dom';

export type { TextInputOptions } from './dom';
export const TextInput = /* @__PURE__ */ vueControl(
  'TextInput',
  mountTextInput,
  keepInputDraft
);
