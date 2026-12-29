import { angularControl } from '../common/adapters/angular';
import { mountButton } from './dom';

export type { ButtonOptions } from './dom';
export const connectButton = /* @__PURE__ */ angularControl(mountButton);
