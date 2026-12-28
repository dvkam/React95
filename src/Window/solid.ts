import { solidControl } from '../common/adapters/solid';
import { mountWindow, mountWindowHeader, mountWindowContent } from './dom';
export type {
  WindowOptions,
  WindowHeaderOptions,
  WindowContentOptions
} from './dom';
export const createWindow = /* @__PURE__ */ solidControl(mountWindow);

export const createWindowHeader =
  /* @__PURE__ */ solidControl(mountWindowHeader);

export const createWindowContent =
  /* @__PURE__ */ solidControl(mountWindowContent);
