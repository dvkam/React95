import { vueControl } from '../common/adapters/vue';
import { mountSelect, mountSelectNative, type SelectOptions } from './dom';

export type {
  SelectOptions,
  SelectNativeGroup,
  SelectNativeOption,
  SelectNativeOptions,
  SelectOption,
  SelectValue,
  SelectRef
} from './dom';
export const Select = /* @__PURE__ */ vueControl<SelectOptions>(
  'Select',
  mountSelect
);

export const SelectNative = /* @__PURE__ */ vueControl(
  'SelectNative',
  mountSelectNative,
  true
);
