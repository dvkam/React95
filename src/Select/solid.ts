import { solidControl } from '../common/adapters/solid';
import { mountSelect } from './dom';

export type { SelectOptions } from './dom';
export const createSelect = /* @__PURE__ */ solidControl(mountSelect);
