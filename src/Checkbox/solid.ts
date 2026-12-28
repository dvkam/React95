import { solidControl } from '../common/adapters/solid';
import { mountCheckbox } from './dom';

export type { CheckboxOptions } from './dom';
export const createCheckbox = /* @__PURE__ */ solidControl(mountCheckbox);
