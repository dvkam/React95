import { vueControl } from '../common/adapters/vue';
import { mountSelect, mountSelectNative } from './dom';

export type {
  SelectOptions,
  SelectNativeGroup,
  SelectNativeOption,
  SelectNativeOptions,
  SelectOption,
  SelectRef
} from './dom';
export const Select = /* @__PURE__ */ vueControl('Select', mountSelect);

export const SelectNative = /* @__PURE__ */ vueControl(
  'SelectNative',
  mountSelectNative,
  true
);
