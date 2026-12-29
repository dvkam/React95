import { solidControl } from '../common/adapters/solid';
import { mountRadio } from './dom';

export type { RadioOptions } from './dom';
export const createRadio = /* @__PURE__ */ solidControl(mountRadio);
