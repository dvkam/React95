import { solidControl } from '../common/adapters/solid';
import { mountButton } from './dom';

export type { ButtonOptions } from './dom';
export const createButton = /* @__PURE__ */ solidControl(mountButton);
