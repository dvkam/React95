import { solidControl } from '../common/adapters/solid';
import { mountTextInput } from './dom';

export type { TextInputOptions } from './dom';
export const createTextInput = /* @__PURE__ */ solidControl(mountTextInput);
