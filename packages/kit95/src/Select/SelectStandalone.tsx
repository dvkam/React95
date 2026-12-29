import { createSelect } from './SelectBase';
import { SelectFrame } from './SelectFrame';
import { createSelectNative } from './SelectNativeBase';

export const Select = /* @__PURE__ */ createSelect(SelectFrame);
export const SelectNative = /* @__PURE__ */ createSelectNative(SelectFrame);
export { SELECT_CLASS_NAME } from './SelectFrame';
export type { SelectNativeGroup, SelectNativeOption } from './nativeOptions';
export type {
  SelectNativeProps,
  SelectOption,
  SelectProps,
  SelectRef
} from './Select.types';
