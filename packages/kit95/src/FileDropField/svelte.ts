import { fromAction } from 'svelte/attachments';

import { mountFileDropField, type FileDropFieldOptions } from './dom';

export type {
  FileDropFieldOptions,
  FilePickResult,
  FileRejection,
  FileValidationOptions
} from './dom';

export function attachFileDropField(options: () => FileDropFieldOptions) {
  return fromAction(mountFileDropField, options);
}
