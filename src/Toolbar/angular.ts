import { angularControl } from '../common/adapters/angular';
import { mountToolbar } from './dom';

export type { ToolbarOptions } from './dom';
export const connectToolbar = /* @__PURE__ */ angularControl(mountToolbar);
