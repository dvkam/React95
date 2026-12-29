import { solidControl } from '../common/adapters/solid';
import { mountSelect, mountSelectNative } from './dom';

export type {
  SelectOptions,
  SelectNativeGroup,
  SelectNativeOption,
  SelectNativeOptions,
  SelectOption,
  SelectValue,
  SelectRef
} from './dom';
export const createSelect = /* @__PURE__ */ solidControl(mountSelect);

export const createSelectNative =
  /* @__PURE__ */ solidControl(mountSelectNative);
