import { angularControl } from '../common/adapters/angular';
import { mountWindow, mountWindowHeader, mountWindowContent } from './dom';
export type {
  WindowOptions,
  WindowHeaderOptions,
  WindowContentOptions
} from './dom';
export const connectWindow = /* @__PURE__ */ angularControl(mountWindow);

export const connectWindowHeader =
  /* @__PURE__ */ angularControl(mountWindowHeader);

export const connectWindowContent =
  /* @__PURE__ */ angularControl(mountWindowContent);
