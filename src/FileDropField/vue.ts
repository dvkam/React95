import { vueControl } from '../common/adapters/vue';
import { mountFileDropField } from './dom';

export type {
  FileDropFieldOptions,
  FilePickResult,
  FileRejection,
  FileValidationOptions
} from './dom';
export const FileDropField = /* @__PURE__ */ vueControl(
  'FileDropField',
  mountFileDropField
);
