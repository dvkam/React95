import { angularControl } from '../common/adapters/angular';
import { mountFileDropField } from './dom';

export type {
  FileDropFieldOptions,
  FilePickResult,
  FileRejection,
  FileValidationOptions
} from './dom';
export const connectFileDropField =
  /* @__PURE__ */ angularControl(mountFileDropField);
