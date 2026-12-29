import { vueControl } from '../common/adapters/vue';
import { mountCheckbox } from './dom';

export type { CheckboxOptions } from './dom';
export const Checkbox = /* @__PURE__ */ vueControl(
  'Checkbox',
  mountCheckbox,
  true
);
