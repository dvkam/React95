import { angularControl } from '../common/adapters/angular';
import { mountSelect, mountSelectNative } from './dom';

export type {
  SelectOptions,
  SelectNativeGroup,
  SelectNativeOption,
  SelectNativeOptions,
  SelectOption,
  SelectRef
} from './dom';
export const connectSelect = /* @__PURE__ */ angularControl(mountSelect);

export const connectSelectNative =
  /* @__PURE__ */ angularControl(mountSelectNative);
