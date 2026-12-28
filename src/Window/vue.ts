import { vueControl } from '../common/adapters/vue';
import { mountWindow, mountWindowHeader, mountWindowContent } from './dom';
export type {
  WindowOptions,
  WindowHeaderOptions,
  WindowContentOptions
} from './dom';
export const Window = /* @__PURE__ */ vueControl('Window', mountWindow);

export const WindowHeader = /* @__PURE__ */ vueControl(
  'WindowHeader',
  mountWindowHeader
);

export const WindowContent = /* @__PURE__ */ vueControl(
  'WindowContent',
  mountWindowContent
);
