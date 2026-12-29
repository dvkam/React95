import { solidControl } from '../common/adapters/solid';
import { mountHandle } from './dom';

export type { HandleOptions } from './dom';
export const createHandle = /* @__PURE__ */ solidControl(mountHandle);
