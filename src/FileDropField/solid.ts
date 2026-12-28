import { solidControl } from '../common/adapters/solid';
import { mountFileDropField } from './dom';

export type { FileDropFieldOptions } from './dom';
export const createFileDropField =
  /* @__PURE__ */ solidControl(mountFileDropField);
