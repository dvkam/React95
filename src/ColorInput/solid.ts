import { solidControl } from '../common/adapters/solid';
import { mountColorInput } from './dom';

export type { ColorInputOptions } from './dom';
export const createColorInput = /* @__PURE__ */ solidControl(mountColorInput);
