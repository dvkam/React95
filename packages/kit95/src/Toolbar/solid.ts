import { solidControl } from '../common/adapters/solid';
import { mountToolbar } from './dom';

export type { ToolbarOptions } from './dom';
export const createToolbar = /* @__PURE__ */ solidControl(mountToolbar);
